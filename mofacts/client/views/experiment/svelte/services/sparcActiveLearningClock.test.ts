import type { SparcCanonicalHistoryExtension } from '../../../../../../learning-components/units/sparcsession/sparcSessionContracts';
import { strict as assert } from 'assert';
import { createSparcActiveLearningClock } from './sparcActiveLearningClock';
import { assertCanonicalHistoryEnvelope, type CanonicalHistoryRecord } from '../../../../../../learning-components/runtime/historyEnvelope';

function storage() {
  const values = new Map<string, string>();
  return { get length() { return values.size; }, key: (i: number) => [...values.keys()][i] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); } };
}
describe('SPARC active learning clock', () => {
  it('counts visible readable intervals, excludes waits and background time, and seals exactly once', async () => {
    let now = 1000, sequence = 0;
    const rows: CanonicalHistoryRecord[] = [];
    const clock = createSparcActiveLearningClock({
      core: { userId: 'synthetic', TDFId: 'tdf', sessionID: 'run', levelUnit: 1 }, pageKey: 'page',
      now: () => now, id: () => String(++sequence), storage: storage(), checkpointStorage: storage(),
      prepare: r => r, write: async r => { assertCanonicalHistoryEnvelope(r); rows.push(r); },
    });
    now += 5000; clock.setActive(true); // Initial provider-only wait.
    now += 2000; clock.setActive(false); // Lost focus.
    now += 7000; clock.setActive(true);
    now += 3000; await clock.flush();
    now += 4000; await clock.stop();
    now += 9000; await clock.stop();
    assert.equal(rows.reduce((sum, r) => sum + (r.sparc as SparcCanonicalHistoryExtension).activeLearning!.durationMs, 0), 9000);
    assert.equal(rows.length, 2);
    assert.ok(rows.every(r => r.input === '' && (r.sparc as SparcCanonicalHistoryExtension).stateTransition!.event.type === 'focus-changed'));
  });

  it('recovers unacknowledged and open checkpoints without adding time away or changing retry identity', async () => {
    let now = 1000, sequence = 0;
    const durable = storage(), tab = storage();
    const accepted = new Map<string, CanonicalHistoryRecord>();
    let loseAcknowledgement = true;
    const deps = {
      core: { userId: 'synthetic', TDFId: 'tdf', sessionID: 'run', levelUnit: 1 }, pageKey: 'page',
      now: () => now, id: () => String(++sequence), storage: durable, checkpointStorage: tab,
      prepare: (r: CanonicalHistoryRecord) => r,
      write: async (r: CanonicalHistoryRecord) => {
        const key = (r.sparc as SparcCanonicalHistoryExtension).stateTransition!.transitionId;
        if (accepted.has(key)) assert.deepEqual(r, accepted.get(key));
        accepted.set(key, r);
        if (loseAcknowledgement) throw new Error('Lost acknowledgement');
      },
    };
    const first = createSparcActiveLearningClock(deps);
    first.setActive(true); now += 2000;
    await assert.rejects(first.flush(), /Lost acknowledgement/);
    now += 1000; first.checkpoint(); // Last observable second before reload.
    now += 60000; loseAcknowledgement = false;
    const resumed = createSparcActiveLearningClock(deps);
    await resumed.drain();
    assert.equal([...accepted.values()].reduce((sum, r) => sum + (r.sparc as SparcCanonicalHistoryExtension).activeLearning!.durationMs, 0), 3000);
    assert.equal(durable.length, 0);
    await resumed.stop();
  });

  it('does not reclaim another tab’s open interval', async () => {
    let sequence = 0;
    const durable = storage(); const rows: CanonicalHistoryRecord[] = [];
    const deps = { core: { userId: 'u', TDFId: 'tdf', sessionID: 'run', levelUnit: 0 }, pageKey: 'page',
      now: () => 1000, id: () => String(++sequence), storage: durable, prepare: (r: CanonicalHistoryRecord) => r,
      write: async (r: CanonicalHistoryRecord) => { rows.push(r); } };
    createSparcActiveLearningClock({ ...deps, checkpointStorage: storage() }).setActive(true);
    const other = createSparcActiveLearningClock({ ...deps, checkpointStorage: storage() });
    await other.drain();
    assert.equal(rows.length, 0);
  });
});
