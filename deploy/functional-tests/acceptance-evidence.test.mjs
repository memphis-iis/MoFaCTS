import assert from 'node:assert/strict';
import test from 'node:test';
import { acceptanceEvidenceIdentity, createHostAcceptanceEvidence, createReadinessEvidence, deploymentContext,
  parseHostAcceptanceEvidence, parseReadinessEvidence, READINESS_CHECKS } from './acceptance-evidence.mjs';

const operation = { manifestSha256: '9'.repeat(64), manifest: { target: 'production', runId: 'run-1', application: { revision: 'a'.repeat(40) } } };
const deployment = { schema: 'MoFaCTSDeploymentResultV1', target: 'production', runId: 'run-1',
  manifestSha256: '9'.repeat(64), applicationRevision: 'a'.repeat(40), technicalFingerprint: 'b'.repeat(64), deployedAt: '2026-01-01T00:00:00.000Z' };

test('administrator readiness is bound to the exact deployed production operation', () => {
  const context = deploymentContext(operation, deployment);
  const value = createReadinessEvidence({ checks: READINESS_CHECKS, observedAt: '2026-01-01T00:01:00.000Z' }, context);
  assert.deepEqual(parseReadinessEvidence(value, context), value);
  assert.throws(() => parseReadinessEvidence({ ...value, runId: 'another' }, context));
  assert.throws(() => createReadinessEvidence({ checks: READINESS_CHECKS.slice(1), observedAt: value.observedAt }, context));
});

test('host wrapper and acceptance hashes reject cross-run and altered evidence', () => {
  const context = deploymentContext(operation, deployment);
  const value = { schema: 'MoFaCTSProductionHostAcceptanceV1', ...context, observedAt: '2026-01-01T00:01:00.000Z',
    source: 'production-host-audit-v2', controls: Array.from({ length: 11 }, (_, index) => ({ id: `host-${index}`, status: 'PASS' })),
    rawEvidence: { controlsSha256: 'c'.repeat(64), acquisitionSha256: 'd'.repeat(64), previousRecordSha256: 'e'.repeat(64) } };
  assert.deepEqual(parseHostAcceptanceEvidence(value, context), value);
  assert.throws(() => parseHostAcceptanceEvidence({ ...value, technicalFingerprint: 'e'.repeat(64) }, context));
  const identity = acceptanceEvidenceIdentity({ readinessBytes: Buffer.from('admin'), hostBytes: Buffer.from('host'), policySha256: 'f'.repeat(64) });
  assert.match(identity.readinessSha256, /^[a-f0-9]{64}$/);
  assert.notEqual(identity.readinessSha256, acceptanceEvidenceIdentity({ readinessBytes: Buffer.from('changed'),
    hostBytes: Buffer.from('host'), policySha256: 'f'.repeat(64) }).readinessSha256);
});

test('host binding requires the prior production authority before parsing a claimed pass', async () => {
  const context = deploymentContext(operation, deployment);
  await assert.rejects(createHostAcceptanceEvidence({ controlsBytes: Buffer.from('{}'), acquisitionBytes: Buffer.from('{}') }, context),
    /authority bytes/);
});
