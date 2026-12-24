import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dependencyAuditArgs, dependencyLockfiles } from '../../mofacts/scripts/security-audit/dependency-lockfiles.mjs';

const relativeSelf = 'deploy/security-audit/run-security-checks.mjs';
const self = fileURLToPath(import.meta.url);
const repository = path.resolve(path.dirname(self), '../..');
const image = 'ghcr.io/gitleaks/gitleaks:v8.30.1';
const inventory = 'mofacts/scripts/security-audit/dependency-lockfiles.mjs';

// Operator and manual hosted runs use the same commands. Never install or
// execute the optional recovery tool just to audit its locked graph.
function runDependencyChecks(job, source, evidence, execute) {
  const locks = dependencyLockfiles.filter(row => row.job === job);
  if (!locks.length) throw new Error('Unknown dependency audit job');
  const check = (spec, allowed = [0]) => {
    try { return allowed.includes(execute(spec)); } catch { return false; }
  };
  const checks = [];
  if (job === 'source-contracts') {
    checks.push(check({ name: 'lockfile-inventory', executable: process.execPath, args: [inventory], cwd: source }));
  }
  for (const lock of locks) {
    const cwd = path.join(source, lock.directory);
    const reports = ['all', 'runtime'].map(scope => {
      const name = `${lock.name}-${scope}`;
      const output = path.join(evidence, `${name}.json`);
      const ok = check({ name, executable: 'npm', args: dependencyAuditArgs(lock, scope === 'runtime'), cwd, output }, [0, 1]);
      return { output, ok };
    });
    checks.push(reports.every(report => report.ok) && check({ name: `${lock.name}-policy`, executable: process.execPath,
      args: [path.join(source, 'mofacts/scripts/security-audit/check-ci-dependencies.mjs'), lock.name,
        ...reports.map(report => report.output)], cwd }));
  }
  return checks.every(Boolean);
}

// Each job owns its failure. Audit exit 1 is advisory data; other exits are
// execution errors. The existing policy checker decides whether advisories block.
export function runSecurityLanes(source, evidence, execute) {
  const app = path.join(source, 'mofacts');
  const results = [];
  function lane(name, body) {
    let status = 'PASS';
    try { body?.(); } catch { status = 'FAIL'; }
    if (name !== 'gitleaks' && !runDependencyChecks(name, source, evidence, execute)) status = 'FAIL';
    results.push({ name, status });
  }
  function command(name, executable, args, cwd, allowed = [0], output) {
    const code = execute({ name, executable, args, cwd, output });
    if (!allowed.includes(code)) throw new Error('Security command failed');
  }
  lane('gitleaks', () => command('gitleaks', 'docker', [
    'run', '--rm', '--pull=never', '--network=none', '--memory=1g', '--cpus=1',
    '-v', `${source}:/repo:ro`, image, 'git', '--redact', '--config', '/repo/.gitleaks.toml', '/repo',
  ], source));
  lane('source-contracts', () => {
    command('source-install', 'npm', ['ci', '--ignore-scripts'], app);
    command('source-tools-assets', 'npm', ['run', 'prepare:sparc-tools-assets'], app);
    command('source-lint', 'npm', ['run', 'lint'], app);
    command('source-typecheck', 'npm', ['run', 'typecheck'], app);
    command('release-lint', process.execPath, ['mofacts/node_modules/eslint/bin/eslint.js', 'deploy/release/**/*.mjs', 'deploy/security-audit/run-security-checks.mjs'], source);
    command('release-recovery-tests', 'python3', ['-B', '-m', 'unittest', 'discover', '-s', 'deploy/release/tests', '-p', '*_test.py'], source);
    command('source-surfaces', process.execPath, ['scripts/security-audit/checkRegistrationBypasses.mjs'], app);
    // V2 imports the complete original suite. Running both entry points repeats
    // every original test and makes their host fixtures compete for worker CPU.
    command('source-tests', process.execPath, ['--test', '--test-reporter=tap',
      'scripts/security-audit/source-security-v2.test.mjs'], app, [0], path.join(evidence, 'source-tests.tap'));
  });
  lane('application');
  lane('sidecar-mongo');
  return results;
}

function small(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', timeout: 120000, maxBuffer: 1024 * 1024 });
  if (result.status !== 0 || result.error) throw new Error(`Required ${command} preflight failed`);
  return result.stdout.trim();
}

export function runCommittedSecurityChecks(commit, output) {
  if (process.platform !== 'linux' || !/^[a-f0-9]{40}$/.test(commit ?? '')
      || !output || !path.isAbsolute(output)) throw new Error('Requires Linux, exact commit and new absolute evidence directory');
  const evidence = path.resolve(output);
  if (evidence === repository || evidence.startsWith(`${repository}${path.sep}`)) {
    throw new Error('Evidence must be outside the operator checkout');
  }
  if (small('git', ['rev-parse', `${commit}^{commit}`], repository) !== commit) throw new Error('Unknown source commit');
  const pins = JSON.parse(small('git', ['show', `${commit}:mofacts/package.json`], repository)).engines;
  if (process.versions.node !== pins.node || small('npm', ['--version'], repository) !== pins.npm) {
    throw new Error('Use the repository-pinned Node and npm runtime');
  }
  for (const file of [relativeSelf, inventory]) {
    const committed = spawnSync('git', ['show', `${commit}:${file}`], { cwd: repository, maxBuffer: 1024 * 1024 });
    if (committed.status !== 0 || !fs.readFileSync(path.join(repository, file)).equals(committed.stdout)) {
      throw new Error('Runner and lockfile inventory must match the selected committed source');
    }
  }
  const previousMask = process.umask(0o077);
  let scratch;
  try {
    fs.mkdirSync(evidence, { recursive: false, mode: 0o700 });
    scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'mofacts-security-'));
    // The private parent protects the checkout. Git and test fixtures require
    // ordinary Linux file modes, as in the supported Meteor worker. Explicit
    // 0700/0600 evidence modes remain private independently of this child mask.
    process.umask(0o022);
    const source = path.join(scratch, 'source');
    small('git', ['clone', '--quiet', '--no-hardlinks', '--no-checkout', repository, source], scratch);
    small('git', ['checkout', '--quiet', '--detach', commit], source);
    const startedAt = new Date().toISOString();
    const commands = [];
    const results = runSecurityLanes(source, evidence, (spec) => {
      const log = path.join(evidence, `${spec.name}.log`);
      const stdout = fs.openSync(spec.output ?? log, 'wx', 0o600);
      const stderr = spec.output ? fs.openSync(log, 'wx', 0o600) : stdout;
      const policy = spec.name.endsWith('-policy');
      let result;
      try {
        result = spawnSync(spec.executable, spec.args, {
          cwd: spec.cwd, stdio: ['ignore', policy ? 'pipe' : stdout, stderr],
          timeout: 20 * 60 * 1000, maxBuffer: 8 * 1024 * 1024,
        });
        // Only the checker's sanitized report is public. Raw npm JSON and
        // stderr stay in the private evidence directory.
        if (policy && result.stdout) {
          fs.writeFileSync(stdout, result.stdout);
          process.stdout.write(result.stdout);
        }
      } finally {
        fs.closeSync(stdout);
        if (stderr !== stdout) fs.closeSync(stderr);
      }
      const exitCode = result.error ? null : result.status;
      commands.push({ name: spec.name, exitCode, executionError: Boolean(result.error || result.signal) });
      return exitCode;
    });
    const artifacts = fs.readdirSync(evidence).sort().map(name => ({
      name, sha256: createHash('sha256').update(fs.readFileSync(path.join(evidence, name))).digest('hex'),
    }));
    const summary = {
      kind: 'operator-security-checks-v1', commit, node: process.versions.node, npm: pins.npm,
      executor: 'operator-linux', gitleaksImage: image, startedAt, finishedAt: new Date().toISOString(),
      results, commands, artifacts, status: results.every(row => row.status === 'PASS') ? 'PASS' : 'FAIL',
      qualification: 'unqualified',
    };
    fs.writeFileSync(path.join(evidence, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
    return summary;
  } finally {
    // Only the freshly created, owned scratch directory is removed.
    if (scratch) fs.rmSync(scratch, { recursive: true, force: false });
    process.umask(previousMask);
  }
}

// Hosted jobs print only the reviewed policy output. They cannot produce an
// operator summary or qualify a release.
function auditHostedJob(job) {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'mofacts-lock-audit-'));
  try {
    return runDependencyChecks(job, repository, scratch, spec => {
      const result = spawnSync(spec.executable, spec.args, { cwd: spec.cwd, maxBuffer: 8 * 1024 * 1024,
        timeout: 15 * 60 * 1000, stdio: ['ignore', spec.output ? 'pipe' : 'inherit', spec.output ? 'ignore' : 'inherit'] });
      if (result.error || result.signal || (spec.output && ![0, 1].includes(result.status))) {
        console.error(`Unable to complete ${spec.name}`);
        return null;
      }
      if (spec.output) fs.writeFileSync(spec.output, result.stdout, { flag: 'wx', mode: 0o600 });
      return result.status;
    });
  } finally { fs.rmSync(scratch, { recursive: true }); }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  try {
    if (process.argv.length !== 4) throw new Error('Expected exact commit and new absolute evidence directory');
    if (process.argv[2] === '--audit-job') {
      process.exitCode = auditHostedJob(process.argv[3]) ? 0 : 1;
    } else {
      const result = runCommittedSecurityChecks(process.argv[2], process.argv[3]);
      for (const row of result.results) console.log(`${row.name}: ${row.status}`);
      process.exitCode = result.status === 'PASS' ? 0 : 1;
    }
  } catch (error) {
    console.error(`Security execution stopped: ${error.message}`);
    process.exitCode = 1;
  }
}
