const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./registerHistoryTypescript.cjs');
const { countPractice, learningTime, previousTrial } = require('../../learning-components/runtime/practiceEvidence.ts');
const { buildPopulation, simulationRandom, matchedPair, populationDefaults } = require('../../learning-components/runtime/simulationPopulation.ts');
const { createPracticePredictor } = require('../../learning-components/models/adaptive-logistic/practicePrediction.ts');
const { reachedMastery } = require('../../learning-components/models/adaptive-logistic/selectionPolicy.ts');
const { waldSelection } = require('../../learning-components/models/adaptive-logistic/waldSelection.js');
const { learningUnitFinished } = require('../../learning-components/models/adaptive-logistic/learningUnitFinished.ts');
const { practiceComplete, DEFAULT_SIMULATION_TIMES } = require('../common/lessonSimulation.ts');

test('one learning timestamp per trial, including partial and empty expiry', () => {
  for (const [outcome, time] of [['correct',8000], ['incorrect',11000], ['study',0]]) {
    const learned = learningTime(outcome, 0, 10000, 8000, 11000);
    assert.equal(learned, time);
    assert.equal(previousTrial([{time:learned, correct:null}], 30000).elapsed, 30-time/1000);
  }
  assert.equal(learningTime('incorrect',0,10000),10000);
  assert.equal(learningTime('incorrect',0,10000,null,11000),11000);
  assert.equal(learningTime('incorrect',0,10000,8000),8000);
  assert.throws(() => learningTime('incorrect',0,10000,8000,9000));
});

test('typed previous-trial lookup and counts agree on one history', () => {
  const history = [{correct:true,time:0,format:'text'}, {correct:false,time:30000,format:'multiple-choice',
    instructionAssistance:.2,move:'hint',unit:'sparc'}, {correct:null,time:50000}];
  for (const [args, count, elapsed] of [[['any'],3,10],[['study'],1,10],[['scored'],2,30],[[1],1,60],
    [[0,3,.2,'hint','sparc'],1,30],[['any',null,null,null,'sparc'],1,30],[['any',4],0,undefined]]) {
    assert.equal(countPractice(history,...args), count);
    assert.equal(previousTrial(history,60000,...args)?.elapsed, elapsed);
  }
  for (const args of [['bad'],[0,7],[1,1,'bad']]) {
    assert.throws(() => previousTrial(history,60000,...args));
    assert.throws(() => countPractice(history,...args));
  }
  assert.equal(previousTrial([...history,{correct:false}],60000).hasTime,0);
  assert.throws(() => previousTrial(history,49999));
  const run = createPracticePredictor('const prev=pFunc.getPreviousTrial("scored"); p.y=p.questionFailureCount+p.questionStudyTrialCount; p.probability=prev===null?0:prev.incorrect*pFunc.recency(prev.elapsed,1);return p;');
  assert.equal(run({history,initialLogit:0,nowMs:60000}).probability,1/31);
  assert.equal(run({history:[],initialLogit:0,nowMs:60000}).probability,0);
  assert.equal(run({history:history.slice(0,2),initialLogit:0,nowMs:30000}).probability,1);
  const binary = createPracticePredictor('p.probability=(p.questionFailureCount+p.questionStudyTrialCount+p.questionTotalTests+p.clusterOutcomeHistory.length)/10;return p;');
  assert.equal(binary({history,initialLogit:0,nowMs:60000}).probability,.6);
  for (const field of ['constructor','raw','__proto__','prototype']) {
    assert.throws(() => createPracticePredictor('const t=pFunc.getPreviousTrial();p.probability=t.'+field+';return p;'));
  }
  assert.throws(() => createPracticePredictor('const t=1;p.probability=t.elapsed;return p;'));
});

test('Wald selection preserves equality, order, spacing, all-excluded and endpoints', () => {
  const x = [-1,0,1,1], recent = [true,true,false,false];
  assert.equal(waldSelection('OET',x,.5,recent),1);
  assert.equal(waldSelection('OETless',x,0,recent),1);
  assert.equal(waldSelection('OETless',x,-2,recent),0);
  assert.equal(waldSelection('OETminN',x,0,recent),2);
  assert.equal(waldSelection('OETlessminN',x,0,recent),2);
  assert.equal(waldSelection('OETminN',x,0,x.map(()=>true)),1);
  assert.equal(waldSelection('OET',[Infinity,-Infinity],0,[false,false]),0);
});

test('both budget boundaries and mastery are independent of temporary exclusions', () => {
  const settings = { practiceseconds:600 };
  for (const seconds of [599,600,607]) {
    assert.equal(learningUnitFinished({deliverySettings:settings,session:{},unitStartTimestamp:0,nowMs:seconds*1000,log(){}}),seconds>=600);
    assert.equal(practiceComplete(0,seconds,0,settings,DEFAULT_SIMULATION_TIMES,false), seconds>=600);
  }
  const cards = [{ canUse:true,hasBeenIntroduced:true,trialsSinceLastSeen:0,stims:[.8,.9].map(probabilityEstimate=>({canUse:true,probabilityEstimate})) }];
  assert.equal(reachedMastery(cards,[],.8),false);
  assert.equal(reachedMastery(cards,[],.79),true);
  assert.equal(reachedMastery([],[],.79),false);
});

test('matched populations, imported intercepts and behavioral draw recovery', () => {
  const input = {...populationDefaults, seed:301, abilitySD:1, easinessSD:.4};
  const p = buildPopulation(input,3,['A','B']);
  const extended = buildPopulation(input,5,['b','a','c']);
  assert.deepEqual(p.students, extended.students.slice(0,3));
  assert.deepEqual(p.items, extended.items.slice(0,2).reverse());
  assert.notDeepEqual(p.students,buildPopulation({...input,seed:302},3,[]).students);
  for(let i=1;i<=3;i++) assert.deepEqual(matchedPair(i,p,['a','b']).student,matchedPair(i+3,p,['a','b']).student);
  assert.deepEqual(buildPopulation({...input,students:p.students,items:p.items},3,['a']).items,p.items);
  assert.throws(()=>buildPopulation({...input,students:p.students,items:p.items},3,['unknown']));
  const rng = simulationRandom(input.seed);
  rng.next();
  assert.equal(simulationRandom(rng.state()).next(),rng.next());
  const predict = createPracticePredictor('p.probability=p.studentIntercept+p.kcIntercept;return p;');
  assert.equal(predict({history:[],initialLogit:2,studentIntercept:.1,kcIntercept:.4}).probability,.5);
  assert.throws(()=>predict({history:[],initialLogit:2}));
});
