import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readOperation, sha256 } from '../release/manifest.mjs';
import { exportHeaders, verifyPersonalExport, verifyAcceptance } from '../release/acceptance.mjs';
import { readPolicySnapshot } from '../release/policy-store.mjs';
import { acceptanceEvidenceIdentity, createHostAcceptanceEvidence, deploymentContext, parseHostAcceptanceEvidence,
  parseReadinessEvidence } from './acceptance-evidence.mjs';

// Assemble observations only. The existing release owner must still observe the
// live runtime, record the release and independently read back protected receipts.
const [operationFile, browserDirectory] = process.argv.slice(2);
if (!operationFile || !browserDirectory) throw Error('Supply operation JSON and the successful private browser-run directory');
const read = async file => JSON.parse(await fs.readFile(file, 'utf8'));
const loaded = await readOperation(operationFile);
const operation = loaded.manifest;
assert.equal(operation.target, 'production');
const root = operation.evidenceDirectory;
const repository = fileURLToPath(new URL('../../', import.meta.url));
const browser = await read(path.join(browserDirectory, 'result.json'));
assert.equal(browser.state, 'production-learner-checks-passed');
assert.equal(browser.applicationRevision, operation.application.revision);
const deployment = await read(path.join(root, 'deployment-result.json'));
const context = deploymentContext(loaded, deployment);
const readinessBytes = await fs.readFile(path.join(root, 'readiness-ui-observation.json'));
const hostBytes = await fs.readFile(path.join(root, 'host-acceptance-observation.json'));
const admin = parseReadinessEvidence(JSON.parse(readinessBytes.toString('utf8')), context);
const host = parseHostAcceptanceEvidence(JSON.parse(hostBytes.toString('utf8')), context);
const rawControls = await fs.readFile(path.join(root, 'host-controls.json'));
const rawAcquisition = await fs.readFile(path.join(root, 'host-acquisition-before-receipt.json'));
const previousRecord = await fs.readFile(path.join(root, 'previous-release-record.json'));
assert.equal(host.rawEvidence.controlsSha256, sha256(rawControls));
assert.equal(host.rawEvidence.acquisitionSha256, sha256(rawAcquisition));
assert.equal(host.rawEvidence.previousRecordSha256, sha256(previousRecord));
assert.deepEqual(host, await createHostAcceptanceEvidence({ controlsBytes: rawControls, acquisitionBytes: rawAcquisition,
  previousRecordBytes: previousRecord }, context));
const expected = await read(path.join(browserDirectory, 'export-expectation.json'));
const bytes = await fs.readFile(path.join(browserDirectory, 'personal-history.tsv'));
const exported = verifyPersonalExport(bytes, exportHeaders(repository, operation.application.revision), expected);
assert.equal(exported.sha256, browser.export.sha256);
const frozen = await readPolicySnapshot(loaded);
const policy = frozen.snapshot.policy;
const checks = [...browser.checks, {id:'administrator-readiness',status:'PASS',observedAt:admin.observedAt},
  {id:'host-security',status:'PASS',observedAt:host.observedAt}].filter(row => policy.acceptanceChecks.includes(row.id));
const evidence = acceptanceEvidenceIdentity({ readinessBytes, hostBytes, policySha256: frozen.sha256 });
const acceptance = {kind:'operator-observed-release-acceptance',target:'production',applicationRevision:operation.application.revision,
  technicalFingerprint:context.technicalFingerprint,exportSha256:exported.sha256,evidence,checks};
verifyAcceptance(acceptance,{target:'production',revision:operation.application.revision,deployedAt:deployment.deployedAt,
  fingerprint:context.technicalFingerprint,exportResult:exported,requiredChecks:policy.acceptanceChecks,expectedEvidence:evidence});
const output = path.join(browserDirectory, 'acceptance.json');
await fs.writeFile(output, JSON.stringify(acceptance)+'\n',{flag:'wx',mode:0o600});
console.log(JSON.stringify({state:'acceptance-inputs-verified',checks:checks.length,export:exported,productionAcceptance:'requires-existing-release-owner'}));
