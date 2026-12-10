import assert from 'node:assert/strict';
import { sha256, TARGETS } from '../release/manifest.mjs';
import { parseAuditProducerArtifact } from '../../mofacts/common/securityAudit/producerArtifact.ts';
import { REPRODUCIBLE_QUALIFICATION_CATALOG } from '../../mofacts/common/securityAudit/catalogRegistry.ts';
import { parseHostAuditAcquisitionV2 } from '../../mofacts/scripts/security-audit/internal/hostAcquisitionV2.mjs';

export const READINESS_CHECKS = Object.freeze(['settings.source', 'settings.required', 'mongo.connection', 'mongo.reactivity',
  'rootUrl', 'firstAdmin.account', 'tdf.expressions', 'storage.local.dynamicAssetsPath', 'backups.enabled',
  'backups.localDestination', 'redis.connection']);

const exactKeys = (value, keys, message) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || Object.keys(value).sort().join() !== [...keys].sort().join()) throw Error(message);
  return value;
};
const exactTime = (value, deployedAt, message) => {
  if (!Number.isFinite(Date.parse(value)) || Date.parse(value) < Date.parse(deployedAt) || Date.parse(value) > Date.now()) throw Error(message);
  return value;
};
const contextMatches = (value, context) => value.target === 'production' && value.runId === context.runId
  && value.manifestSha256 === context.manifestSha256
  && value.applicationRevision === context.applicationRevision && value.technicalFingerprint === context.technicalFingerprint
  && value.deployedAt === context.deployedAt;

export function deploymentContext(operation, value) {
  const manifest = operation?.manifest;
  exactKeys(value, ['schema', 'target', 'runId', 'manifestSha256', 'applicationRevision', 'technicalFingerprint', 'deployedAt'], 'Invalid deployment result');
  if (value.schema !== 'MoFaCTSDeploymentResultV1' || value.target !== 'production' || manifest?.target !== 'production'
    || !/^[a-f0-9]{64}$/.test(operation.manifestSha256 || '') || value.manifestSha256 !== operation.manifestSha256
    || value.runId !== manifest.runId || value.applicationRevision !== manifest.application.revision
    || !/^[a-f0-9]{64}$/.test(value.technicalFingerprint || '') || !Number.isFinite(Date.parse(value.deployedAt))) throw Error('Deployment result does not identify this production operation');
  return { target: value.target, runId: value.runId, manifestSha256: value.manifestSha256, applicationRevision: value.applicationRevision,
    technicalFingerprint: value.technicalFingerprint, deployedAt: value.deployedAt };
}

export function createReadinessEvidence({ checks, observedAt }, context) {
  assert.deepEqual([...checks].sort(), [...READINESS_CHECKS].sort());
  exactTime(observedAt, context.deployedAt, 'Administrator readiness observation is outside the deployed window');
  return parseReadinessEvidence({ schema: 'MoFaCTSProductionReadinessV1', ...context, source: 'normal-production-administrator-ui',
    origin: TARGETS.production.url, observedAt, checks: READINESS_CHECKS.map(id => ({ id, status: 'PASS' })) }, context);
}

export function parseReadinessEvidence(value, context) {
  exactKeys(value, ['schema', 'target', 'runId', 'manifestSha256', 'applicationRevision', 'technicalFingerprint', 'deployedAt', 'source', 'origin',
    'observedAt', 'checks'], 'Invalid administrator readiness evidence');
  if (value.schema !== 'MoFaCTSProductionReadinessV1' || !contextMatches(value, context)
    || value.source !== 'normal-production-administrator-ui' || value.origin !== TARGETS.production.url
    || !Array.isArray(value.checks) || value.checks.length !== READINESS_CHECKS.length
    || new Set(value.checks.map(row => row.id)).size !== value.checks.length
    || value.checks.some(row => Object.keys(row).sort().join() !== 'id,status' || row.status !== 'PASS')
    || [...value.checks.map(row => row.id)].sort().join() !== [...READINESS_CHECKS].sort().join()) throw Error('Administrator readiness evidence is incomplete or belongs to another release');
  exactTime(value.observedAt, context.deployedAt, 'Administrator readiness observation is outside the deployed window');
  return value;
}

export async function createHostAcceptanceEvidence({ controlsBytes, acquisitionBytes, previousRecordBytes }, context, verifiedAt = new Date()) {
  if (!Buffer.isBuffer(previousRecordBytes) || !previousRecordBytes.length) throw Error('Previous production authority bytes required');
  const controlsValue = JSON.parse(Buffer.from(controlsBytes).toString('utf8'));
  const controls = parseAuditProducerArtifact(controlsValue, REPRODUCIBLE_QUALIFICATION_CATALOG, 'full', 'internal');
  if (controls.controls.some(row => row.status !== 'PASS')) throw Error('Production host controls did not all pass');
  const acquisition = await parseHostAuditAcquisitionV2(acquisitionBytes, verifiedAt);
  const previousRecordSha256 = sha256(previousRecordBytes);
  if (acquisition.releaseReceipt.state !== 'observed'
    || acquisition.releaseReceipt.receipt.recordDigestSha256 !== previousRecordSha256) throw Error('Host acquisition is not bound to the previous production authority');
  exactTime(acquisition.hostObservations.observedAt, context.deployedAt, 'Host observation is outside the deployed window');
  return parseHostAcceptanceEvidence({ schema: 'MoFaCTSProductionHostAcceptanceV1', ...context,
    observedAt: acquisition.hostObservations.observedAt, source: 'production-host-audit-v2',
    controls: controls.controls.map(row => ({ id: row.controlId, status: row.status })),
    rawEvidence: { controlsSha256: sha256(controlsBytes), acquisitionSha256: sha256(acquisitionBytes), previousRecordSha256 } }, context);
}

export function parseHostAcceptanceEvidence(value, context) {
  exactKeys(value, ['schema', 'target', 'runId', 'manifestSha256', 'applicationRevision', 'technicalFingerprint', 'deployedAt', 'observedAt',
    'source', 'controls', 'rawEvidence'], 'Invalid host acceptance evidence');
  if (value.schema !== 'MoFaCTSProductionHostAcceptanceV1' || !contextMatches(value, context)
    || value.source !== 'production-host-audit-v2' || !Array.isArray(value.controls) || value.controls.length !== 11
    || new Set(value.controls.map(row => row.id)).size !== value.controls.length
    || value.controls.some(row => Object.keys(row).sort().join() !== 'id,status' || row.status !== 'PASS')) throw Error('Host acceptance evidence is incomplete or belongs to another release');
  exactKeys(value.rawEvidence, ['controlsSha256', 'acquisitionSha256', 'previousRecordSha256'], 'Invalid host evidence hashes');
  if (Object.values(value.rawEvidence).some(hash => !/^[a-f0-9]{64}$/.test(hash))) throw Error('Invalid host evidence hashes');
  exactTime(value.observedAt, context.deployedAt, 'Host observation is outside the deployed window');
  return value;
}

export function acceptanceEvidenceIdentity({ readinessBytes, hostBytes, policySha256 }) {
  if (!/^[a-f0-9]{64}$/.test(policySha256 || '')) throw Error('Frozen policy hash required');
  return { readinessSha256: sha256(readinessBytes), hostSha256: sha256(hostBytes), policySha256 };
}
