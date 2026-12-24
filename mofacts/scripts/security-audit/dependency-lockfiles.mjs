import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Jobs are the existing operator/hosted security jobs. Only deployed components
// belong in the application and sidecar controls of the production audit.
export const dependencyLockfiles = Object.freeze([
  { name: 'application', job: 'application', directory: 'mofacts' },
  { name: 'docker-npm', job: 'application', directory: 'deploy/docker/runtime-npm', nested: true },
  { name: 'sidecar-mongo', job: 'sidecar-mongo', directory: 'mofacts-mcp-sidecar/services/mongo-mcp' },
  { name: 'recovery-aws', job: 'source-contracts', directory: 'deploy/security-audit/recovery-transfer/aws' },
].map(Object.freeze));

export function isDependencyLockfile(name) {
  return dependencyLockfiles.some(row => row.name === name);
}

export function dependencyAuditArgs(lockfile, runtime) {
  return ['audit', '--json', '--package-lock-only', '--ignore-scripts', '--audit-level=info',
    runtime ? '--omit=dev' : '--include=dev', ...(lockfile.nested ? ['--install-strategy=nested'] : [])];
}

// Check the Git inventory, including new non-ignored files in a working tree.
// Never execute commands from discovered paths. A different package manager
// needs an explicit audit owner before its first lockfile can be accepted.
export function assertLockfileCoverage(root, { staged = false } = {}) {
  const names = ['package-lock.json', 'npm-shrinkwrap.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lock', 'bun.lockb'];
  const extra = staged ? [] : ['--others', '--exclude-standard'];
  const inventory = execFileSync('git', ['ls-files', '-z', '--cached', ...extra, '--',
    ...names.map(name => `:(glob)**/${name}`)], { cwd: root, encoding: 'utf8', maxBuffer: 1024 * 1024 });
  const found = new Set(inventory.split('\0').filter(Boolean));
  const expected = new Set(dependencyLockfiles.map(row => `${row.directory}/package-lock.json`));
  if (expected.size !== dependencyLockfiles.length || new Set(dependencyLockfiles.map(row => row.name)).size !== expected.size) {
    throw new Error('Each dependency lockfile needs one unique audit owner');
  }
  const uncovered = [...found].filter(file => !expected.has(file));
  if (uncovered.length) throw new Error(`Uncovered dependency lockfiles ${JSON.stringify(uncovered)}`);
  for (const file of expected) {
    if (!found.has(file)) throw new Error(`Missing audited lockfile ${file}`);
    if (staged) continue;
    const target = path.join(root, file);
    for (const input of [target, path.join(path.dirname(target), 'package.json')]) {
      if (!fs.lstatSync(input).isFile() || fs.realpathSync(input) !== input) {
        throw new Error(`Expected regular local package files for ${file}`);
      }
    }
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const staged = process.argv[2] === '--staged';
  if (process.argv.length !== (staged ? 3 : 2)) throw new Error('Expected optional --staged');
  try {
    assertLockfileCoverage(fs.realpathSync(process.cwd()), { staged });
    if (!staged) for (const row of dependencyLockfiles) console.log(`${row.name}  ${row.directory}/package-lock.json`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
