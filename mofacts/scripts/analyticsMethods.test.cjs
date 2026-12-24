// Isolated server method contracts; real Meteor invocation and Mongo transactions remain in CI.
require('./registerHistoryTypescript.cjs');
const nodeTest = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const { randomBytes } = require('node:crypto');
for (const name of ['describe', 'it', 'beforeEach', 'afterEach']) global[name] = nodeTest[name];
class MeteorError extends Error {
  constructor(error, reason) { super(reason); this.error = error; this.reason = reason; }
}
const originalLoad = Module._load;
Module._load = function(request, parent, isMain) {
  if (request === 'meteor/meteor') return { Meteor: {
    Error: MeteorError,
    userId: () => { throw new Error('Method contracts must use explicit caller identity'); },
  } };
  if (request === 'meteor/accounts-base') return { Accounts: {} };
  if (request === 'meteor/check') return { check: () => undefined };
  if (request === 'meteor/random') return { Random: { secret: () => randomBytes(32).toString('hex') } };
  return originalLoad.call(this, request, parent, isMain);
};
try {
  require('../server/methods/analyticsMethods.test.ts');
  require('../server/methods/learnerAnalyticsMethods.test.ts');
} finally {
  Module._load = originalLoad;
}

// Exercise the real client calculation here, without importing learning engines into the server.
const { createMethodFixture, modelLesson } = require('../server/methods/learnerAnalyticsMethods.test.ts');
const { applyLearnerTdfConfig } = require('../common/lib/learnerTdfConfig.ts');
const { buildLearnerLessonAnalyticsSnapshot } = require('../client/views/home/learningAnalytics/learnerAnalyticsCalculation.ts');
for (const model of ['default', 'custom', 'array settings with a display override']) {
  nodeTest.test(`analytics preserves probabilities, challenge target and practice history for ${model}`, async () => {
    const fixture = createMethodFixture(1);
    const stored = modelLesson('lesson');
    if (model === 'custom') {
      stored.content.tdfs.tutor.unit[1].learningsession.calculateProbability =
        'p.probability = p.stimParameters[0] + 0.4 * p.stimSuccessCount; return p;';
    }
    fixture.tdfs.set('lesson', stored);
    fixture.flatStimuli.push({
      stimuliSetId: 37, clusterKC: 'c', stimulusKC: 'item', responseKC: 'r',
      params: '0.2,0.8,0.1', correctResponse: 'Alpha', textStimulus: 'unused',
    });
    const displayOnly = model === 'array settings with a display override';
    if (displayOnly) stored.content.tdfs.tutor.unit[1].deliverySettings = [{ optimalThreshold: 0.9 }];
    fixture.lesson.learnerConfig = { overrides: { unit: {
      '1': { deliverySettings: displayOnly ? { fontsize: 20 } : { optimalThreshold: 0.85, drill: false } },
    } } };
    Object.assign(fixture.rows[0], {
      levelUnit: 1, stimuliSetId: 37, clusterKC: 'c', stimulusKC: 'item',
      CFCorrectAnswer: 'Alpha', responseDuration: 1500,
      time: Date.parse('2026-08-08T11:55:00.000Z'), recordedServerTime: '2026-08-08T11:55:00.000Z',
    });
    const source = await fixture.methods.getLearnerLessonAnalyticsSource.call({ userId: 'learner' }, { rootTdfId: 'lesson' });
    const calculate = (modelInput, historyRows) => buildLearnerLessonAnalyticsSnapshot({
      source: { ...source, modelInput }, historyRows, timeZone: 'UTC',
    });
    const projected = calculate(source.modelInput, source.historyPage.rows);
    // Before projection the browser applied all saved preferences to the entire lesson.
    const content = applyLearnerTdfConfig(stored.content, fixture.lesson.learnerConfig).tdf;
    const original = calculate({
      ...source.modelInput, tdfDoc: { ...stored, content }, flatStimuli: fixture.flatStimuli,
    }, fixture.rows);
    assert.deepEqual(projected, original);
    assert.equal(projected.modelProgress.modeledItemCount, 1);
    assert.equal(projected.modelProgress.challengeTarget, displayOnly ? 0.78 : 0.85);
    assert.ok(Number.isFinite(projected.modelProgress.meanProbability));
    if (model === 'custom') assert.ok(Math.abs(projected.modelProgress.meanProbability - 0.6) < 1e-10);
  });
}

nodeTest.test('SPARC analytics preserves scores, items and active time without sending dialogue or answers', async () => {
  const fixture = createMethodFixture(3);
  const sparc = [
    { stateTransition: {
      transitionId: 'event:submission',
      event: { eventId: 'event', type: 'response-submitted', payload: { choiceId: 'a', correct: true, text: 'private-marker' } },
      writes: [{ value: { node: { speaker: 'learner', text: 'private-marker' } } }],
    } },
    { activeLearning: { durationMs: 60000, context: 'private-marker' } },
    { assessment: { practicedTargetIds: ['target'], description: 'private-marker' } },
  ];
  fixture.rows.forEach((row, index) => Object.assign(row, {
    levelUnitType: 'sparc', time: Date.parse('2026-08-08T11:55:00.000Z') + index,
    sparc: { reportingVersion: 1, ...sparc[index] }, responseValue: 'private-marker',
  }));
  const source = await fixture.methods.getLearnerLessonAnalyticsSource.call({ userId: 'learner' }, { rootTdfId: 'lesson' });
  assert.ok(!JSON.stringify(source).includes('private-marker'));
  const calculate = historyRows => buildLearnerLessonAnalyticsSnapshot({ source, historyRows, timeZone: 'UTC' });
  const projected = calculate(source.historyPage.rows);
  assert.deepEqual(projected, calculate(fixture.rows));
  assert.equal(projected.periods.all.activeMinutes, 1);
  assert.equal(projected.periods.all.uniqueItems, 1);
  assert.deepEqual(projected.periods.all.accuracy, { correct: 1, total: 1 });
});
