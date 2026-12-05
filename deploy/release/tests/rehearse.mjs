import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';

// Trusted local Docker coordinator, like the existing integration worker. The
// fixture receives only newly owned synthetic volumes, public source and Docker
// control. No host application volume or private deployment input is mounted.
const root = fileURLToPath(new URL('../../../', import.meta.url));
const [toolImage, appImage, mongoImage, redisImage, output] = process.argv.slice(2);
if (!output || !path.isAbsolute(output) || [appImage, mongoImage, redisImage].some(value => !/@sha256:[a-f0-9]{64}$/.test(value))) throw Error('Supply existing tool/app/Mongo/Redis images and a new absolute evidence directory');
const docker = args => execFileSync('docker', args, { encoding: 'utf8', timeout: 600000, maxBuffer: 8 * 1024 ** 2, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }).trim();
for (const image of [toolImage, appImage, mongoImage, redisImage]) docker(['image', 'inspect', '--format', '{{.Id}}', image]);
const project = 'mofacts-release-rehearsal-' + randomBytes(6).toString('hex');
const label = 'org.mofacts.release-rehearsal';
const baseline = docker(['ps', '-q']).split(/\r?\n/).filter(Boolean).map(id => ({ id,
  state: docker(['inspect', '--format', '{{.Id}} {{.State.StartedAt}} {{.State.Running}}', id]) }));
await fs.mkdir(output, { mode: 0o700 });
const volumes = [];
let controller;
let result;
let operationError;
let cleanupError;
try {
  for (const suffix of ['control', 'data', 'redis-data']) {
    const name = project + '_' + suffix;
    docker(['volume', 'create', '--label', label + '=' + project, name]);
    volumes.push({ name, mount: docker(['volume', 'inspect', '--format', '{{.Mountpoint}}', name]) });
  }
  const directory = volumes[0].mount;
  const args = ['run', '--name', project + '-controller', '--label', label + '=' + project,
    '--network', 'none', '--memory', '1g', '--cpus', '1', '--pull', 'never',
    '-e', 'PYTHONDONTWRITEBYTECODE=1', '-e', 'REHEARSAL_ROOT=' + directory, '-e', 'REHEARSAL_PROJECT=' + project,
    '-e', 'REHEARSAL_APP_IMAGE=' + appImage, '-e', 'REHEARSAL_MONGO_IMAGE=' + mongoImage, '-e', 'REHEARSAL_REDIS_IMAGE=' + redisImage,
    '--mount', 'type=bind,src=' + root + ',dst=/source,readonly',
    '--mount', 'type=bind,src=/var/run/docker.sock,dst=/var/run/docker.sock'];
  for (const volume of volumes) {
    if (volume.mount !== '/var/lib/docker/volumes/' + volume.name + '/_data') throw Error('Unexpected synthetic-volume path');
    args.push('--mount', 'type=volume,src=' + volume.name + ',dst=' + volume.mount);
  }
  args.push('--entrypoint', 'python3', toolImage, '/source/deploy/release/tests/rehearsal.py');
  controller = project + '-controller';
  let failure = false;
  try { docker(args); } catch { failure = true; }
  try {
    docker(['cp', controller + ':' + directory + '/result.json', path.join(output, 'result.json')]);
    result = JSON.parse(await fs.readFile(path.join(output, 'result.json'), 'utf8'));
  } catch {
    await fs.writeFile(path.join(output, 'fixture-startup.log'), docker(['logs', controller]), { mode: 0o600, flag: 'wx' });
    throw Error('Synthetic fixture failed before a result; inspect its private startup log');
  }
  if (failure || result.state !== 'synthetic-release-rehearsal-passed') throw Error('Synthetic rehearsal failed: ' + (result.reason ?? 'scenario incomplete'));
} catch (error) { operationError = error; }
try {
  const containers = docker(['ps', '-aq', '--filter', 'label=com.docker.compose.project=' + project]).split(/\r?\n/).filter(Boolean);
  for (const id of containers) {
    if (docker(['inspect', '--format', '{{index .Config.Labels "com.docker.compose.project"}}', id]) !== project) throw Error('Synthetic container ownership changed');
    docker(['rm', '-f', '-v', id]);
  }
  if (controller) {
    if (docker(['inspect', '--format', '{{index .Config.Labels "' + label + '"}}', controller]) !== project) throw Error('Controller ownership changed');
    docker(['rm', '-f', '-v', controller]);
  }
  const networks = docker(['network', 'ls', '-q', '--filter', 'label=com.docker.compose.project=' + project]).split(/\r?\n/).filter(Boolean);
  for (const network of networks) docker(['network', 'rm', network]);
  for (const volume of volumes) {
    if (docker(['volume', 'inspect', '--format', '{{index .Labels "' + label + '"}}', volume.name]) !== project) throw Error('Synthetic volume ownership changed');
    docker(['volume', 'rm', volume.name]);
  }
  for (const previous of baseline) {
    if (docker(['inspect', '--format', '{{.Id}} {{.State.StartedAt}} {{.State.Running}}', previous.id]) !== previous.state) throw Error('Pre-existing container changed during rehearsal');
  }
  await fs.writeFile(path.join(output, 'cleanup.json'), JSON.stringify({ state: 'owned-fixture-removed', preservedContainers: baseline.length }) + '\n', { flag: 'wx', mode: 0o600 });
} catch (error) { cleanupError = error; }
if (operationError || cleanupError) throw new AggregateError([operationError, cleanupError].filter(Boolean), 'Release rehearsal or cleanup failed; inspect retained results');
console.log(JSON.stringify(result));
