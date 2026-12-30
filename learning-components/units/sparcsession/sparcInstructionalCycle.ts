import { savedSparcQuestions } from './sparcMultipleChoiceQuestion';
import { fixedGainObservations, projectFixedGainChoice } from './sparcFixedGainModel';
import { buildSparcAssessmentReport } from './sparcAssessmentReport';
import type { SparcInstructionCheckpoint } from '../../runtime/sparcMoveLibraryContract';
import { resolveSparcOrientationMode, type SparcOrientationMode } from '../../runtime/sparcOrientationMode';
import { createSparcOrientation, sparcOrientationNeedsBridge, type SparcSavedOrientation } from './sparcTurnOrientation';
import type { ExpectationLogitChange } from '../../runtime/expectationLogitHistory';
import { isSparcChoiceFormat } from '../../runtime/sparcTargetCategories';
import { isSparcCompetitivePolicy, isSparcCategorizedPolicy, isSparcStudentPolicy } from '../../runtime/sparcInstructionalPolicies';
import { SPARC_DYNAMIC_TARGET_LOGIT, SPARC_FEEDBACK_ACTION, SPARC_FEEDBACK_STARTED } from './sparcDynamicInstructionRules';
import { competitiveAssessmentFacts, competitiveCandidateFacts, selectCompetitiveActivation } from './sparcCompetitiveSelection';
import type { HistoryRuntime } from '../../runtime/LearningComponentContext';
import { SPARC_PROGRESSIVE_NODE_OPERATION_STATE_KEY, type SparcProgressiveNodeOperation } from '../../trial-displays/sparc/sparcProgressiveNodes';
import { assertCompletedDialogueReplayState, RESPONSE_LOCAL_FACT_TYPES, type SparcAutoTutorRuleTurnParams } from './sparcAutoTutorRuleRuntime';
import { createSparcLearnerResponseScoreFacts, expectationLogitChangesFromScoreFacts } from './sparcLearnerResponseScoring';
import { requireSparcInstructionalAdapter } from './sparcInstructionalAdapterRegistry';
import { SPARC_CATEGORIZED_MOVE_DEFINITIONS } from './sparcMoveDefinitions';
import { createSparcInstructionTransition, createSparcFeedbackRequest, createSparcInstructionComponentWrite, type SparcInstructionComponents } from './sparcInstructionalPrimitives';
import { createSparcUtteranceRequestFromFacts, previewInstructionRequest, type SparcUtteranceRequest } from './sparcUtteranceRequest';
import { buildSparcWorkingMemoryFacts, progressiveDialogueFacts } from './sparcWorkingMemoryFacts';
import { createSparcStableWorkingMemoryFactStateWrite } from './sparcWorkingMemoryState';
import { runSparcProductionRulesWithActions } from './sparcProductionRuleEvaluator';
import { createProductionRuleTransition } from './sparcProductionRuleCommit';
import { createSparcStateTransitionHistoryRecord } from './sparcStateTransitionHistory';
import { SPARC_AUTOTUTOR_EVALUATE_ACTION, SPARC_AUTOTUTOR_GENERATE_ACTION } from './sparcProgressiveScaffoldingRules';
import { SPARC_MENU_ACTION, SPARC_NEXT_TARGET_ACTION, SPARC_STOP_ACTION } from './sparcInstructionalCycleRules';
import type { SparcPracticeHistoryCore } from './sparcPracticeHistoryBridge';
import type { SparcReplayState } from './sparcStateReplay';
import type { SparcCanonicalHistoryRecord, SparcInterfaceEvent, SparcStateTransition, SparcStateWrite, SparcWorkingMemoryFact, SparcProductionActionHandler, SparcProductionRuleExecution } from './sparcSessionContracts';

export type MenuOption = { id: string; label: string; action: string; targetId: string; targetKind: 'expectation' | 'misconception' };
const DECISION_STATE_FACT_TYPES = new Set(['instructional.decision', 'controller.selectedAction', 'instructional.activeCycle']);
export type SparcCycleResult = {
  readonly transition: SparcStateTransition;
  readonly historyRecord?: SparcCanonicalHistoryRecord;
  readonly utteranceRequest?: SparcUtteranceRequest;
  readonly execution?: SparcProductionRuleExecution;
};
function factWrites(facts: readonly SparcWorkingMemoryFact[], event: SparcInterfaceEvent): SparcStateWrite[] {
  return facts.map((fact) => createSparcStableWorkingMemoryFactStateWrite({ target: { pageKey: event.source.pageKey, nodeId: 'root' }, fact,
    identitySlots: fact.factType === 'learningTarget.score' ? { clusterKC: fact.slots?.clusterKC }
      : fact.factType === 'diagnostic.misconceptionScore' ? { id: fact.slots?.id } : {},
  }));
}
function writtenFacts(transition: SparcStateTransition): SparcWorkingMemoryFact[] {
  return transition.writes.flatMap((write) => write.key.startsWith('workingMemoryFact') ? [write.value as SparcWorkingMemoryFact] : []);
}
export function currentSparcMenu(replay: SparcReplayState): SparcWorkingMemoryFact | undefined {
  return Object.values(replay.cells).map((cell) => cell.value as SparcWorkingMemoryFact)
    .find((fact) => fact?.factType === 'instructional.menu');
}
export function projectSparcMenuOperations(replay: SparcReplayState, document?: import('./sparcSessionContracts').SparcAuthoredDocument, assistanceDiscount = 0): SparcProgressiveNodeOperation[] {
  const selected: SparcProgressiveNodeOperation[] = [];
  let anchor = '';
  let firstDialogueNodeId = '';
  for (const transition of replay.transitions) {
    for (const write of transition.writes) {
      const operation = write.value as { node?: { id?: string; turnEventId?: string; atomType?: string } };
      if (write.key === SPARC_PROGRESSIVE_NODE_OPERATION_STATE_KEY && operation?.node?.turnEventId
        && ['dialogue-utterance', 'html-block'].includes(operation.node.atomType!)) {
        anchor = operation.node.id!;
        firstDialogueNodeId ||= anchor;
      }
      const fact = write.value as SparcWorkingMemoryFact;
      if (fact?.factType !== 'instructional.menu' || fact.slots?.status !== 'selected') continue;
      const offered = fact.slots.options as MenuOption[];
      const option = offered.find(entry => entry.id === fact.slots!.selectedOptionId);
      if (!option) throw new Error('Saved instructional choice is missing its offered option');
      const next = offered.find(entry => entry.id === 'next-target');
      const selectedNext = option.id === 'next-target' || (next && transition.event.payload?.targetId === next.targetId
        && transition.event.payload?.targetKind === next.targetKind
        && (next.targetId !== option.targetId || next.targetKind !== option.targetKind));
      const id = `${String(fact.slots.menuId)}:selected`;
      const choiceNode = (choice: MenuOption) => ({
        id: `${id}:${choice.id}`, nodeType: 'atomic' as const, atomType: 'button', label: choice.label,
        value: choice.id, selected: true, readOnly: true,
      });
      selected.push({ type: 'insert-node', boxId: 'dialogue-flow', ...(anchor ? { afterNodeId: anchor } : {}), node: {
        id, nodeType: 'group', groupType: 'button-group', children: [choiceNode(option),
          ...(selectedNext && option.id !== 'next-target' && next ? [choiceNode(next)] : []),
        ],
      } });
      anchor = id;
    }
  }
  const orderedSelections = selected.map(operation => operation.type === 'insert-node' && !operation.afterNodeId && firstDialogueNodeId
    ? { ...operation, beforeNodeId: firstDialogueNodeId } : operation);
  const menu = currentSparcMenu(replay);
  if (!menu) return orderedSelections;
  const pending = menu.slots?.status === 'pending' || menu.slots?.status === 'selected';
  const options = pending ? menu.slots?.options as MenuOption[] : [];
  const selectedEvent = replay.transitions.find(transition => transition.event.type === 'choice-selected'
    && transition.event.payload?.menuId === menu.slots?.menuId)?.event;
  const selectedOption = options.find(option => option.id === menu.slots?.selectedOptionId);
  const selectedNext = selectedEvent && selectedOption && (selectedEvent.payload?.targetId !== selectedOption.targetId
    || selectedEvent.payload?.targetKind !== selectedOption.targetKind);
  const previewFacts = document?.instructionalController?.learningPreview && menu.slots?.status === 'pending'
    ? buildSparcWorkingMemoryFacts({ document, replayState: replay }) : undefined;
  const same = options.find(option => option.id !== 'next-target');
  const next = options.find(option => option.id === 'next-target');
  const preview = previewFacts && same ? Object.fromEntries([['same', same], ['next', next]].flatMap(([key, target]) => {
    if (!target || typeof target === 'string') return [];
    const choices = Object.fromEntries(options.filter(option => option.id !== 'next-target')
      .map(option => [option.id, projectFixedGainChoice(previewFacts, target, option.action, assistanceDiscount, document?.instructionalController?.calculateProbability, replay.transitions.at(-1)?.event.time)]));
    return [[String(key), { choices }]];
  })) : undefined;
  return [...orderedSelections, { type: 'insert-node', boxId: 'dialogue-flow', node: {
    id: 'instructional-choice-menu', nodeType: 'group', groupType: 'button-group',
    label: pending ? 'Choose what to do next' : '',
    ...(preview ? { learningPreview: preview } : {}),
    children: options.map((option) => ({ id: `${String(menu.slots?.menuId)}:${option.id}`, nodeType: 'atomic', atomType: 'button', label: option.label,
      value: option.id, menuId: menu.slots?.menuId, optionId: option.id,
      selected: menu.slots?.status === 'selected' && (option.id === menu.slots.selectedOptionId || (option.id === 'next-target' && Boolean(selectedNext))),
      readOnly: menu.slots?.status === 'selected' && menu.slots.selectedOptionId !== option.id })),
  } }];
}

function inputControls(event: SparcInterfaceEvent, enabled: boolean): SparcStateWrite[] {
  return ['learner-response-input', 'learner-response-submit'].map((id) => ({
    target: { pageKey: event.source.pageKey, nodeId: 'root' }, key: SPARC_PROGRESSIVE_NODE_OPERATION_STATE_KEY,
    value: { type: 'insert-node', node: { id, nodeType: 'atomic', atomType: id.endsWith('input') ? 'text-input' : 'button',
      label: id.endsWith('input') ? 'Response' : 'Submit', value: id.endsWith('input') ? '' : 'submit', readOnly: !enabled,
      turnEventId: event.eventId,
    } },
  }));
}

/** Resume and persistence around the existing production engine, for multi-event instructional cycles. */
export async function commitSparcInstructionalCycle(params: SparcAutoTutorRuleTurnParams & {
  readonly previewInstruction?: { action: unknown; assistanceDiscount: number };
  readonly core: SparcPracticeHistoryCore;
  readonly runtime: { readonly history: Pick<HistoryRuntime, 'writeCanonicalHistory' | 'writeCanonicalHistoryBatch'> };
}): Promise<SparcCycleResult> {
  const student = isSparcStudentPolicy(params.document.instructionalController?.policyId);
  const learningPreview = params.document.instructionalController?.learningPreview === true;
  const competitive = isSparcCompetitivePolicy(params.document.instructionalController?.policyId);
  if (!isSparcCategorizedPolicy(params.document.instructionalController?.policyId)) throw new Error('Instructional cycles require a categorized policy');
  const dynamicMoves = SPARC_CATEGORIZED_MOVE_DEFINITIONS;
  assertCompletedDialogueReplayState(params.replayState);
  const adapter = requireSparcInstructionalAdapter(params.document.instructionalController);
  const previous = params.replayState?.transitions ?? [];
  for (const transition of previous) {
    const policyId = transition.event.payload?.policyId;
    if (policyId && policyId !== params.document.instructionalController!.policyId) throw new Error('Cannot resume a different instructional version');
  }
  const acceptedEvent = previous.find((transition) => transition.event.eventId === params.event.eventId)?.event;
  if (acceptedEvent && (acceptedEvent.payload?.input !== params.event.payload?.input || acceptedEvent.payload?.optionId !== params.event.payload?.optionId
    || acceptedEvent.payload?.targetId !== params.event.payload?.targetId || acceptedEvent.payload?.targetKind !== params.event.payload?.targetKind)) {
    throw new Error('Conflicting submission for an accepted instructional event');
  }
  const event: SparcInterfaceEvent = acceptedEvent ?? { ...params.event, payload: { ...params.event.payload, policyId: params.document.instructionalController!.policyId } };
  const completed = previous.find((transition) => transition.transitionId === `${event.eventId}:cycle`);
  if (completed) return { transition: completed };
  const acceptedDecision = previous.find((transition) => transition.transitionId === `${event.eventId}:decision`);
  const acceptedMode = previous.find(transition => transition.event.eventId === event.eventId
    && transition.writes.some(write => write.key === 'instructionalOrientationMode'))
    ?? previous.find(transition => transition.transitionId === `${event.eventId}:orientation-mode`);
  const savedMode = acceptedMode?.writes.find(write => write.key === 'instructionalOrientationMode');
  if (acceptedMode && (!savedMode || savedMode.value === undefined)) throw new Error('Saved SPARC turn is missing its orientation mode');
  // Historical events own their contract from submission onward, even if they
  // failed before selection. Preserve it without modifying historical records.
  const priorContract: SparcOrientationMode | undefined = acceptedDecision
    ? writtenFacts(acceptedDecision).some(fact => fact.factType === 'instructional.decision' && fact.slots?.orientationOwned === true) ? 'full' : 'off'
    : previous.some(transition => transition.event.eventId === event.eventId
      && transition.writes.some(write => ['instructionalOrientation', 'instructionalOrientationRequest'].includes(write.key))) ? 'full' : acceptedEvent ? 'off' : undefined;
  const orientationMode = acceptedMode ? resolveSparcOrientationMode(savedMode!.value)
    : priorContract ?? resolveSparcOrientationMode(params.orientationMode);
  const orientationOwned = orientationMode !== 'off';
  const acceptedAssessment = previous.find((transition) => transition.transitionId === `${event.eventId}:assessment`);
  const acceptedFeedback = previous.find((transition) => transition.transitionId === `${event.eventId}:feedback`);
  let facts = [...buildSparcWorkingMemoryFacts({ ...params, event })].filter((fact) => !RESPONSE_LOCAL_FACT_TYPES.has(fact.factType)
    || (event.type === 'choice-selected' && ['learnerResponse.contribution', 'dialogue.learnerQuestion', 'controller.completionState'].includes(fact.factType)));
  facts.push({ factType: 'dialogue.problemStatement', slots: { text: params.problemStatement } });
  if (competitive) facts.push(...dynamicMoves.map((move) => ({ factType: 'instructional.move', slots: { action: move.moveId, assistance: move.assistance } })));
  let finalRecord: SparcCanonicalHistoryRecord | undefined;
  let generatedRequest: SparcUtteranceRequest | undefined;
  let generated = false;
  let menuOffered = false;
  let stopped = false;
  let documentLoadFacts: readonly SparcWorkingMemoryFact[] = [];
  let feedbackWork: Promise<{ ok: true; transition: SparcStateTransition } | { ok: false; error: unknown }> | undefined;
  let orientationWork: Promise<{ ok: true } | { ok: false; error: unknown }> | undefined;
  const waitForOrientation = async () => {
    if (!orientationWork) return;
    const result = await orientationWork;
    if (!result.ok) throw result.error;
  };
  const waitForFeedback = async () => {
    if (!feedbackWork) return;
    const result = await feedbackWork;
    if (!result.ok) throw result.error;
    return result.transition;
  };
  const historyRecord = (transition: SparcStateTransition, changes?: readonly ExpectationLogitChange[], assessment?: import('../../runtime/sparcReporting').SparcAssessmentReport) =>
    createSparcStateTransitionHistoryRecord({ core: params.core, transition, action: `sparc-${transition.transitionId.split(':').at(-1)}`,
      responseValue: event.type === 'response-submitted' ? event.payload?.input ?? '' : '',
      ...(changes ? { expectationLogitChanges: changes } : {}),
      ...(assessment ? { assessment } : {}),
    });
  const save = async (transition: SparcStateTransition, changes?: readonly ExpectationLogitChange[]) => {
    const record = historyRecord(transition, changes);
    await params.runtime.history.writeCanonicalHistory(record);
    return record;
  };
  // Receiving the learner's action is independent of assessment/provider success.
  // Older assessments already contain this utterance; never rewrite those rows.
  const learnerWrites: SparcStateWrite[] = event.type === 'response-submitted' ? [
      { target: { pageKey: params.document.id, nodeId: 'root' }, key: SPARC_PROGRESSIVE_NODE_OPERATION_STATE_KEY,
        value: { type: 'append-node', boxId: 'dialogue-flow', node: { id: `${event.eventId}:learner`, nodeType: 'atomic', atomType: 'dialogue-utterance', speaker: 'learner', value: event.payload?.input, turnEventId: event.eventId } } },
  ] : [];
  const modeWrite: SparcStateWrite = { target: { pageKey: params.document.id, nodeId: 'root' }, key: 'instructionalOrientationMode', value: orientationMode };
  const needsModeCheckpoint = !acceptedMode && !priorContract;
  let modeSavedWithSubmission = false;
  if (event.type === 'response-submitted' && !acceptedEvent) {
    // Mode and received answer are one acceptance, including a lost save acknowledgement.
    await save({ transitionId: `${event.eventId}:submission`, event,
      writes: [...learnerWrites, ...inputControls(event, false), ...(needsModeCheckpoint ? [modeWrite] : [])] });
    modeSavedWithSubmission = needsModeCheckpoint;
  }
  // Freeze even off/headings before assessment, feedback, or provider work can
  // fail. A later TDF setting change applies to a new event, never this retry.
  if (needsModeCheckpoint && !modeSavedWithSubmission) await save({ transitionId: `${event.eventId}:orientation-mode`, event, writes: [modeWrite] });
  const saveDecision = async (current: readonly SparcWorkingMemoryFact[]) => {
    if (acceptedDecision) return;
    const menu = current.find((fact) => fact.factType === 'instructional.menu');
    await save({ transitionId: `${event.eventId}:decision`, event, writes: factWrites([
      ...current.filter((fact) => DECISION_STATE_FACT_TYPES.has(fact.factType) || ['dialogue.responseModifier', 'instructional.oet'].includes(fact.factType))
        .map(fact => fact.factType === 'instructional.decision' ? { ...fact, slots: { ...fact.slots, orientationOwned } } : fact),
      ...(student ? [{ factType: 'instructional.menu', slots: { ...menu?.slots, snapshotId: event.eventId,
        status: 'selected', selectedOptionId: event.payload?.optionId } }] : []),
    ], event) });
  };
  const projection = (current: readonly SparcWorkingMemoryFact[]) => {
    const projected = adapter.projectInstructionalFacts({
    snapshotId: event.eventId, facts: current, config: params.document.instructionalController!,
    candidateOptions: { ...params.candidateOptions, ...(student ? { includeCompletedExpectations: false } : {}),
      ...(event.type === 'document-loaded' ? { weights: { frontierWeight: 0, coherenceWeight: 0, centralityWeight: 1 } } : {}) },
    });
    return competitive ? { ...projected, facts: competitiveCandidateFacts([...current, ...projected.facts], SPARC_DYNAMIC_TARGET_LOGIT).slice(current.length) } : projected;
  };
  const assertions = (values: readonly SparcWorkingMemoryFact[], persist = false) => values.map((fact) => ({ fact, persist,
    identitySlots: fact.factType === 'learningTarget.score' ? { clusterKC: fact.slots?.clusterKC }
      : fact.factType === 'diagnostic.misconceptionScore' ? { id: fact.slots?.id }
        : fact.factType === 'instructional.candidate' ? { snapshotId: fact.slots?.snapshotId, targetKey: fact.slots?.targetKey }
          : fact.factType === 'dialogue.utterance' ? { utteranceId: fact.slots?.utteranceId } : {},
  }));
  const menuFrom = (args: Readonly<Record<string, unknown>>, current: readonly SparcWorkingMemoryFact[]): SparcWorkingMemoryFact => {
    if (!student || !Array.isArray(args.options) || !args.targetId || typeof args.nextTargetId !== 'string') throw new Error('Menu requires student options and bound targets');
    // Offering a menu does not advance the learner's active target. Bind Same
    // to the last chosen target and Next to the target automatic progression
    // would select; the student's accepted choice starts the next cycle.
    const active = current.find(fact => fact.factType === 'instructional.activeCycle' && fact.slots?.status === 'active');
    const sameId = active?.slots?.targetId ?? args.targetId;
    const sameKind = active?.slots?.targetKind ?? args.targetKind;
    const advances = sameId !== args.targetId || sameKind !== args.targetKind;
    const nextId = advances ? args.targetId : args.nextTargetId;
    const nextKind = advances ? args.targetKind : 'expectation';
    const options = args.options.filter((option: Omit<MenuOption, 'targetId' | 'targetKind'>) => option.id !== 'next-target' || Boolean(nextId))
      .map((option: Omit<MenuOption, 'targetId' | 'targetKind'>) => ({ ...option,
      targetId: String(option.id === 'next-target' ? nextId : sameId),
      targetKind: option.id === 'next-target' ? nextKind : sameKind,
    }));
    return { factType: 'instructional.menu', slots: { snapshotId: event.eventId, menuId: `${params.document.id}:menu:${event.time}`, status: 'pending', options } };
  };
  const orient = async (current: readonly SparcWorkingMemoryFact[], target?: { kind: 'expectation' | 'misconception'; id: string }) => {
    if (!orientationOwned) return;
    const accepted = previous.find(entry => entry.transitionId === `${event.eventId}:orientation`);
    if (accepted) return;
    const feedback = await waitForFeedback();
    const orientationFacts = feedback ? [...current, ...progressiveDialogueFacts({ transitions: [feedback] })] : current;
    const savedRequest = previous.find(entry => entry.transitionId === `${event.eventId}:orientation:decision`)
      ?.writes.find(write => write.key === 'instructionalOrientationRequest')?.value as Omit<SparcSavedOrientation, 'bridge'> | undefined;
    const decision = current.find(fact => fact.factType === 'instructional.decision' && fact.slots?.snapshotId === event.eventId);
    const orientationContext = savedRequest ?? createSparcOrientation({ facts: orientationFacts, candidates: projection(current).candidates,
      previous, eventId: event.eventId, startup: event.type === 'document-loaded', ...(target ? { target } : { completed: true }), selectionReason: String(decision?.slots?.reason ?? 'required-coverage') });
    const context = learningPreview
      ? { ...orientationContext, request: { ...orientationContext.request, adjacentFeedback: [] } }
      : orientationContext;
    if (!savedRequest) await save({ transitionId: `${event.eventId}:orientation:decision`, event,
      writes: [{ target: { pageKey: params.document.id, nodeId: 'root' }, key: 'instructionalOrientationRequest', value: context }] });
    let bridge: string | null = null;
    if (orientationMode === 'full' && sparcOrientationNeedsBridge(context.request)) {
      if (!params.generateOrientation) throw new Error('Categorized SPARC requires an orientation generator');
      bridge = (await params.generateOrientation(context.request)).trim();
      if (!bridge) throw new Error('SPARC transition generation requires nonempty prose');
    }
    const orientation: SparcSavedOrientation = { ...context, bridge };
    await save({ transitionId: `${event.eventId}:orientation`, event, writes: [
      { target: { pageKey: params.document.id, nodeId: 'root' }, key: 'instructionalOrientation', value: orientation },
      { target: { pageKey: params.document.id, nodeId: 'root' }, key: SPARC_PROGRESSIVE_NODE_OPERATION_STATE_KEY,
        value: { type: 'append-node', boxId: 'dialogue-flow', node: {
          id: `${event.eventId}:orientation`, nodeType: 'atomic',
          ...(bridge ? { atomType: 'dialogue-utterance', speaker: 'tutor' } : { atomType: 'html-block' }),
          value: bridge ?? '', component: 'orientation', navigationOnly: true, turnEventId: event.eventId,
          ...(context.request.reason === 'completion' ? { completionOrientation: true } : {}),
        } } },
    ] });
  };
  const generate: SparcProductionActionHandler = async ({ facts: current, ruleId, actionId }) => {
    // Selection has now started the student-chosen cycle. Project diagnostics
    // from that same state on first execution and accepted-decision replay.
    if (student) {
      const projected = projection(current).facts;
      const types = new Set(projected.map(fact => fact.factType));
      current = [...current.filter(fact => !types.has(fact.factType)), ...projected];
    }
    const request = { ...createSparcUtteranceRequestFromFacts(current), ...(orientationOwned ? { orientationOwned: true } : {}), historySessionId: params.core.sessionID, pageId: params.document.id, learnerText: String(event.payload?.input ??
      current.filter((fact) => fact.factType === 'dialogue.utterance' && fact.slots?.speaker === 'learner').at(-1)?.slots?.text ?? '') };
    if ((!request.learnerText && !isSparcCategorizedPolicy(params.document.instructionalController?.policyId))
      || request.sourceRuleId !== ruleId || request.selectedAction.snapshotId !== event.eventId
      || (actionId !== SPARC_AUTOTUTOR_GENERATE_ACTION && actionId !== request.action)) throw new Error('Instruction requires the firing production decision and response context');
    const decisions = current.filter((fact) => fact.factType === 'instructional.decision' && fact.slots?.snapshotId === event.eventId);
    if (decisions.length !== 1 || decisions[0]!.slots?.action !== request.action || decisions[0]!.slots?.targetId !== request.targetId) throw new Error('Conflicting instructional decision');
    if (student && (request.targetId !== event.payload?.targetId || decisions[0]!.slots?.targetKind !== event.payload?.targetKind)) {
      throw new Error('Instructional decision changed the offered target');
    }
    const menu = current.find((fact) => fact.factType === 'instructional.menu');
    const menuConsumed = { factType: 'instructional.menu', slots: { ...menu?.slots, snapshotId: event.eventId,
      status: 'consumed', ...(student ? { selectedOptionId: event.payload?.optionId } : {}) } };
    await saveDecision(current);
    if (orientationOwned) orientationWork = orient(current, { kind: decisions[0]!.slots!.targetKind as 'expectation' | 'misconception', id: request.targetId })
      .then(() => ({ ok: true as const }), error => ({ ok: false as const, error }));
    const realized: Partial<{ -readonly [K in keyof SparcInstructionComponents]: SparcInstructionComponents[K] }> = {};
    const savedComponents = new Set<string>();
    for (const prior of previous.filter(entry => entry.transitionId === `${event.eventId}:primitive:question`)) {
      const node = (prior.writes[0]?.value as { node?: Record<string, unknown> })?.node;
      if (!node || typeof node.value !== 'string') throw new Error('Saved instructional question is invalid');
      realized.question = node.value;
      if (node.administrativeRemoval) realized.removedComponents = ['question'];
      if (node.choices) realized.choices = node.choices as NonNullable<SparcInstructionComponents['choices']>;
      if (typeof node.referenceAnswer === 'string') realized.referenceAnswer = node.referenceAnswer;
      savedComponents.add('question');
    }
    const checkpoints = previous.filter(entry => ['composed', 'resolved', 'accepted'].some(stage => entry.transitionId === `${event.eventId}:instruction:${stage}`));
    const instructionCheckpoint = checkpoints.at(-1)?.writes.find(write => write.key === 'instructionalComposition')?.value as SparcInstructionCheckpoint | undefined;
    if (instructionCheckpoint?.stage === 'accepted') {
      const { content } = instructionCheckpoint;
      realized.explanation = content.text;
      savedComponents.add('explanation');
      if (content.support) {
        realized.richContent = content.support.text;
        if (content.support.figure) realized.figure = content.support.figure;
        if (content.support.video) realized.video = content.support.video;
        if (content.support.supportHeading) realized.supportHeading = content.support.supportHeading;
        savedComponents.add('richContent');
      }
    }
    const generationRequest = learningPreview ? previewInstructionRequest(request, current) : request;
    const output = await params.generateTutorUtterance({ ...generationRequest, realizedInstruction: realized, ...(instructionCheckpoint ? { instructionCheckpoint } : {}),
      onInstructionCheckpoint: async checkpoint => {
        const writes: SparcStateWrite[] = [{ target: { pageKey: params.document.id, nodeId: 'root' }, key: 'instructionalComposition', value: checkpoint }];
        if (checkpoint.stage === 'accepted') {
          await waitForOrientation();
          await waitForFeedback();
          for (const component of ['explanation', 'richContent'] as const) {
            const content = component === 'explanation' ? checkpoint.content : checkpoint.content.support;
            if (!content) continue;
            writes.push(createSparcInstructionComponentWrite({ document: params.document, event, request, component, text: content.text,
              ...(content.figure ? { figure: content.figure } : {}), details: {
                ...(content.video ? { video: content.video } : {}), ...(content.supportHeading ? { supportHeading: content.supportHeading } : {}),
                ...(content.sources ? { sources: content.sources } : {}),
                ...(checkpoint.reference ? { primitiveReference: checkpoint.reference } : {}),
                ...(content.administrativeRemoval ? { administrativeRemoval: true as const } : {}),
              } }));
          }
        }
        await save({ transitionId: `${event.eventId}:instruction:${checkpoint.stage}`, event, writes });
        if (checkpoint.stage === 'accepted') {
          savedComponents.add('explanation');
          if (checkpoint.content.support) savedComponents.add('richContent');
        }
      },
      onInstructionComponent: async (component, text, figure, details) => {
        await waitForOrientation();
        await waitForFeedback();
        const write = createSparcInstructionComponentWrite({ document: params.document, event, request, component, text, ...(figure ? { figure } : {}), ...(details ? { details } : {}) });
        await save({ transitionId: `${event.eventId}:primitive:${component}`, event, writes: [write] });
        savedComponents.add(component);
      },
    });
    await waitForOrientation();
    await waitForFeedback();
    const transition = createSparcInstructionTransition({ document: params.document, event, learnerText: request.learnerText, request, generated: output, includeLearner: false });
    generatedRequest = request;
    generated = true;
    return { assertions: [...assertions(student ? [menuConsumed] : [], true)], writes: [...transition.writes.filter(write => {
      const id = (write.value as { node?: { id?: string } })?.node?.id;
      return !id || !savedComponents.has(id.substring(`${event.eventId}:`.length));
    }), ...inputControls(event, !isSparcChoiceFormat(request.moveDefinition.responseFormat)
      && !(typeof output === 'object' && 'removedComponents' in output && output.removedComponents?.includes('question')))] };
  };
  const actions: Record<string, SparcProductionActionHandler> = {
    [SPARC_FEEDBACK_ACTION]: async ({ facts: current, ruleId }) => {
      const realizeFeedback = async (): Promise<SparcStateTransition> => {
      let transition = acceptedFeedback;
      if (!transition) {
        const request = { ...createSparcFeedbackRequest(current, event, ruleId), ...(orientationOwned ? { orientationOwned: true } : {}), historySessionId: params.core.sessionID };
        const output = await params.generateTutorUtterance(request);
        const realized = createSparcInstructionTransition({ document: params.document, event, learnerText: request.learnerText!, request, generated: output, includeLearner: false });
        transition = { ...realized, transitionId: `${event.eventId}:feedback` };
        await save(transition);
      }
      if (!transition) throw new Error('Feedback checkpoint was not saved');
      return transition;
      };
      if (competitive) {
        feedbackWork ??= realizeFeedback().then(transition => ({ ok: true as const, transition }), error => ({ ok: false as const, error }));
        return { assertions: assertions([{ factType: SPARC_FEEDBACK_STARTED, slots: { snapshotId: event.eventId } }]), writes: [] };
      }
      const transition = await realizeFeedback();
      return { assertions: assertions(progressiveDialogueFacts({ transitions: [transition] })), writes: [] };
    },
    [SPARC_AUTOTUTOR_EVALUATE_ACTION]: async ({ facts: current }) => {
      let acceptedFacts: SparcWorkingMemoryFact[];
      if (acceptedAssessment) {
        // Score changes live in their own rows. Rehydrate carried values before
        // continuing an accepted assessment, including existing bundled histories.
        const restored = [...createSparcLearnerResponseScoreFacts({ facts: current, score: {} }), ...writtenFacts(acceptedAssessment)];
        acceptedFacts = [...new Map(factWrites(restored, event).map((write, i) => [write.key, restored[i]!])).values()];
      }
      else {
        const score = await params.scoreLearnerResponse();
        let observations: SparcWorkingMemoryFact[] = [];
        if (learningPreview && (event.payload?.choiceId !== undefined || score.learnerContribution?.type === 'answer')) {
          if (typeof score.answerCorrect !== 'boolean') throw new Error('SPARC fixed-gain response requires binary correctness');
          const question = params.replayState && event.payload?.questionId
            ? savedSparcQuestions(params.replayState).find(node => node.id === event.payload?.questionId) : undefined;
          const instruction = params.previewInstruction ?? (question ? { action: question.action, assistanceDiscount: 0 } : undefined);
          observations = fixedGainObservations(current, event.eventId, event.payload?.responseFormat, score.answerCorrect,
            instruction, params.document.instructionalController?.calculateProbability,
            score.answerCorrect && typeof event.payload?.firstInputTime === 'number' ? event.payload.firstInputTime : event.time);
        }
        const scoreFacts = createSparcLearnerResponseScoreFacts({ facts: current, score });
        const scoreTypes = new Set(scoreFacts.map((fact) => fact.factType));
        const scored = [...current.filter((fact) => !scoreTypes.has(fact.factType)), ...scoreFacts];
        const derived = adapter.deriveControllerFacts(scored);
        const projected = projection([...scored, ...derived, ...observations]);
        let completed = !projected.candidates.expectations.some((candidate) => candidate.coverage < candidate.goalValue)
          && !projected.candidates.misconceptions.some((candidate) => candidate.eligible);
        const modelFacts = competitive && !learningPreview ? competitiveAssessmentFacts({ facts: current, scoreFacts, snapshotId: event.eventId,
          coverageThreshold: projected.candidates.coverageThreshold,
          misconceptionThreshold: projected.candidates.misconceptionThreshold,
        }) : [];
        if (competitive && !learningPreview) completed = !projection([...scored, ...derived, ...modelFacts]).facts.some((fact) => fact.factType === 'instructional.candidate' && fact.slots?.eligible === true);
        acceptedFacts = [...scoreFacts, ...observations, ...derived.map((fact) => fact.factType === 'controller.completionState'
          ? { ...fact, slots: { ...fact.slots, completed, reason: completed ? 'required-coverage' : 'in-progress' } } : fact)];
        const changes = competitive || learningPreview ? undefined : expectationLogitChangesFromScoreFacts(current, scoreFacts);
        const scoreChangeFacts = scoreFacts.filter((fact) => {
          const expectation = fact.factType === 'learningTarget.score';
          if (!expectation && fact.factType !== 'diagnostic.misconceptionScore') return false;
          const identity = expectation ? 'clusterKC' : 'id';
          const value = expectation ? 'coverage' : 'supportStrength';
          const prior = current.find(entry => entry.factType === fact.factType && entry.slots?.[identity] === fact.slots?.[identity]);
          return fact.slots?.[value] !== (prior?.slots?.[value] ?? 0);
        });
        const evidenceChanges = scoreFacts.filter(fact => fact.factType === 'instructional.evidence'
          && JSON.stringify(current.find(prior => prior.factType === fact.factType && prior.factId === fact.factId)?.slots) !== JSON.stringify(fact.slots));
        const records = evidenceChanges.map(fact => historyRecord({ transitionId: `${event.eventId}:assessment:evidence:${fact.factId}`,
          event, writes: factWrites([fact], event) }));
        records.push(...scoreChangeFacts.map(fact => {
          const expectation = fact.factType === 'learningTarget.score';
          const id = String(expectation ? fact.slots?.clusterKC : fact.slots?.id);
          return historyRecord({ transitionId: `${event.eventId}:assessment:score:${expectation ? 'expectation' : 'misconception'}:${id}`,
            event, writes: factWrites([fact], event) }, changes?.filter(change => change.clusterKC === id));
        }));
        records.push(historyRecord({ transitionId: `${event.eventId}:assessment`, event,
          writes: factWrites(acceptedFacts.filter(fact => !['learningTarget.score', 'diagnostic.misconceptionScore', 'instructional.evidence'].includes(fact.factType)), event) }, undefined, {
            ...buildSparcAssessmentReport(current, scoreFacts, `${event.eventId}:learner`),
            ...(typeof score.answerCorrect === 'boolean' ? { answerCorrect: score.answerCorrect } : {}),
          }));
        if (!params.runtime.history.writeCanonicalHistoryBatch) throw new Error('SPARC assessments require an atomic history batch writer');
        await params.runtime.history.writeCanonicalHistoryBatch(records);
      }
      if (competitive && !learningPreview && !acceptedFacts.some(fact => fact.factType === 'instructional.modelObservation')) {
        // The assessment is the durable evidence checkpoint. Each target's derived
        // observations form one atomic model update, keeping seven-KC records bounded.
        // Replay reuses the assessment and each accepted update without another AI call.
        const thresholds = projection([...current, ...acceptedFacts]).candidates;
        const modelFacts = competitiveAssessmentFacts({ facts: current, scoreFacts: acceptedFacts, snapshotId: event.eventId,
          coverageThreshold: thresholds.coverageThreshold, misconceptionThreshold: thresholds.misconceptionThreshold });
        const updates = new Map<string, SparcWorkingMemoryFact[]>();
        for (const fact of modelFacts) {
          const key = String(fact.slots!.targetKey);
          updates.set(key, [...(updates.get(key) ?? []), fact]);
        }
        for (const [key, update] of updates) {
          const id = `${event.eventId}:assessment:model:${key}`;
          const accepted = previous.find(entry => entry.transitionId === id);
          if (!accepted) await save({ transitionId: id, event, writes: factWrites(update, event) });
          acceptedFacts.push(...(accepted ? writtenFacts(accepted) : update));
        }
      }
      const types = new Set(acceptedFacts.map((fact) => fact.factType));
      const scored = [...current.filter((fact) => !types.has(fact.factType)
        || (['instructional.modelObservation', 'instructional.oet'].includes(fact.factType)
          && !acceptedFacts.some((accepted) => accepted.factType === fact.factType && accepted.factId === fact.factId))), ...acceptedFacts];
      const projected = projection(scored);
      return { assertions: assertions([...acceptedFacts, ...projected.facts,
        ...progressiveDialogueFacts({ transitions: [{ transitionId: 'projection', event, writes: learnerWrites }] }),
      ]), writes: [] };
    },
    [SPARC_AUTOTUTOR_GENERATE_ACTION]: generate,
    ...Object.fromEntries(SPARC_CATEGORIZED_MOVE_DEFINITIONS.map((definition) => [definition.moveId, generate])),
    [SPARC_MENU_ACTION]: async ({ args, facts: current }) => {
      menuOffered = true;
      return { assertions: assertions([menuFrom(args, current)], true), writes: inputControls(event, false) };
    },
    [SPARC_NEXT_TARGET_ACTION]: async ({ facts: current }) => {
      await saveDecision(current);
      const decision = current.find((fact) => fact.factType === 'instructional.decision' && fact.slots?.snapshotId === event.eventId);
      const candidate = projection(current).facts.find((fact) => fact.factType === 'instructional.candidate' && fact.slots?.targetId === decision?.slots?.targetId && fact.slots?.targetKind === decision?.slots?.targetKind);
      const menu = current.find((fact) => fact.factType === 'instructional.menu');
      menuOffered = true;
      return { assertions: assertions([menuFrom({ options: menu?.slots?.options, targetKind: decision?.slots?.targetKind, targetId: decision?.slots?.targetId, nextTargetId: candidate?.slots?.nextTargetId }, current)], true), writes: inputControls(event, false) };
    },
    [SPARC_STOP_ACTION]: async ({ facts: current }) => {
      await orient(current);
      stopped = true;
      return { assertions: [], writes: inputControls(event, false) };
    },
  };
  if (event.type === 'document-loaded') {
    if (!isSparcCategorizedPolicy(params.document.instructionalController?.policyId)) throw new Error('Document startup requires a categorized instructional policy');
    const derived = adapter.deriveControllerFacts(facts);
    documentLoadFacts = derived;
    facts.push(...derived, ...projection([...facts, ...derived]).facts);
  }
  if (event.type === 'choice-selected') {
    const pending = params.replayState && currentSparcMenu(params.replayState);
    if (!acceptedDecision) {
      const option = (pending?.slots?.options as MenuOption[] | undefined)?.find((entry) => entry.id === event.payload?.optionId);
      const nextTarget = (pending?.slots?.options as MenuOption[] | undefined)?.find(entry => entry.id === 'next-target');
      const matchesTarget = (candidate?: MenuOption) => Boolean(candidate && candidate.targetId === event.payload?.targetId && candidate.targetKind === event.payload?.targetKind);
      if (!student || pending?.slots?.status !== 'pending' || pending.slots.menuId !== event.payload?.menuId || !option
        || (!matchesTarget(option) && !matchesTarget(nextTarget))) throw new Error('Stale or invalid instructional choice');
    }
    facts.push(...projection(facts).facts);
  }
  let execution: SparcProductionRuleExecution;
  let transition: SparcStateTransition;
  try {
  if (acceptedDecision) {
    // Rebuild this response's assessment projection before continuing its saved
    // decision. Its candidate diagnostics are part of persisted tutor nodes, so
    // omitting them makes an overlapping original/resumed write conflict.
    if (acceptedAssessment) facts.push(...writtenFacts(acceptedAssessment).filter(fact => RESPONSE_LOCAL_FACT_TYPES.has(fact.factType)));
    facts = [...facts.filter((fact) => !DECISION_STATE_FACT_TYPES.has(fact.factType)), ...writtenFacts(acceptedDecision)];
    facts.push(...projection(facts).facts);
    const decision = facts.find((fact) => fact.factType === 'instructional.decision');
    const ruleId = String(decision?.slots?.sourceRuleId);
    const action = String(decision?.slots?.action);
    const rule = params.document.productionRules?.find((entry) => entry.id === ruleId);
    const invocation = rule?.then.find((effect) => effect.type === 'invoke-action' && (effect.actionId === action || effect.actionId === SPARC_AUTOTUTOR_GENERATE_ACTION));
    if (!invocation || invocation.type !== 'invoke-action') throw new Error('Accepted decision no longer matches its authored production');
    if (competitive && event.type === 'response-submitted' && !acceptedFeedback) {
      if (!acceptedAssessment) throw new Error('Accepted response decision requires its saved assessment');
      const feedbackFacts = [...facts, ...writtenFacts(acceptedAssessment).filter(fact => RESPONSE_LOCAL_FACT_TYPES.has(fact.factType))];
      await actions[SPARC_FEEDBACK_ACTION]!({ facts: [...feedbackFacts, ...projection(feedbackFacts).facts],
        ruleId: 'instruction.dynamic.feedback', actionId: SPARC_FEEDBACK_ACTION, args: {} });
    }
    const result = await actions[invocation.actionId]!({ facts, ruleId, actionId: invocation.actionId, args: {} });
    transition = { transitionId: `${event.eventId}:cycle`, event, writes: [...result.writes, ...factWrites(result.assertions.filter((entry) => entry.persist).map((entry) => entry.fact), event)] };
    execution = { initialFacts: facts, facts, firings: [], cycles: 0 };
  } else {
    execution = await runSparcProductionRulesWithActions({ facts, rules: params.document.productionRules ?? [], actions,
      ...(competitive ? { selectActivation: (activations) => selectCompetitiveActivation(activations, params.document.productionRules ?? []) } : {}),
      ...(params.maxProductionRuleCycles !== undefined ? { maxCycles: params.maxProductionRuleCycles } : {}) });
    const result = createProductionRuleTransition({ document: params.document, event, execution });
    if (!result || (!generated && !menuOffered && !stopped)) throw new Error('Instructional productions did not produce instruction, a menu, or a natural stop');
    // Assessment and decision already own their durable facts. The generic rule
    // trace also contains transient assertions and dialogue history; embedding it
    // here duplicates those records and makes each turn grow with the lesson.
    transition = { ...result, event, transitionId: `${event.eventId}:cycle` };
  }
  } finally {
    // Do not leave a provider/history operation running after this turn fails.
    await waitForOrientation();
    await waitForFeedback();
  }
  if (documentLoadFacts.length) transition = { ...transition, writes: [...transition.writes, ...factWrites(documentLoadFacts, event)] };
  // The decision checkpoint already owns these facts. Both generation paths
  // finish with the same controls/completion writes rather than repeating the
  // original production's decision assertions only on its first execution.
  if (generated) transition = { ...transition, writes: transition.writes.filter(write =>
    !DECISION_STATE_FACT_TYPES.has((write.value as SparcWorkingMemoryFact)?.factType)) };
  finalRecord = await save(transition);
  return { transition, historyRecord: finalRecord, execution, ...(generatedRequest ? { utteranceRequest: generatedRequest } : {}) };
}
