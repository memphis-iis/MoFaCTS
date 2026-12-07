import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseManifest, appendStep, readSteps } from '../manifest.mjs';
import { prepareOperationValue } from '../prepare-operation.mjs';

const fixture = () => ({ schema: 'MoFaCTSReleaseOperationV1', runId: 'synthetic', target: 'production', operation: 'application',
  baseRevision: 'a'.repeat(40), deploymentRevision: 'b'.repeat(40), scannerRevision: 'b'.repeat(40),
  application: { revision: 'b'.repeat(40), tag: 'synthetic', image: 'registry.example/app@sha256:' + 'c'.repeat(64),
    publishedImage: { kind: 'manifest', digest: 'sha256:' + 'c'.repeat(64), configDigest: 'sha256:' + 'd'.repeat(64), platform: 'linux/amd64' },
    sourceObservation: path.resolve('source.json'), verificationBundle: path.resolve('bundle.json'), meteorRelease: 'METEOR@3.6.2' },
  recordPath: path.resolve('record.json'), evidenceDirectory: path.resolve('evidence'), serviceManifest: path.resolve('services.json'), securitySummary: path.resolve('summary.json'),
  ssh: { host: 'ubuntu@mofacts-production.tailb207d2.ts.net', key: path.resolve('key'), knownHosts: path.resolve('hosts') },
  staging2Ssh: { host: 'ubuntu@100.84.101.60', key: path.resolve('key'), knownHosts: path.resolve('hosts'), hostKeyAlias: '3.130.112.168' },
  staging2RunId: 'synthetic-staging2', updates: [], changedServices: ['mofacts'], requiredBytes: 2 * 1024 ** 3 });

test('operation selection rejects substituted targets, mutable images and incomplete database changes', () => {
  assert.equal(parseManifest(fixture()).remote.project, 'mofacts');
  for (const mutate of [x => { x.target = 'staging'; }, x => { x.ssh.host = 'ubuntu@another'; },
    x => { x.application.image = 'registry.example/app:latest'; }, x => { x.scannerRevision = 'a'.repeat(40); },
    x => { x.changedServices = ['mongodb']; }, x => { x.operation = 'services'; },
    x => { x.updates = [{ source: path.resolve('settings'), destination: '/etc/shadow', mode: '0600', sha256: 'a'.repeat(64) }]; },
    x => { x.updates = [{ source: path.resolve('settings'), destination: '/etc/mofacts/../shadow', mode: '0600', sha256: 'a'.repeat(64) }]; }]) {
    const value = fixture(); mutate(value); assert.throws(() => parseManifest(value));
  }
});

test('operation generator owns frozen revisions and hashes selected runtime bytes', async () => {
  const draft = fixture();
  delete draft.schema; delete draft.deploymentRevision; delete draft.scannerRevision;
  draft.updates = [{ source: path.resolve('settings'), destination: '/etc/mofacts/settings.json', mode: '0600' }];
  const value = await prepareOperationValue(draft, 'b'.repeat(40), async () => Buffer.from('selected settings'));
  assert.equal(value.deploymentRevision, 'b'.repeat(40));
  assert.equal(value.scannerRevision, value.deploymentRevision);
  assert.equal(value.updates[0].sha256, 'ebff6035696ef967c1c9769bf4ed86cd3593b53a22eb9e69ccc4cd722ca58778');
  assert.equal(Object.hasOwn(value, 'remote'), false);
  await assert.rejects(prepareOperationValue({ ...draft, application: { ...draft.application, revision: 'c'.repeat(40) } },
    'b'.repeat(40), async () => Buffer.from('selected settings')));
});

test('retained steps bind one operation and reject substitution, gaps and altered evidence', async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'mofacts-release-journal-'));
  t.after(async () => { assert.equal(path.dirname(directory), await fs.realpath(os.tmpdir())); await fs.rm(directory, { recursive: true }); });
  const identity = 'a'.repeat(64);
  await appendStep(directory, identity, 'preflight', { fingerprint: 'b'.repeat(64) });
  await appendStep(directory, identity, 'recovery', { manifestSha256Recovery: 'c'.repeat(64) });
  assert.equal((await readSteps(directory, identity)).length, 2);
  await assert.rejects(readSteps(directory, 'b'.repeat(64)));
  await assert.rejects(appendStep(directory, 'b'.repeat(64), 'technical', {}));
  const first = path.join(directory, 'release-step-0000.json');
  const original = await fs.readFile(first);
  await fs.writeFile(first, original.toString().replace('preflight', 'different'));
  await assert.rejects(readSteps(directory, identity));
  await fs.writeFile(first, original);
  await fs.rename(path.join(directory, 'release-step-0001.json'), path.join(directory, 'release-step-0002.json'));
  await assert.rejects(readSteps(directory, identity));
});
