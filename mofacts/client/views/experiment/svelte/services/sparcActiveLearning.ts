import { registerActiveLearningFlush } from './contentRuntimeMachineRuntime';
import { Meteor } from 'meteor/meteor';
import { insertPreparedHistory } from '../../../../lib/historyWire';
import { applyCourseAssignmentLaunchContext } from '../../../../lib/courseAssignmentLaunchContext';
import { createSparcActiveLearningClock } from './sparcActiveLearningClock';

let activeClock: ReturnType<typeof createSparcActiveLearningClock> | null = null;

export function mountSparcActiveLearning(params: {
  core: Parameters<typeof createSparcActiveLearningClock>[0]['core']; pageKey: string;
  onError: (failed: boolean) => void;
}) {
  if (activeClock) throw new Error('Another SPARC surface owns active learning time');
  const launch = applyCourseAssignmentLaunchContext({ ...params.core }) as Record<string, unknown>;
  const clock = createSparcActiveLearningClock({ ...params,
    now: () => Date.now(), id: () => crypto.randomUUID(), storage: localStorage, checkpointStorage: sessionStorage,
    prepare: record => ({ ...record, ...(launch.courseAssignment ? { courseAssignment: launch.courseAssignment } : {}) }),
    write: async record => {
      if (Meteor.userId() !== params.core.userId) throw new Error('SPARC timing requires the original authenticated learner');
      await insertPreparedHistory(record);
    },
  });
  activeClock = clock;
  let destroyed = false;
  const unregister = registerActiveLearningFlush(async () => {
    stopped = true;
    try { await clock.stop(); if (destroyed) unregister(); } catch (error) { params.onError(true); throw error; }
  });
  let readable = false;
  let stopped = false;
  let failed = false;
  let ticks = 0;
  const report = (value: boolean) => { failed = value; params.onError(value); };
  const sync = () => {
    try { clock.setActive(!stopped && readable && document.visibilityState === 'visible' && document.hasFocus()); }
    catch { report(true); }
  };
  const flush = async () => { try { await clock.flush(); report(false); } catch { report(true); } };
  const pageHide = () => { stopped = true; sync(); try { clock.seal(); } catch { report(true); } };
  const pageShow = () => { stopped = false; sync(); };
  const timer = window.setInterval(() => {
    sync();
    if (++ticks % 15 === 0 && !failed) void flush();
  }, 1000);
  window.addEventListener('focus', sync);
  window.addEventListener('blur', sync);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', pageHide);
  window.addEventListener('pageshow', pageShow);
  void clock.drain().catch(() => report(true));
  return {
    setReadable(value: boolean) { readable = value; sync(); },
    retry: flush,
    destroy() {
      destroyed = true;
      stopped = true; sync();
      window.clearInterval(timer);
      window.removeEventListener('focus', sync); window.removeEventListener('blur', sync);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('pagehide', pageHide); window.removeEventListener('pageshow', pageShow);
      if (activeClock === clock) activeClock = null;
      void clock.stop().then(unregister, () => report(true));
    },
  };
}
