import path from 'node:path';
import { readCiFile } from '../../mofacts/scripts/security-audit/qualification/collectCiEvidence.mjs';
import { dependencyLockfiles } from '../../mofacts/scripts/security-audit/dependency-lockfiles.mjs';
import { validateBuildVerificationBundle } from '../../mofacts/scripts/security-audit/qualification/imageVerificationBundle.mjs';
import { observeEmbeddedBuildIdentity } from '../../mofacts/common/securityAudit/buildIdentity.ts';
import { verifyProductionCandidate } from '../../mofacts/scripts/security-audit/qualification/verifyProductionCandidate.mjs';
import { verifyServiceImages } from '../security-audit/verify-service-images.mjs';
import { observePublishedImage } from '../../mofacts/scripts/security-audit/qualification/observePublishedImage.mjs';
import { isDeepStrictEqual } from 'node:util';
import { parseReleaseReceiptV2, receiptPlatformImage } from '../../mofacts/common/securityAudit/releaseReceipt.mjs';
import { json, sha256 } from './manifest.mjs';
import { verifyAcceptance } from './acceptance.mjs';

export function assertLive(live, operation, project = operation.manifest.remote.project) {
  const { manifest, services, scans } = operation;
  const source = observeEmbeddedBuildIdentity(live.source);
  const expected = observeEmbeddedBuildIdentity(operation.sourceObservation);
  if (!live.appHealthy || source.state !== 'observed' || source.identity.includedUncommittedLocalChanges
    || source.identity.baseCommit !== manifest.application.revision || expected.state !== 'observed'
    || !isDeepStrictEqual(source.identity, expected.identity)) throw Error('Running application source or health differs');
  for (const row of live.services) {
    if (row.service.endsWith('/mongodb-replica-init')) {
      if (row.state !== 'exited' || row.exitCode !== 0) throw Error('Initializer has not completed successfully');
    } else if (row.state !== 'running' || row.health !== 'healthy') throw Error('A required service is not healthy');
  }
  return verifyServiceImages(services.map(row => ({ ...row, service: project + '/' + row.service.split('/')[1] })), live.services, scans);
}

export async function verifyRegistry(operation) {
  const seen = new Set();
  for (const row of operation.services) {
    if (seen.has(row.image)) continue;
    seen.add(row.image);
    const selected = row.publishedImage;
    const current = await observePublishedImage(row.image, { configDigest: selected.configDigest, platform: selected.platform });
    if (!isDeepStrictEqual(current, selected)) throw Error('Registry graph differs from the scanned candidate');
  }
}

export async function verifySourceEvidence(operation, pins) {
  const { manifest } = operation;
  const security = await json(manifest.securitySummary);
  if (security.kind !== 'operator-security-checks-v1' || security.commit !== manifest.deploymentRevision
    || security.status !== 'PASS' || security.executor !== 'operator-linux' || security.node !== pins.node
    || security.npm !== pins.npm || !Array.isArray(security.results) || security.results.length !== 4
    || security.results.some(row => row.status !== 'PASS')
    || security.results.map(row => row.name).sort().join() !== ['gitleaks', 'source-contracts', 'application', 'sidecar-mongo'].sort().join()) throw Error('Four exact-source operator Security results required');
  if (!Array.isArray(security.artifacts) || !security.artifacts.length) throw Error('Security job artifacts required');
  assertSourceCommands(security);
  for (const row of security.artifacts) {
    if (typeof row.name !== 'string' || path.basename(row.name) !== row.name
      || sha256(await readCiFile(path.join(path.dirname(manifest.securitySummary), row.name), 12 * 1024 ** 2)) !== row.sha256) throw Error('Security job artifact differs');
  }
  const observation = await json(manifest.application.sourceObservation);
  const identity = observeEmbeddedBuildIdentity(observation);
  if (identity.state !== 'observed' || identity.identity.includedUncommittedLocalChanges
    || identity.identity.baseCommit !== manifest.application.revision) throw Error('Qualified app source observation differs');
  const bundle = await readCiFile(manifest.application.verificationBundle, 8 * 1024 ** 2);
  await validateBuildVerificationBundle(bundle, identity.identity, manifest.application.meteorRelease);
  return { securitySha256: sha256(await readCiFile(manifest.securitySummary, 8 * 1024 ** 2)),
    source: identity.identity, verificationBundleSha256: sha256(bundle) };
}

export function assertSourceCommands(security) {
  const required = ['gitleaks', 'source-install', 'source-lint', 'source-typecheck', 'release-lint',
    'release-recovery-tests', 'source-surfaces', 'source-tests', 'lockfile-inventory',
    ...dependencyLockfiles.map(lock => `${lock.name}-policy`)];
  const audits = dependencyLockfiles.flatMap(lock => [`${lock.name}-all`, `${lock.name}-runtime`]);
  const retained = name => security.artifacts.filter(row => row.name === name).length === 1;
  if (!Array.isArray(security.commands) || !Array.isArray(security.artifacts) || [...required, ...audits].some(name => {
    const matches = security.commands.filter(row => row.name === name);
    const audit = audits.includes(name);
    // An advisory exit is valid only alongside a successful policy check.
    return matches.length !== 1 || !(audit ? [0, 1] : [0]).includes(matches[0].exitCode)
      || matches[0].executionError !== false || !retained(`${name}.log`) || (audit && !retained(`${name}.json`));
  })) throw Error('Exact-source lint, typecheck, recovery and Security command evidence required');
}

export async function verifyStagingQualification(operation, live, policy) {
  assertLive(live, operation, 'staging2');
  const { manifest } = operation;
  const receipt = parseReleaseReceiptV2(live.receipt);
  // Receipt shape and image graph are checked by the existing protected reader.
  if (live.receiptObservation?.state !== 'observed' || live.receiptObservation.result !== 'MATCH') throw Error('Protected staging2 receipt is unavailable or mismatched');
  if (receipt.baseCommit !== manifest.application.revision || receipt.includedUncommittedLocalChanges
    || !isDeepStrictEqual(receipt.publishedImage, manifest.application.publishedImage)) throw Error('Staging2 receipt differs from the selected application graph');
  const deployedAt = live.deploymentVerifiedAt;
  if (!Number.isFinite(Date.parse(deployedAt)) || Date.parse(deployedAt) < Date.parse(receipt.deployedAtUtc)) throw Error('Staging2 deployment window unavailable');
  const accepted = await json(path.join(manifest.evidenceDirectory, 'staging2-acceptance.json'));
  if (accepted.state !== 'operator-acceptance-verified' || accepted.target !== 'staging2'
    || accepted.applicationRevision !== manifest.application.revision || accepted.technicalFingerprint !== live.fingerprint
    || live.acceptanceSha256 !== sha256(await readCiFile(path.join(manifest.evidenceDirectory, 'staging2-acceptance.json'), 1024 * 1024))) {
    throw Error('Independent staging2 acceptance readback differs');
  }
  verifyAcceptance({ ...accepted, kind: 'operator-observed-release-acceptance', exportSha256: accepted.export?.sha256 },
    { target: 'staging2', revision: manifest.application.revision, deployedAt,
      fingerprint: live.fingerprint, exportResult: accepted.export, requiredChecks: policy.acceptanceChecks });
  if (!policy.fullAudit) return { state: 'staging2-qualified', fullAudit: 'not-required-by-policy' };
  const scanBytes = await readCiFile(path.join(manifest.evidenceDirectory, 'staging2-report-image-scan.json'), 8 * 1024 ** 2);
  const app = operation.services.find(row => row.service.endsWith('/mofacts'));
  verifyServiceImages([{ ...app, service: 'staging2/mofacts' }], live.services.filter(row => row.service === 'staging2/mofacts'), new Map([[app.scanFile, scanBytes]]));
  const result = await verifyProductionCandidate({ revision: manifest.application.revision,
    scannerRevision: manifest.scannerRevision, deployedAt, image: receiptPlatformImage(receipt),
    readbackBytes: await readCiFile(path.join(manifest.evidenceDirectory, 'staging2-report-readback.json'), 8 * 1024 ** 2),
    receipt: await json(path.join(manifest.evidenceDirectory, 'staging2-report-receipt.json')),
    scanBytes });
  return { state: 'staging2-qualified', ...result };
}
