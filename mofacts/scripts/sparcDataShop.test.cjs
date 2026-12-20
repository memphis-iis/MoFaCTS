require('./registerHistoryTypescript.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { createOwnHistoryDownloadHandler } = require('../server/lib/ownHistoryDownloadHandler.ts');
const { createOwnedHistoryDownloadHandler } = require('../server/lib/ownedHistoryDownloadHandler.ts');
const { writeHistoryExport } = require('../server/lib/historyExport.ts');
const { createSparcSourceLoader } = require('../server/lib/sparcHistorySources.ts');
const { createSparcDataShopProjection } = require('../server/lib/sparcDataShop.ts');
const { sparcHistoryWriteId } = require('../server/lib/sparcHistoryWrite.ts');

const scope = { userId: 'test', TDFId: 'lesson', sessionID: 'run', levelUnit: 0, levelUnitType: 'sparc', eventType: 'sparc' };
function record(id, suffix, writes, payload = {}) {
  const row = { ...scope, time: 1800000000000, input: 'blue', sparc: { reportingVersion: 1, pageKey: 'page',
    stateTransition: { transitionId: id + ':' + suffix, writes: writes.map(value => ({ value })),
      event: { eventId: id, type: 'response-submitted', source: { pageKey: 'page', nodeId: 'learner-response-input' }, payload } } } };
  return { ...row, _id: sparcHistoryWriteId(row) };
}

const prompt = id => record(id, 'primitive:question', [{ node: { id: id + ':question', value: 'Name the color',
  targetType: 'learningTarget', targetId: 'color', action: 'instruction', assistance: 0, referenceAnswer: 'private key',
  competition: { expectancyLogit: 0, selectionProbability: 0.5 },
  primitiveReference: { entryId: 'same-question', source: 'retrieved', similarity: 0.9 } } }]);
const attempt = (id, turn) => record(id, 'submission', [], { responseFormat: 'text', questionId: turn + ':question',
  policyId: 'policy', problemStartTime: 1799999999000 });
const assessment = record('first', 'assessment', [{ factType: 'instructional.modelObservation',
  slots: { targetId: 'color', snapshotId: 'first', kind: 'gain', correct: false, delta: 1.4 } }]);
assessment.sparc.assessment = { targets: [], practicedTargetIds: [], answerCorrect: false };
const feedback = record('first', 'feedback', [{ node: { targetType: 'feedback', speaker: 'tutor', value: 'Try again' } }]);
const { createSparcTurnClock } = require('../client/views/experiment/svelte/services/sparcTurnClock.ts');
const { observeSparcFeedback } = require('../../learning-components/units/sparcsession/sparcStateTransitionHistory.ts');
const { sparcSubmissionTiming, sparcResponseLatencies } = require('../../learning-components/runtime/sparcReporting.ts');
async function timedHistory() {
  const firstAnswer = attempt('first', 'one');
  const history = [prompt('one'), firstAnswer, ...Array(100).fill(record('first', 'decision', [])),
    assessment, feedback, attempt('retry', 'one'), prompt('two'), attempt('next', 'two'),
    { levelUnitType: 'video', CFVideoCurrentVolume: 0, CFAudioInputEnabled: false, input: 'pause' }];

  const messages = [{ id: 'menu' }];
  const headings = new Map([['menu', { count: 1 }]]);
  let time = firstAnswer.time - 2000;
  const clock = createSparcTurnClock(() => time, () => {});
  clock.observe('run', messages, headings);
  time += 1000;
  messages[0] = { id: 'tutor' };
  headings.clear();
  headings.set('tutor', { count: 1 });
  const shown = clock.observe('run', messages, headings, 'one:question', 'tutor');
  time += 300;
  clock.input();
  time += 100;
  clock.input();
  const timing = sparcSubmissionTiming(shown, 'one:question', firstAnswer.time);
  Object.assign(firstAnswer.sparc.stateTransition.event.payload, timing);
  Object.assign(firstAnswer, sparcResponseLatencies(timing.problemStartTime, timing.firstInputTime, firstAnswer.time));

  observeSparcFeedback(feedback, async row => history.push({ ...row, _id: sparcHistoryWriteId(row) }), clock.arm);
  time = firstAnswer.time + 10;
  clock.observe('run', messages, headings);
  time += 90;
  messages.push({ id: 'result', turnEventId: 'first', targetType: 'feedback' });
  clock.observe('run', messages, headings);
  await clock.flush();
  assert.equal(history.at(-1).action, 'sparc-feedback-start');
  time += 600;
  messages.push({ id: 'next' });
  headings.set('next', { count: 2 });
  clock.observe('run', messages, headings);
  clock.observe('run', messages, headings);
  await clock.flush();
  assert.equal(history.at(-1).CFFeedbackLatency, 600);
  assert.equal(history.filter(r => r.action === 'sparc-review-end').length, 1);
  return history;
}

for (const original of [false, true]) test('DataShop keeps tutor and mock gains distinct, original run: ' + original, async () => {
  const first = attempt('first', 'one'), second = attempt('next', 'two');
  const saved = structuredClone(assessment);
  const history = [prompt('one'), first, saved, prompt('two'), second];
  for (const row of history) row.isMockUser = true;
  history[0].sparc.stateTransition.writes[0].value.node.assistance = 1;
  const sparcMock = { ...scope, pageKey: 'page', initial: [['color', .5]] };
  if (!original) {
    sparcMock.model = { proficiencyOffset: -.5, learningRateMultiplier: .75, assistanceDiscount: .5 };
    saved.sparc.mockOutcome = { gain: .7, modeledSeconds: 20 };
  }
  const load = createSparcSourceLoader(async (ids, fields) => {
    assert.equal(fields['sparc.mockOutcome'], 1);
    return history.filter(row => ids.includes(row._id));
  }, async () => [], { answerKeys: true, readLessons: async () => [], readWorksheetEvents: async () => [],
    readMocks: async (_, fields) => {
      assert.equal(fields['sparcMock.model'], 1);
      return [{ _id: scope.userId, sparcMock }];
    } });
  const project = createSparcDataShopProjection();
  const one = {}, two = {};
  project(first, one, (await load([first])).get(first));
  project(second, two, (await load([second])).get(second));
  const probability = value => 1 / (1 + Math.exp(-value));
  const start = original ? 0 : -.5;
  assert.equal(one['CF (SPARC Mock KC Before)'], probability(start));
  assert.equal(one['CF (SPARC Mock Probability)'], probability(start + 1));
  assert.equal(one['CF (SPARC Mock KC After)'], probability(start + (original ? 1.4 : .7)));
  assert.equal(two['CF (SPARC Mock KC Before)'], one['CF (SPARC Mock KC After)']);
  assert.equal(one['CF (SPARC Gain Logits)'], 1.4);
  assert.equal(one['CF (SPARC Estimated KC After)'], probability(1.4));
});

for (const owner of [false, true]) test('SPARC DataShop through ' + (owner ? 'owner' : 'personal') + ' download', async () => {
  const history = await timedHistory();
  const load = createSparcSourceLoader(async (ids, fields) => {
    assert.equal(Boolean(fields['sparc.stateTransition.writes.value.node.referenceAnswer']), owner);
    return history.filter(row => ids.includes(row._id)).reverse();
  }, async () => [], { answerKeys: owner, readLessons: async () => [], readMocks: async () => [], readWorksheetEvents: async () => [] });
  const makeHandler = owner ? createOwnedHistoryDownloadHandler : createOwnHistoryDownloadHandler;
  const handler = makeHandler({
    consumeToken: () => ({ userId: scope.userId, fileName: 'test.tsv' }),
    userExists: async () => true, hasHistory: async () => true, reauthorize: async () => {},
    openHistory: () => Object.assign((async function* () { yield* history; })(), { close: async () => {} }),
    writeHistory: (rows, write) => writeHistoryExport(rows, write, e => { throw e; }, async () => () => 'anon', load),
  });
  const request = Object.assign(new EventEmitter(), { method: 'GET', url: '/token/test.tsv' });
  const parts = [];
  const response = Object.assign(new EventEmitter(), {
    writeHead: code => { response.status = code; response.headersSent = true; },
    write: bytes => { parts.push(bytes); return true; },
    end: () => { response.writableEnded = true; },
    destroy: () => { response.destroyed = true; },
  });
  await handler(request, response);
  assert.equal(response.status, 200);
  assert.ok(response.writableEnded && !response.destroyed);
  const text = Buffer.concat(parts).toString('utf16le');
  assert.equal(text.includes('private key'), owner);
  const [header, ...lines] = text.slice(1, -1).split('\n').map(line => line.split('\t'));
  assert.equal(lines.length, 4);
  const cf = header.filter(h => h.startsWith('CF '));
  assert.ok(cf.length <= 127 && cf.every(h => /^CF \([a-zA-Z0-9 _-]+\)$/.test(h)));
  assert.equal(new Set(cf).size, cf.length);
  assert.ok(header.includes('KC Category (Cluster)') && header.includes('CF (History Schema Version)'));
  assert.equal(header.filter(h => h === 'Condition Name').length, 4);
  header.forEach((field, i) => { if (field === 'Condition Name') assert.equal(header[i + 1], 'Condition Type'); });
  const [first, retry, next, video] = lines.map(line => {
    assert.equal(line.length, header.length);
    return Object.fromEntries(header.map((h, i) => [h, line[i]]));
  });
  for (const row of [first, retry, next]) {
    for (const name of ['Anon Student Id', 'Session Id', 'Level (Unit)', 'Time', 'Step Name']) assert.ok(row[name]);
    assert.equal(row['Problem Name'], 'same-question');
    assert.equal(row['Student Response Type'], 'ATTEMPT');
    assert.equal(row['Event Type'], 'assess_instruct');
    assert.equal(row['CF (End Latency)'], '1000');
    assert.equal(row['CF (SPARC Assistance Logits)'], '0');
    assert.equal(row['CF (SPARC Mock Probability)'], '');
  }
  assert.deepEqual([first, retry, next].map(r => r['Problem View']), ['1', '1', '2']);
  assert.equal(first['CF (Turn Start Time)'], '1799999998000');
  assert.equal(first['CF (Start Latency)'], '300');
  assert.equal(first['CF (Response Duration)'], '700');
  assert.equal(first['CF (Feedback Start Time)'], '1800000000100');
  assert.equal(first['CF (Feedback Latency)'], '600');
  for (const field of ['CF (Turn Start Time)', 'CF (Feedback Start Time)', 'CF (Feedback Latency)']) assert.equal(retry[field], '');
  assert.equal(first.Outcome, 'INCORRECT');
  assert.equal(first['Tutor Response Type'], 'RESULT');
  assert.equal(first['Feedback Text'], 'Try again');
  assert.equal(first['CF (SPARC Gain Logits)'], '1.4');
  assert.equal(first['CF (Probability Estimate)'], '0.5');
  assert.equal(retry.Outcome, '');
  assert.equal(retry['Feedback Text'], '');
  assert.equal(next['CF (SPARC Gain Logits)'], '');
  assert.equal(video.Input, 'pause');
  assert.equal(video['CF (Video Current Volume)'], '0');
  assert.equal(video['CF (Audio Input Enabled)'], 'false');
});
