import { parseSecurityAuditReportV2 } from '../../../common/securityAudit/reportV2.ts';
import { AUDIT_CATALOG_V2, AUDIT_CATALOG_V3, REPRODUCIBLE_QUALIFICATION_CATALOG } from '../../../common/securityAudit/catalogRegistry.ts';
import { parseAuditProducerArtifact } from '../../../common/securityAudit/producerArtifact.ts';
import { REPRODUCIBLE_AUTHENTICATION_CONTROL_CASES, REPRODUCIBLE_AUTHENTICATION_VERIFICATIONS } from '../../../common/securityAudit/verificationCatalog.ts';
import {
  evaluateDeploymentNetworkAttestation,
  evaluateMongoDeploymentAttestation,
  evaluateReproducibleAuthenticationEvidence,
} from '../../../common/securityAudit/reproducibleQualification.ts';
import { assembleAuditReportV2 } from '../core/assembleV2.mjs';
import { compareRuntimeVerification } from './compareRuntimeVerification.mjs';
import { parseTrivyRepositoryObservationV2 } from '../repository/observationsV2.mjs';
import { evaluateFindingTiers } from '../repository/findingTiers.mjs';
import { parseCiEvidenceJson } from './ciEvidence.mjs';

const expiredResetId = 'authentication.reset-token.expired-rejected';

const replacementIds = new Set([
  'external.public-tcp-ports.standard',
  'external.public-tcp-ports.sensitive',
  'external.public-udp-ports',
  'internal.mongodb-auth.unauthenticated-access',
  expiredResetId,
  ...Object.keys(REPRODUCIBLE_AUTHENTICATION_CONTROL_CASES),
]);

const row = (controlId, status, summary, metrics) => ({ controlId, status, evidence: { summary, metrics } });

export function reproducibleReplacementRowsV3({ authenticationExecutions, authenticationSmoke, network, mongodb }) {
  const authentication = evaluateReproducibleAuthenticationEvidence(authenticationExecutions, authenticationSmoke);
  const networkStatus = evaluateDeploymentNetworkAttestation(network);
  const networkRows = [
    'external.public-tcp-ports.standard',
    'external.public-tcp-ports.sensitive',
    'external.public-udp-ports',
  ].map(controlId => row(controlId, networkStatus,
    networkStatus === 'PASS'
      ? 'Cloud and host firewalls, listeners, Docker publications and ordinary web reachability matched the deployment policy.'
      : 'A deployment network attestation differed from the approved policy.', network));
  const mongoStatus = evaluateMongoDeploymentAttestation(mongodb);
  const mongo = row('internal.mongodb-auth.unauthenticated-access', mongoStatus,
    mongoStatus === 'PASS'
      ? 'Disposable authentication enforcement and the deployed private authenticated MongoDB boundary passed.'
      : 'Disposable authentication enforcement or the deployed MongoDB boundary differed from policy.', mongodb);
  // This exact Meteor case exercises the registered reset method against both a
  // current token and a deliberately aged unused token in the isolated test DB.
  const reset = authenticationExecutions.find(entry =>
    entry.verificationId === REPRODUCIBLE_AUTHENTICATION_VERIFICATIONS.reset.verificationId);
  const expired = !reset || reset.outcome === 'ERROR'
    ? { controlId: expiredResetId, status: 'ERROR', evidence: { category: 'evidence-incomplete',
      summary: 'The release bundle lacks a completed Meteor reset expiry case.' } }
    : row(expiredResetId, reset.outcome,
      `The isolated Meteor reset case with an aged unused token recorded ${reset.outcome}.`,
      { expectedCaseCount: 1, completedCaseCount: 1, matchedCaseCount: Number(reset.outcome === 'PASS'),
        domainRejectionCount: 0, transportErrorCount: 0, inconclusiveCaseCount: 0 });
  return [...authentication, expired, ...networkRows, mongo];
}

// Preserve measured outcomes, including failures, when composing the full report.
export function composeReproducibleCloseoutArtifactsV3({ retainedArtifacts, imageRows, ...replacementInput }) {
  if (!Array.isArray(retainedArtifacts) || retainedArtifacts.length !== 5) {
    throw new Error('Reproducible closeout requires the five reviewed producer artifacts');
  }
  const replacements = new Map(reproducibleReplacementRowsV3(replacementInput)
    .map(control => [control.controlId, control]));
  if (replacements.size !== replacementIds.size || [...replacementIds].some(id => !replacements.has(id))) {
    throw new Error('Reproducible closeout replacement membership is incomplete');
  }
  for (const control of imageRows) replacements.set(control.controlId, control);
  const output = retainedArtifacts.map(artifact => {
    if (!artifact || artifact.artifactSchema !== 'MoFaCTSSecurityAuditProducerArtifactV1'
      || !Array.isArray(artifact.controls)) throw new Error('Invalid reviewed producer artifact');
    const controls = artifact.controls.map(control => {
      // A measured expiry failure on this deployment still blocks release.
      if (control.controlId === expiredResetId && control.status === 'FAIL') return control;
      return replacements.get(control.controlId) ?? control;
    });
    return parseAuditProducerArtifact({ ...artifact, controls }, REPRODUCIBLE_QUALIFICATION_CATALOG,
      'full', artifact.producerId);
  });
  if (new Set(output.flatMap(artifact => artifact.controls.map(control => control.controlId))).size !== 70
    || [...replacementIds].some(id => output.flatMap(artifact => artifact.controls).filter(row => row.controlId === id).length !== 1)) {
    throw new Error('Reproducible closeout did not produce exact 70-control membership');
  }
  return output;
}

export function closeoutImageControls(scanBytes, envelope) {
  const image = envelope.deployedImageDigest;
  if (image?.state !== 'observed') throw Error('Closeout requires an observed platform image');
  const raw = parseCiEvidenceJson(scanBytes, 8 * 1024 * 1024);
  const times = [envelope.startedAt, raw.CreatedAt, envelope.completedAt].map(value => Date.parse(value));
  if (!times.every(Number.isFinite) || times[0] > times[1] || times[1] > times[2]) {
    throw Error('Image scan is outside the report window');
  }
  if (!['os-pkgs', 'lang-pkgs'].every(group => raw.Results?.some(row => row.Class === group))) {
    throw Error('Application image scan lacks OS or language package coverage');
  }
  const result = parseTrivyRepositoryObservationV2({ exitCode: 0, stdout: scanBytes }, image.value);
  if (result.state !== 'observed') throw Error('Image scan does not match the observed platform image');
  return evaluateFindingTiers(REPRODUCIBLE_QUALIFICATION_CATALOG, 'full', 'runtime-image', result.value.findings);
}

export async function assembleReproducibleCloseoutReportV3({ producerReport, authenticationExecutions: supplied,
  runtimeObservation, buildExpectation, imageScanBytes, authenticationSmoke, network, mongodb, ...envelope }) {
  if (supplied !== undefined) throw Error('Closeout requires authenticated runtime bundle evidence instead of supplied execution outcomes');
  const runtime = await compareRuntimeVerification(runtimeObservation, buildExpectation);
  if (envelope.deployedApplicationRevision?.state !== 'observed' ||
      runtime.buildIdentity.baseCommit !== envelope.deployedApplicationRevision.value ||
      runtime.buildIdentity.includedUncommittedLocalChanges) throw Error('Closeout source differs from the observed release');
  const measured = await parseSecurityAuditReportV2(producerReport, { purpose: 'retained' }, AUDIT_CATALOG_V2);
  if (measured.catalogDigestSha256 !== AUDIT_CATALOG_V2.catalogDigestSha256 || measured.reportType !== 'full' ||
      measured.target !== envelope.target || measured.scannerSourceRevision !== envelope.scannerSourceRevision ||
      measured.deployedApplicationRevision.state !== 'observed' ||
      measured.deployedApplicationRevision.value !== runtime.buildIdentity.baseCommit ||
      measured.deployedImageDigest.state !== 'observed' || measured.deployedImageDigest.value !== envelope.deployedImageDigest?.value ||
      Date.parse(measured.startedAt) < Date.parse(envelope.startedAt) || Date.parse(measured.completedAt) > Date.parse(envelope.completedAt)) {
    throw Error('Producer observations differ from this release or its audit window');
  }
  const retainedArtifacts = [];
  for (const producerId of new Set(REPRODUCIBLE_QUALIFICATION_CATALOG.controls.map(control => control.producerId))) {
    const definitions = REPRODUCIBLE_QUALIFICATION_CATALOG.controls.filter(control => control.producerId === producerId);
    const sectionId = definitions[0].sectionId;
    const controls = definitions.map(({ controlId }) => {
      const observed = measured.sections[sectionId].controls.find(control => control.controlId === controlId);
      if (!observed) throw Error('Missing measured control in the source report');
      return { controlId, status: observed.status, evidence: observed.evidence };
    });
    retainedArtifacts.push({ artifactSchema: 'MoFaCTSSecurityAuditProducerArtifactV1', producerId, sectionId, controls });
  }
  const authenticationExecutions = runtimeObservation.verificationBundle.bundle.executions;
  const imageRows = closeoutImageControls(imageScanBytes, envelope);
  const artifacts = composeReproducibleCloseoutArtifactsV3({ retainedArtifacts, imageRows, authenticationExecutions,
    authenticationSmoke, network, mongodb });
  return assembleAuditReportV2({ ...envelope,
    artifacts: artifacts.map(artifact => ({ producerId: artifact.producerId, artifact })) }, AUDIT_CATALOG_V3);
}
