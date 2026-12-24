import assert from 'node:assert/strict';
import test from 'node:test';
import { assertSourceCommands, assertLive } from '../evidence.mjs';

const locks = ['application', 'docker-npm', 'sidecar-mongo', 'recovery-aws'];
const audits = locks.flatMap(name => [`${name}-all`, `${name}-runtime`]);
const commands = ['gitleaks', 'source-install', 'source-lint', 'source-typecheck', 'release-lint',
  'release-recovery-tests', 'source-surfaces', 'source-tests', 'lockfile-inventory',
  ...audits, ...locks.map(name => `${name}-policy`)];
const security = () => ({ commands: commands.map(name => ({ name, exitCode: 0, executionError: false })),
  artifacts: [...commands.map(name => ({ name: `${name}.log` })), ...audits.map(name => ({ name: `${name}.json` }))] });

test('release evidence requires lockfile discovery, every audit pair and a passing policy for each lockfile', () => {
  const value = security();
  value.commands.find(row => row.name === 'docker-npm-runtime').exitCode = 1;
  assert.doesNotThrow(() => assertSourceCommands(value));
  for (const name of ['lockfile-inventory', ...locks.map(lock => `${lock}-policy`), ...audits]) {
    const failed = structuredClone(value);
    failed.commands.find(row => row.name === name).exitCode = audits.includes(name) ? 2 : 1;
    assert.throws(() => assertSourceCommands(failed));
  }
  for (const audit of audits) {
    assert.throws(() => assertSourceCommands({ ...value, artifacts: value.artifacts.filter(row => row.name !== `${audit}.json`) }));
  }
});

test('release evidence rejects missing, failed, duplicated or unretained source checks', () => {
  assert.doesNotThrow(() => assertSourceCommands(security()));
  for (const mutate of [x => x.commands.pop(), x => { x.commands[3].exitCode = 1; },
    x => { x.commands[3].executionError = true; }, x => x.commands.push(x.commands[3]),
    x => x.artifacts.splice(3, 1)]) {
    const value = security(); mutate(value); assert.throws(() => assertSourceCommands(value));
  }
});

test('live acceptance rejects altered embedded source and unhealthy services before image acceptance', () => {
  const source = { schema: 'MoFaCTSImageSourceObservationV1', state: 'source-matched-unqualified',
    identity: { schema: 'BuildIdentityV1', baseCommit: 'a'.repeat(40), includedUncommittedLocalChanges: false,
      sourceSnapshotDigestSha256: 'b'.repeat(64) } };
  const operation = { manifest: { application: { revision: 'a'.repeat(40) }, remote: { project: 'staging2' } },
    sourceObservation: source, services: [], scans: new Map() };
  for (const mutate of [x => { x.appHealthy = false; }, x => { x.source.identity.sourceSnapshotDigestSha256 = 'c'.repeat(64); },
    x => { x.source.identity.includedUncommittedLocalChanges = true; },
    x => { x.services = [{ service: 'staging2/mongodb-replica-init', state: 'exited', exitCode: 1 }]; },
    x => { x.services = [{ service: 'staging2/redis', state: 'running', health: 'unhealthy' }]; }]) {
    const live = { appHealthy: true, source: structuredClone(source), services: [] };
    mutate(live); assert.throws(() => assertLive(live, operation));
  }
});
