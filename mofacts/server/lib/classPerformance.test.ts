import { expect } from 'chai';
import { operationalHistorySelector } from '../../common/historyEnvelope';
import { computePracticeTimeMs } from '../../lib/practiceTime';
import { computeCacheStats } from '../methods/dashboardCacheMethods';
import type { DashboardHistoryRecord } from '../methods/dashboardCacheMethods.contracts';
import { DASHBOARD_LEVEL_UNIT_TYPES } from '../methods/dashboardCacheShared';
import { getClassPerformanceByTdfWorkflow, type ClassPerformanceHistoryReader } from './classPerformance';

function report(history: DashboardHistoryRecord[], cutoff: number | null, exceptions: unknown[] = []) {
  const reader: ClassPerformanceHistoryReader = {
    async *find(selector, options) {
      expect(selector).to.deep.equal({
        userId: { $in: ['student'] }, TDFId: { $in: ['root', 'condition'] },
        levelUnitType: { $in: DASHBOARD_LEVEL_UNIT_TYPES }, ...operationalHistorySelector(),
      });
      expect(options.projection).to.include({
        userId: 1, recordedServerTime: 1, 'sparc.worksheet.kind': 1,
        'sparc.stateTransition.event.payload.correct': 1, 'sparc.activeLearning.durationMs': 1,
      });
      expect(options.projection).not.to.have.any.keys('input', 'responseValue', 'sparc');
      for (const row of history) yield { userId: 'student', ...row };
    },
  };
  return getClassPerformanceByTdfWorkflow('course', ['root', 'condition'], cutoff, {
    serverConsole: () => undefined,
    Sections: { find: () => ({ fetchAsync: async () => [{ _id: 'a' }, { _id: 'b' }] }) },
    SectionUserMap: { find: () => ({ fetchAsync: async () => [{ userId: 'student' }, { userId: 'student' }] }) },
    findUsersByIds: async () => [{ _id: 'student', username: 'Ada', dueDateExceptions: exceptions as any }],
    Histories: { rawCollection: () => reader },
  }, { assignmentId: 'target' });
}

describe('class performance', function() {
  it('uses the exact assignment exception and ignores old formats and other assignments', async function() {
    const date = new Date('2026-09-10T12:00:00Z');
    const unrelated = [
      { tdfId: 'lesson', classId: 'course', date },
      { TDFId: 'lesson', courseId: 'course', date },
      { assignmentId: 'other', courseId: 'course', TDFId: 'lesson', date },
      { assignmentId: 'target', courseId: 'other', TDFId: 'lesson', date },
    ];
    const history = [1, 2, date.getTime() - 1, date.getTime()].map(recordedServerTime =>
      ({ levelUnitType: 'model', outcome: 'correct', recordedServerTime }));
    for (const includeCurrent of [false, true]) {
      const exceptions = includeCurrent ? [...unrelated, {
        assignmentId: 'target', courseId: 'course', TDFId: 'root', date, createdAt: date, updatedAt: date,
      }] : unrelated;
      const [before, after] = await report(history, 2, exceptions);
      expect([before[0]!.count, after[0]!.count]).to.deep.equal(includeCurrent ? [3, 1] : [1, 3]);
      for (const row of [...before, ...after]) expect(row.exception).to.equal(includeCurrent ? date.toISOString() : false);
    }
  });

  it('counts all study time but scores only binary outcomes across the root and conditions', async function() {
    const history = Array.from({ length: 20 }, (_, i) => ({
      TDFId: i < 10 ? 'root' : 'condition', levelUnitType: i < 10 ? 'schedule' : 'model',
      outcome: i < 10 ? 'study' : i < 18 ? 'correct' : 'incorrect', recordedServerTime: i + 1,
      CFEndLatency: 2500, CFFeedbackLatency: 500,
    }));
    const [all, late] = await report(history, null);
    expect(all).to.have.length(1);
    expect(all[0]).to.include({ userId: 'student', username: 'Ada', count: 20, numCorrect: 8, numIncorrect: 2,
      percentCorrect: '80.00%', totalTime: 60000, totalTimeMins: '1.000' });
    expect(late).to.deep.equal([]);
    const [before, after] = await report(history, 11);
    expect(before[0]).to.include({ count: 10, numIncorrect: 0, percentCorrect: 'N/A', totalTime: 30000 });
    expect(after[0]).to.include({ count: 10, numIncorrect: 2, percentCorrect: '80.00%', totalTime: 30000 });
  });

  it('matches Practice Dashboard counts, scored outcomes and time for mixed activity', async function() {
    const event = { eventId: 'e', type: 'response-submitted', payload: { choiceId: 'choice', correct: true } };
    const rows = [
      { levelUnitType: 'video', outcome: 'unknown', CFEndLatency: 90000 },
      { levelUnitType: 'video', outcome: 'timeout', CFEndLatency: 5000 },
      { levelUnitType: 'autotutor', outcome: 'incorrect', CFEndLatency: 2000 },
      { levelUnitType: 'sparc', sparc: { worksheet: { kind: 'review' } } },
      { levelUnitType: 'model', outcome: 'incorrect', sparc: { worksheet: { kind: 'answer' } }, CFEndLatency: 3000 },
      { levelUnitType: 'sparc', CFEndLatency: 90000, sparc: { reportingVersion: 1,
        stateTransition: { transitionId: 'e:submission', event } } },
      { levelUnitType: 'sparc', sparc: { reportingVersion: 1, stateTransition: { transitionId: 'e:dialogue-turn', event } } },
      { levelUnitType: 'sparc', sparc: { reportingVersion: 1, assessment: { practicedTargetIds: ['item'] } } },
      { levelUnitType: 'sparc', sparc: { reportingVersion: 1, activeLearning: { durationMs: 20000 } } },
    ];
    const dashboard = computeCacheStats(rows, 'Root', computePracticeTimeMs);
    const [all] = await report(rows, null);
    expect(all[0]).to.include({ count: 4, numCorrect: 1, numIncorrect: 1, percentCorrect: '50.00%', totalTime: 30000 });
    expect(all[0]).to.include({ count: dashboard.totalTrials, numCorrect: dashboard.correctTrials,
      numIncorrect: dashboard.incorrectTrials, totalTime: dashboard.totalTimeMs });
  });

  it('keeps recorded active time without answers and distinguishes unrecorded time from zero', async function() {
    expect(await report([{ levelUnitType: 'sparc', sparc: { worksheet: { kind: 'start' } } }], null)).to.deep.equal([[], []]);
    const [before, after] = await report([
      { levelUnitType: 'sparc', recordedServerTime: 1, sparc: { reportingVersion: 1, activeLearning: { durationMs: 6000 } } },
      { levelUnitType: 'sparc', recordedServerTime: 2, sparc: { stateTransition: {
        transitionId: 'old:dialogue-turn', event: { eventId: 'old', type: 'response-submitted' },
      } } },
    ], 2);
    expect(before[0]).to.include({ count: 0, totalTimeMins: '0.100', percentCorrect: 'N/A' });
    expect(after[0]).to.include({ count: 1, totalTime: null, totalTimeMins: '-', percentCorrect: 'N/A' });
  });
});
