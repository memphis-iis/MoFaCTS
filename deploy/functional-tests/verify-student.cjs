// Setup probe only: normal password login and own-quota read on regular staging.
// JSON credentials enter on stdin; never print passwords, digests or login tokens.
const WebSocket = require('../../mofacts/node_modules/ws');
const crypto = require('node:crypto');
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => { input += chunk; });
process.stdin.on('end', () => {
  let config;
  try {
    config = JSON.parse(input);
    if (typeof config.username !== 'string' || !config.username
      || typeof config.password !== 'string' || !config.password
      || typeof config.expectedUserId !== 'string' || !config.expectedUserId) throw Error();
  } catch {
    process.stderr.write('Expected username, password and expectedUserId on stdin\n');
    process.exitCode = 1;
    return;
  }
  input = '';
  const ws = new WebSocket('wss://staging.optimallearning.org/sockjs/000/'
    + crypto.randomBytes(12).toString('hex') + '/websocket', { origin: 'https://staging.optimallearning.org' });
  let nextId = 0, started = false;
  const requests = new Map();
  const timeout = setTimeout(() => {
    process.stderr.write('Staging login probe timed out\n'); process.exitCode = 1; ws.terminate();
  }, 30000);
  const send = object => ws.send(JSON.stringify([JSON.stringify(object)]));
  const method = (name, params) => new Promise((resolve, reject) => {
    const id = String(++nextId);
    requests.set(id, { resolve, reject }); send({ msg: 'method', method: name, params, id });
  });
  ws.on('error', () => { clearTimeout(timeout); process.stderr.write('Staging transport failed\n'); process.exitCode = 1; });
  ws.on('message', async data => {
    try {
      const frame = data.toString();
      if (frame === 'o') { send({ msg: 'connect', version: '1', support: ['1'] }); return; }
      if (!frame.startsWith('a')) return;
      for (const raw of JSON.parse(frame.slice(1))) {
        const event = JSON.parse(raw);
        if (event.msg === 'ping') send({ msg: 'pong', id: event.id });
        if (event.msg === 'result') {
          const request = requests.get(event.id); requests.delete(event.id);
          if (request) event.error ? request.reject(event.error) : request.resolve(event.result);
        }
        if (event.msg !== 'connected' || started) continue;
        started = true;
        const login = await method('login', [{ user: { email: config.username }, password: {
          digest: crypto.createHash('sha256').update(config.password).digest('hex'), algorithm: 'sha-256',
        } }]);
        config.password = '';
        if (login.id !== config.expectedUserId) {
          await method('logout', []);
          throw Error('Unexpected account identity');
        }
        const quota = await method('getUploadQuotaStatus', []);
        await method('logout', []);
        if (quota.unlimited !== false) throw Error('Expected ordinary student allowance');
        process.stdout.write(JSON.stringify({ authenticated: true, identityMatched: true,
          ordinaryAccount: true, dailyLimit: quota.dailyLimit, used: quota.used,
          remaining: quota.remaining, maxFileSize: quota.maxFileSize, resetsAt: quota.resetsAt }) + '\n');
        clearTimeout(timeout); ws.close();
      }
    } catch {
      config.password = '';
      process.stderr.write('Staging login/identity/quota probe failed\n');
      clearTimeout(timeout); ws.close(); process.exitCode = 1;
    }
  });
});
