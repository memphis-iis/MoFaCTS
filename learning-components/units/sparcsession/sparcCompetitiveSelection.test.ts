import { strict as assert } from 'node:assert';
import type { SparcWorkingMemoryFact } from './sparcSessionContracts';
import { logistic, targetExpectancy, boltzmannProbabilities, boundedLogit, competitiveAssessmentFacts, competitiveCandidateFacts, selectCompetitiveActivation } from './sparcCompetitiveSelection';
import { createSparcDynamicInstructionRules } from './sparcDynamicInstructionRules';
import { fixedGainKnowledge, fixedGainObservations, projectFixedGainChoice } from './sparcFixedGainModel';

describe('Fixed-gain student model', () => {
  it('keeps the evaluated bars distinct from the tracer forecast and reverses misconception support', () => {
    const facts = [
      { factType: 'learningTarget.score', slots: { clusterKC: 'a', coverage: .6 } },
      { factType: 'diagnostic.misconceptionScore', slots: { id: 'm', supportStrength: .4 } },
      { factType: 'instructional.modelObservation', slots: { targetKey: 'expectation:a', kind: 'initial', delta: boundedLogit(.2) } },
      { factType: 'instructional.modelObservation', slots: { targetKey: 'expectation:a', kind: 'gain', delta: 1.4 } },
    ];
    const action = 'instruction.dynamic.question.text';
    const { tracer, ...expectation } = projectFixedGainChoice(facts, { targetKind: 'expectation', targetId: 'a' }, action);
    const { tracer: unseen, ...misconception } = projectFixedGainChoice(facts, { targetKind: 'misconception', targetId: 'm' }, action);
    assert.equal(unseen.expectedSeconds, 18);
    assert.equal(tracer.probabilityCorrect, logistic(boundedLogit(.2) + 1.4));
    assert.equal(tracer.expectedSeconds, 10 + 10 * (1 - tracer.probabilityCorrect));
    assert.deepEqual(expectation, misconception);
    assert.equal(expectation.before, logistic(boundedLogit(.6)), 'question-only text has zero assistance');
    assert.equal(expectation.best, logistic(boundedLogit(.6) + 2.8));
  });
  it('projects each fixed award from assisted mastery without changing the stored award', () => {
    const facts = [{ factType: 'instructional.activeCycle',
      slots: { status: 'active', targetKey: 'expectation:a', targetKind: 'expectation', targetId: 'a' } }];
    const target = { targetKind: 'expectation', targetId: 'a' };
    for (const [format, correctGain, incorrectGain] of [
      ['text', 2.8, 1.4], ['cloze', 2.1, 1.05], ['multiple-choice', 1.4, 0.7], ['true-false', 0.7, 0.35],
    ] as const) {
      const direct = projectFixedGainChoice(facts, target, `instruction.dynamic.question.${format}`);
      const assisted = projectFixedGainChoice(facts, target, `instruction.dynamic.explanation-question.${format}`);
      assert.ok(assisted.before > direct.before);
      assert.ok(assisted.best > direct.best);
      assert.ok(assisted.worst > direct.worst);
      for (const choice of [direct, assisted]) {
        assert.equal(choice.bestGain, correctGain);
        assert.equal(choice.worstGain, incorrectGain);
        assert.ok(Math.abs(choice.best - logistic(boundedLogit(choice.before) + correctGain)) < 1e-9);
        assert.ok(Math.abs(choice.worst - logistic(boundedLogit(choice.before) + incorrectGain)) < 1e-9);
      }
      for (const [correct, delta] of [[true, correctGain], [false, incorrectGain]] as const) {
        const observations = fixedGainObservations(facts, 'answer', format, correct);
        assert.equal(observations.at(-1)?.slots?.delta, delta);
        assert.equal(fixedGainKnowledge([...facts, ...observations], 'expectation:a'), logistic(boundedLogit(.2) + delta));
        const next = fixedGainObservations([...facts, ...observations], 'next-answer', format, correct);
        assert.equal(next.length, 1, 'later awards do not add a second initialization');
      }
    }
  });
});

describe('Competitive target and replay contracts', () => {
  it('floors replayed assessments without losing literal changes or delaying recovery above the floor', () => {
    let history: SparcWorkingMemoryFact[] = [];
    const key = 'expectation:a';
    for (const [index, coverage] of [0, 0, .1, .15, .3, .7].entries()) {
      const observed = competitiveAssessmentFacts({ facts: history,
        scoreFacts: [{ factType: 'learningTarget.score', slots: { clusterKC: 'a', coverage } }],
        snapshotId: `floor-${index}`, coverageThreshold: .8, misconceptionThreshold: .2 });
      history.push(...observed);
      const replayed = JSON.parse(JSON.stringify(history));
      assert.ok(Math.abs(logistic(targetExpectancy(replayed, key)) - Math.max(.2, coverage)) < 1e-9);
      const rawSum = history.filter(fact => fact.factType === 'instructional.modelObservation')
        .reduce((sum, fact) => sum + Number(fact.slots!.delta), 0);
      if (coverage === 0) assert.equal(history.length, 0, 'untouched targets need no model rows');
      else assert.ok(Math.abs(rawSum - boundedLogit(coverage)) < 1e-9);
    }
    assert.equal(history.filter(fact => fact.slots?.kind === 'initial').length, 1);
  });
  it('omits unchanged model gains and completed OET values after replay', () => {
    const scoreFacts = [{ factType: 'learningTarget.score', slots: { clusterKC: 'a', coverage: .9 } }];
    const params = { scoreFacts, snapshotId: 'first', coverageThreshold: .8, misconceptionThreshold: .2 };
    const first = competitiveAssessmentFacts({ ...params, facts: [] });
    assert.deepEqual(competitiveAssessmentFacts({ ...params, snapshotId: 'next', facts: JSON.parse(JSON.stringify(first)) }), []);
  });
  it('orients only detected misconceptions and permits negative model changes', () => {
    const score = (supportStrength: number) => [{ factType: 'diagnostic.misconceptionScore', slots: { id: 'm', supportStrength } }];
    const observe = (facts: SparcWorkingMemoryFact[], support: number, snapshotId: string) => competitiveAssessmentFacts({facts, scoreFacts: score(support), snapshotId, coverageThreshold: .8, misconceptionThreshold: .2});
    assert.equal(observe([], 0, 'zero').length, 0);
    const first = observe([], .7, 'first');
    assert.ok(Math.abs(logistic(targetExpectancy(first, 'misconception:m')) - .3) < 1e-9);
    const regression = observe(first, .9, 'regression');
    assert.ok(Number(regression[0]!.slots?.delta) < 0);
    const history = [...first, ...regression];
    assert.ok(Math.abs(logistic(targetExpectancy(history, 'misconception:m')) - .2) < 1e-9);
    const complete = observe(history, .1, 'complete');
    assert.ok(complete.some(fact => fact.factType === 'instructional.oet'));
    const candidate = {factType: 'instructional.candidate', slots: {targetKind: 'misconception', targetKey: 'misconception:m', currentValue: .1, goalValue: .2, eligible: false}};
    assert.equal(competitiveCandidateFacts([...history, ...complete, candidate], Math.log(4)).at(-1)!.slots?.eligible, false);
  });
  it('preserves stable Boltzmann probabilities, ties, and activation ordering for categorized agent moves', () => {
    assert.deepEqual(boltzmannProbabilities([-1000, -1000], .1), [.5, .5]);
    assert.ok(boltzmannProbabilities([-2, -1], .001)[1]! > .9999);
    assert.throws(() => boltzmannProbabilities([0], 0), /positive temperature/);
    const rules = createSparcDynamicInstructionRules('agent').filter(rule => rule.module === 'dialogue.instructional-competition');
    const activations = rules.slice(0, 2).map((rule, i) => ({ ruleId: rule.id, assertedFacts: [], persistentAssertedFacts: [], persistentAssertedFactIdentitySlots: [], writes: [], messages: [], modelPracticeObservations: [], classifications: [], credits: [], terminatesProductionPhase: false, bindings: {
      targetKey: 'expectation:a', expectancyLogit: boundedLogit(.2), assistance: i ? 3 : 2.5, oetLogit: Math.log(4),
    } }));
    const selected = selectCompetitiveActivation(activations, rules, () => .7)!;
    assert.equal(selected.bindings.temperature, .2);
    const utilities = activations.map(activation => -Math.abs(activation.bindings.expectancyLogit
      + activation.bindings.assistance - activation.bindings.oetLogit));
    assert.ok(Math.abs(Number(selected.bindings.selectionProbability)
      - boltzmannProbabilities(utilities, .2)[activations.findIndex(activation => activation.ruleId === selected.ruleId)]!) < 1e-12);
    assert.deepEqual(selected, selectCompetitiveActivation([...activations].reverse(), rules, () => .7));
    assert.ok(Number(selected.bindings.selectionProbability) > 0);
    assert.throws(() => selectCompetitiveActivation([...activations, { ...activations[0]!, bindings: { ...activations[0]!.bindings, targetKey: 'expectation:b' } }], rules), /share one instructional target/);
  });
});
