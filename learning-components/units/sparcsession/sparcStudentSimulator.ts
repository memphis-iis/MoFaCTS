import { observeSparcFeedback, type SparcFeedbackObserver } from './sparcStateTransitionHistory';
import { sparcSubmissionTiming, type SparcQuestionPresentation } from '../../runtime/sparcReporting';
import type { SparcPersonas } from '../../runtime/sparcPersonas';
import type { CanonicalHistoryRecord } from '../../runtime/historyEnvelope';
import type { SparcTrialDisplay } from '../../trial-displays/sparc/SparcTrialDisplayAdapter';
import { resolveSparcLearningPreview } from '../../runtime/sparcLearningPreviewConfig';
import { boundedLogit, logistic, SPARC_COMPETITIVE_DEFAULTS, targetExpectancy } from './sparcCompetitiveSelection';
import { SPARC_FIXED_GAIN_CRITERION, fixedGainKnowledge } from './sparcFixedGainModel';
import { commitSparcInstructionalCycle, currentSparcMenu, type MenuOption } from './sparcInstructionalCycle';
import { createSparcAuthoredDocumentFromTrialDisplay, requireSparcDialogueProblemStatement } from './sparcTrialDisplayRuntimeBridge';
import { replaySparcDocumentHistory } from './sparcDocumentReplay';
import { buildSparcWorkingMemoryFacts } from './sparcWorkingMemoryFacts';
import { parseSparcQuestionChoices, savedSparcInstructionNodes } from './sparcMultipleChoiceQuestion';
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
  batch?: SparcMockBatch;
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
  save: (snapshot: SparcMockRun) => Promise<void>, random = Math.random, onProgress?: () => void, onFeedback?: SparcFeedbackObserver) {
  const { pageKey, policyId, TDFId, sessionID, levelUnit } = run;
  const menuStrategy = parseSparcMenuStrategy(policyId, run.menuStrategy);
  if (!resolveSparcLearningPreview(display.instructionalController?.learningPreview, display.instructionalController?.policyId)
    || display.instructionalController?.policyId !== policyId || display.pageKey !== pageKey || !sessionID) {
    throw new Error('Simulation requires the matching SPARC learning preview lesson');
  }
  const document = createSparcAuthoredDocumentFromTrialDisplay({ pageKey, display });
  const problemStatement = requireSparcDialogueProblemStatement(display);
  const ids = new Set(document.autoTutorTargets!.expectations.map(target => target.clusterKC));
  const initial = new Map(Object.entries(run.initial));
  if (initial.size !== ids.size || [...ids].some(id => !initial.has(id))) throw new Error('Set one probability per authored KC');
  const model = run.model === null ? SPARC_SIMULATION_DEFAULTS : parseSparcSimulationModel(run.model);
  const starts = new Map([...initial].map(([id, value]) => [id, initialStudentLogit(value, model)]));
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
    const theta = new Map(starts);
    let totalSeconds: number | null = 0;
    const estimates = new Map([...ids].map(id => [id, boundedLogit(SPARC_COMPETITIVE_DEFAULTS.initialExpectation)]));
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
      const actualGain = savedStudentGain(run.model, outcome, gain.delta);
      totalSeconds = outcome && totalSeconds !== null ? totalSeconds + outcome.modeledSeconds : null;
      theta.set(id, before + actualGain);
      estimates.set(id, estimates.get(id)! + gain.delta);
      return [{ id, questionId: q.id, question: q.value, action: q.action, assistance: q.assistance, response: submission.input,
        probability: logistic(before + Number(q.assistance)), correct: gain.correct, gain: actualGain, estimatedGain: gain.delta,
        modeledSeconds: outcome?.modeledSeconds ?? null, totalSeconds,
        estimated: logistic(estimates.get(id)!), actual: logistic(theta.get(id)!) }];
    });
    const knowledge = [...theta].map(([id, ability]) => ({ id, initial: logistic(starts.get(id)!), actual: logistic(ability),
      estimated: logistic(targetExpectancy(facts, 'expectation:' + id)) }));
    const question = !pending && !complete && menu?.status !== 'pending' ? questions.at(-1) : undefined;
    const ability = theta.get(String(question?.targetId));
    const probability = question && typeof question.assistance === 'number' && ability !== undefined
      ? logistic(ability + question.assistance) : undefined;
    return { replayState, facts, pending, complete, menu, question, knowledge, trials, probability, latest, nodes, totalSeconds };
  };
  function nextEvent(s: ReturnType<typeof state>, presentation?: SparcQuestionPresentation): SparcInterfaceEvent {
    if (s.pending) return s.pending;
    if (s.complete) throw new Error('Mock lesson already completed');
    const time = Math.max(Date.now(), (s.latest?.event.time ?? 0) + 1);
    if (!s.latest) return { type: 'document-loaded', eventId: pageKey + ':document-loaded', time, source: { pageKey, nodeId: 'root' } };
    if (s.menu?.status === 'pending') {
      const options = s.menu.options as MenuOption[];
      if (!menuStrategy) throw new Error('Unexpected student menu in agent control');
      const move = selectSimulatedMenuMove(options, menuStrategy, random);
      if (!move || move.targetKind !== 'expectation') throw new Error('A simulated student requires an offered KC');
      const mastered = fixedGainKnowledge(s.facts, 'expectation:' + move.targetId) >= SPARC_FIXED_GAIN_CRITERION;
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
      ...sparcSubmissionTiming(presentation, q.id, time) };
    if (isSparcChoiceFormat(responseFormat)) {
      const choices = parseSparcQuestionChoices(q.choices, responseFormat);
      const correct = random() < s.probability;
      const candidates = choices.filter(choice => choice.correct === correct);
      // Only a missed multiple-choice item requires a second, uniform draw.
      const selected = candidates[candidates.length === 1 ? 0 : Math.floor(random() * candidates.length)]!;
      const nodeId = q.id + ':answer:' + selected.id;
      return { type: 'response-submitted', eventId, time, source: { pageKey, nodeId },
        payload: { ...payload, triggeredBy: nodeId, input: selected.label, choiceId: selected.id, correct: selected.correct } };
    }
    const answer = requireSparcReferenceAnswer(q.referenceAnswer, responseFormat);
    const correct = random() < s.probability;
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
            const mockOutcome = {
              gain: studentLearningGain(q.action, correct, model),
              modeledSeconds: modeledTurnSeconds(instruction, hasTable, correct),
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
