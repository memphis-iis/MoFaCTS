import assert from 'node:assert/strict';
import test from 'node:test';
import { REPRODUCIBLE_QUALIFICATION_CATALOG } from '../../../common/securityAudit/catalogRegistry.ts';
import { parseAuditEvidence } from '../../../common/securityAudit/evidenceContracts.ts';
import { REPRODUCIBLE_AUTHENTICATION_CONTROL_CASES } from '../../../common/securityAudit/verificationCatalog.ts';
import { assembleReproducibleCloseoutReportV3, closeoutImageControls, composeReproducibleCloseoutArtifactsV3,
  reproducibleReplacementRowsV3 } from '../qualification/reproducibleCloseoutV3.mjs';

const authenticationExecutions = () => [...new Set(Object.values(REPRODUCIBLE_AUTHENTICATION_CONTROL_CASES).flat())]
  .map(verificationId => ({ verificationId, outcome: 'PASS' }));
const authenticationSmoke = {
  ordinaryLoginSmokePassed: true,
  resetSmokePassed: true,
  passwordlessSmokePassed: true,
};
const network = {
  cloudUnexpectedAllowRuleCount: 0,
  hostUnexpectedAllowRuleCount: 0,
  unexpectedListenerCount: 0,
  unexpectedDockerPublicationCount: 0,
  httpReachable: true,
  httpsReachable: true,
};
const mongodb = {
  disposableUnauthenticatedReadRejected: true,
  disposableAuthenticatedReadSucceeded: true,
  authEnabled: true,
  privateBinding: true,
  unexpectedDockerPublicationCount: 0,
  authenticatedHealthPassed: true,
};

const passEvidence = definition => {
  switch (definition.evidenceContract) {
    case 'reproducible-authentication-v1': return {
      summary: 'Reproducible authentication evidence passed.',
      metrics: { caseCount: 1, failedCaseCount: 0, ordinaryLoginSmokePassed: true,
        resetSmokePassed: true, passwordlessSmokePassed: true },
    };
    case 'deployment-network-attestation-v1': return { summary: 'Network attestation passed.', metrics: network };
    case 'mongodb-deployment-attestation-v1': return { summary: 'MongoDB attestation passed.', metrics: mongodb };
    default: return null;
  }
};

const retainedArtifacts = () => [...new Set(REPRODUCIBLE_QUALIFICATION_CATALOG.controls.map(row => row.producerId))]
  .map(producerId => {
    const definitions = REPRODUCIBLE_QUALIFICATION_CATALOG.controls.filter(row => row.producerId === producerId);
    return { artifactSchema: 'MoFaCTSSecurityAuditProducerArtifactV1', producerId,
      sectionId: definitions[0].sectionId, controls: definitions.map(definition => ({
        controlId: definition.controlId, status: 'PASS',
        evidence: passEvidence(definition) ?? { summary: 'Reviewed retained pass.', metrics: {} },
      })) };
  });

test('the reproducible closeout emits exactly sixteen passing replacement rows', () => {
  const rows = reproducibleReplacementRowsV3({ authenticationExecutions: authenticationExecutions(),
    authenticationSmoke, network, mongodb });
  assert.equal(rows.length, 16);
  assert.equal(new Set(rows.map(row => row.controlId)).size, 16);
  assert.ok(rows.every(row => row.status === 'PASS'));
  for (const row of rows) {
    const contract = REPRODUCIBLE_QUALIFICATION_CATALOG.controls.find(definition =>
      definition.controlId === row.controlId).evidenceContract;
    parseAuditEvidence(contract, row.status, row.evidence);
  }
});

test('expiry follows the executed reset case and missing proof stays incomplete', () => {
  const id = 'reproducible.authn.reset-and-session-revocation';
  const others = authenticationExecutions().filter(entry => entry.verificationId !== id);
  for (const outcome of [undefined, 'ERROR', 'FAIL', 'PASS']) {
    const executions = outcome ? [...others, { verificationId: id, outcome }] : others;
    const rows = reproducibleReplacementRowsV3({ authenticationExecutions: executions, authenticationSmoke, network, mongodb });
    const expiry = rows.find(entry => entry.controlId === 'authentication.reset-token.expired-rejected');
    assert.equal(expiry.status, outcome ?? 'ERROR');
    parseAuditEvidence('verification-observations-v1', expiry.status, expiry.evidence);
  }
});

test('missing deterministic evidence remains ERROR and a deployment mismatch remains FAIL', () => {
  const missing = reproducibleReplacementRowsV3({ authenticationExecutions: authenticationExecutions().slice(1),
    authenticationSmoke, network, mongodb });
  assert.ok(missing.some(row => row.status === 'ERROR'));
  const mismatch = reproducibleReplacementRowsV3({ authenticationExecutions: authenticationExecutions(),
    authenticationSmoke, network: { ...network, unexpectedDockerPublicationCount: 1 }, mongodb });
  assert.equal(mismatch.find(row => row.controlId === 'external.public-udp-ports').status, 'FAIL');
});

test('the five reviewed producers compose one strict 70-control V3 report', async () => {
  const artifacts = retainedArtifacts();
  // Unchanged evidence must satisfy its own contract, so use the catalog parser
  // to derive complete fixtures through the released proof-shape helper below.
  const { completeEvidenceForContract } = await import('./helpers/completeEvidenceForContract.mjs');
  for (const artifact of artifacts) for (const control of artifact.controls) {
    const definition = REPRODUCIBLE_QUALIFICATION_CATALOG.controls.find(row => row.controlId === control.controlId);
    control.evidence = completeEvidenceForContract(definition.evidenceContract, 'PASS');
  }
  const imageRows = artifacts.flatMap(artifact => artifact.controls).filter(control =>
    control.controlId.startsWith('repository.runtime-image-vulnerabilities.'));
  const expiry = artifacts.flatMap(artifact => artifact.controls).find(control =>
    control.controlId === 'authentication.reset-token.expired-rejected');
  expiry.status = 'FAIL';
  expiry.evidence.metrics.matchedCaseCount = 0;
  const composed = composeReproducibleCloseoutArtifactsV3({ retainedArtifacts: artifacts, imageRows,
    authenticationExecutions: authenticationExecutions(), authenticationSmoke, network, mongodb });
  assert.equal(composed.flatMap(artifact => artifact.controls).find(control =>
    control.controlId === expiry.controlId).status, 'FAIL');
  assert.equal(composed.length, 5);
  assert.equal(composed.flatMap(artifact => artifact.controls).length, 70);
  await assert.rejects(assembleReproducibleCloseoutReportV3({ retainedArtifacts: artifacts,
    authenticationExecutions: authenticationExecutions(), authenticationSmoke, network, mongodb,
    reportId: 'staging2-reproducible-closeout', reportType: 'full',
    startedAt: '2026-11-27T12:00:00.000Z', completedAt: '2026-11-27T12:01:00.000Z',
    target: 'https://staging2.optimallearning.org', scannerSourceRevision: '8e3a0a484d146ce85b9733d6065a9d2806296e82',
    deployedApplicationRevision: { state: 'observed', value: '8e3a0a484d146ce85b9733d6065a9d2806296e82' },
    deployedImageDigest: { state: 'observed', value: `registry.example/mofacts@sha256:${'a'.repeat(64)}` },
    toolVersions: { node: process.version },
  }), /runtime bundle evidence/);
});

test('release image tiers require in-window scan bytes for the observed image', () => {
  const image = `registry.example/mofacts@sha256:${'a'.repeat(64)}`;
  const envelope = { startedAt: '2026-12-04T11:00:00Z', completedAt: '2026-12-04T12:00:00Z',
    deployedImageDigest: { state: 'observed', value: image } };
  const raw = { ArtifactName: image, CreatedAt: '2026-12-04T11:30:00Z', Results: [
    { Class: 'os-pkgs', Target: 'Alpine' },
    { Class: 'lang-pkgs', Target: 'Node.js', Vulnerabilities: [
      { Severity: 'CRITICAL', VulnerabilityID: 'CVE-example', PkgName: 'example' },
    ] },
  ] };
  const classify = input => closeoutImageControls(Buffer.from(JSON.stringify(input)), envelope);
  assert.equal(classify(raw).find(row => row.controlId.endsWith('.critical')).status, 'FAIL');
  assert.throws(() => classify({ ...raw, CreatedAt: '2026-11-30T11:30:00Z' }), /window/);
  assert.throws(() => classify({ ...raw, ArtifactName: image.replace('registry.example', 'other.example') }), /image/);
  assert.throws(() => classify({ ...raw, Results: [] }), /coverage/);
});
