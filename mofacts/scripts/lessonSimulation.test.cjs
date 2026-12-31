const { test } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
require('./registerHistoryTypescript.cjs');
const { DEFAULT_SIMULATION_TIMES, checkSimulationUnits, practiceComplete } = require('../common/lessonSimulation.ts');
const { createSparcPredictor, sparcTrialEvidence, SPARC_STOCK_EQUATION } =
  require('../../learning-components/units/sparcsession/sparcPracticePrediction.ts');
const { createPracticePredictor } = require('../../learning-components/models/adaptive-logistic/practicePrediction.ts');
const { SPARC_CATEGORIZED_MOVE_DEFINITIONS } = require('../../learning-components/units/sparcsession/sparcMoveDefinitions.ts');
const { fixedMoveParameters } = require('../../learning-components/units/sparcsession/sparcMoveParameters.ts');

test('explicit equation matches the stock gain and assistance on every move', () => {
  const predict = createSparcPredictor(SPARC_STOCK_EQUATION);
  for (const { moveId } of SPARC_CATEGORIZED_MOVE_DEFINITIONS) {
    const params = fixedMoveParameters(moveId, 0);
    for (const correct of [false, true]) {
      const trial = sparcTrialEvidence(moveId, correct);
      assert.equal(predict([trial], 0).logit, correct ? params.correct : params.incorrect);
      assert.equal(predict([], 0, moveId).logit, params.assistance);
    }
  }
  const history = [{ correct: true, format: 'text' }, { correct: false, format: 'multiple-choice' }, { correct: true }];
  assert.equal(predict(history, 0).logit, 3.5);
  assert.equal(createPracticePredictor('p.probability=pFunc.practiceCount(1)/3;return p;')({ history, initialLogit: 0 }).probability, 2/3);
  assert.throws(() => createPracticePredictor('p.probability = 2;return p;')({ history, initialLogit: 0 }));
});

test('unit eligibility, elapsed time and trial limits', () => {
  assert.throws(() => checkSimulationUnits([{ videosession: {} }]), /Unsupported/);
  assert.equal(practiceComplete(0,600,8,{},DEFAULT_SIMULATION_TIMES,true), true);
  assert.equal(practiceComplete(7,600,8,{},DEFAULT_SIMULATION_TIMES,false), false);
  assert.equal(practiceComplete(8,1,8,{},DEFAULT_SIMULATION_TIMES,false), true);
});

const original = Module._load;
const { simulatedLearner, stubs, addMixedUnits } = require('./lessonSimulationFixture.cjs');
Module._load = function(name, parent, main) {
  if (Object.hasOwn(stubs, name)) return stubs[name];
  return original.call(this, name, parent, main);
};
const { simulateLesson } = require('../client/views/experiment/svelte/services/lessonSimulation.ts');
Module._load = original;
const crowdEquation = 'p.y=p.crowdStimLogit;p.probability=1/(1+Math.exp(-p.y));return p;';
test('cumulative estimates use only earlier scored mock answers on the same stimulus', () => {
  const { crowdInputs, observeMockTrial } = require('../../learning-components/runtime/stimulusCrowd.ts');
  const fixture = require('node:fs').readFileSync(require.resolve('./cumulativeCrowd.csv'), 'utf8');
  const populations = new Map();
  for (const line of fixture.trim().split(/\r?\n/).slice(1)) {
    const [condition, , stimulusKC, clusterKC, outcome, s, f] = line.split(',');
    if (!populations.has(condition)) populations.set(condition, new Map());
    const counts = populations.get(condition);
    const prior = counts.get('set:' + stimulusKC);
    const inputs = crowdInputs(prior);
    assert.deepEqual([inputs.crowdStimSuccessCount, inputs.crowdStimFailureCount, inputs.crowdStimTotalTests],
      [+s, +f, +s + +f]);
    assert.ok(Math.abs(inputs.crowdStimLogit - Math.log((1 + +s) / (1 + +f))) < 1e-12);
    const row = { isMockUser:true, levelUnitType:'model', stimuliSetId:'set', stimulusKC, clusterKC, outcome };
    if (outcome === 'timeout') Object.assign(row, { outcome:'incorrect', conditionTypeD:'timeout' });
    assert.throws(() => observeMockTrial(counts, { ...row, isMockUser:false }), /simulated/);
    observeMockTrial(counts, row);
    for (const marker of [{source:'timeout'}, {action:'[timeout]'}, {tdfDeletedAt:1}]) {
      observeMockTrial(counts, { ...row, outcome:'incorrect', ...marker });
    }
  }
});

test('SPARC gain updates the prior for its target once, with read-only candidate scoring', () => {
  const { sparcTargetPrediction } = require('../../learning-components/units/sparcsession/sparcPracticePrediction.ts');
  const facts = [
    { factType:'practice.crowd', slots:{targetKey:'a',counts:{correctCount:3,incorrectCount:1}} },
    { factType:'instructional.modelObservation',slots:{targetKey:'a',kind:'gain',correct:true} },
  ];
  const current = sparcTargetPrediction(facts, 'a', crowdEquation);
  assert.equal(current.logit, Math.log(5/2));
  assert.equal(current.after({correct:false}).logit, Math.log(5/3));
  assert.equal(current.after({correct:null}).logit, current.logit);
  assert.equal(sparcTargetPrediction(facts, 'a', crowdEquation).logit, current.logit);
  assert.equal(sparcTargetPrediction(facts, 'b', crowdEquation).logit, 0);
});

test('tutor and independent student recover exact pretrial crowd counts after every answer', async () => {
  const execute = async (student, pause) => {
    const run = { ...simulatedLearner(), TDFId:'lesson',sessionID:crypto.randomUUID(),started:100000,times:DEFAULT_SIMULATION_TIMES,
      records:[],elapsed:0,levelUnit:0,unitStart:0,revision:0,complete:false };
    if (!student) run.crowdPrior.push(['set:1',{correctCount:3,incorrectCount:1}]);
    run.lesson = structuredClone(run.lesson);
    run.lesson.content.tdfs.tutor.unit = [{ learningsession: {
      clusterlist:'0', maxTrials:4, calculateProbability:crowdEquation,
      simulateProbability:student ? 'p.probability=p.crowdStimTotalTests<2?0:1/(1+Math.exp(-p.crowdStimLogit));return p;'
        : 'p.probability=1;return p;',
    } }];
    if (pause) await simulateLesson(run, () => run.records.length === pause, () => {});
    await simulateLesson(run, () => false, () => {});
    return run.records.map(({outcome,probabilityEstimate,simulatedProbability,time}) =>
      [outcome,probabilityEstimate,simulatedProbability,time]);
  };
  for (const student of [false,true]) {
    const continuous = await execute(student, 0);
    for (const n of [1,2,3,4]) assert.deepEqual(await execute(student,n),continuous);
    if (student) assert.ok(Math.abs(continuous[2][2] - .25) < 1e-12);
    else [4/6,5/7,6/8,7/9].forEach((p,i) => assert.ok(Math.abs(continuous[i][1]-p) < 1e-12));
  }
});

test('a lesson can pause after an accepted answer and resume without a second credit', async () => {
  const run = { ...simulatedLearner(), TDFId: 'lesson', sessionID: crypto.randomUUID(), started: 10000, times: DEFAULT_SIMULATION_TIMES,
    records: [], elapsed: 0, levelUnit: 0, unitStart: 0, revision: 0, complete: false };
  await simulateLesson(run, () => run.records.length === 1, () => {});
  assert.equal(run.records.length, 1);
  await simulateLesson(run, () => false, () => {});
  assert.equal(run.complete, true);
  assert.equal(run.elapsed, 40);
  assert.deepEqual(run.records.map(row => row.outcome), ['correct','correct','correct']);
});

test('a live mock and a mock resumed after three answers use the same prior outcomes on every trial', async () => {
  const { defaultProbFunction, createProbabilityFunctionHelpers } =
    require('../../learning-components/models/adaptive-logistic/probabilityFunctions.ts');
  const helpers = createProbabilityFunctionHelpers(() => {});
  const execute = async interrupted => {
    const run = { ...simulatedLearner(), TDFId:'lesson',sessionID:crypto.randomUUID(),started:100000,times:DEFAULT_SIMULATION_TIMES,
      records:[],elapsed:0,levelUnit:0,unitStart:0,revision:0,complete:false };
    run.lesson = structuredClone(run.lesson);
    run.lesson.content.tdfs.tutor.unit = [{ learningsession: {
      clusterlist:'0', maxTrials:5, simulateProbability:'p.probability=p.overallOutcomeHistory.length===1?1:0;return p;'
    } }];
    if (interrupted) {
      await simulateLesson(run, () => run.records.length === 3, () => {});
      assert.equal(run.records.length, 3);
    }
    await simulateLesson(run, () => false, () => {});
    return run.records.map(({ outcome, probabilityEstimate, simulatedProbability, learningTime, time }) =>
      ({ outcome, probabilityEstimate, simulatedProbability, learningTime, time }));
  };
  const continuous = await execute(false);
  assert.deepEqual(await execute(true), continuous);
  assert.deepEqual(continuous.map(row => row.outcome), ['incorrect','correct','incorrect','incorrect','incorrect']);
  const outcomes = [];
  let start = 100000;
  for (const row of continuous) {
    const last = continuous[outcomes.length - 1];
    const expected = defaultProbFunction({
      overallOutcomeHistory: outcomes, stimSuccessCount: outcomes.filter(Boolean).length,
      stimSecsSinceLastShown: last ? (start - last.learningTime) / 1000 : undefined,
    }, helpers).probability;
    assert.equal(row.probabilityEstimate, expected);
    outcomes.push(Number(row.outcome === 'correct'));
    start = row.time;
  }
});

test('scheduled tests read the crowd before answering and carry it across a personal history reset', async () => {
  const run = { ...simulatedLearner(), TDFId:'lesson',sessionID:crypto.randomUUID(),started:100000,times:DEFAULT_SIMULATION_TIMES,
    records:[],elapsed:0,levelUnit:0,unitStart:0,revision:0,complete:false };
  run.lesson = structuredClone(run.lesson);
  const practice = { clusterlist:'0', maxTrials:1, simulateProbability:'p.probability=1;return p;',
    calculateProbability:crowdEquation };
  run.lesson.content.tdfs.tutor.unit = [
    { learningsession:practice },
    { assessmentsession: {
      clusterlist:'0-0', assignrandomclusters:'false', randomizegroups:'false', initialpositions:'', randomchoices:'',
      conditiontemplatesbygroup:{ groupnames:'A', clustersrepeated:'2', templatesrepeated:'1',
        initialpositions:'A_1 A_1', group:'0,t,t,0 0,t,t,1' }, calculateProbability:crowdEquation,
      simulateProbability:'p.probability=0;return p;',
    } },
    { deliverySettings:{ resetStudentPerformance:true }, learningsession:practice },
  ];
  await simulateLesson(run, () => run.records.length === 3, () => {});
  await simulateLesson(run, () => false, () => {});
  assert.deepEqual(run.records.map(r => r.outcome), ['correct','incorrect','incorrect','correct']);
  [1/2,2/3,1/2,2/5].forEach((p,i) => assert.ok(Math.abs(run.records[i].probabilityEstimate - p) < 1e-12));
});

test('study, test and drill histories agree after restoring each answer', async () => {
  const execute = async interrupted => {
    const run = { ...simulatedLearner(), TDFId:'lesson',sessionID:crypto.randomUUID(),started:100000,times:DEFAULT_SIMULATION_TIMES,
      records:[],elapsed:0,levelUnit:0,unitStart:0,revision:0,complete:false };
    run.lesson = structuredClone(run.lesson);
    const practice = {
      clusterlist:'0', simulateProbability:'p.probability=1;return p;',
      calculateProbability:'p.probability=(p.overallStudyHistory.length*10+p.overallOutcomeHistory.length)/100;return p;',
    };
    run.lesson.content.tdfs.tutor.unit = [
      { deliverySettings: { studyFirst:1 }, learningsession: { ...practice, maxTrials:2 } },
      { assessmentsession: {
        clusterlist:'0-0', assignrandomclusters:'false', randomizegroups:'false', initialpositions:'', randomchoices:'',
        conditiontemplatesbygroup:{ groupnames:'A', clustersrepeated:'1', templatesrepeated:'1',
          initialpositions:'A_1', group:'0,t,t,0' }, calculateProbability:'p.probability=1;return p;',
      } },
      { learningsession: { ...practice, maxTrials:1 } },
    ];
    if (interrupted) {
      for (const n of [1,2,3,4]) await simulateLesson(run, () => run.records.length === n, () => {});
    }
    await simulateLesson(run, () => false, () => {});
    return run.records.map(row => [row.outcome, row.probabilityEstimate, row.CFFeedbackLatency]);
  };
  const continuous = await execute(false);
  assert.deepEqual(await execute(true), continuous);
  assert.deepEqual(continuous, [
    ['study',null,0], ['correct',.1,0], ['correct',.21,0], ['correct',1,-1], ['correct',.33,0],
  ]);
});

test('resuming flashcards preserves tutor predictions and modeled time across a reading interval', async () => {
  const { current } = require('./lessonSimulationFixture.cjs');
  const tutor = current.currentTdfFile.tdfs.tutor;
  const saved = tutor.unit;
  const practice = { learningsession: { clusterlist: '0', maxTrials: 2,
    calculateProbability: 'p.probability=0.5 + (p.questionTotalTests ? p.questionSecsSinceLastShown / 100 : 0);return p;',
    simulateProbability:'p.probability=1;return p;' } };
  try {
    tutor.unit = [practice,{unitinstructions:'Pause for reading'},practice];
    async function execute(interrupted) {
      const run = { ...simulatedLearner(), TDFId:'lesson',sessionID:crypto.randomUUID(),started:100000,times:DEFAULT_SIMULATION_TIMES,
        records:[],elapsed:0,levelUnit:0,unitStart:0,revision:0,complete:false };
      if (interrupted) {
        await simulateLesson(run, () => run.records.length === 1, () => {});
        await simulateLesson(run, () => run.levelUnit === 2, () => {});
      }
      await simulateLesson(run, () => false, () => {});
      return run.records.map(row => [row.time,row.probabilityEstimate,row.simulatedProbability]);
    }
    const continuous = await execute(false);
    assert.deepEqual(await execute(true), continuous);
    assert.deepEqual(continuous, [[110000,.5,1],[120000,.51,1],[140000,.61,1],[150000,.51,1]]);
  } finally { tutor.unit = saved; }
});

test('mixed lesson uses one student and restores the schedule and shared history', async () => {
  addMixedUnits();
  for (let student=1;student<=2;student++) {
    const run = { ...simulatedLearner(), TDFId: 'lesson', sessionID: crypto.randomUUID(), started: 10000, times: DEFAULT_SIMULATION_TIMES,
      records: [], elapsed: 0, levelUnit: 0, unitStart: 0, revision: 0, complete: false };
    const changed = snapshot => { if(snapshot.revision>120) throw new Error('Nonterminating lesson'); };
    await simulateLesson(run, () => run.levelUnit === 2, changed);
    assert.equal(run.records.length,1);
    await simulateLesson(run, () => false, changed);
    assert.equal(run.complete,true);
    assert.deepEqual([...new Set(run.records.map(row => row.levelUnit))], [1,2,3,4]);
    assert.ok(run.records.every(row => row.userId === 'mock-' + run.sessionID));
  }
});

test('linked and transition-only records share one learning credit and keep old unknowns', () => {
  const { reconstructLearningStateFromHistory } = require('../common/lib/historyReconstruction.ts');
  const scope = { TDFId: 'lesson', sessionID: 'run', levelUnit: 2, clusterKC: 'a', time: 2000, outcome: 'correct' };
  const model = { ...scope, stimuliSetId: 'deck', stimulusKC: 'q', levelUnitType: 'model',
    responseDuration: 1000, problemStartTime: 1000, eventType: 'sparc', modelEvidenceSource: 'sparc',
    sparc: { practiceObservation: { observationId: 'one', practiceDurationMs: 1000 } } };
  const transition = { ...scope, levelUnitType: 'sparc', practiceEvidence: {
    eventId: 'one', unit:'sparc', correct:true, format:'text', time:2000, instructionAssistance: 0 } };
  const older = { ...model, time:1500, responseKey:'Paris', modelEvidenceSource:'learning', eventType:'', sparc:undefined };
  for (const rows of [[transition,model], [model,transition], [transition,transition]]) {
    const result = reconstructLearningStateFromHistory([...rows, older, { ...transition, isMockUser:true }], { allowResponseLessSparcModelPractice: true });
    assert.deepEqual(result.overallOutcomeHistory,[1,1]);
    assert.equal(createSparcPredictor()(result.clusterState.a.practiceHistory,0).logit, 2.8);
  }
});

test('adaptive assessments are inserted once at the authored destination', () => {
  const { simulationSequence } = require('../common/lessonSimulation.ts');
  const branch = { unitinstructions: 'Read', adaptive:['2,t'], adaptiveLogic:{} };
  const after = { learningsession:{} };
  const template = { assessmentsession:{} };
  const authored = [branch, after];
  assert.deepEqual(simulationSequence(authored,[template],0), authored);
  assert.deepEqual(simulationSequence(authored,[template],1), [branch,template,after]);
  assert.throws(() => checkSimulationUnits(authored, [{ videosession:{} }]), /Unsupported/);
});
const { projectFixedGainChoice } = require('../../learning-components/units/sparcsession/sparcFixedGainModel.ts');
test('explicit SPARC projections preserve the evaluator baseline without adding evidence', () => {
  const facts = [{factType:'learningTarget.score',slots:{clusterKC:'a',coverage:.65}}];
  const target = {targetId:'a',targetKind:'expectation'};
  for (const {moveId} of SPARC_CATEGORIZED_MOVE_DEFINITIONS) {
    const before = projectFixedGainChoice(facts,target,moveId);
    const after = projectFixedGainChoice(facts,target,moveId,0,SPARC_STOCK_EQUATION);
    for (const key of ['before','best','worst','bestGain','worstGain']) {
      assert.ok(Math.abs(before[key]-after[key]) < 1e-12);
    }
    assert.ok(Math.abs(before.tracer.probabilityCorrect-after.tracer.probabilityCorrect)<1e-12);
    assert.notEqual(after.before,after.tracer.probabilityCorrect);
  }
  assert.equal(facts.length,1);
});

test('randomized study and choice trials retain order and drive the adaptive branch on resume', async () => {
  const { current, clusters } = require('./lessonSimulationFixture.cjs');
  const trial = (group, count = 1) => ({ buttonOptions: ['Paris','Rome'], assessmentsession: {
    clusterlist: '0-' + (count-1), assignrandomclusters:'true', randomizegroups:'false',
    initialpositions:'',randomchoices:'',conditiontemplatesbygroup:{ groupnames:'A',clustersrepeated:'1',templatesrepeated:String(count),
      initialpositions:count === 1 ? 'A_1' : 'A_1 A_2', group }, simulateProbability:'p.probability=0;return p;' } });
  const saved = current.currentTdfFile;
  const original = structuredClone(clusters);
  try {
    for (const [index,cluster] of clusters.entries()) cluster.clusterKC = String(index);
    for (const correct of [true,false]) {
      const start = trial('0,b,d,0 0,b,d,0',2);
      start.assessmentsession.simulateProbability = 'p.probability='+Number(correct)+';return p;';
      start.adaptive = ['2,t'];
      start.adaptiveLogic = { 2:['IF C0S0 THEN C1S0','IF NOT C0S0 THEN C0S0'] };
      current.currentTdfFile = { tdfs:{ tutor:{ setspec:{ unitTemplate:[trial('0,t,s,0')] }, unit:[start] } } };
      const run = { ...simulatedLearner(), TDFId:'lesson',sessionID:crypto.randomUUID(),started:10000,times:DEFAULT_SIMULATION_TIMES,
        records:[],elapsed:0,levelUnit:0,unitStart:0,revision:0,complete:false };
      await simulateLesson(run, () => run.records.length === 1, () => {});
      const order = JSON.parse(run.state).experiment.schedule.q.map(q => String(q.clusterIndex));
      await simulateLesson(run, () => run.levelUnit === 1, () => {});
      assert.deepEqual(run.records.map(row => row.clusterKC),order);
      assert.ok(run.records.every(row => row.input === (correct ? 'Paris' : 'Rome')));
      await simulateLesson(run, () => false, () => {});
      assert.equal(run.records[2].clusterKC,correct ? '1':'0');
      assert.equal(run.records[2].outcome,'study');
      assert.equal(run.elapsed,correct ? 30 : 50);
      assert.equal(run.complete,true);
    }
  } finally {
    current.currentTdfFile = saved;
    clusters.splice(0, clusters.length, ...original);
  }
});

test('a retention gap advances once and mastery uses tutor probabilities after resume', async () => {
  const { current } = require('./lessonSimulationFixture.cjs');
  const tutor = current.currentTdfFile.tdfs.tutor;
  const saved = tutor.unit;
  try {
    const base = { clusterlist: '0', maxTrials: 3, unitMode: 'OETlessminN',
      calculateProbability: 'p.probability=p.questionTotalTests===0?.8:.95;return p;',
      simulateProbability: 'p.probability=1;return p;' };
    tutor.unit = [
      { learningsession:base, deliverySettings: { masteryThreshold:.8, optimalThreshold:.6 } },
      { learningsession:{...base,maxTrials:1,calculateProbability:'p.probability=pFunc.getPreviousTrial().elapsed/1000000;return p;'},
        deliverySettings:{lockoutminutes:10080} }
    ];
    const run = { ...simulatedLearner(), TDFId:'lesson',sessionID:crypto.randomUUID(),started:10000,times:DEFAULT_SIMULATION_TIMES,
      records:[],elapsed:0,levelUnit:0,unitStart:0,revision:0,complete:false };
    await simulateLesson(run, () => run.levelUnit===1, () => {});
    assert.equal(run.records.length,1);
    assert.equal(JSON.parse(run.state).stops[0],'mastery');
    assert.equal(run.records[0].learningTime,19000);
    await simulateLesson(run, () => false, () => {});
    assert.equal(run.records.length,2);
    assert.equal(run.elapsed,604820);
    assert.equal(run.records[1].probabilityEstimate,.604801);
  } finally { tutor.unit = saved; }
});
