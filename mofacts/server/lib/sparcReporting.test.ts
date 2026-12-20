import { strict as assert } from 'assert';
import { computeCacheStats, applyDashboardHistoryRecordToStats } from '../methods/dashboardCacheMethods';
import { buildDashboardStatsProjection } from '../methods/dashboardCacheShared';
import { buildLearnerAnalyticsAggregates } from '../../client/views/home/learningAnalytics/learnerAnalyticsAggregation';
import { writeHistoryExport, HISTORY_EXPORT_SOURCE_PROJECTION } from './historyExport';
import { isPracticeResponseHistoryRecord } from '../../common/practiceHistory';

describe('SPARC reporting reconciliation', () => {
  const time = Date.parse('2026-11-29T12:00:00Z');
  const report = { targets: [{ kind: 'expectation', id: 'kc-a', before: .2, after: .7, change: .5 }], practicedTargetIds: ['kc-a'] };
  function row(id: string, extra: Record<string, unknown> = {}) {
    return { _id: id, TDFId: 'lesson', levelUnit: 0, levelUnitType: 'sparc', time,
      outcome: 'unknown', sparc: { reportingVersion: 1, pageKey: 'page', ...extra } };
  }
  const rows = ['one', 'two'].flatMap((id, index) => [
    row(`${id}:submission`, { stateTransition: { transitionId: `${id}:submission`,
      event: { eventId: id, type: 'response-submitted', payload: { choiceId: 'option', correct: index === 1 } } } }),
    row(`${id}:assessment`, { assessment: report, stateTransition: { transitionId: `${id}:assessment`, event: { eventId: id, type: 'response-submitted' } } }),
    row(`${id}:feedback`, { stateTransition: { transitionId: `${id}:feedback`, event: { eventId: id, type: 'response-submitted' } } }),
    row(`${id}:time`, { activeLearning: { startedAt: time - (index + 1) * 6000, endedAt: time, durationMs: (index + 1) * 6000 } }),
  ]);

  it('reconciles repeated KC practice, explicit binary answers, and elapsed time across both dashboards and downloads', async () => {
    const stats = computeCacheStats(rows, 'Lesson', () => { throw new Error('SPARC must not use response latency as active time'); });
    const incremental = rows.reduce((state, record) => applyDashboardHistoryRecordToStats(state, record, 'Lesson', () => 0), computeCacheStats([], 'Lesson', () => 0));
    assert.deepEqual(incremental, stats);
    const analytics = buildLearnerAnalyticsAggregates({ rows, nowMs: time, timeZone: 'UTC' }).periods.all;
    assert.equal(stats.totalTrials, 2); assert.equal(analytics.attempts, 2);
    assert.equal(stats.itemsPracticedCount, 1); assert.equal(analytics.uniqueItems, 1);
    assert.equal(stats.totalTimeMinutes, .3); assert.equal(analytics.activeMinutes, .3);
    assert.equal(stats.overallAccuracy, 50); assert.deepEqual(analytics.accuracy, { correct: 1, total: 2 });
    const chunks: string[] = [];
    await writeHistoryExport(rows, chunk => { chunks.push(chunk); }, error => { throw error; }, undefined,
      async submissions => new Map(submissions.map(row => [row, { assessment: report }])));
    const [header, ...lines] = chunks.join('').trimEnd().split('\n');
    const fields = header!.split('\t');
    const total = (name: string) => lines.reduce((sum, line) => sum + Number(line.split('\t')[fields.indexOf(name)] || 0), 0);
    assert.equal(total('CF (SPARC Attempt)'), stats.totalTrials);
    assert.equal(lines.length, 2);
    assert.equal(total('CF (SPARC Active Learning Ms)'), 0); // Page time cannot be attributed to individual answers.
    assert.equal(HISTORY_EXPORT_SOURCE_PROJECTION['sparc.assessment'], 1);
    assert.ok(lines.every(line => line.includes('kc-a')));
  });

  it('retains historical bundled answers while showing missing timing and item evidence as unrecorded', () => {
    const historical = row('old', { reportingVersion: undefined, stateTransition: { transitionId: 'old:dialogue-turn', event: { eventId: 'old', type: 'response-submitted' } } });
    const stats = computeCacheStats([historical], 'Lesson', () => 999999);
    assert.equal(stats.totalTrials, 1); assert.equal(stats.timeRecorded, false); assert.equal(stats.itemsRecorded, false);
    const projected = buildDashboardStatsProjection(stats, null).progress;
    assert.equal(projected.timeRecorded, false); assert.equal(projected.itemsPracticed, null);
    const analytics = buildLearnerAnalyticsAggregates({ rows: [historical], nowMs: time, timeZone: 'UTC' }).periods.all;
    assert.equal(analytics.timeRecorded, false); assert.equal(analytics.itemsRecorded, false); assert.equal(analytics.accuracy, undefined);
    assert.equal(isPracticeResponseHistoryRecord(row('old-assessment', { reportingVersion: undefined,
      stateTransition: { transitionId: 'a:assessment', event: { eventId: 'a', type: 'response-submitted' }, writes: [{ value: { node: { speaker: 'learner' } } }] } })), true);
  });

  it('counts a submitted answer even when assessment never succeeds and never infers accuracy from coverage', () => {
    const submission = row('failed', { stateTransition: { transitionId: 'f:submission', event: { eventId: 'f', type: 'response-submitted' } } });
    const stats = computeCacheStats([submission, row('assessment', { assessment: report })], 'Lesson', () => 0);
    assert.equal(stats.totalTrials, 1); assert.equal(stats.accuracyApplies, false); assert.equal(stats.overallAccuracy, null);
  });
});
