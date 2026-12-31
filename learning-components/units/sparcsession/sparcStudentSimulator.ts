import { learningTime, simulatedTrialTiming } from '../../runtime/practiceEvidence';
import { SPARC_TIME_COSTS_SECONDS } from './sparcMoveParameters';
import { derivedSeed, simulationRandom, generatorVersion, type Population } from '../../runtime/simulationPopulation';
import { normalizeClusterKC } from '../../runtime/sharedModelPracticeIdentity';
import { observeSparcFeedback, type SparcFeedbackObserver } from './sparcStateTransitionHistory';
import { sparcSubmissionTiming, type SparcQuestionPresentation } from '../../runtime/sparcReporting';
import type { SparcPersonas } from '../../runtime/sparcPersonas';
import type { CanonicalHistoryRecord } from '../../runtime/historyEnvelope';
import type { SparcTrialDisplay } from '../../trial-displays/sparc/SparcTrialDisplayAdapter';
import { resolveSparcLearningPreview } from '../../runtime/sparcLearningPreviewConfig';
import { boundedLogit, logistic, SPARC_COMPETITIVE_DEFAULTS, targetExpectancy } from './sparcCompetitiveSelection';
import { createSparcPredictor, sparcTrialEvidence } from './sparcPracticePrediction';
import { sampleCorrectness } from '../../models/adaptive-logistic/practicePrediction';
import type { PracticeEvidence } from '../../runtime/practiceEvidence';
import { SPARC_FIXED_GAIN_CRITERION, fixedGainKnowledge } from './sparcFixedGainModel';
import { commitSparcInstructionalCycle, currentSparcMenu, type MenuOption } from './sparcInstructionalCycle';
import { createSparcAuthoredDocumentFromTrialDisplay, requireSparcDialogueProblemStatement } from './sparcTrialDisplayRuntimeBridge';
import { replaySparcDocumentHistory } from './sparcDocumentReplay';
import { buildSparcWorkingMemoryFacts } from './sparcWorkingMemoryFacts';
import { parseSparcQuestionChoices, savedSparcInstructionNodes } from './sparcMultipleChoiceQuestion';
import { addCrowdAnswer, type CrowdSnapshot } from '../../runtime/stimulusCrowd';
import { initialStudentLogit, parseSparcSimulationModel, savedStudentGain, SPARC_SIMULATION_DEFAULTS, type SparcSimulationModel } from '../../runtime/sparcSimulationModel';
import { modeledTurnSeconds, studentLearningGain } from './sparcSimulatedLearning';
import { parseSparcMenuStrategy, type SparcMenuStrategy } from '../../runtime/sparcSimulationStrategy';
import { isSparcChoiceFormat, requireSparcReferenceAnswer } from '../../runtime/sparcTargetCategories';
import { SPARC_CATEGORIZED_MOVE_DEFINITIONS } from './sparcMoveDefinitions';
import type { SparcCanonicalHistoryExtension, SparcInterfaceEvent, SparcWorkingMemoryFact } from './sparcSessionContracts';
import type { SparcAutoTutorRuleTurnParams } from './sparcAutoTutorRuleRuntime';

export type SparcMockBatch = {
  id: string;
  position: number;
  total: number;
  nextSessionID?: string;
};

export type SparcMockRun = {
  simulatedStart?: number;
  population?: Population;
  student?: Population['students'][number];
  timing?: Parameters<typeof modeledTurnSeconds>[3];
  batch?: SparcMockBatch;
  crowdPrior?: CrowdSnapshot;
  menuStrategy?: SparcMenuStrategy;
  sessionID: string;
  TDFId: string;
  levelUnit: number;
  pageKey: string;
  policyId: string;
  initial: Record<string, number>;
  /** null identifies runs created before separate student gains were recorded. */
  model: SparcSimulationModel | null;
  /** null identifies older runs for which no persona settings were recorded. */
  personas: SparcPersonas | null;
  records: CanonicalHistoryRecord[];
};

type Tutor = Pick<SparcAutoTutorRuleTurnParams, 'generateTutorUtterance' | 'generateOrientation' | 'orientationMode'>
  & { hasTable: (text: string) => boolean };

function selectSimulatedMenuMove(options: readonly MenuOption[], strategy: SparcMenuStrategy, random: () => number) {
  const moves = options.filter(option => option.id !== 'next-target');
  if (strategy === 'unassisted-text') return moves.find(option => option.id === 'question.text');
  if (strategy === 'random') return moves[Math.floor(random() * moves.length)];

  // On a single KC, assisted probability increases monotonically with total assistance.
  const scores = moves.map(option => {
    const move = SPARC_CATEGORIZED_MOVE_DEFINITIONS.find(definition => definition.moveId === option.action);
    if (move?.assistance === undefined) throw new Error('Missing assistance for an offered SPARC move');
    return move.assistance;
  });
  const maximum = Math.max(...scores);
  const tied = moves.filter((_, i) => scores[i] === maximum);
  return tied[Math.floor(random() * tied.length)];
}

export function createSparcStudentSimulator(display: SparcTrialDisplay, run: SparcMockRun, tutor: Tutor,
  save: (snapshot: SparcMockRun) => Promise<void>, draw = Math.random, onProgress?: () => void, onFeedback?: SparcFeedbackObserver) {
  const { pageKey, policyId, TDFId, sessionID, levelUnit } = run;
  const menuStrategy = parseSparcMenuStrategy(policyId, run.menuStrategy);
  if (!resolveSparcLearningPreview(display.instructionalController?.learningPreview, display.instructionalController?.policyId)
    || display.instructionalController?.policyId !== policyId || display.pageKey !== pageKey || !sessionID) {
    throw new Error('Simulation requires the matching SPARC learning preview lesson');
  }
  const controller = display.instructionalController;
  // Only a whole-lesson run carries practice from earlier simulated units.
  const seedCrowd = new Map(run.crowdPrior);
  const baseFacts = (display.workingMemoryFacts ?? []) as readonly SparcWorkingMemoryFact[];
  display = { ...display, workingMemoryFacts: [
    ...baseFacts.filter(f => f.factType !== 'practice.crowd' && (run.simulatedStart !== undefined || f.factType !== 'practice.history')),
    ...Array.from(seedCrowd, ([id, counts]) => ({ factType: 'practice.crowd', slots: { targetKey: 'expectation:' + id, counts } })),
  ] };
  const document = createSparcAuthoredDocumentFromTrialDisplay({ pageKey, display });
  const problemStatement = requireSparcDialogueProblemStatement(display);
  const ids = new Set(document.autoTutorTargets!.expectations.map(target => target.clusterKC));
  const initial = new Map(Object.entries(run.initial));
  if (initial.size !== ids.size || [...ids].some(id => !initial.has(id))) throw new Error('Set one probability per authored KC');
  const population = run.population;
  if (population && population.version !== generatorVersion) throw new Error('Incompatible population generator');
  const student = run.student ?? population?.students[(run.batch?.position ?? 1) - 1];
  if (population && !student) throw new Error('Missing simulation participant');
  const costs: NonNullable<SparcMockRun['timing']> = run.timing ?? SPARC_TIME_COSTS_SECONDS;
  const modeled = (seconds: number, instruction: readonly Record<string, unknown>[], action: unknown, correct: boolean) => {
    const duration = modeledTurnSeconds(instruction, hasTable, correct, costs);
    const review = correct ? costs.feedback ?? 0 : costs.review;
    const presentation = (run.simulatedStart ?? 0) + Math.round((seconds + duration - review - costs.question) * 1000);
    const format = SPARC_CATEGORIZED_MOVE_DEFINITIONS.find(m => m.moveId === action)?.responseFormat;
    if (!format) throw new Error('Missing simulated response format');
    const times = simulatedTrialTiming(presentation, costs.question, isSparcChoiceFormat(format));
    return { ...times, presentation, duration, learned: learningTime(correct ? 'correct' : 'incorrect',
      presentation, times.submission, times.action, review > 0 ? times.submission : undefined) };
  };
  const items = new Map(population?.items.map(item => [item.id, item.kc_intercept]));
  const traits = (id: string) => {
    if (!student) return undefined;
    const kcIntercept = items.get(normalizeClusterKC(id));
    if (kcIntercept === undefined) throw new Error('Missing simulated KC ' + id);
    return { kcIntercept, studentIntercept: student.random_intercept };
  };
  const model = run.model === null ? SPARC_SIMULATION_DEFAULTS : parseSparcSimulationModel(run.model);
  const prior = new Map((display.workingMemoryFacts as SparcWorkingMemoryFact[] ?? [])
    .filter(f => f.factType === 'practice.history')
    .map(f => [String(f.slots?.targetKey), f.slots?.history as PracticeEvidence[]]));
  const source = controller.simulateProbability ?? controller.calculateProbability;
  const predict = createSparcPredictor(source);
  const predictTutor = controller.calculateProbability ? createSparcPredictor(controller.calculateProbability) : undefined;
  const initialEstimate = boundedLogit(SPARC_COMPETITIVE_DEFAULTS.initialExpectation);
  const starts = new Map([...initial].map(([id, value]) => [id, initialStudentLogit(value, source ? null : model)]));
  const { hasTable, ...tutorRuntime } = tutor;
  const core = { TDFId, sessionID, levelUnit, userId: 'mock-' + sessionID };
  if (run.records.some(row => row.userId !== core.userId || row.sessionID !== sessionID || row.TDFId !== TDFId
    || row.levelUnit !== levelUnit || (row.sparc as { pageKey?: string })?.pageKey !== pageKey)) {
    throw new Error('Mock history belongs to a different run');
  }
  let snapshot = run;
  let writing = Promise.resolve();
  // Feedback and instruction checkpoints may overlap. Publish only committed batches.
  const append = (records: readonly CanonicalHistoryRecord[]) => {
    const pending = writing.then(async () => {
      const next = { ...snapshot, records: [...snapshot.records, ...records] };
      await save(next);
      snapshot = next;
      for (const row of records) observeSparcFeedback(row, timing => append([timing]), onFeedback);
      if (records.some(row => ['sparc-assessment', 'sparc-feedback', 'sparc-orientation', 'sparc-accepted',
        'sparc-question', 'sparc-review-end'].includes(String(row.action)))) onProgress?.();
    });
    writing = pending.catch(() => {});
    return pending;
  };
  const state = () => {
    const replayState = replaySparcDocumentHistory(document, snapshot.records);
    const facts = buildSparcWorkingMemoryFacts({ document, replayState });
    const latest = replayState.transitions.at(-1);
    const pending = latest && !replayState.transitions.some(t => t.transitionId === latest.event.eventId + ':cycle') ? latest.event : undefined;
    const complete = !pending && facts.some(f => f.factType === 'controller.completionState' && f.slots?.completed === true);
    const menu = currentSparcMenu(replayState)?.slots;
    const nodes = savedSparcInstructionNodes(replayState);
    const questions = nodes.filter(node => String(node.id).endsWith(':question'));
    const recordsByTransition = new Map(snapshot.records.flatMap(record => {
      const { stateTransition, mockOutcome } = record.sparc as SparcCanonicalHistoryExtension;
      return stateTransition ? [[stateTransition.transitionId, { input: record.input, mockOutcome }] as const] : [];
    }));
    const crowd = new Map(seedCrowd);
    const histories = new Map([...ids].map(id => [id, [...(prior.get('expectation:' + id) ?? [])]]));
    const theta = source ? new Map([...starts].map(([id, start]) => [id, predict(histories.get(id)!, start, undefined, run.simulatedStart ?? replayState.transitions[0]?.event.time ?? histories.get(id)?.at(-1)?.time, traits(id), crowd.get(id)).logit])) : new Map(starts);
    let totalSeconds: number | null = 0;
    const estimates = new Map([...ids].map(id => [id, initialEstimate]));
    const trials = replayState.transitions.flatMap(t => {
      if (t.transitionId !== t.event.eventId + ':assessment') return [];
      const gain = t.writes.map(w => w.value as SparcWorkingMemoryFact).find(f =>
        f?.factType === 'instructional.modelObservation' && f.slots?.kind === 'gain')?.slots;
      const q = questions.find(node => node.id === t.event.payload?.questionId);
      const id = String(gain?.targetId);
      if (!q || !theta.has(id) || q.targetId !== id || typeof gain?.delta !== 'number' || typeof gain.correct !== 'boolean') {
        throw new Error('Invalid simulated assessment');
      }
      const before = theta.get(id)!;
      // The canonical submission preserves a blank answer through wire compression.
      const submission = recordsByTransition.get(t.event.eventId + ':submission');
      if (!submission) throw new Error('Missing simulated submission');
      const outcome = recordsByTransition.get(t.transitionId)?.mockOutcome;
      const history = histories.get(id)!;
      const timing = population && totalSeconds !== null ? modeled(totalSeconds,
        nodes.filter(node => node.turnEventId === q.turnEventId && node.id !== q.id), q.action, gain.correct) : undefined;
      const predicted = source ? predict(history, starts.get(id)!, q.action, timing?.presentation ?? t.event.time, traits(id), crowd.get(id)).probability
        : logistic(before + Number(q.assistance));
      crowd.set(id, addCrowdAnswer(crowd.get(id), gain.correct));
      history.push(sparcTrialEvidence(q.action, gain.correct, timing?.learned ?? (typeof gain.time === 'number' ? gain.time : t.event.time)));
      const actualGain = savedStudentGain(run.model, outcome, gain.delta);
      totalSeconds = outcome && totalSeconds !== null ? totalSeconds + outcome.modeledSeconds : null;
      theta.set(id, before + actualGain);
      estimates.set(id, predictTutor
        ? predictTutor(history, initialEstimate, undefined, history.at(-1)?.time, undefined, crowd.get(id)).logit
        : estimates.get(id)! + gain.delta);
      return [{ id, questionId: q.id, question: q.value, action: q.action, assistance: q.assistance, response: submission.input,
        probability: predicted, correct: gain.correct, gain: actualGain, estimatedGain: gain.delta,
        modeledSeconds: outcome?.modeledSeconds ?? null, totalSeconds,
        estimated: logistic(estimates.get(id)!), actual: logistic(theta.get(id)!) }];
    });
    const knowledge = [...theta].map(([id, ability]) => ({ id, initial: logistic(starts.get(id)!), actual: logistic(ability),
      estimated: predictTutor ? fixedGainKnowledge(facts, 'expectation:' + id, controller.calculateProbability)
        : logistic(targetExpectancy(facts, 'expectation:' + id)) }));
    const question = !pending && !complete && menu?.status !== 'pending' ? questions.at(-1) : undefined;
    const ability = theta.get(String(question?.targetId));
    let presentationTime = latest?.event.time;
    if ((population || run.simulatedStart !== undefined) && question && totalSeconds !== null) {
      const instruction = nodes.filter(node => node.turnEventId === question.turnEventId && node.id !== question.id);
      presentationTime = modeled(totalSeconds, instruction, question.action, true).presentation;
    }
    const probability = question && typeof question.assistance === 'number' && ability !== undefined
      ? source ? predict(histories.get(String(question.targetId))!, starts.get(String(question.targetId))!,
          question.action, presentationTime, traits(String(question.targetId)), crowd.get(String(question.targetId))).probability : logistic(ability + question.assistance) : undefined;
    return { replayState, facts, pending, complete, presentationTime, menu, question, knowledge, trials, probability, latest, nodes, totalSeconds, histories, theta, crowd };
  };
  function nextEvent(s: ReturnType<typeof state>, presentation?: SparcQuestionPresentation): SparcInterfaceEvent {
    if (s.pending) return s.pending;
    // The accepted transition count is the durable position in the SPARC stream.
    const random = population && student ? simulationRandom(derivedSeed(population.seed, 'sparc',
      student.id, String(levelUnit), String(s.replayState.transitions.length))).next : draw;
    if (s.complete) throw new Error('Mock lesson already completed');
    const time = run.simulatedStart === undefined ? Math.max(Date.now(), (s.latest?.event.time ?? 0) + 1)
      : s.question ? s.presentationTime! + Math.round(1000 * run.timing!.question)
      : run.simulatedStart + Math.round(1000 * (s.totalSeconds ?? 0));
    if (!s.latest) return { type: 'document-loaded', eventId: pageKey + ':document-loaded', time, source: { pageKey, nodeId: 'root' } };
    if (s.menu?.status === 'pending') {
      const options = s.menu.options as MenuOption[];
      if (!menuStrategy) throw new Error('Unexpected student menu in agent control');
      const move = selectSimulatedMenuMove(options, menuStrategy, random);
      if (!move || move.targetKind !== 'expectation') throw new Error('A simulated student requires an offered KC');
      const mastered = fixedGainKnowledge(s.facts, 'expectation:' + move.targetId, display.instructionalController?.calculateProbability) >= SPARC_FIXED_GAIN_CRITERION;
      const target = mastered ? options.find(o => o.id === 'next-target') : move;
      if (!target || target.targetKind !== 'expectation') throw new Error('No next KC offered after mastery');
      const menuId = String(s.menu.menuId);
      return { type: 'choice-selected', eventId: menuId + ':choice', time, source: { pageKey, nodeId: menuId + ':' + move.id },
        payload: { menuId, optionId: move.id, targetKind: target.targetKind, targetId: target.targetId } };
    }
    const q = s.question;
    const move = SPARC_CATEGORIZED_MOVE_DEFINITIONS.find(m => m.moveId === q?.action);
    if (!q || q.administrativeRemoval || q.turnEventId !== s.latest.event.eventId || q.targetType !== 'learningTarget'
      || !move?.responseFormat || s.probability === undefined) throw new Error('Missing current simulated KC question');
    const responseFormat = move.responseFormat;
    const eventId = pageKey + ':response:' + s.latest.event.time;
    const payload = { action: 'SubmitDialogueResponse', questionId: q.id, responseFormat,
      ...sparcSubmissionTiming(run.simulatedStart === undefined ? presentation : {
        questionId: String(q.id), problemStartTime: s.presentationTime!,
        firstInputTime: simulatedTrialTiming(s.presentationTime!, costs.question, isSparcChoiceFormat(responseFormat)).action,
      }, q.id, time) };
    if (isSparcChoiceFormat(responseFormat)) {
      const choices = parseSparcQuestionChoices(q.choices, responseFormat);
      const correct = sampleCorrectness(s.probability, random);
      const candidates = choices.filter(choice => choice.correct === correct);
      // Only a missed multiple-choice item requires a second, uniform draw.
      const selected = candidates[candidates.length === 1 ? 0 : Math.floor(random() * candidates.length)]!;
      const nodeId = q.id + ':answer:' + selected.id;
      return { type: 'response-submitted', eventId, time, source: { pageKey, nodeId },
        payload: { ...payload, triggeredBy: nodeId, input: selected.label, choiceId: selected.id, correct: selected.correct } };
    }
    const answer = requireSparcReferenceAnswer(q.referenceAnswer, responseFormat);
    const correct = sampleCorrectness(s.probability, random);
    const nodeId = 'learner-response-input';
    return { type: 'response-submitted', eventId, time, source: { pageKey, nodeId },
      payload: { ...payload, selection: nodeId, triggeredBy: 'learner-response-submit', correct, input: correct ? answer : '' } };
  }
  let busy = false;
  return {
    snapshot: () => snapshot,
    inspect() {
      const { complete, pending, question, probability, knowledge, trials, menu, replayState, totalSeconds } = state();
      return { document, replayState, sessionID, recordCount: snapshot.records.length, assistanceDiscount: model.assistanceDiscount,
        complete, interrupted: Boolean(pending), question, probability, knowledge, trials, totalSeconds, choosing: menu?.status === 'pending' };
    },
    async step(presentation?: SparcQuestionPresentation) {
      if (busy) throw new Error('Mock turn already in progress');
      busy = true;
      try {
        const s = state();
        const event = nextEvent(s, presentation);
        const correct = event.payload?.correct;
        const q = s.nodes.find(node => node.id === event.payload?.questionId);
        if (event.type === 'response-submitted' && !q) throw new Error('Missing simulated question');
        // Commit the private observation atomically with the assessment, outside tutor state.
        const history = {
          writeCanonicalHistory: (row: CanonicalHistoryRecord) => append([row]),
          writeCanonicalHistoryBatch: (rows: CanonicalHistoryRecord[]) => append(rows.map(row => {
            const sparc = row.sparc as SparcCanonicalHistoryExtension;
            if (!sparc.assessment) return row;
            if (!q?.turnEventId || typeof correct !== 'boolean') throw new Error('Missing simulated question or outcome');
            const instruction = s.nodes.filter(node => node.turnEventId === q.turnEventId && node.id !== q.id);
            const timing = population && s.totalSeconds !== null ? modeled(s.totalSeconds, instruction, q.action, correct) : undefined;
            const learned = timing?.learned ?? (correct && typeof event.payload?.firstInputTime === 'number' ? event.payload.firstInputTime : event.time);
            const mockOutcome = {
              gain: source ? predict([...s.histories.get(String(q.targetId))!, sparcTrialEvidence(q.action, correct, learned)],
                starts.get(String(q.targetId))!, undefined, learned, traits(String(q.targetId)),
                addCrowdAnswer(s.crowd.get(String(q.targetId)), correct)).logit - s.theta.get(String(q.targetId))!
                : studentLearningGain(q.action, correct, model),
              modeledSeconds: timing?.duration ?? modeledTurnSeconds(instruction, hasTable, correct, run.timing),
            };
            return { ...row, sparc: { ...sparc, mockOutcome } };
          })),
        };
        await commitSparcInstructionalCycle({ ...tutorRuntime, document, problemStatement, core, runtime: { history },
          ...(q ? { previewInstruction: { action: q.action, assistanceDiscount: model.assistanceDiscount } } : {}),
          replayState: s.replayState, event,
          scoreLearnerResponse: () => {
            if (typeof correct !== 'boolean') throw new Error('Missing simulated outcome');
            return { answerCorrect: correct, learnerContribution: { type: 'answer' } };
          },
          generateTutorUtterance: request => request.targetType === 'feedback'
            ? (correct ? 'Correct.' : 'Incorrect.') : tutor.generateTutorUtterance(request),
        });
      } finally {
        await writing;
        busy = false;
      }
    },
  };
}
