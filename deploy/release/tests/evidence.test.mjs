import assert from 'node:assert/strict';
import test from 'node:test';
import { assertSourceCommands, assertLive } from '../evidence.mjs';

const commands = ['gitleaks', 'source-install', 'source-lint', 'source-typecheck', 'release-lint',
  'release-recovery-tests', 'source-surfaces', 'source-tests', 'application-policy', 'sidecar-mongo-policy'];
const security = () => ({ commands: commands.map(name => ({ name, exitCode: 0, executionError: false })),
  artifacts: commands.map(name => ({ name: `${name}.log` })) });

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
