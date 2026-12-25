import { spawn } from 'node:child_process';

// Runs inside the observed production app. Only the label for the browser's
// authenticated test student leaves the container. The settings stay mounted.
const readLabel = String.raw`
  import { createHmac } from 'node:crypto';
  import { readFileSync } from 'node:fs';
  const { userId } = JSON.parse(readFileSync(0, 'utf8'));
  if (typeof userId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(userId)) process.exit(1);
  const { encryptionKey } = JSON.parse(readFileSync(process.env.METEOR_SETTINGS_FILE, 'utf8'));
  if (typeof encryptionKey !== 'string' || !encryptionKey) process.exit(1);
  const key = createHmac('sha256', encryptionKey).update('MoFaCTS participant history v1').digest();
  const label = createHmac('sha256', key).update(JSON.stringify(['sparc', userId])).digest('hex').slice(0, 55);
  key.fill(0);
  process.stdout.write(label + '\n');
`;

export async function observeProductionSparcPseudonym(manifest, userId) {
  const image = manifest.application.image;
  if (manifest.target !== 'production' || !/^[a-z0-9][a-z0-9.:/_-]*@sha256:[a-f0-9]{64}$/.test(image)
    || typeof userId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(userId)) {
    throw Error('Production test student and immutable application image required');
  }
  const source = Buffer.from(readLabel).toString('base64');
  const command = [
    'set -eu',
    "container=$(sudo -n docker inspect --format '{{.Id}}' mofacts)",
    `test "$(sudo -n docker inspect --format '{{.Config.Image}}|{{.State.Health.Status}}' "$container")" = '${image}|healthy'`,
    `exec sudo -n docker exec -i "$container" node --input-type=module --eval "$(printf %s '${source}' | base64 -d)"`,
  ].join('; ');
  const { ssh } = manifest;
  const args = ['-F', 'none', '-o', 'BatchMode=yes', '-o', 'IdentitiesOnly=yes', '-o', 'ConnectTimeout=10',
    '-o', 'StrictHostKeyChecking=yes', '-o', `UserKnownHostsFile=${ssh.knownHosts}`, '-i', ssh.key];
  if (ssh.hostKeyAlias) args.push('-o', `HostKeyAlias=${ssh.hostKeyAlias}`);
  args.push(ssh.host, command);
  return new Promise((resolve, reject) => {
    const child = spawn('ssh', args, { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true });
    const timer = setTimeout(() => child.kill(), 20000);
    let label = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', chunk => {
      label += chunk;
      if (label.length > 56) child.kill();
    });
    child.stdin.on('error', () => {});
    child.on('error', () => { clearTimeout(timer); reject(Error('Production SPARC export scope unavailable')); });
    child.on('close', code => {
      clearTimeout(timer);
      if (code === 0 && /^[a-f0-9]{55}\n$/.test(label)) resolve(label.slice(0, 55));
      else reject(Error('Production SPARC export scope unavailable'));
    });
    child.stdin.end(JSON.stringify({ userId }));
  });
}
