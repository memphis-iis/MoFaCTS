import fs from 'node:fs/promises';
import path from 'node:path';
import { readOperation } from '../release/manifest.mjs';
import { deploymentContext, createHostAcceptanceEvidence } from './acceptance-evidence.mjs';

const [operationFile, ...extra] = process.argv.slice(2);
if (!operationFile || extra.length) throw Error('Supply exactly one production operation JSON');
const operation = await readOperation(operationFile);
const root = operation.manifest.evidenceDirectory;
const deployment = JSON.parse(await fs.readFile(path.join(root, 'deployment-result.json'), 'utf8'));
const context = deploymentContext(operation.manifest, deployment);
const controlsBytes = await fs.readFile(path.join(root, 'host-controls.json'));
const acquisitionBytes = await fs.readFile(path.join(root, 'host-acquisition-before-receipt.json'));
const previousRecordBytes = await fs.readFile(path.join(root, 'previous-release-record.json'));
const evidence = await createHostAcceptanceEvidence({ controlsBytes, acquisitionBytes, previousRecordBytes }, context);
await fs.writeFile(path.join(root, 'host-acceptance-observation.json'), JSON.stringify(evidence, null, 2) + '\n',
  { flag: 'wx', mode: 0o600 });
process.stdout.write(JSON.stringify({ state: 'production-host-evidence-bound', controls: evidence.controls.length,
  observedAt: evidence.observedAt }) + '\n');
