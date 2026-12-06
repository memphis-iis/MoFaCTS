import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseManifest } from '../release/manifest.mjs';
import { exportHeaders, verifyPersonalExport, verifyAcceptance } from '../release/acceptance.mjs';
import { classifyChanges, changesBetween } from '../release/policy.mjs';

// Assemble observations only. The existing release owner must still observe the
// live runtime, record the release and independently read back protected receipts.
const [operationFile, browserDirectory] = process.argv.slice(2);
if (!operationFile || !browserDirectory) throw Error('Supply operation JSON and the successful private browser-run directory');
const read = async file => JSON.parse(await fs.readFile(file, 'utf8'));
const operation = parseManifest(await read(operationFile));
assert.equal(operation.target, 'production');
const root = operation.evidenceDirectory;
const repository = fileURLToPath(new URL('../../', import.meta.url));
const browser = await read(path.join(browserDirectory, 'result.json'));
assert.equal(browser.state, 'production-learner-checks-passed');
assert.equal(browser.applicationRevision, operation.application.revision);
const deployment = await read(path.join(root, 'deployment-result.json'));
const admin = await read(path.join(root, 'readiness-ui-observation.json'));
const host = await read(path.join(root, 'host-controls.json'));
const acquisition = await read(path.join(root, 'host-acquisition-before-receipt.json'));
assert.equal(admin.target, 'https://mofacts.optimallearning.org');
assert.equal(admin.passed, true); assert.equal(admin.checks.length, 11);
assert.equal(host.controls.length, 11); assert.ok(host.controls.every(row => row.status === 'PASS'));
const expected = await read(path.join(browserDirectory, 'export-expectation.json'));
const bytes = await fs.readFile(path.join(browserDirectory, 'personal-history.tsv'));
const exported = verifyPersonalExport(bytes, exportHeaders(repository, operation.application.revision), expected);
assert.equal(exported.sha256, browser.export.sha256);
const policy = classifyChanges(changesBetween(repository, operation.baseRevision, operation.deploymentRevision), {runtimeSettingsChanged:operation.updates.length > 0});
const checks = [...browser.checks, {id:'administrator-readiness',status:'PASS',observedAt:admin.observedAt},
  {id:'host-security',status:'PASS',observedAt:acquisition.hostObservations.observedAt}].filter(row => policy.acceptanceChecks.includes(row.id));
const acceptance = {kind:'operator-observed-release-acceptance',target:'production',applicationRevision:operation.application.revision,
  technicalFingerprint:deployment.fingerprint,exportSha256:exported.sha256,checks};
verifyAcceptance(acceptance,{target:'production',revision:operation.application.revision,deployedAt:deployment.deployedAt,
  fingerprint:deployment.fingerprint,exportResult:exported,requiredChecks:policy.acceptanceChecks});
const output = path.join(browserDirectory, 'acceptance.json');
await fs.writeFile(output, JSON.stringify(acceptance)+'\n',{flag:'wx',mode:0o600});
console.log(JSON.stringify({state:'acceptance-inputs-verified',checks:checks.length,export:exported,productionAcceptance:'requires-existing-release-owner'}));
