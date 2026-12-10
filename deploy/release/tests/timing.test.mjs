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

test('candidate repair preserves total elapsed time, old manifests and failed checkpoints', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'mofacts-timing-repair-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const sets = [];
  for (const candidate of ['original', 'corrected']) {
    await fs.mkdir(path.join(root, candidate));
    const files = [];
    for (const target of ['staging2', 'production']) {
      const file = path.join(root, `${candidate}-${target}.json`);
      await fs.writeFile(file, JSON.stringify({ target, runId: `${candidate}-${target}`, evidenceDirectory: path.join(root, candidate),
        application: { revision: candidate === 'original' ? 'a'.repeat(40) : 'b'.repeat(40) } }));
      files.push(file);
    }
    sets.push(files);
  }
  let time = new Date(Date.now() - 600000).toISOString(); const start = time, clock = () => time;
  await timing('prepare', root, sets[0], clock);
  await assert.rejects(timing('supersede', root, [...sets[1], 'export correction'], clock), /running timer/);
  await timing('start', root, [], clock);
  await timing('checkpoint', root, ['acceptance', 'failed'], clock);
  time = new Date(Date.parse(start) + 300000).toISOString();
  await assert.rejects(timing('supersede', root, [...sets[0], 'export correction'], clock), /new immutable/);
  const replaced = await timing('supersede', root, [...sets[1], 'export correction'], clock);
  assert.equal(replaced.startedAt, start);
  assert.equal(replaced.elapsedMs, 300000);
  const status = await timing('status', root);
  assert.equal(status.checkpoints[0].outcome, 'failed');
  assert.equal(status.superseded[0].operations[0].file, sets[0][0]);
  const originalAcceptance = Buffer.from(JSON.stringify({ state: 'operator-acceptance-verified', target: 'production', applicationRevision: 'a'.repeat(40) }));
  await fs.writeFile(path.join(root, 'original', 'production-acceptance.json'), originalAcceptance);
  await appendStep(path.join(root, 'original'), sha256(await fs.readFile(sets[0][1])), 'accepted', { acceptanceSha256: sha256(originalAcceptance) });
  await assert.rejects(timing('finish', root, [], clock));
  // The obsolete acceptance cannot qualify the replacement operation.
  const correctedAcceptance = Buffer.from(JSON.stringify({ state: 'operator-acceptance-verified', target: 'production', applicationRevision: 'b'.repeat(40) }));
  await fs.writeFile(path.join(root, 'corrected', 'production-acceptance.json'), correctedAcceptance);
  await appendStep(path.join(root, 'corrected'), sha256(await fs.readFile(sets[1][1])), 'accepted', { acceptanceSha256: sha256(correctedAcceptance) });
  time = new Date(Date.parse(start) + 700000).toISOString();
  const completed = await timing('finish', root, [], clock);
  assert.equal(completed.elapsedMs, 700000);
  assert.equal(completed.startedAt, start);
  await assert.rejects(timing('supersede', root, [...sets[0], 'another repair'], clock), /running timer/);
  await fs.appendFile(sets[0][0], ' ');
  await assert.rejects(timing('status', root), /operation changed/);
});

test('late production correction retains the accepted staging2 operation and original clock', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'mofacts-timing-production-correction-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const staging2 = path.join(root, 'staging2.json');
  const original = path.join(root, 'production-original.json');
  const corrected = path.join(root, 'production-corrected.json');
  const productionEvidence = path.join(root, 'production-evidence');
  await fs.mkdir(productionEvidence);
  await fs.writeFile(staging2, JSON.stringify({ target: 'staging2', runId: 'same-staging2' }));
  await fs.writeFile(original, JSON.stringify({ target: 'production', runId: 'original-production' }));
  await fs.writeFile(corrected, JSON.stringify({ target: 'production', runId: 'corrected-production',
    evidenceDirectory: productionEvidence, application: { revision: 'c'.repeat(40) } }));
  const startedAt = new Date(Date.now() - 600000).toISOString();
  let time = startedAt; const clock = () => time;
  await timing('prepare', root, [staging2, original], clock);
  await timing('start', root, [], clock);
  const acceptance = Buffer.from(JSON.stringify({ state: 'operator-acceptance-verified', target: 'production',
    applicationRevision: 'c'.repeat(40) }));
  await fs.writeFile(path.join(productionEvidence, 'production-acceptance.json'), acceptance);
  await appendStep(productionEvidence, sha256(await fs.readFile(corrected)), 'accepted', { acceptanceSha256: sha256(acceptance) });
  time = new Date(Date.now() + 10000).toISOString();
  await timing('supersede', root, [staging2, corrected, 'corrected production manifest'], clock);
  assert.equal((await timing('status', root)).startedAt, startedAt);
  time = new Date(Date.parse(time) + 1000).toISOString();
  assert.equal((await timing('finish', root, [], clock)).state, 'completed');
});
