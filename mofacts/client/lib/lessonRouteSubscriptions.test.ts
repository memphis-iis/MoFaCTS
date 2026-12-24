import { expect } from 'chai';
import { createLessonRouteSubscriptions } from './lessonRouteSubscriptions';

function fixture() {
  const calls: Array<{ stops: number; onReady(): void; onStop(error?: unknown): void }> = [];
  let failures = 0;
  const subscriptions = createLessonRouteSubscriptions((request, callbacks) => {
    const call = { ...callbacks, stops: 0 };
    calls.push(call);
    if (request[0] === 'fails-immediately') call.onStop(new Error('failed'));
    if (request[0] === 'ready-immediately') call.onReady();
    return { stop() { call.stops++; call.onStop(); } };
  });
  return { calls, failures: () => failures, stop: subscriptions.stop, start: (...names: string[]) =>
    subscriptions.start(names.map(name => [name]), () => { failures++; }) };
}

describe('lesson route subscription lifetime', function() {
  it('waits for every handle and disposes them on exit without reporting a failure', async function() {
    const f = fixture();
    const route = f.start('ready-immediately', 'media');
    f.calls[0]!.onReady();
    expect(await Promise.race([route.ready, Promise.resolve('pending')])).to.equal('pending');
    f.calls[1]!.onReady();
    expect(await route.ready).to.equal(true);
    expect(route.current()).to.equal(true);
    f.stop();
    f.stop();
    expect(f.calls.map(call => call.stops)).to.deep.equal([1, 1]);
    expect(f.failures()).to.equal(0);
  });

  it('settles a cancelled wait and ignores late callbacks after a condition switch', async function() {
    const f = fixture();
    const root = f.start('root');
    const condition = f.start('condition');
    expect(await root.ready).to.equal(false);
    f.calls[0]!.onReady();
    f.calls[0]!.onStop(new Error('old'));
    f.calls[1]!.onReady();
    expect(await condition.ready).to.equal(true);
    expect(f.failures()).to.equal(0);
    f.calls[1]!.onStop(new Error('revoked'));
    expect(f.failures()).to.equal(1);
    expect(condition.current()).to.equal(false);
  });

  it('settles startup on synchronous and asynchronous publication failures', async function() {
    for (const name of ['fails-immediately', 'later']) {
      const f = fixture();
      const route = f.start('lesson', name);
      if (name === 'later') f.calls[1]!.onStop(new Error('denied'));
      expect(await route.ready).to.equal(false);
      expect(f.failures()).to.equal(1);
      expect(f.calls.map(call => call.stops)).to.deep.equal([1, 1]);
    }
  });
});
