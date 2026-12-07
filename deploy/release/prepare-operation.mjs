import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseManifest, sha256 } from './manifest.mjs';
import { readCiFile } from '../../mofacts/scripts/security-audit/qualification/collectCiEvidence.mjs';
import { retainPolicySnapshot } from './policy-store.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const DRAFT_KEYS = ['runId', 'target', 'operation', 'baseRevision', 'application', 'recordPath', 'evidenceDirectory',
  'serviceManifest', 'securitySummary', 'ssh', 'staging2Ssh', 'staging2RunId', 'updates', 'changedServices', 'requiredBytes'];

export async function prepareOperationValue(draft, revision, readBytes = file => readCiFile(file, 16 * 1024 ** 2)) {
  if (!draft || Object.keys(draft).sort().join() !== [...DRAFT_KEYS].sort().join() || !/^[a-f0-9]{40}$/.test(revision || '')) throw Error('Invalid operation draft');
  if (!Array.isArray(draft.updates)) throw Error('Explicit update inventory required');
  const updates = await Promise.all(draft.updates.map(async row => {
    const keys = Object.keys(row || {}).sort().join();
    if (!row || ![['destination', 'mode', 'source'].sort().join(), ['destination', 'mode', 'newFile', 'source'].sort().join()].includes(keys)
      || (Object.hasOwn(row, 'newFile') && row.newFile !== true)) throw Error('Invalid draft update');
    return { ...row, sha256: sha256(await readBytes(row.source)) };
  }));
  const value = { schema: 'MoFaCTSReleaseOperationV1', ...draft, deploymentRevision: revision, scannerRevision: revision,
    application: { ...draft.application }, updates };
  if (value.operation !== 'services' && value.application.revision !== revision) throw Error('Application/settings release must use the frozen candidate revision');
  parseManifest(value);
  return value;
}

async function main() {
  const [draftFile, outputFile, ...extra] = process.argv.slice(2);
  if (!draftFile || !outputFile || extra.length || !path.isAbsolute(draftFile) || !path.isAbsolute(outputFile)) throw Error('Supply absolute private draft and output paths');
  const git = args => execFileSync('git', ['-C', ROOT, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  if (git(['status', '--porcelain', '--untracked-files=all'])) throw Error('Freeze a clean candidate before generating the operation');
  const revision = git(['rev-parse', 'HEAD']);
  const draft = JSON.parse(await fs.readFile(draftFile, 'utf8'));
  const value = await prepareOperationValue(draft, revision);
  await fs.mkdir(value.evidenceDirectory, { recursive: true, mode: 0o700 });
  const bytes = Buffer.from(JSON.stringify(value, null, 2) + '\n');
  await fs.writeFile(outputFile, bytes, { flag: 'wx', mode: 0o600 });
  await retainPolicySnapshot({ manifest: parseManifest(value), manifestSha256: sha256(bytes) }, ROOT);
  process.stdout.write(JSON.stringify({ state: 'release-operation-prepared', target: value.target, operation: value.operation,
    runId: value.runId, deploymentRevision: value.deploymentRevision, updates: value.updates.length }) + '\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try { await main(); } catch (error) { process.stderr.write(error.message + '\n'); process.exitCode = 1; }
}
