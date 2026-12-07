import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readPolicySnapshot, retainPolicySnapshot } from '../policy-store.mjs';

const repository = fileURLToPath(new URL('../../../', import.meta.url));
const git = args => execFileSync('git', ['-C', repository, ...args], { encoding: 'utf8' }).trim();

test('retained policy is immutable and bound to one operation manifest', async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'mofacts-release-policy-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const operation = { manifestSha256: 'f'.repeat(64), manifest: { baseRevision: git(['rev-parse', 'HEAD^']),
    deploymentRevision: git(['rev-parse', 'HEAD']), updates: [], evidenceDirectory: directory } };
  const retained = await retainPolicySnapshot(operation, repository);
  assert.deepEqual((await readPolicySnapshot(operation)).snapshot, retained.snapshot);
  await assert.rejects(retainPolicySnapshot({ ...operation, manifestSha256: 'e'.repeat(64) }, repository), /differs/);
  await assert.rejects(readPolicySnapshot({ ...operation, manifestSha256: 'e'.repeat(64) }), /another operation/);
});
