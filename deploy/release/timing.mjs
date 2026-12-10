import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { json, sha256, readSteps } from './manifest.mjs';

const stages = new Set(['preflight', 'source-verification', 'meteor', 'image', 'staging2', 'security-audit', 'production', 'acceptance']);

async function references(record) {
  const manifests = [];
  for (const item of [...(record.superseded ?? []).flatMap(entry => entry.operations), ...record.operations]) {
    const bytes = await fs.readFile(item.file);
    if (sha256(bytes) !== item.sha256) throw Error('Timed operation changed; preserve frozen files and supersede explicitly');
    manifests.push(JSON.parse(bytes));
  }
  return manifests.slice(-2);
}

async function operationReferences(inputs) {
  if (inputs.length !== 2) throw Error('Supply staging2 and production operation manifests');
  const operations = [];
  for (const input of inputs) {
    const absolute = path.resolve(input), bytes = await fs.readFile(absolute), manifest = JSON.parse(bytes);
    operations.push({ file: absolute, sha256: sha256(bytes), target: manifest.target, runId: manifest.runId });
  }
  if (operations.map(row => row.target).join() !== 'staging2,production') throw Error('Expected staging2 then production');
  return operations;
}

export function elapsed(record, now = Date.now()) {
  if (!record.startedAt) return { state: 'prepared', elapsedMs: 0, startedAt: null };
  const end = record.completedAt ? Date.parse(record.completedAt) : now;
  const duration = end - Date.parse(record.startedAt);
  if (!Number.isFinite(duration) || duration < 0) throw Error('Timing clock moved backwards or record is invalid');
  return { state: record.completedAt ? 'completed' : 'running', elapsedMs: duration,
    startedAt: record.startedAt, completedAt: record.completedAt ?? null };
}

// Timing is descriptive only. It cannot qualify a release or create acceptance.
// No pause/reset operation: waiting, failures and retries remain in total time.
export async function timing(action, directory, args = [], now = () => new Date().toISOString()) {
  const file = path.join(path.resolve(directory), 'release-timing.json');
  if (action === 'prepare') {
    const operations = await operationReferences(args);
    const record = { schema: 'MoFaCTSReleaseTimingV1', operations, preparedAt: now(), startedAt: null, completedAt: null, checkpoints: [] };
    await fs.mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
    await fs.writeFile(file, JSON.stringify(record, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    return elapsed(record);
  }
  const record = await json(file);
  if (record.schema !== 'MoFaCTSReleaseTimingV1') throw Error('Unknown timing record');
  const manifests = await references(record);
  if (action === 'status') return { ...elapsed(record), checkpoints: record.checkpoints, superseded: record.superseded ?? [] };
  if (action === 'start') {
    if (record.startedAt || args.length) throw Error('Timer already started or unexpected arguments');
    record.startedAt = now();
  } else if (action === 'supersede') {
    if (!record.startedAt || record.completedAt || args.length !== 3 || !args[2].trim() || args[2].length > 500) {
      throw Error('Supersede requires a running timer, new staging2/production manifests and a nonsecret reason');
    }
    const operations = await operationReferences(args.slice(0, 2));
    const previous = [...(record.superseded ?? []).flatMap(entry => entry.operations), ...record.operations];
    const reusedStaging2 = operations[0].file === record.operations[0].file
      && operations[0].sha256 === record.operations[0].sha256
      && operations[0].runId === record.operations[0].runId;
    if (operations.some((item, index) => !(index === 0 && reusedStaging2)
        && previous.some(old => old.file === item.file || old.sha256 === item.sha256 || old.runId === item.runId))) {
      throw Error('Replacement operations must have new immutable files and run identities; unchanged staging2 may be retained');
    }
    const observedAt = now();
    const elapsedMs = elapsed(record, Date.parse(observedAt)).elapsedMs;
    record.superseded ??= [];
    record.superseded.push({ operations: record.operations, reason: args[2].trim(), observedAt, elapsedMs });
    record.operations = operations;
  } else if (action === 'checkpoint') {
    if (!record.startedAt || record.completedAt || args.length !== 2 || !stages.has(args[0])
      || !['completed', 'reused', 'not-required', 'blocked', 'failed'].includes(args[1])) throw Error('Invalid timing checkpoint');
    const observedAt = now();
    record.checkpoints.push({ stage: args[0], outcome: args[1], observedAt, elapsedMs: elapsed(record, Date.parse(observedAt)).elapsedMs });
  } else if (action === 'finish') {
    if (!record.startedAt || record.completedAt || args.length) throw Error('Timer is not running');
    const production = manifests[1], steps = await readSteps(production.evidenceDirectory, record.operations[1].sha256);
    const accepted = steps.at(-1);
    const bytes = await fs.readFile(path.join(production.evidenceDirectory, 'production-acceptance.json'));
    const acceptance = JSON.parse(bytes);
    if (accepted?.step !== 'accepted' || accepted.acceptanceSha256 !== sha256(bytes)
      || acceptance.state !== 'operator-acceptance-verified' || acceptance.target !== 'production'
      || acceptance.applicationRevision !== production.application.revision
      || Date.parse(accepted.observedAt) < Date.parse(record.startedAt)) throw Error('This timed run has no matching production acceptance');
    record.completedAt = now();
  } else throw Error('Use prepare, start, supersede, status, checkpoint or finish');
  const result = elapsed(record, Date.parse(now()));
  const temporary = file + '.next';
  await fs.writeFile(temporary, JSON.stringify(record, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  await fs.rename(temporary, file);
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const [action, directory, ...args] = process.argv.slice(2);
    if (!directory) throw Error('A private timing directory is required');
    if (action === 'watch') {
      if (args.length) throw Error('Watch takes only the timing directory');
      // A bounded live display; observation never starts or changes the timer.
      for (let index = 0; index < 60; index += 1) {
        const status = await timing('status', directory);
        process.stdout.write(JSON.stringify(status) + '\n');
        if (status.state !== 'running') break;
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    } else process.stdout.write(JSON.stringify(await timing(action, directory, args)) + '\n');
  } catch (error) { process.stderr.write(error.message + '\n'); process.exitCode = 1; }
}
