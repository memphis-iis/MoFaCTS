import { expect } from 'chai';
import { buildLearnerAnalyticsAggregates } from './learnerAnalyticsAggregation';

describe('learnerAnalyticsAggregation', function() {
  it('counts submitted answers instead of instructions, video actions, or SPARC cycle records', function() {
    const time = Date.parse('2026-11-29T12:00:00Z');
    const event = { eventId: 'turn', type: 'response-submitted' };
    const rows = [
      { levelUnitType: 'Instruction', outcome: 'unknown' },
      { levelUnitType: 'video', outcome: 'unknown' },
      { levelUnitType: 'video', outcome: 'incorrect' },
      { levelUnitType: 'video', outcome: 'correct' },
      ...['submission', 'assessment', 'assessment:score:kc', 'feedback', 'cycle'].map(stage => ({
        levelUnitType: 'sparc', sparc: { stateTransition: { transitionId: `turn:${stage}`, event } },
      })),
    ].map((row, index) => ({ ...row, _id: String(index), time }));
    const result = buildLearnerAnalyticsAggregates({ rows, nowMs: time, timeZone: 'UTC' });
    expect(result.periods.all.attempts).to.equal(3);
    expect(result.periods.all.accuracy).to.deep.equal({ correct: 1, total: 2 });
    expect(result.latest28Days.at(-1)?.attempts).to.equal(3);
  });
  it('builds period metrics and 28 calendar days without inventing AutoTutor accuracy', function() {
    const result = buildLearnerAnalyticsAggregates({
      nowMs: Date.parse('2026-08-08T12:00:00.000Z'),
      timeZone: 'UTC',
      rows: [
        { _id: '1', TDFId: 'lesson', levelUnit: 0, levelUnitType: 'model', recordedServerTime: '2026-08-07T12:00:00.000Z', outcome: 'correct', stimuliSetId: 'set', stimulusKC: 'a', CFEndLatency: 60_000 },
        { _id: '2', TDFId: 'lesson', levelUnit: 0, levelUnitType: 'model', recordedServerTime: '2026-08-01T12:00:00.000Z', outcome: 'incorrect', stimuliSetId: 'set', stimulusKC: 'b', CFEndLatency: 120_000 },
        { _id: '3', TDFId: 'lesson', levelUnit: 1, levelUnitType: 'autotutor', recordedServerTime: '2026-08-08T12:00:00.000Z', KCId: 'force', CFEndLatency: 180_000 },
        { _id: '4', TDFId: 'lesson', levelUnit: 0, levelUnitType: 'model', modelEvidenceSource: 'assessment', recordedServerTime: '2026-08-08T12:00:00.000Z', outcome: 'correct' },
      ],
    });

    expect(result.latest28Days).to.have.length(28);
    expect(result.periods['7d']).to.deep.include({ attempts: 2, uniqueItems: 2, practiceDays: 2, activeMinutes: 4 });
    expect(result.periods['7d'].accuracy).to.deep.equal({ correct: 1, total: 1 });
    expect(result.periods['30d'].accuracy).to.deep.equal({ correct: 1, total: 2 });
    expect(result.lastPracticedAt).to.equal('2026-08-08T12:00:00.000Z');
  });

  it('omits accuracy when a study set contains only conversational practice', function() {
    const result = buildLearnerAnalyticsAggregates({
      nowMs: Date.parse('2026-08-08T12:00:00.000Z'),
      timeZone: 'UTC',
      rows: [{ _id: '1', TDFId: 'auto', levelUnit: 0, levelUnitType: 'autotutor', KCId: 'kc', recordedServerTime: '2026-08-08T12:00:00.000Z', CFEndLatency: 60_000 }],
    });
    expect(result.periods['7d'].accuracy).to.equal(undefined);
  });

  it('uses the learner timezone for practice-day boundaries', function() {
    const result = buildLearnerAnalyticsAggregates({
      nowMs: Date.parse('2026-08-08T08:00:00.000Z'),
      timeZone: 'America/Chicago',
      rows: [
        { _id: '1', TDFId: 'lesson', levelUnitType: 'model', recordedServerTime: '2026-08-08T04:30:00.000Z', outcome: 'correct', stimulusKC: 'a' },
        { _id: '2', TDFId: 'lesson', levelUnitType: 'model', recordedServerTime: '2026-08-08T05:30:00.000Z', outcome: 'correct', stimulusKC: 'b' },
      ],
    });
    expect(result.periods.all.practiceDays).to.equal(2);
    expect(result.latest28Days.slice(-2).map((day) => day.attempts)).to.deep.equal([1, 1]);
  });
});
