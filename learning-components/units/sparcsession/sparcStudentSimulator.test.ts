import { strict as assert } from 'node:assert';
import { commitSparcTrialDisplayAutoTutorRules } from './sparcTrialDisplayRuntimeBridge';
import { replaySparcHistory } from './sparcStateReplay';
import { buildSparcWorkingMemoryFacts } from './sparcWorkingMemoryFacts';
import { savedSparcQuestions } from './sparcMultipleChoiceQuestion';
import type { SparcCanonicalHistoryExtension, SparcCanonicalHistoryRecord, SparcWorkingMemoryFact } from './sparcSessionContracts';
import { SPARC_CATEGORIZED_AGENT_POLICY_ID, SPARC_CATEGORIZED_STUDENT_POLICY_ID } from '../../runtime/sparcInstructionalPolicies';
import { createSparcStudentSimulator, type SparcMockRun } from './sparcStudentSimulator';
import { boundedLogit, logistic } from './sparcCompetitiveSelection';
import { projectFixedGainChoice } from './sparcFixedGainModel';
import { SPARC_FIXED_GAINS } from './sparcMoveParameters';
import { SPARC_SIMULATION_DEFAULTS } from '../../runtime/sparcSimulationModel';
import { modeledTurnSeconds } from './sparcSimulatedLearning';
import { SPARC_CATEGORIZED_MENU_OPTIONS } from './sparcDynamicInstructionRules';
import type { SparcUtteranceGenerator } from './sparcAutoTutorRuleRuntime';
import type { SparcTrialDisplay } from '../../trial-displays/sparc/SparcTrialDisplayAdapter';

const student = SPARC_CATEGORIZED_STUDENT_POLICY_ID;
const agent = SPARC_CATEGORIZED_AGENT_POLICY_ID;
function fixture(policyId: string) {
  const ids = ['a', 'b'];
  const display: SparcTrialDisplay = {
    pageKey: 'preview', schema: 'tutorscript-sparc/2.0', unitType: 'sparc-autotutor-dialogue',
    instructionalController: { adapterId: 'sparc-autotutor-v1', policyId, policyVersion: 1, learningPreview: true },
    autoTutorTargets: { expectations: ids.map(clusterKC => ({ clusterKC, text: 'Explain ' + clusterKC, category: 'model' })), misconceptions: [] },
    clusterTargets: ids.map((clusterKC, clusterIndex) => ({ clusterKC, clusterIndex })),
    workingMemoryFacts: [{ factType: 'dialogue.source', slots: { topic: 'The lesson topic' } },
      ...ids.map(clusterKC => ({ factType: 'kcGraph.node', slots: { clusterKC, centrality: .5 } })),
      ...ids.map((sourceClusterKC, i) => ({ factType: 'kcGraph.relationship', slots: { sourceClusterKC, targetClusterKC: ids[1-i], strength: .5 } }))],
    nodes: [{ id: 'learner-response-input', nodeType: 'atomic', atomType: 'text-input' },
      { id: 'learner-response-submit', nodeType: 'atomic', atomType: 'button', label: 'Submit', value: 'submit' }],
  };
  const run: SparcMockRun = { sessionID: 'example', TDFId: 'test', pageKey: 'preview', policyId, levelUnit: 0,
    initial: { a: .04, b: .85 }, model: SPARC_SIMULATION_DEFAULTS, personas: {}, records: [] };
  return { run, display };
}

const generateTutorUtterance: SparcUtteranceGenerator = async request => {
  assert.notEqual(request.targetType, 'feedback');
  assert.equal(request.learningPreview, true);
  assert.equal(request.learnerText, undefined);
  assert.equal(request.plannerState, undefined);
  assert.equal(request.selectionDiagnostic, undefined);
  assert.ok(request.dialogueHistory?.every(row => row.role === 'tutor' && ['explanation', 'richContent', 'question'].includes(String(row.component))));
  const { responseFormat, components } = request.moveDefinition;
  const explanation = components!.includes('explanation') ? 'An explanation.' : null;
  const richContent = components!.includes('richContent') ? 'A worked example.' : null;
  const question = responseFormat === 'cloze' ? 'The missing word is _____.' : 'Which case applies?';
  const choices = responseFormat === 'true-false' ? [{ id: 'true', label: 'True', correct: false }, { id: 'false', label: 'False', correct: true }]
    : responseFormat === 'multiple-choice' ? ['a', 'b', 'c'].map(id => ({ id, label: id, correct: id === 'b' })) : undefined;
  if (explanation) await request.onInstructionCheckpoint!({ stage: 'accepted', content: { text: explanation, ...(richContent ? { support: { text: richContent } } : {}) } });
  const key = choices ? { choices } : { referenceAnswer: responseFormat === 'cloze' ? 'example' : 'The first case applies.' };
  await request.onInstructionComponent!('question', question, undefined, key);
  return { question, explanation, richContent, ...key };
};
const tutor = { generateTutorUtterance, orientationMode: 'off' as const, hasTable: () => false };
const save = async () => {};
describe('SPARC preview simulator', () => {
  it('uses the same simulated crowd for the tutor and a separate student equation through replay', async () => {
    const { run, display } = fixture(student);
    run.crowdPrior = ['a', 'b'].map(id => [id, { correctCount: 2, incorrectCount: 1 }]);
    display.workingMemoryFacts!.push({ factType: 'practice.crowd', slots: {
      targetKey: 'expectation:a', counts: { correctCount: 50, incorrectCount: 0 },
    } });
    Object.assign(display.instructionalController!, {
      calculateProbability: 'p.y=p.crowdStimLogit;p.probability=1/(1+Math.exp(-p.y));return p;',
      simulateProbability: 'p.y=-p.crowdStimLogit;p.probability=1/(1+Math.exp(-p.y));return p;',
    });
    const sim = createSparcStudentSimulator(display, run, tutor, save, () => 0);
    assert.ok(sim.inspect().knowledge.every(k => Math.abs(k.estimated - .6) < 1e-12 && Math.abs(k.actual - .4) < 1e-12));
    await sim.step();
    await sim.step();
    assert.ok(Math.abs(sim.inspect().probability! - .4) < 1e-12);
    await sim.step();
    const result = sim.inspect();
    const trial = result.trials[0]!;
    assert.ok(trial.correct);
    assert.ok(Math.abs(trial.estimated - 2/3) < 1e-12);
    assert.ok(Math.abs(trial.actual - 1/3) < 1e-12);
    const resumed = createSparcStudentSimulator(display, structuredClone(sim.snapshot()), tutor, save);
    assert.deepEqual(resumed.inspect().trials, result.trials);
    assert.deepEqual(resumed.inspect().knowledge, result.knowledge);
  });

  it('chooses only unassisted text or a maximal success option and keeps the rule on resume', async () => {
    for (const [menuStrategy, draw, action, assistance] of [
      ['unassisted-text', .99, 'question.text', 0],
      ['maximum-success', 0, 'explanation-rich-question.true-false', 2.75],
      ['maximum-success', .99, 'explanation-visual-question.true-false', 2.75],
    ] as const) {
      const { run, display } = fixture(student);
      run.menuStrategy = menuStrategy;
      const sim = createSparcStudentSimulator(display, run, tutor, save);
      await sim.step();
      const resumed = createSparcStudentSimulator(display, sim.snapshot(), tutor, save, () => draw);
      await resumed.step();
      assert.equal(resumed.inspect().question?.action, 'instruction.dynamic.' + action);
      await resumed.step();
      assert.equal(resumed.inspect().trials[0]!.assistance, assistance);
      assert.equal(resumed.snapshot().menuStrategy, menuStrategy);
    }
  });

  it('shares the discount and separates predicted and realized time across all 16 choices and both outcomes', async () => {
    const moves = SPARC_CATEGORIZED_MENU_OPTIONS.filter(o => o.id !== 'next-target');
    assert.equal(moves.length, 16);
    const offsets = { text: 0, cloze: .25, 'multiple-choice': .5, 'true-false': .75 };
    for (const [index, move] of moves.entries()) for (const correct of [true, false]) {
      const { run, display } = fixture(student);
      run.model = { proficiencyOffset: -.6, learningRateMultiplier: 1.25, assistanceDiscount: .5 };
      const format = move.id.split('.').at(-1) as keyof typeof offsets;
      const support = move.id.startsWith('question.') ? 0 : move.id.startsWith('explanation-question.') ? 1 : 2;
      const draws = [(index + .5) / moves.length, correct ? 0 : .999999];
      const sim = createSparcStudentSimulator(display, run, tutor, save, () => draws.shift() ?? 0);
      await sim.step();
      await sim.step();
      const question = sim.inspect().question!;
      const start = boundedLogit(run.initial[String(question.targetId)]!) - .6;
      assert.equal(sim.inspect().probability, logistic(start + (support + offsets[format])));
      const view = sim.inspect();
      const projection = projectFixedGainChoice(buildSparcWorkingMemoryFacts({ document: view.document, replayState: view.replayState }),
        { targetKind: 'expectation', targetId: String(question.targetId) }, String(question.action), view.assistanceDiscount);
      const predicted = logistic(boundedLogit(.2) + (support + offsets[format]));
      const planned = move.id.startsWith('explanation-visual-question.') ? 30 : support ? 20 : 10;
      assert.notEqual(predicted, view.probability);
      assert.equal(projection.tracer.probabilityCorrect, predicted);
      assert.equal(projection.tracer.expectedSeconds, planned + 10 * (1 - predicted));
      await sim.step();
      const result = sim.inspect();
      const row = result.trials[0]!;
      const base = SPARC_FIXED_GAINS[format][correct ? 'correct' : 'incorrect'];
      assert.equal(row.correct, correct);
      const shared = base / (1 + .5 * support);
      assert.equal(row.estimatedGain, shared);
      assert.equal(row.gain, 1.25 * shared);
      assert.equal(correct ? projection.bestGain : projection.worstGain, shared);
      assert.equal(row.actual, logistic(start + row.gain));
      assert.equal(row.estimated, logistic(boundedLogit(.2) + shared));
      // This generator delivers plain written support even for a visual action.
      assert.equal(row.modeledSeconds, (support ? 20 : 10) + (correct ? 0 : 10));
      assert.equal(result.totalSeconds, row.modeledSeconds);
      const restored = createSparcStudentSimulator(display, structuredClone(sim.snapshot()), tutor, save);
      assert.deepEqual(restored.inspect().trials, result.trials);
    }
  });
  for (const policy of [agent, student]) it('keeps matched learners and tracers aligned through mastery under ' + policy, async () => {
    const { run, display } = fixture(policy);
    run.initial = { a: .2, b: .2 };
    run.model = { ...SPARC_SIMULATION_DEFAULTS, assistanceDiscount: .5 };
    const sim = createSparcStudentSimulator(display, run, tutor, save, () => .55);
    for (let i = 0; i < 60 && !sim.inspect().complete; i++) await sim.step();
    const result = sim.inspect();
    assert.ok(result.complete);
    for (const row of result.trials) {
      assert.equal(row.estimatedGain, row.gain);
      assert.equal(row.estimated, row.actual);
    }
    assert.ok(result.knowledge.every(k => k.actual >= .8 && Math.abs(k.actual - k.estimated) < 1e-12));
    const resumed = createSparcStudentSimulator(display, structuredClone(sim.snapshot()), tutor, save);
    assert.deepEqual(resumed.inspect().knowledge, result.knowledge);
  });
  it('charges review once per miss regardless of instruction, library origin or multiple visuals', () => {
    const text = { value: 'Example' }, table = { value: 'Table' }, figure = { figure: {}, value: 'Image' };
    const hasTable = (value: string) => value === 'Table';
    for (const source of ['generated', 'retrieved']) {
      const explanation = { value: 'Explanation', source };
      for (const [nodes, hit, miss] of [
        [[], 10, 20],
        [[explanation, text], 20, 30],
        [[explanation, table], 30, 40],
        [[explanation, figure], 30, 40],
        [[table, figure], 30, 40],
      ] as const) {
        assert.equal(modeledTurnSeconds(nodes, hasTable, true), hit);
        assert.equal(modeledTurnSeconds(nodes, hasTable, false), miss);
      }
    }
  });
  it('retains the original tutor gain for runs predating student outcomes and rejects missing new outcomes', async () => {
    const { run, display } = fixture(agent);
    const sim = createSparcStudentSimulator(display, run, tutor, save, () => .99);
    await sim.step();
    await sim.step();
    const prior = structuredClone(sim.snapshot());
    for (const row of prior.records) delete (row.sparc as Record<string, unknown>).mockOutcome;
    assert.throws(() => createSparcStudentSimulator(display, prior, tutor, save).inspect(), /Missing saved student/);
    prior.model = null;
    const restored = createSparcStudentSimulator(display, prior, tutor, save).inspect();
    assert.deepEqual(restored.knowledge, sim.inspect().knowledge);
    assert.equal(restored.totalSeconds, null);
  });
  for (const [format, correct, input, distractor] of [
    ['text', true, 'The first case applies.'], ['text', false, ''],
    ['cloze', true, 'example'], ['cloze', false, ''],
    ['true-false', true, 'False'], ['true-false', false, 'True'],
    ['multiple-choice', true, 'b'], ['multiple-choice', false, 'a', .4999], ['multiple-choice', false, 'c', .5],
  ] as const) it(`saves ${format} ${correct ? 'hit' : 'miss'} as "${input}" and restores the exact response`, async () => {
    const { run, display } = fixture(student);
    const moves = SPARC_CATEGORIZED_MENU_OPTIONS.filter(option => option.id !== 'next-target');
    const index = moves.findIndex(option => option.id === 'question.' + format);
    assert.ok(index >= 0);
    const draws = [(index + .5) / moves.length, correct ? 0 : .999999];
    if (distractor !== undefined) draws.push(distractor);
    const sim = createSparcStudentSimulator(display, run, tutor, save, () => {
      assert.ok(draws.length, 'Unexpected additional draw');
      return draws.shift()!;
    });
    await sim.step();
    await sim.step();
    const question = sim.inspect().question!;
    const resumed = createSparcStudentSimulator(display, structuredClone(sim.snapshot()), tutor, save, () => {
      assert.ok(draws.length, 'Unexpected additional draw');
      return draws.shift()!;
    });
    const problemStartTime = Date.now() - 1000;
    await resumed.step({ questionId: String(question.id), problemStartTime });
    assert.equal(resumed.snapshot().records.find(r => r.action === 'sparc-submission')?.problemStartTime, problemStartTime);
    assert.equal(draws.length, 0);
    const trial = resumed.inspect().trials[0]!;
    const assessment = resumed.inspect().replayState.transitions.find(t => t.transitionId.endsWith(':assessment'))!;
    const facts = assessment.writes.map(w => w.value as SparcWorkingMemoryFact);
    for (const type of ['session.turnState', 'controller.completionState']) {
      assert.equal(facts.find(f => f.factType === type)?.slots?.turnCount, 1);
    }
    assert.equal(trial.correct, correct);
    assert.equal(trial.response, input);
    assert.equal(trial.modeledSeconds, correct ? 10 : 20);
    assert.equal(trial.gain, SPARC_FIXED_GAINS[format][correct ? 'correct' : 'incorrect']);
    const event = resumed.inspect().replayState.transitions.find(t => t.transitionId.endsWith(':submission'))!.event;
    assert.equal(event.payload?.input, input);
    assert.equal(event.payload?.questionId, question.id);
    if (input === '') {
      // Wire compression omits nested blank strings. Older saved misses had no review cost.
      const saved = structuredClone(resumed.snapshot());
      for (const record of saved.records) {
        const { stateTransition, mockOutcome } = record.sparc as SparcCanonicalHistoryExtension;
        const payload = stateTransition?.event.payload;
        if (payload?.input === '') Reflect.deleteProperty(payload, 'input');
        if (mockOutcome) Object.assign(mockOutcome, { modeledSeconds: 10 });
      }
      const reopened = createSparcStudentSimulator(display, saved, tutor, save).inspect();
      assert.equal(reopened.trials[0]!.response, '');
      assert.equal(reopened.totalSeconds, 10);

      // Reopen a pre-fix history whose saved turn counters excluded this miss.
      const { document, replayState } = structuredClone(resumed.inspect());
      const counters = ['session.turnState', 'controller.completionState'];
      for (const cell of Object.values(replayState.cells)) {
        const fact = cell.value as SparcWorkingMemoryFact;
        if (counters.includes(fact?.factType)) Object.assign(fact.slots!, { turnCount: 0 });
      }
      const restored = buildSparcWorkingMemoryFacts({ document, replayState });
      for (const type of counters) assert.equal(restored.find(f => f.factType === type)?.slots?.turnCount, 1);
    }
    if (format === 'multiple-choice' || format === 'true-false') {
      assert.equal(event.payload?.choiceId, input.toLowerCase());
      assert.equal(event.source.nodeId, question.id + ':answer:' + input.toLowerCase());
    } else {
      assert.equal(event.payload?.choiceId, undefined);
      assert.ok(question.referenceAnswer);
    }
  });
  it('rejects non-preview lessons, incomplete vectors, invalid probabilities and real-user rows', () => {
    const { run, display } = fixture(agent);
    for (const initial of [{ a: .5 }, { a: .1, b: 1.1 }, { a: NaN, b: .5 }]) {
      assert.throws(() => createSparcStudentSimulator(display, { ...run, initial } as SparcMockRun, tutor, save));
    }
    const wrong = { ...run, records: [{ userId: 'real-user' }] } as SparcMockRun;
    assert.throws(() => createSparcStudentSimulator(display, wrong, tutor, save), /different run/);
    display.instructionalController!.learningPreview = false;
    assert.throws(() => createSparcStudentSimulator(display, run, tutor, save), /preview/);
  });
  it('keeps assessed coverage separate from gains on ordinary agent preview answers', async () => {
    const { display, run } = fixture(agent);
    const options = {
      display, pageKey: run.pageKey, priorHistoryRecords: run.records,
      core: { userId: 'learner', TDFId: run.TDFId, levelUnit: 0, sessionID: run.sessionID },
      orientationMode: 'off' as const,
      generateTutorUtterance: ((request) => {
        if (request.targetType === 'feedback') {
          assert.ok(request.learnerText);
          return 'Feedback';
        }
        if (run.records.some(row => (row.sparc as { stateTransition: { transitionId: string } }).stateTransition.transitionId.endsWith(':assessment'))) {
          assert.ok(request.dialogueHistory?.some(entry => entry.component === 'question'));
        }
        return generateTutorUtterance(request);
      }) as SparcUtteranceGenerator,
      scoreLearnerResponse: () => ({ learnerContribution: { type: 'answer' as const }, answerCorrect: false,
        learningTargetScores: [{ clusterKC: 'a', coverage: 1 }, { clusterKC: 'b', coverage: 1 }] }),
      history: {
        writeCanonicalHistory: async (row: SparcMockRun['records'][number]) => { run.records.push(row); },
        writeCanonicalHistoryBatch: async (rows: readonly SparcMockRun['records'][number][]) => { run.records.push(...rows); },
      },
    };
    await commitSparcTrialDisplayAutoTutorRules(options);
    const question = savedSparcQuestions(replaySparcHistory(run.records)).at(-1)!;
    const choice = (question.choices as { id: string }[] | undefined)?.[0];
    const node = choice ? String(question.id) + ':answer:' + choice.id : 'learner-response-input';
    const shown = Date.now() - 500;
    await commitSparcTrialDisplayAutoTutorRules({ ...options, result: { timestamp: Date.now(), triggeredBy: node,
      questionPresentation: { questionId: String(question.id), problemStartTime: shown, turnStartTime: shown - 500,
        ...(choice ? {} : { firstInputTime: shown + 100 }) },
      submittedNodes: { [node]: choice ? choice.id : 'Attempt' } } });
    const answer = run.records.find(r => r.action === 'sparc-submission') as SparcCanonicalHistoryRecord;
    assert.equal(answer.problemStartTime, shown);
    assert.equal(answer.sparc?.stateTransition?.event.payload?.turnStartTime, shown - 500);
    assert.equal(answer.CFStartLatency, choice ? answer.time - shown : 100);
    assert.equal(answer.responseDuration, choice ? 0 : answer.time - shown - 100);
    const replay = replaySparcHistory(run.records);
    const facts = Object.values(replay.cells).map(cell => cell.value as SparcWorkingMemoryFact);
    const model = facts.filter(f => f.factType === 'instructional.modelObservation');
    assert.equal(model.length, 2);
    assert.ok(model.every(f => f.slots?.targetId === question.targetId));
    assert.equal(model.find(f => f.slots?.kind === 'gain')?.slots?.correct, false);
    assert.equal(savedSparcQuestions(replay).length, 2);
  });
  it('resumes a submitted outcome without resampling or duplicating the gain', async () => {
    const { run, display } = fixture(student);
    const sim = createSparcStudentSimulator(display, run, tutor, async next => {
      const last = next.records.at(-1)!.sparc as { stateTransition: { transitionId: string } };
      if (last.stateTransition.transitionId.endsWith(':assessment')) throw new Error('Storage interrupted');
    }, () => .9999);
    await sim.step();
    await sim.step();
    await assert.rejects(sim.step(), /Storage interrupted/);
    assert.equal(sim.inspect().trials.length, 0);
    const resumed = createSparcStudentSimulator(display, structuredClone(sim.snapshot()), tutor, save, () => { throw new Error('Resampled'); });
    await resumed.step();
    assert.equal(resumed.inspect().trials.length, 1);
    assert.equal(resumed.inspect().trials[0]!.correct, false);
    assert.equal(resumed.inspect().trials[0]!.gain, SPARC_FIXED_GAINS['true-false'].incorrect);
  });
  it('reuses an accepted assessment when the next agent question fails', async () => {
    const { run, display } = fixture(agent);
    let first = true;
    const sim = createSparcStudentSimulator(display, run, { ...tutor, generateTutorUtterance(request) {
      if (!first) throw new Error('Interrupted generation');
      first = false;
      return generateTutorUtterance(request);
    } }, save, () => .99999);
    await sim.step();
    await assert.rejects(sim.step(), /Interrupted generation/);
    const before = sim.inspect();
    assert.equal(before.trials.length, 1);
    const resumed = createSparcStudentSimulator(display, structuredClone(sim.snapshot()), tutor, save, () => { throw new Error('Resampled'); });
    await resumed.step();
    assert.deepEqual(resumed.inspect().trials, before.trials);
    assert.deepEqual(resumed.inspect().knowledge, before.knowledge);
    assert.ok(resumed.inspect().question);
  });
  for (const policy of [agent, student]) it('finishes two KCs with one fixed gain per outcome under ' + policy, async () => {
    const { run, display } = fixture(policy);
    let index = 0;
    const random = () => [0, .999, .3, .9, .55, .001, .8, .999][index++ % 8]!;
    const sim = createSparcStudentSimulator(display, run, tutor, save, random);
    let forecasts = 0;
    for (let step = 0; step < 40 && !sim.inspect().complete; step++) {
      const { document, replayState, question, knowledge, assistanceDiscount, probability } = sim.inspect();
      if (question) {
        const targetId = String(question.targetId);
        const { tracer } = projectFixedGainChoice(buildSparcWorkingMemoryFacts({ document, replayState }),
          { targetKind: 'expectation', targetId }, String(question.action), assistanceDiscount);
        const estimate = knowledge.find(kc => kc.id === targetId)!.estimated;
        const predicted = logistic(boundedLogit(estimate) + Number(question.assistance));
        assert.ok(Math.abs(tracer.probabilityCorrect - predicted) < 1e-10);
        assert.notEqual(tracer.probabilityCorrect, probability);
        forecasts++;
      }
      await sim.step();
    }
    const result = sim.inspect();
    assert.ok(result.complete);
    assert.equal(forecasts, result.trials.length);
    assert.equal(result.totalSeconds, result.trials.reduce((sum, trial) => sum + trial.modeledSeconds!, 0));
    for (const type of ['session.turnState', 'controller.completionState']) {
      const fact = Object.values(result.replayState.cells).map(cell => cell.value as SparcWorkingMemoryFact)
        .find(f => f?.factType === type);
      assert.equal(fact?.slots?.turnCount, result.trials.length);
    }
    for (const kc of result.knowledge) {
      const rows = result.trials.filter(t => t.id === kc.id);
      let total = 0;
      for (const row of rows) {
        const format = String(row.action).split('.').at(-1) as keyof typeof SPARC_FIXED_GAINS;
        assert.equal(row.gain, SPARC_FIXED_GAINS[format][row.correct ? 'correct' : 'incorrect']);
        assert.ok(Math.abs(row.probability - logistic(boundedLogit(run.initial[kc.id]!) + total + Number(row.assistance))) < 1e-10);
        assert.ok(logistic(boundedLogit(.2) + total) < .8);
        total += row.gain;
      }
      assert.ok(kc.estimated >= .8);
      assert.ok(Math.abs(kc.estimated - logistic(boundedLogit(.2) + total)) < 1e-10);
      assert.ok(Math.abs(kc.actual - logistic(boundedLogit(run.initial[kc.id]!) + total)) < 1e-10);
    }
    assert.ok(sim.snapshot().records.every(r => r.userId === 'mock-example'));
    assert.deepEqual(createSparcStudentSimulator(display, structuredClone(sim.snapshot()), tutor, save).inspect(), result);
    await assert.rejects(sim.step(), /completed/);
  });
});
