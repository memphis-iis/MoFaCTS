import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyChanges, assertPreflight, requiredAcceptanceChecks, CORE_ACCEPTANCE_CHECKS } from '../policy.mjs';

test('controller-only changes omit unrelated rendering checks but retain core and security gates', () => {
  const changes = [{ path: 'deploy/release/run.mjs' }, { path: 'mofacts/scripts/security-audit/qualification/verifyProductionCandidate.mjs' }];
  assert.deepEqual(requiredAcceptanceChecks(changes), [...CORE_ACCEPTANCE_CHECKS]);
  assert.equal(classifyChanges(changes).fullAudit, true);
  for (const path of ['mofacts/package-lock.json', 'mofacts/client/styles/theme.css', 'Dockerfile',
    'mofacts/server/methods/profileMethods.ts', 'deploy/docker-compose.yml', 'unknown.txt']) {
    assert.ok(requiredAcceptanceChecks([{ path }]).includes('saved-math'));
    assert.ok(requiredAcceptanceChecks([{ path }]).includes('media'));
  }
  assert.ok(requiredAcceptanceChecks(changes, { runtimeSettingsChanged: true }).includes('saved-math'));
});

test('gate selection derives from changes and preserves security coverage', () => {
  const cases = [
    ['docs/deployment/complete-system-release.md', 'documentation', false],
    ['mofacts/client/styles/theme.css', 'presentation', false],
    ['mofacts/package-lock.json', 'security', true],
    ['mofacts/server/methods/analyticsDownloadMethods.ts', 'security', true],
    ['deploy/docker-compose.yml', 'security', true],
    ['deploy/release/policy.mjs', 'security', true],
    ['unknown.txt', 'security', true],
  ];
  for (const [path, classification, fullAudit] of cases) {
    assert.deepEqual([classifyChanges([{ path }]).classification, classifyChanges([{ path }]).fullAudit], [classification, fullAudit]);
  }
  assert.equal(classifyChanges([{ path: 'mofacts/client/styles/theme.css', patch: '+url(https://example.test)' }]).fullAudit, true);
  assert.equal(classifyChanges([{ path: 'docs/readme.md' }, { path: 'mofacts/package.json' }]).fullAudit, true);
  assert.equal(classifyChanges([{ path: 'deploy/docker/mongodb.Dockerfile' }]).meteor, false);
  assert.equal(classifyChanges([{ path: 'mofacts/scripts/security-audit/qualification/testInputs.mjs' }]).meteor, true);
  assert.equal(classifyChanges([], { runtimeSettingsChanged: true }).fullAudit, true);
});

const fixture = () => ({ manifest: { target: 'production', operation: 'application', deploymentRevision: 'a'.repeat(40),
  remote: { project: 'mofacts' } }, policy: classifyChanges([{ path: 'deploy/release/policy.mjs' }]),
observed: { target: 'production', sudo: true, appHealthy: true, composeProject: 'mofacts', kernel: 'test', freeBytes: 8 * 1024 ** 3 },
pins: { node: '26.13.1' }, currentNode: '26.13.1', privateFilesPresent: true, clean: true,
sourceRevision: 'a'.repeat(40), requiredBytes: 2 * 1024 ** 3, evidenceVerified: true });

test('preflight rejects every missing prerequisite without invoking any mutator', () => {
  assert.equal(assertPreflight(fixture()).state, 'preflight-passed');
  for (const mutate of [x => { x.manifest.target = 'staging'; }, x => { x.clean = false; },
    x => { x.currentNode = '24.15.0'; }, x => { x.privateFilesPresent = false; },
    x => { x.observed.sudo = false; }, x => { x.observed.freeBytes = 1; },
    x => { x.observed.composeProject = 'wrong'; }, x => { x.observed.appHealthy = false; },
    x => { x.sourceRevision = 'b'.repeat(40); }, x => { x.evidenceVerified = false; }]) {
    const input = fixture(); mutate(input); assert.throws(() => assertPreflight(input));
  }
  const reuse = fixture(); reuse.manifest.operation = 'services';
  reuse.policy = classifyChanges([{ path: 'mofacts/package-lock.json' }]);
  assert.throws(() => assertPreflight(reuse), /inputs changed/);
});
