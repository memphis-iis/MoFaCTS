import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { assessCiDependencies } from '../check-ci-dependencies.mjs';
import { dependencyLockfiles } from '../dependency-lockfiles.mjs';

const policy = { schema: 'DevelopmentDependencyExposurePolicyV1', confirmedBuildExposures: [] };

function audit(entries = []) {
  const counts = { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: entries.length };
  const vulnerabilities = {};
  for (const [name, severity] of entries) {
    counts[severity] += 1;
    vulnerabilities[name] = { severity, via: [{ source: 101 }] };
  }
  return { metadata: { vulnerabilities: counts }, vulnerabilities };
}

test('CI keeps development high and critical advisories informational', () => {
  const result = assessCiDependencies(audit([['dev-high', 'high'], ['dev-critical', 'critical']]), audit(), policy, 'application');
  assert.equal(result.status, 'PASS');
  assert.equal(result.developmentFindings.length, 2);
  assert.equal(result.developmentPosture.maintenanceAdvisoryPackageCount, 2);
});

for (const severity of ['high', 'critical']) {
  test(`CI blocks ${severity} production advisories in every audited lockfile`, () => {
    const runtime = audit([['shared-package', severity]]);
    for (const { name: lockfile } of dependencyLockfiles) {
      const result = assessCiDependencies(runtime, runtime, policy, lockfile);
      assert.equal(result.status, 'FAIL');
      assert.equal(result.blockingRuntimeFindings.length, 1);
      assert.equal(result.developmentFindings.length, 0);
    }
  });
}

test('CI preserves the high threshold while reporting moderate runtime advisories', () => {
  const runtime = audit([['runtime-moderate', 'moderate']]);
  const result = assessCiDependencies(runtime, runtime, policy, 'application');
  assert.equal(result.status, 'PASS');
  assert.equal(result.runtimeFindings.length, 1);
});

test('development and runtime copies of the same package retain their distinct advisories', () => {
  const runtime = audit([['shared', 'moderate']]);
  const all = audit([['shared', 'high']]);
  all.vulnerabilities.shared.via.push({ source: 202, severity: 'high' });
  const reviewed = { ...policy, confirmedBuildExposures: [
    { lockfile: 'docker-npm', package: 'shared', advisoryId: '202', rationaleId: 'exposed-in-build' },
  ] };
  const result = assessCiDependencies(all, runtime, reviewed, 'docker-npm');
  assert.deepEqual(result.developmentFindings[0].advisoryIds, ['202']);
  assert.deepEqual(result.runtimeFindings[0].advisoryIds, ['101']);
  assert.equal(result.status, 'FAIL');
  assert.equal(assessCiDependencies(all, runtime, reviewed, 'application').status, 'PASS');
});

test('CI blocks a specifically reviewed build exposure and respects its lockfile owner', () => {
  const reviewed = {
    ...policy,
    confirmedBuildExposures: [{ lockfile: 'application', package: 'dev-high', advisoryId: '101', rationaleId: 'ci-untrusted-input-rce' }],
  };
  const all = audit([['dev-high', 'high']]);
  assert.equal(assessCiDependencies(all, audit(), reviewed, 'application').status, 'FAIL');
  assert.equal(assessCiDependencies(all, audit(), reviewed, 'sidecar-mongo').status, 'PASS');
});

test('CI rejects audit errors, incomplete output, contradictory counts, and invalid policy', () => {
  for (const invalid of [
    {},
    { ...audit(), error: { code: 'E401' } },
    { ...audit(), metadata: { vulnerabilities: { high: 0, critical: 0 } } },
    { ...audit([['runtime-high', 'high']]), metadata: audit().metadata },
    { ...audit(), vulnerabilities: { unknown: { severity: 'unknown' } } },
  ]) {
    assert.throws(() => assessCiDependencies(invalid, audit(), policy, 'application'));
    assert.throws(() => assessCiDependencies(audit(), invalid, policy, 'application'));
  }
  assert.throws(() => assessCiDependencies(audit(), audit(), {}, 'application'));
  assert.throws(() => assessCiDependencies(audit(), audit(), policy, 'unknown'));
});

test('CI command returns the gate outcome and does not print raw registry error details', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mofacts-ci-dependencies-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const allPath = path.join(root, 'all.json');
  const runtimePath = path.join(root, 'runtime.json');
  const command = fileURLToPath(new URL('../check-ci-dependencies.mjs', import.meta.url));
  const invoke = () => spawnSync(process.execPath, [command, 'application', allPath, runtimePath], { encoding: 'utf8' });
  fs.writeFileSync(allPath, JSON.stringify(audit([['dev-high', 'high']])));
  fs.writeFileSync(runtimePath, JSON.stringify(audit()));
  assert.equal(invoke().status, 0);
  fs.writeFileSync(runtimePath, JSON.stringify(audit([['runtime-high', 'high']])));
  assert.equal(invoke().status, 1);
  const many = audit(Array.from({ length: 14 }, (_, index) => [`package-${index}`, 'low']));
  many.vulnerabilities['package-0'].via = [
    { source: 111, severity: 'low', url: 'https://github.com/advisories/GHSA-aaaa-bbbb-cccc' },
    { source: 112, severity: 'info', url: 'https://github.com/advisories/GHSA-1111-2222-3333' },
    { source: 113, severity: 'low', url: 'https://example.invalid/private-registry', title: 'private-title' },
  ];
  many.vulnerabilities['package-1'].via = ['package-0'];
  fs.writeFileSync(runtimePath, JSON.stringify(many));
  fs.writeFileSync(allPath, JSON.stringify(many));
  const reported = invoke();
  assert.equal(reported.status, 0);
  assert.match(reported.stdout, /14 affected packages, 4 distinct advisories/);
  assert.match(reported.stdout, /GHSA-aaaa-bbbb-cccc severity=low/);
  assert.match(reported.stdout, /GHSA-1111-2222-3333 severity=info/);
  assert.match(reported.stdout, /advisory=113 severity=low/);
  assert.doesNotMatch(reported.stdout, /private-registry|private-title/);
  assert.equal(reported.stdout.match(/severity=low, direct=no/g).length, 14);
  fs.writeFileSync(allPath, JSON.stringify({ error: { summary: 'synthetic-private-registry-token' } }));
  const failed = invoke();
  assert.equal(failed.status, 1);
  assert.doesNotMatch(`${failed.stdout}${failed.stderr}`, /synthetic-private-registry-token/);
  assert.match(failed.stderr, /Dependency audit failed/);
});
