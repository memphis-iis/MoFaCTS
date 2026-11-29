import type { CanonicalHistoryRecord } from '../../../../../../learning-components/runtime/historyEnvelope';
import { createSparcStateTransitionHistoryRecord } from '../../../../../../learning-components/units/sparcsession/sparcStateTransitionHistory';
import type { SparcPracticeHistoryCore } from '../../../../../../learning-components/units/sparcsession/sparcPracticeHistoryBridge';

/** The clock journals at one-second resolution. Sealed intervals are immutable
 * until acknowledged; the existing SPARC transition identity makes retries safe.
 * The journal contains scope/timing only, never learner answers or provider data.
 */
export function createSparcActiveLearningClock(deps: {
  core: SparcPracticeHistoryCore; pageKey: string;
  now: () => number; id: () => string;
  storage: Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'>;
  checkpointStorage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  prepare: (record: CanonicalHistoryRecord) => CanonicalHistoryRecord;
  write: (record: CanonicalHistoryRecord) => Promise<void>;
}) {
  const prefix = `mofacts:sparc-active-learning:1:${deps.core.userId}:`;
  const checkpointKey = `${prefix}open`;
  let active = false;
  let last = deps.now();
  let intervalStart = last;
  let durationMs = 0;
  let key: string | null = null;
  let initialized = false;
  let pendingWrite: Promise<void> | null = null;
  const sealed = new Set<string>();
  // An open checkpoint belongs to this tab. Only immutable sealed intervals go
  // into shared storage, so another tab cannot prematurely accept a live clock.
  const recovered = deps.checkpointStorage.getItem(checkpointKey);
  if (recovered !== null) {
    const record = JSON.parse(recovered) as CanonicalHistoryRecord;
    const eventId = (record.sparc as { stateTransition?: { event?: { eventId?: string } } })?.stateTransition?.event?.eventId;
    if (!eventId || record.userId !== deps.core.userId) throw new Error('Invalid SPARC timing checkpoint');
    deps.storage.setItem(prefix + eventId, recovered);
    deps.checkpointStorage.removeItem(checkpointKey);
  }
  for (let i = 0; i < deps.storage.length; i++) {
    const candidate = deps.storage.key(i);
    if (candidate?.startsWith(prefix)) sealed.add(candidate);
  }

  function checkpoint() {
    const now = deps.now();
    if (!key && !active && initialized) { last = now; return; }
    if (!key) { key = prefix + deps.id(); intervalStart = last; durationMs = 0; }
    initialized = true;
    if (active) durationMs += Math.max(0, now - last);
    last = now;
    // Record even zero: starting a visible lesson establishes timing coverage.
    const eventId = key.slice(prefix.length);
    const record = createSparcStateTransitionHistoryRecord({ core: deps.core,
      transition: { transitionId: `${eventId}:active-learning`,
        event: { eventId, type: 'focus-changed', source: { pageKey: deps.pageKey, nodeId: 'root' }, time: now }, writes: [] },
      activeLearning: { startedAt: intervalStart, endedAt: now, durationMs },
    });
    deps.checkpointStorage.setItem(checkpointKey, JSON.stringify(deps.prepare(record)));
  }

  function setActive(next: boolean) { checkpoint(); active = next; }
  function seal() {
    checkpoint();
    if (!key) return;
    deps.storage.setItem(key!, deps.checkpointStorage.getItem(checkpointKey)!);
    sealed.add(key!);
    deps.checkpointStorage.removeItem(checkpointKey);
    key = null; durationMs = 0;
  }
  async function drain(): Promise<void> {
    if (pendingWrite) { await pendingWrite; return drain(); }
    const work = async () => {
      for (const entry of [...sealed]) {
        const raw = deps.storage.getItem(entry);
        if (raw === null) { sealed.delete(entry); continue; }
        const record = JSON.parse(raw) as CanonicalHistoryRecord;
        if (record.userId !== deps.core.userId || !(record.sparc as { activeLearning?: unknown })?.activeLearning) {
          throw new Error('Invalid SPARC timing journal identity');
        }
        await deps.write(record);
        deps.storage.removeItem(entry);
        sealed.delete(entry);
      }
    };
    pendingWrite = work();
    try { await pendingWrite; } finally { pendingWrite = null; }
  }
  checkpoint();
  return { checkpoint, setActive, seal, drain,
    async flush() { seal(); await drain(); },
    async stop() { setActive(false); seal(); await drain(); },
  };
}
