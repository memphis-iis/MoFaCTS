import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { timing, elapsed } from '../timing.mjs';
import { appendStep, sha256 } from '../manifest.mjs';

test('timer remains unstarted during setup, includes waiting and requires actual production acceptance', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'mofacts-timing-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const files = [];
  for (const target of ['staging2', 'production']) {
    const file = path.join(root, target + '.json');
    await fs.writeFile(file, JSON.stringify({ target, runId: 'synthetic-' + target, evidenceDirectory: root,
      application: { revision: 'a'.repeat(40) } }));
    files.push(file);
  }
  const begin = Date.now() - 600000;
  let time = new Date(begin).toISOString(); const clock = () => time;
  assert.equal((await timing('prepare', root, files, clock)).state, 'prepared');
  assert.equal((await timing('status', root)).elapsedMs, 0);
  await timing('start', root, [], clock);
  await assert.rejects(timing('start', root, [], clock), /already started/);
  time = new Date(begin + 300000).toISOString();
  assert.equal((await timing('checkpoint', root, ['security-audit', 'blocked'], clock)).elapsedMs, 300000);
  await assert.rejects(timing('finish', root, [], clock));
  const acceptance = Buffer.from(JSON.stringify({ state: 'operator-acceptance-verified', target: 'production', applicationRevision: 'a'.repeat(40) }));
  await fs.writeFile(path.join(root, 'production-acceptance.json'), acceptance);
  await appendStep(root, sha256(await fs.readFile(files[1])), 'accepted', { acceptanceSha256: sha256(acceptance) });
  time = new Date(Date.now() + 1000).toISOString();
  assert.equal((await timing('finish', root, [], clock)).state, 'completed');
  await assert.rejects(timing('checkpoint', root, ['production', 'completed'], clock));
  await fs.appendFile(files[0], ' ');
  await assert.rejects(timing('status', root), /operation changed/);
  assert.throws(() => elapsed({ startedAt: '2026-12-05T12:00:00Z' }, Date.parse('2026-12-05T11:00:00Z')), /backwards/);
});
