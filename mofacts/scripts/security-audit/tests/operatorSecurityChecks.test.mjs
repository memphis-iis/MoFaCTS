import assert from 'node:assert/strict';
import test from 'node:test';
import { runSecurityLanes } from '../../../../deploy/security-audit/run-security-checks.mjs';

test('operator security lane preserves four jobs and the existing dependency policy', () => {
  const calls = [];
  const result = runSecurityLanes('/source', '/evidence', spec => { calls.push(spec); return 0; });
  assert.deepEqual(result.map(row => row.name), ['gitleaks', 'source-contracts', 'application', 'sidecar-mongo']);
  assert.ok(result.every(row => row.status === 'PASS'));
  assert.ok(calls[0].args.includes('--redact'));
  assert.ok(calls[0].args.includes('--pull=never'));
  assert.ok(calls[0].args.includes('/source:/repo:ro'));
  assert.deepEqual(calls.filter(row => row.name.endsWith('-policy')).map(row => row.args[1]), ['application', 'sidecar-mongo']);
  assert.equal(calls.filter(row => row.executable === 'npm' && row.args[0] === 'audit').length, 4);
  assert.deepEqual(calls.find(row => row.name === 'source-surfaces').args, ['scripts/security-audit/checkRegistrationBypasses.mjs']);
  assert.deepEqual(calls.find(row => row.name === 'source-tests').args,
    ['--test', '--test-reporter=tap', 'scripts/security-audit/source-security-v2.test.mjs']);
  assert.match(calls.find(row => row.name === 'source-tests').output, /[\\/]source-tests\.tap$/);
  assert.deepEqual(calls.filter(row => ['source-lint', 'source-typecheck'].includes(row.name)).map(row => row.args),
    [['run', 'lint'], ['run', 'typecheck']]);
  assert.equal(calls.filter(row => row.name === 'source-install').length, 1);
  assert.equal(calls.find(row => row.name === 'release-recovery-tests').executable, 'python3');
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
