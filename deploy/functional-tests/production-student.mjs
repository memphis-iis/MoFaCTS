import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checkProductionStudent, validateStudentBinding } from './production-browser-checks.mjs';
import { checkProductionSparcFeatures } from './production-sparc-features.mjs';
import { parseManifest, sha256 } from '../release/manifest.mjs';
import { readPolicySnapshot } from '../release/policy-store.mjs';
import { observeProductionSparcPseudonym } from './production-export-scope.mjs';
const require = createRequire(new URL('../../mofacts/package.json', import.meta.url));
const { chromium } = require('playwright');
const repository = fileURLToPath(new URL('../../', import.meta.url));
const [mode, directory] = process.argv.slice(2);
let browser, phase = 'private-input';
try {
  if (!['run', 'preflight', 'features'].includes(mode) || !path.isAbsolute(directory || '')) throw Error('Invalid invocation');
  const chunks = []; let length = 0;
  for await (const chunk of process.stdin) {
    length += chunk.length; if (length > 16384) throw Error('Input exceeds bound'); chunks.push(chunk);
  }
  const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  chunks.forEach(chunk => chunk.fill(0));
  const read = async name => JSON.parse(await fs.readFile(path.join(directory, name), 'utf8'));
  const binding = await read('student-account.json'), fixtures = await read('fixtures.json');
  if (!path.isAbsolute(input.operationPath || '')) throw Error('Exact operation path required');
  const operationBytes = await fs.readFile(input.operationPath);
  const operation = { manifest: parseManifest(JSON.parse(operationBytes.toString('utf8'))), manifestSha256: sha256(operationBytes) };
  if (operation.manifest.target !== 'production' || !/^[a-f0-9]{40}$/.test(operation.manifest.application?.revision || '')) throw Error('Exact production revision required');
  const pinned = JSON.parse(await fs.readFile(path.join(repository, 'mofacts/package.json'), 'utf8')).engines.node;
  if (process.versions.node !== pinned) throw Error('Repository-pinned Node required');
  const policy = (await readPolicySnapshot(operation)).snapshot.policy;
  validateStudentBinding(binding, fixtures, input, policy.acceptanceChecks);
  const runDirectory = path.join(directory, 'runs', new Date().toISOString().replace(/[:.]/g, '-') + '-' + mode);
  await fs.mkdir(runDirectory, { recursive: true });
  phase = 'browser-start'; browser = await chromium.launch({ headless: true, timeout: 15000 });
  phase = 'learner-checks';
  const result = mode === 'features'
    ? await checkProductionSparcFeatures({ browser, binding, fixtures, input, directory: runDirectory,
      revision: operation.manifest.application.revision })
    : await checkProductionStudent({ browser, binding, fixtures, input, directory: runDirectory,
      revision: operation.manifest.application.revision, repository, requiredChecks: policy.acceptanceChecks,
      resolveSparcPseudonym: userId => observeProductionSparcPseudonym(operation.manifest, userId), preflight: mode === 'preflight' });
  input.password = '';
  await fs.writeFile(path.join(directory, 'latest-' + mode + '.json'), JSON.stringify({ runDirectory, result }) + '\n');
  console.log(JSON.stringify(result));
} catch (error) {
  console.error(`Production student operation failed at ${error.phase || phase}; private failure evidence is retained when available.`);
  process.exitCode = 1;
} finally { await browser?.close(); }
