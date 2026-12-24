import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { runSecurityLanes } from '../../../../deploy/security-audit/run-security-checks.mjs';
import { assertLockfileCoverage, dependencyLockfiles } from '../dependency-lockfiles.mjs';

test('operator security lane preserves four jobs and the existing dependency policy', () => {
  const calls = [];
  const result = runSecurityLanes('/source', '/evidence', spec => { calls.push(spec); return 0; });
  assert.deepEqual(result.map(row => row.name), ['gitleaks', 'source-contracts', 'application', 'sidecar-mongo']);
  assert.ok(result.every(row => row.status === 'PASS'));
  assert.ok(calls[0].args.includes('--redact'));
  assert.ok(calls[0].args.includes('--pull=never'));
  assert.ok(calls[0].args.includes('/source:/repo:ro'));
  assert.deepEqual(calls.filter(row => row.name.endsWith('-policy')).map(row => row.args[1]),
    ['recovery-aws', 'application', 'docker-npm', 'sidecar-mongo']);
  const audits = calls.filter(row => row.executable === 'npm' && row.args[0] === 'audit');
  assert.equal(audits.length, 8);
  for (const { name, directory } of dependencyLockfiles) {
    const pair = audits.filter(row => row.cwd === path.join('/source', directory));
    assert.deepEqual(pair.map(row => row.name), [`${name}-all`, `${name}-runtime`]);
    assert.ok(pair[0].args.includes('--include=dev'));
    assert.ok(pair[1].args.includes('--omit=dev'));
    assert.ok(pair.every(row => row.args.includes('--ignore-scripts') && row.args.includes('--package-lock-only')
      && row.args.includes('--install-strategy=nested') === (name === 'docker-npm')));
  }
  assert.deepEqual(calls.find(row => row.name === 'source-surfaces').args, ['scripts/security-audit/checkRegistrationBypasses.mjs']);
  assert.deepEqual(calls.find(row => row.name === 'source-tests').args,
    ['--test', '--test-reporter=tap', 'scripts/security-audit/source-security-v2.test.mjs']);
  assert.match(calls.find(row => row.name === 'source-tests').output, /[\\/]source-tests\.tap$/);
  assert.deepEqual(calls.filter(row => ['source-lint', 'source-typecheck'].includes(row.name)).map(row => row.args),
    [['run', 'lint'], ['run', 'typecheck']]);
  assert.equal(calls.filter(row => row.name === 'source-install').length, 1);
  assert.equal(calls.find(row => row.name === 'release-recovery-tests').executable, 'python3');
});

test('coverage detects new tracked and untracked lockfiles, honors ignores and rejects missing inputs', t => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'mofacts-lockfiles-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'pipe' });
  git('init', '--quiet');
  fs.writeFileSync(path.join(root, '.gitignore'), 'node_modules/\n');
  for (const { directory } of dependencyLockfiles) {
    const cwd = path.join(root, directory);
    fs.mkdirSync(cwd, { recursive: true });
    for (const file of ['package.json', 'package-lock.json']) fs.writeFileSync(path.join(cwd, file), '{}');
  }
  fs.mkdirSync(path.join(root, 'node_modules'));
  fs.writeFileSync(path.join(root, 'node_modules/package-lock.json'), '{}');
  git('add', '--all');
  assert.doesNotThrow(() => assertLockfileCoverage(root));
  const extra = path.join(root, 'extra tool');
  fs.mkdirSync(extra);
  fs.writeFileSync(path.join(extra, 'package-lock.json'), '{}');
  assert.throws(() => assertLockfileCoverage(root), /extra tool\/package-lock\.json/);
  assert.doesNotThrow(() => assertLockfileCoverage(root, { staged: true }));
  git('add', 'extra tool/package-lock.json');
  assert.throws(() => assertLockfileCoverage(root), /Uncovered/);
  assert.throws(() => assertLockfileCoverage(root, { staged: true }), /Uncovered/);
  git('rm', '--quiet', '--force', 'extra tool/package-lock.json');
  fs.writeFileSync(path.join(root, 'npm-shrinkwrap.json'), '{}');
  assert.throws(() => assertLockfileCoverage(root), /npm-shrinkwrap/);
  fs.unlinkSync(path.join(root, 'npm-shrinkwrap.json'));
  fs.unlinkSync(path.join(root, 'deploy/docker/runtime-npm/package-lock.json'));
  assert.throws(() => assertLockfileCoverage(root));
});

test('a failed inventory or lockfile independently blocks its job without hiding other lockfiles', () => {
  for (const [fault, job] of [['lockfile-inventory', 'source-contracts'], ['recovery-aws-policy', 'source-contracts'],
    ['docker-npm-policy', 'application'], ['application-policy', 'application']]) {
    const calls = [];
    const result = runSecurityLanes('/source', '/evidence', spec => {
      calls.push(spec.name);
      return spec.name === fault ? 1 : 0;
    });
    assert.deepEqual(result.filter(row => row.status === 'FAIL').map(row => row.name), [job]);
    assert.equal(calls.filter(name => name.endsWith('-policy')).length, 4);
  }
});

test('a required source check failure cannot pass the source lane or hide other jobs', () => {
  for (const name of ['source-lint', 'source-typecheck', 'release-lint', 'release-recovery-tests']) {
    const result = runSecurityLanes('/source', '/evidence', spec => spec.name === name ? 1 : 0);
    assert.equal(result[1].status, 'FAIL');
    assert.equal(result[2].status, 'PASS');
    assert.equal(result[3].status, 'PASS');
  }
});

test('an unavailable scanner fails its lane without hiding independent checks', () => {
  const calls = [];
  const result = runSecurityLanes('/source', '/evidence', spec => {
    calls.push(spec.name);
    return spec.name === 'gitleaks' ? null : 0;
  });
  assert.equal(result[0].status, 'FAIL');
  assert.ok(result.slice(1).every(row => row.status === 'PASS'));
  assert.ok(calls.includes('sidecar-mongo-policy'));
});

test('audit advisory exit is evaluated by policy; execution error cannot become PASS', () => {
  const calls = [];
  const result = runSecurityLanes('/source', '/evidence', spec => {
    calls.push(spec.name);
    if (spec.name === 'application-all') return 1;
    if (spec.name === 'application-policy') return 1;
    if (spec.name === 'sidecar-mongo-all') return 2;
    return 0;
  });
  assert.equal(result[2].status, 'FAIL');
  assert.equal(result[3].status, 'FAIL');
  assert.ok(calls.includes('application-policy'));
  assert.ok(!calls.includes('sidecar-mongo-policy'));
});
