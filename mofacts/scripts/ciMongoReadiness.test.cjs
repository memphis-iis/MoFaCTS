const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const {
  MAX_ATTEMPTS,
  assertCiMongoKernel,
  waitForCiMongo,
  reportCiContainerDiagnostics,
} = require('./ciMongoReadiness.cjs');

const container = 'mofacts-ci-mongodb';
const result = (exitCode = 0, stdout = '', stderr = '') => ({ exitCode, stdout, stderr });

test('CI MongoDB accepts compatible host kernels and rejects the allocator incompatibility range', () => {
  for (const release of ['5.15.0-azure', '5.15.153.1-microsoft-standard-WSL2', '6.6.87.2-microsoft-standard-WSL2', '7.0.14.1-microsoft-standard-WSL2', '6.8.0-1064-azure', '6.18.99', '7.0.14', '7.1.0-azure', '8.0.0']) {
    assert.doesNotThrow(() => assertCiMongoKernel(release));
  }
  for (const release of ['6.19.0', '6.19.0.1-microsoft-standard-WSL2', '7.0.13.9-microsoft-standard-WSL2', '6.19.8', '6.20.0', '7.0.0-1017-azure', '7.0.13']) {
    assert.throws(() => assertCiMongoKernel(release), /cannot run on Linux/);
  }
  for (const release of ['', 'unknown', '7.0', '5.15.153.x-microsoft-standard-WSL2', '5.15.153.1.2-microsoft-standard-WSL2']) {
    assert.throws(() => assertCiMongoKernel(release), /recognizable Linux kernel/);
  }
});

test('CI Mongo readiness requires a native reply after connection refusal or empty zero-exit output', async () => {
  let probes = 0;
  let sleeps = 0;
  await waitForCiMongo(container, 'ping', undefined, {
    runDocker: async (args) => {
      if (args[0] === 'inspect') return result(0, 'running\n');
      probes += 1;
      if (probes === 1) return result(1);
      if (probes === 2) return result(0);
      let stdout = '';
      vm.runInNewContext(args.at(-1), { db: { adminCommand: () => ({ ok: 1 }) }, print: (value) => { stdout = value; } });
      return result(0, stdout);
    },
    sleep: async () => { sleeps += 1; },
  });
  assert.equal(probes, 3);
  assert.equal(sleeps, 2);
});

test('CI Mongo readiness stops immediately after a container exit without further exec or sleep', async () => {
  const calls = [];
  await assert.rejects(waitForCiMongo(container, 'ping', undefined, {
    runDocker: async (args) => {
      calls.push(args);
      if (args[0] === 'inspect') return result(0, calls.length === 1 ? 'running' : 'exited');
      return result(1);
    },
    sleep: async () => {},
  }), /stopped before ping readiness/);
  assert.deepEqual(calls.map((args) => args[0]), ['inspect', 'exec', 'inspect']);
});

test('CI Mongo readiness fails on a missing container or a Docker probe execution error', async () => {
  await assert.rejects(waitForCiMongo(container, 'ping', undefined, {
    runDocker: async () => result(1),
  }), /state inspection failed/);
  await assert.rejects(waitForCiMongo(container, 'ping', undefined, {
    runDocker: async (args) => args[0] === 'inspect' ? result(0, 'running') : result(-1),
  }), /probe could not complete/);
});

test('CI Mongo readiness retains bounded attempts and never treats timeout as success', async () => {
  let probes = 0;
  let sleeps = 0;
  await assert.rejects(waitForCiMongo(container, 'primary', 'mofacts-ci-rs', {
    runDocker: async (args) => {
      if (args[0] === 'inspect') return result(0, 'running');
      probes += 1;
      return result(1);
    },
    sleep: async () => { sleeps += 1; },
  }), /did not reach primary readiness/);
  assert.equal(probes, MAX_ATTEMPTS);
  assert.equal(sleeps, MAX_ATTEMPTS - 1);
});

test('primary readiness requires a successful hello, the configured set, and a writable primary', async () => {
  for (const hello of [
    { ok: 1, setName: 'mofacts-ci-rs', isWritablePrimary: true },
    { ok: 0, setName: 'mofacts-ci-rs', isWritablePrimary: true },
    { ok: 1, setName: 'other-rs', isWritablePrimary: true },
    { ok: 1, setName: 'mofacts-ci-rs', isWritablePrimary: false },
    { ok: 1, isWritablePrimary: true },
  ]) {
    const expected = hello.ok === 1 && hello.setName === 'mofacts-ci-rs' && hello.isWritablePrimary === true;
    const operation = waitForCiMongo(container, 'primary', 'mofacts-ci-rs', {
      runDocker: async (args) => {
        if (args[0] === 'inspect') return result(0, 'running');
        let stdout = '';
        vm.runInNewContext(args.at(-1), { db: { hello: () => hello }, print: (value) => { stdout = value; } });
        return result(0, stdout);
      },
      sleep: async () => {},
    });
    if (expected) await operation;
    else await assert.rejects(operation, /did not reach primary readiness/);
  }
});

test('invalid topology inputs and non-CI container names fail before Docker access', async () => {
  const dependencies = { runDocker: async () => { throw new Error('Docker must not be accessed'); } };
  await assert.rejects(waitForCiMongo('production-mongodb', 'ping', undefined, dependencies), /Only explicitly named/);
  await assert.rejects(waitForCiMongo(container, 'primary', undefined, dependencies), /explicitly configured/);
  await assert.rejects(waitForCiMongo(container, 'primary', 'bad"set', dependencies), /explicitly configured/);
  await assert.rejects(waitForCiMongo(container, 'unknown', undefined, dependencies), /Primary readiness requires/);
  await assert.rejects(reportCiContainerDiagnostics('production-mongodb', dependencies), /Only explicitly named/);
});

test('CI failure diagnostics record bounded logs, exit/OOM status, and image identity without container environments', async () => {
  const calls = [];
  const messages = [];
  await reportCiContainerDiagnostics(container, {
    runDocker: async (args) => {
      calls.push(args);
      return args[0] === 'inspect'
        ? result(0, 'status=exited exitCode=137 oomKilled=true image=mongo:8.0 imageId=sha256:synthetic')
        : result(0, 'synthetic startup log', 'synthetic fatal log');
    },
    log: (message) => messages.push(message),
  });
  assert.deepEqual(calls.map((args) => args[0]), ['inspect', 'logs']);
  assert.match(calls[0][2], /State\.ExitCode/);
  assert.match(calls[0][2], /State\.OOMKilled/);
  assert.match(calls[0][2], /Config\.Image/);
  assert.doesNotMatch(calls[0][2], /Config\.Env|Mounts/);
  assert.deepEqual(calls[1], ['logs', '--tail', '120', '--timestamps', container]);
  assert.match(messages.join('\n'), /exitCode=137.*oomKilled=true/);
  assert.match(messages.join('\n'), /synthetic startup log/);
  assert.match(messages.join('\n'), /synthetic fatal log/);
});

test('missing CI containers report unavailable evidence without exposing Docker stderr', async () => {
  const messages = [];
  await reportCiContainerDiagnostics(container, {
    runDocker: async () => result(1, '', 'synthetic private daemon context'),
    log: (message) => messages.push(message),
  });
  assert.match(messages.join('\n'), /state is unavailable/);
  assert.match(messages.join('\n'), /logs are unavailable/);
  assert.doesNotMatch(messages.join('\n'), /private daemon/);
});
