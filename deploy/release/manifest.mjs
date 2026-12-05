import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { readCiFile, realDirectory } from '../../mofacts/scripts/security-audit/qualification/collectCiEvidence.mjs';
import { parseCiEvidenceJson } from '../../mofacts/scripts/security-audit/qualification/ciEvidence.mjs';
import { parsePublishedImage } from '../../mofacts/common/securityAudit/releaseReceipt.mjs';
import { verifyServiceImages } from '../security-audit/verify-service-images.mjs';

export const sha256 = value => createHash('sha256').update(value).digest('hex');
export const TARGETS = Object.freeze({
  production: { url: 'https://mofacts.optimallearning.org', host: 'ubuntu@mofacts-production.tailb207d2.ts.net',
    project: 'mofacts', directory: '/var/www/mofacts' },
  staging2: { url: 'https://staging2.optimallearning.org', host: 'ubuntu@100.84.101.60',
    project: 'staging2', directory: '/opt/mofacts/deploy' },
});
const fail = message => { throw Error(message); };
export async function json(file, maximum = 8 * 1024 ** 2) {
  return parseCiEvidenceJson(await readCiFile(path.resolve(file), maximum), maximum);
}
export function parseManifest(value) {
  const names = ['schema', 'runId', 'target', 'operation', 'baseRevision', 'deploymentRevision', 'scannerRevision',
    'application', 'recordPath', 'evidenceDirectory', 'serviceManifest', 'securitySummary', 'ssh', 'staging2Ssh', 'staging2RunId', 'updates', 'changedServices', 'requiredBytes'];
  if (!value || Object.keys(value).sort().join() !== names.sort().join() || value.schema !== 'MoFaCTSReleaseOperationV1') fail('Invalid release operation manifest');
  if (!TARGETS[value.target] || !['application', 'services', 'settings'].includes(value.operation)
    || !/^[a-zA-Z0-9_-]{1,80}$/.test(value.runId)) fail('Invalid target, operation or run identity');
  for (const field of ['baseRevision', 'deploymentRevision', 'scannerRevision']) {
    if (!/^[a-f0-9]{40}$/.test(value[field])) fail('Frozen source revisions required');
  }
  // The executing scanner/validator source is independently selected, never read
  // from its own report. A separate app revision is intentional and explicit.
  if (value.scannerRevision !== value.deploymentRevision) fail('Run the frozen scanner/deployment checkout');
  const app = value.application;
  if (!app || !/^[a-f0-9]{40}$/.test(app.revision) || typeof app.image !== 'string'
    || !/^[a-zA-Z0-9_.-]+$/.test(app.tag)) fail('Invalid application identity');
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(value.staging2RunId) || !path.isAbsolute(app.sourceObservation)
    || !path.isAbsolute(app.verificationBundle) || !/^METEOR@\d+\.\d+\.\d+$/.test(app.meteorRelease)) fail('Exact app evidence and staging2 run required');
  const publishedImage = parsePublishedImage(app.publishedImage);
  if (!app.image.endsWith('@' + publishedImage.digest)) fail('Application reference must use its qualified registry digest');
  if (value.ssh?.host !== TARGETS[value.target].host || !path.isAbsolute(value.ssh.key) || !path.isAbsolute(value.ssh.knownHosts)
    || (value.ssh.hostKeyAlias !== undefined && !/^[a-zA-Z0-9.-]+$/.test(value.ssh.hostKeyAlias))) fail('Explicit approved SSH target and trust required');
  if (value.staging2Ssh?.host !== TARGETS.staging2.host || !path.isAbsolute(value.staging2Ssh.key)
    || !path.isAbsolute(value.staging2Ssh.knownHosts)
    || (value.staging2Ssh.hostKeyAlias !== undefined && !/^[a-zA-Z0-9.-]+$/.test(value.staging2Ssh.hostKeyAlias))) fail('Explicit staging2 SSH trust required');
  for (const field of ['evidenceDirectory', 'serviceManifest', 'securitySummary', 'recordPath']) {
    if (!path.isAbsolute(value[field])) fail('Absolute private evidence paths required');
  }
  if (!Number.isSafeInteger(value.requiredBytes) || value.requiredBytes < 2 * 1024 ** 3) fail('Explicit recovery/pull capacity required');
  if (!Array.isArray(value.updates) || value.updates.length > 128 || new Set(value.updates.map(row => row.destination)).size !== value.updates.length) fail('Invalid update inventory');
  for (const row of value.updates) {
    if (!row || !path.isAbsolute(row.source) || !/^\/(?:var\/www\/mofacts\/|opt\/mofacts\/deploy\/|etc\/mofacts\/|mofactsAssets_override\/|etc\/apache2\/sites-available\/)/.test(row.destination)
      || row.destination.includes('..') || !['0600', '0644', '0755'].includes(row.mode)
      || !/^[a-f0-9]{64}$/.test(row.sha256)) fail('Invalid runtime update');
  }
  if (!Array.isArray(value.changedServices) || !value.changedServices.length
    || new Set(value.changedServices).size !== value.changedServices.length
    || value.changedServices.some(name => !['mofacts', 'mongodb', 'mongodb-replica-init', 'redis'].includes(name))) fail('Invalid service operation');
  if (value.changedServices.includes('mongodb') !== value.changedServices.includes('mongodb-replica-init')) fail('Database and initializer must change together');
  if (value.operation === 'services' && value.changedServices.includes('mofacts')) fail('Service-only operation must retain the application');
  if (value.operation === 'application' && !value.changedServices.includes('mofacts')) fail('Application operation must replace its image');
  if (value.operation === 'settings' && (value.changedServices.join() !== 'mofacts' || !value.updates.length)) fail('Settings operation requires explicit inputs and application recreation');
  return { ...value, application: { ...app, publishedImage }, remote: TARGETS[value.target] };
}

export async function readOperation(file) {
  const bytes = await readCiFile(path.resolve(file), 1024 * 1024);
  const manifest = parseManifest(parseCiEvidenceJson(bytes, 1024 * 1024));
  await realDirectory(manifest.evidenceDirectory);
  const services = await json(manifest.serviceManifest, 65536);
  if (!Array.isArray(services) || services.length !== 4 || services.some(row => !row.service.startsWith(manifest.remote.project + '/'))) fail('Complete target service manifest required');
  const app = services.find(row => row.service === manifest.remote.project + '/mofacts');
  if (!app || app.image !== manifest.application.image || JSON.stringify(parsePublishedImage(app.publishedImage)) !== JSON.stringify(manifest.application.publishedImage)) fail('Application/service identities differ');
  const scans = new Map();
  const references = [{ file: manifest.serviceManifest, sha256: sha256(await readCiFile(manifest.serviceManifest, 65536)) }];
  for (const row of services) {
    if (typeof row.scanFile !== 'string' || path.basename(row.scanFile) !== row.scanFile) fail('Scan must belong to the private evidence directory');
    const bytes = await readCiFile(path.join(manifest.evidenceDirectory, row.scanFile), 8 * 1024 ** 2);
    scans.set(row.scanFile, bytes);
    references.push({ file: row.scanFile, sha256: sha256(bytes) });
  }
  const provenanceFile = path.join(manifest.evidenceDirectory, 'source-and-evidence.json');
  const provenanceBytes = await readCiFile(provenanceFile, 1024 * 1024);
  const provenance = parseCiEvidenceJson(provenanceBytes, 1024 * 1024);
  if (provenance.applicationRevision !== manifest.application.revision || provenance.deploymentSource !== manifest.deploymentRevision
    || ['databaseImageSource', 'redisImageSource', 'composeSource'].some(name => !/^[a-f0-9]{40}$/.test(provenance[name]))
    || !Array.isArray(provenance.inventory) || !provenance.inventory.length
    || new Set(provenance.inventory.map(row => row.name)).size !== provenance.inventory.length) fail('Complete existing source/evidence index required');
  for (const row of provenance.inventory) {
    if (typeof row.name !== 'string' || path.basename(row.name) !== row.name || !/^[a-f0-9]{64}$/.test(row.sha256)
      || sha256(await readCiFile(path.join(manifest.evidenceDirectory, row.name), 16 * 1024 ** 2)) !== row.sha256) fail('Indexed release evidence differs');
  }
  for (const row of services) {
    if (!provenance.inventory.some(item => item.name === row.scanFile && item.sha256 === sha256(scans.get(row.scanFile)))) fail('Service scan missing from source/evidence index');
    const source = row.service.endsWith('/mofacts') ? provenance.applicationRevision
      : row.service.endsWith('/redis') ? provenance.redisImageSource : provenance.databaseImageSource;
    const scan = parseCiEvidenceJson(scans.get(row.scanFile), 8 * 1024 ** 2);
    if (scan.Metadata?.ImageConfig?.config?.Labels?.['org.opencontainers.image.revision'] !== source) fail('Service image source differs from indexed provenance');
  }
  references.push({ file: provenanceFile, sha256: sha256(provenanceBytes) });
  // Validate the complete candidate without pretending that candidate identity
  // is an observed deployment. Live observations are verified separately.
  const candidate = services.map(row => ({ service: row.service, engineImageReference: row.publishedImage.configDigest }));
  verifyServiceImages(services, candidate, scans);
  for (const row of manifest.updates) {
    if (sha256(await readCiFile(row.source, 16 * 1024 ** 2)) !== row.sha256) fail('Runtime input differs from its selected bytes');
  }
  await readCiFile(manifest.ssh.key, 65536);
  await readCiFile(manifest.ssh.knownHosts, 1024 * 1024);
  await readCiFile(manifest.staging2Ssh.key, 65536);
  await readCiFile(manifest.staging2Ssh.knownHosts, 1024 * 1024);
  for (const file of [manifest.securitySummary, manifest.application.sourceObservation, manifest.application.verificationBundle]) {
    references.push({ file, sha256: sha256(await readCiFile(file, 8 * 1024 ** 2)) });
  }
  return { manifest, services, scans, provenance, sourceObservation: await json(manifest.application.sourceObservation),
    manifestSha256: sha256(bytes), evidenceSha256: sha256(JSON.stringify(references)) };
}

export async function appendStep(directory, manifestSha256, step, outcome) {
  if (!/^[a-z0-9-]+$/.test(step)) fail('Invalid release stage');
  await realDirectory(directory);
  const files = (await fs.readdir(directory)).filter(name => /^release-step-\d{4}\.json$/.test(name)).sort();
  const previous = files.length ? await json(path.join(directory, files.at(-1)), 1024 * 1024) : null;
  if (previous && previous.manifestSha256 !== manifestSha256) fail('A different manifest owns this evidence directory');
  const event = { ...outcome, schema: 'MoFaCTSReleaseStepV1', manifestSha256, step, observedAt: new Date().toISOString(),
    previousSha256: previous ? sha256(await readCiFile(path.join(directory, files.at(-1)), 1024 * 1024)) : null };
  const destination = path.join(directory, `release-step-${String(files.length).padStart(4, '0')}.json`);
  await fs.writeFile(destination, JSON.stringify(event) + '\n', { flag: 'wx', mode: 0o600 });
  return event;
}

export async function readSteps(directory, manifestSha256) {
  const files = (await fs.readdir(directory)).filter(name => /^release-step-\d{4}\.json$/.test(name)).sort();
  let previous = null; const steps = [];
  for (const [index, name] of files.entries()) {
    if (name !== `release-step-${String(index).padStart(4, '0')}.json`) fail('Incomplete release journal');
    const bytes = await readCiFile(path.join(directory, name), 1024 * 1024);
    const row = parseCiEvidenceJson(bytes, 1024 * 1024);
    if (row.schema !== 'MoFaCTSReleaseStepV1' || row.manifestSha256 !== manifestSha256 || row.previousSha256 !== previous) fail('Release journal identity or integrity mismatch');
    previous = sha256(bytes); steps.push(row);
  }
  return steps;
}
