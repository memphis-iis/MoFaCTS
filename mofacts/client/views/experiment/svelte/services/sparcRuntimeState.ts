import type { CanonicalHistoryRecord } from '../../../../../../learning-components/runtime/historyEnvelope';
import { projectSparcTurnOrientations, SPARC_TURN_ORIENTATIONS_VALUE_KEY } from './sparcTurnHeadings';
import { savedSparcQuestions, projectSparcAnsweredQuestionOperations, projectSparcResponseCorrectness } from '../../../../../../learning-components/units/sparcsession/sparcMultipleChoiceQuestion';
import { isSparcCompetitivePolicy, isSparcCategorizedPolicy, SPARC_PROGRESSIVE_SCAFFOLDING_POLICY_ID } from '../../../../../../learning-components/runtime/sparcInstructionalPolicies';
import { fixedGainKnowledge, projectFixedGainChoice } from '../../../../../../learning-components/units/sparcsession/sparcFixedGainModel';
import { logistic, targetExpectancy } from '../../../../../../learning-components/units/sparcsession/sparcCompetitiveSelection';
import { calculateExpectationProbabilities } from '../../../../../../learning-components/models/adaptive-logistic/probabilityCalculation';
import { buildSparcWorkingMemoryFacts } from '../../../../../../learning-components/units/sparcsession/sparcWorkingMemoryFacts';
import { projectSparcMenuOperations } from '../../../../../../learning-components/units/sparcsession/sparcInstructionalCycle';
import {
  SPARC_PROGRESSIVE_NODE_OPERATIONS_VALUE_KEY,
} from '../../../../../../learning-components/trial-displays/sparc/sparcProgressiveNodes';
import {
  createSparcAuthoredDocumentFromTrialDisplay,
} from '../../../../../../learning-components/units/sparcsession/sparcTrialDisplayRuntimeBridge';
import {
  replaySparcDocumentHistory,
} from '../../../../../../learning-components/units/sparcsession/sparcDocumentReplay';
import {
  applySparcHistoryRecord,
  type SparcReplayState,
} from '../../../../../../learning-components/units/sparcsession/sparcStateReplay';
import type {
  SparcAuthoredDocument,
} from '../../../../../../learning-components/units/sparcsession/sparcSessionContracts';
import type { SparcControllerDisplay } from './sparcController';
import {
  buildSparcDialogueProgressFacts,
  SPARC_DIALOGUE_PROGRESS_FACTS_VALUE_KEY,
} from './sparcDialogueRuntimeValues';

type SparcDurableScopeInput = {
  readonly userId: unknown;
  readonly TDFId?: unknown;
  readonly tdfId?: unknown;
  readonly levelUnit: unknown;
  readonly pageKey: unknown;
};

type SparcDurableScope = {
  readonly userId: string;
  readonly TDFId: string;
  readonly levelUnit: number;
  readonly pageKey: string;
};

export type SparcResumeSnapshot = SparcDurableScope & {
  readonly expectationProbabilities: Readonly<Record<string, number>>;
  readonly document: SparcAuthoredDocument;
  readonly replayState: SparcReplayState;
  readonly retainedHistoryRecords: readonly CanonicalHistoryRecord[];
  readonly nodeValues: Readonly<Record<string, unknown>>;
  readonly progressiveNodeOperations: readonly Record<string, unknown>[];
};

export type SparcRuntimeHydrationSummary = SparcDurableScope & {
  readonly retainedHistoryCount: number;
};

type SparcRuntimeStateEntry = SparcDurableScope & {
  retainedHistoryRecords: CanonicalHistoryRecord[];
  displaySignature?: string;
  snapshot?: SparcResumeSnapshot;
};

const runtimeStateByScope = new Map<string, SparcRuntimeStateEntry>();
const hydratedUnitScopes = new Set<string>();
const unitHydrationPromises = new Map<string, Promise<readonly SparcRuntimeHydrationSummary[]>>();

function nonBlankString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : null;
}

function normalizeScope(input: SparcDurableScopeInput): SparcDurableScope {
  const userId = nonBlankString(input.userId);
  const TDFId = nonBlankString(input.TDFId) ?? nonBlankString(input.tdfId);
  const levelUnit = Number(input.levelUnit);
  const pageKey = nonBlankString(input.pageKey);
  if (!userId || !TDFId || !Number.isInteger(levelUnit) || levelUnit < 0 || !pageKey) {
    throw new Error('[SPARC] Runtime state requires userId, TDFId, non-negative levelUnit, and pageKey');
  }
  return { userId, TDFId, levelUnit, pageKey };
}

function createScopeKey(input: SparcDurableScopeInput): string {
  return JSON.stringify(normalizeScope(input));
}

function normalizeUnitScope(input: Omit<SparcDurableScopeInput, 'pageKey'>) {
  const userId = nonBlankString(input.userId);
  const TDFId = nonBlankString(input.TDFId) ?? nonBlankString(input.tdfId);
  const levelUnit = Number(input.levelUnit);
  if (!userId || !TDFId || !Number.isInteger(levelUnit) || levelUnit < 0) {
    throw new Error('[SPARC] Runtime history hydration requires userId, TDFId, and non-negative levelUnit');
  }
  return { userId, TDFId, levelUnit };
}

function createUnitScopeKey(input: Omit<SparcDurableScopeInput, 'pageKey'>): string {
  return JSON.stringify(normalizeUnitScope(input));
}

function readHistoryScope(record: CanonicalHistoryRecord): SparcDurableScope {
  if (record.eventType !== 'sparc') {
    throw new Error('[SPARC] Runtime hydration received a non-SPARC history record');
  }
  const sparc = record.sparc;
  if (!sparc || typeof sparc !== 'object' || Array.isArray(sparc)) {
    throw new Error('[SPARC] Runtime history record missing sparc extension');
  }
  return normalizeScope({
    userId: record.userId,
    TDFId: record.TDFId,
    levelUnit: record.levelUnit,
    pageKey: (sparc as Record<string, unknown>).pageKey,
  });
}

function createDisplaySignature(display: SparcControllerDisplay): string {
  try {
    const signature = JSON.stringify(display);
    if (!signature) {
      throw new Error('empty signature');
    }
    return signature;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`[SPARC] Runtime state requires a serializable display: ${message}`);
  }
}

export function projectSparcReplayStateToNodeValues(
  params: {
    readonly assistanceDiscount?: number;
    readonly document: SparcAuthoredDocument;
    readonly replayState: SparcReplayState;
  },
): Record<string, unknown> {
  const { document, replayState } = params;
  const nodeValues: Record<string, unknown> = {};
  nodeValues[SPARC_TURN_ORIENTATIONS_VALUE_KEY] = projectSparcTurnOrientations(replayState);
  for (const cell of Object.values(replayState.cells)) {
    const nodeId = nonBlankString(cell.address?.nodeId);
    const key = nonBlankString(cell.key);
    if (!nodeId || !key) {
      continue;
    }
    if (key === 'value' || key === 'message' || key === 'text') {
      nodeValues[nodeId] = cell.value;
    } else if (key === 'correctness' || key === 'visible') {
      nodeValues[`${nodeId}::${key}`] = cell.value;
    }
  }
  const progressiveNodeOperations = [...projectSparcAnsweredQuestionOperations(replayState), ...projectSparcMenuOperations(replayState, document, params.assistanceDiscount)];
  Object.assign(nodeValues, projectSparcResponseCorrectness(document, replayState));
  if (document.instructionalController?.learningPreview && isSparcCompetitivePolicy(document.instructionalController.policyId)) {
    const question = savedSparcQuestions(replayState).at(-1);
    const last = replayState.transitions.at(-1);
    if (question && !question.administrativeRemoval && last?.transitionId === question.turnEventId + ':cycle') {
      const facts = buildSparcWorkingMemoryFacts(params);
      nodeValues.sparcAgentPrediction = projectFixedGainChoice(facts, {
        targetKind: question.targetType === 'learningTarget' ? 'expectation' : 'misconception', targetId: String(question.targetId),
      }, String(question.action), params.assistanceDiscount);
    }
  }
  if (progressiveNodeOperations.length > 0) {
    nodeValues[SPARC_PROGRESSIVE_NODE_OPERATIONS_VALUE_KEY] = progressiveNodeOperations;
  }
  nodeValues[SPARC_DIALOGUE_PROGRESS_FACTS_VALUE_KEY] = buildSparcDialogueProgressFacts({
    document,
    replayState,
  });
  const completionSuffix = isSparcCategorizedPolicy(document.instructionalController?.policyId) ? 'cycle' : 'dialogue-turn';
  const pending = replayState.transitions.filter((transition) => (transition.transitionId.endsWith(':decision') || transition.transitionId.endsWith(':submission'))
    && transition.event.type === 'response-submitted'
    && !replayState.transitions.some((entry) => entry.transitionId === `${transition.event.eventId}:${completionSuffix}`)).at(-1);
  if (pending) nodeValues['learner-response-input'] = pending.event.payload?.input ?? '';
  return nodeValues;
}

function expectationTargets(document: SparcAuthoredDocument): string[] {
  return [...new Set(buildSparcWorkingMemoryFacts({ document }).filter((fact) => fact.factType === 'autotutor.expectation')
    .map((fact) => String(fact.slots?.clusterKC)))];
}

/** Only the latest attempt may resume, and only under its recorded policy. */
export function sparcHistoryForPolicy(records: readonly CanonicalHistoryRecord[], policyId: string): CanonicalHistoryRecord[] {
  const policy = (record: CanonicalHistoryRecord) => (record.sparc as { stateTransition?: { event?: { payload?: { policyId?: string } } } })?.stateTransition?.event?.payload?.policyId ?? SPARC_PROGRESSIVE_SCAFFOLDING_POLICY_ID;
  const last = records.at(-1);
  if (!last || policy(last) !== policyId) return [];
  return records.filter((record) => record.sessionID === last.sessionID && policy(record) === policyId);
}

function snapshotProbabilities(document: SparcAuthoredDocument, replayState: SparcReplayState, records: readonly CanonicalHistoryRecord[], scope: SparcDurableScope) {
  const targets = expectationTargets(document);
  if (document.instructionalController?.learningPreview) {
    const facts = buildSparcWorkingMemoryFacts({ document, replayState });
    return Object.fromEntries(targets.map(target => [target, fixedGainKnowledge(facts, `expectation:${target}`)]));
  }
  if (!isSparcCompetitivePolicy(document.instructionalController?.policyId)) {
    if (isSparcCategorizedPolicy(document.instructionalController?.policyId)) {
      const facts = buildSparcWorkingMemoryFacts({ document, replayState });
      return Object.fromEntries(targets.map(target => [target, Math.max(0.2, Number(facts.find(fact => fact.factType === 'learningTarget.score' && fact.slots?.clusterKC === target)?.slots?.coverage ?? 0.2))]));
    }
    const probabilities = calculateExpectationProbabilities(records, scope, targets);
    return probabilities;
  }
  const facts = buildSparcWorkingMemoryFacts({ document, replayState });
  return Object.fromEntries(targets.map((target) => [target, logistic(targetExpectancy(facts, `expectation:${target}`))]));
}

function buildSnapshot(
  entry: SparcRuntimeStateEntry,
  display: SparcControllerDisplay,
  displaySignature: string,
): SparcResumeSnapshot {
  const document = createSparcAuthoredDocumentFromTrialDisplay({
    pageKey: entry.pageKey,
    display,
  });
  const records = document.instructionalController ? sparcHistoryForPolicy(entry.retainedHistoryRecords, document.instructionalController.policyId) : entry.retainedHistoryRecords;
  const replayState = replaySparcDocumentHistory(document, records);
  const nodeValues = projectSparcReplayStateToNodeValues({ document, replayState });
  const progressiveNodeOperations = (
    nodeValues[SPARC_PROGRESSIVE_NODE_OPERATIONS_VALUE_KEY] as readonly Record<string, unknown>[] | undefined
  ) ?? [];
  const snapshot: SparcResumeSnapshot = {
    expectationProbabilities: snapshotProbabilities(document, replayState, records, entry),
    userId: entry.userId,
    TDFId: entry.TDFId,
    levelUnit: entry.levelUnit,
    pageKey: entry.pageKey,
    document,
    replayState,
    retainedHistoryRecords: [...records],
    nodeValues,
    progressiveNodeOperations,
  };
  entry.displaySignature = displaySignature;
  entry.snapshot = snapshot;
  return snapshot;
}

export function readSparcResumeSnapshot(params: SparcDurableScopeInput & {
  readonly display: SparcControllerDisplay;
}): SparcResumeSnapshot {
  const scope = normalizeScope(params);
  const key = createScopeKey(scope);
  const displaySignature = createDisplaySignature(params.display);
  let entry = runtimeStateByScope.get(key);
  if (!entry) {
    entry = { ...scope, retainedHistoryRecords: [] };
    runtimeStateByScope.set(key, entry);
  }
  if (!entry.snapshot || entry.displaySignature !== displaySignature) {
    return buildSnapshot(entry, params.display, displaySignature);
  }
  return entry.snapshot;
}

export function hydrateSparcRuntimeHistory(
  records: readonly CanonicalHistoryRecord[],
): readonly SparcRuntimeHydrationSummary[] {
  const grouped = new Map<string, { scope: SparcDurableScope; records: CanonicalHistoryRecord[] }>();
  for (const record of records) {
    if ((record.sparc as { activeLearning?: unknown })?.activeLearning) continue;
    const scope = readHistoryScope(record);
    const key = createScopeKey(scope);
    const group = grouped.get(key) ?? { scope, records: [] };
    group.records.push(record);
    grouped.set(key, group);
  }
  for (const [key, group] of grouped) {
    runtimeStateByScope.set(key, {
      ...group.scope,
      retainedHistoryRecords: [...group.records],
    });
  }
  return [...grouped.values()].map(({ scope, records: groupedHistory }) => ({
    ...scope,
    retainedHistoryCount: groupedHistory.length,
  }));
}

export async function ensureSparcRuntimeHistoryHydrated(
  input: Omit<SparcDurableScopeInput, 'pageKey'> & { pageKey?: string },
  load: () => Promise<readonly CanonicalHistoryRecord[]>,
): Promise<readonly SparcRuntimeHydrationSummary[]> {
  const expectedScope = normalizeUnitScope(input);
  const unitKey = input.pageKey === undefined ? createUnitScopeKey(expectedScope)
    : createScopeKey({ ...expectedScope, pageKey: input.pageKey });
  if (hydratedUnitScopes.has(unitKey)) {
    return [];
  }
  const pending = unitHydrationPromises.get(unitKey);
  if (pending) {
    return pending;
  }
  const hydration = (async () => {
    const records = await load();
    for (const record of records) {
      const recordScope = readHistoryScope(record);
      if (recordScope.userId !== expectedScope.userId
        || recordScope.TDFId !== expectedScope.TDFId
        || recordScope.levelUnit !== expectedScope.levelUnit
        || (input.pageKey !== undefined && recordScope.pageKey !== input.pageKey)) {
        throw new Error('[SPARC] Runtime history loader returned a record outside the requested unit scope');
      }
    }
    const summaries = hydrateSparcRuntimeHistory(records);
    hydratedUnitScopes.add(unitKey);
    return summaries;
  })();
  unitHydrationPromises.set(unitKey, hydration);
  try {
    return await hydration;
  } finally {
    unitHydrationPromises.delete(unitKey);
  }
}

export function rememberSparcRuntimeHistoryRecord(record: CanonicalHistoryRecord): void {
  const scope = readHistoryScope(record);
  const key = createScopeKey(scope);
  const entry = runtimeStateByScope.get(key) ?? {
    ...scope,
    retainedHistoryRecords: [],
  };
  entry.retainedHistoryRecords = [...entry.retainedHistoryRecords, record];
  if (entry.snapshot) {
    const replayState = applySparcHistoryRecord(entry.snapshot.replayState, record);
    const nodeValues = projectSparcReplayStateToNodeValues({
      document: entry.snapshot.document,
      replayState,
    });
    entry.snapshot = {
      ...entry.snapshot,
      expectationProbabilities: snapshotProbabilities(entry.snapshot.document, replayState, [...entry.snapshot.retainedHistoryRecords, record], entry),
      replayState,
      retainedHistoryRecords: [...entry.snapshot.retainedHistoryRecords, record],
      nodeValues,
      progressiveNodeOperations: (
        nodeValues[SPARC_PROGRESSIVE_NODE_OPERATIONS_VALUE_KEY] as readonly Record<string, unknown>[] | undefined
      ) ?? [],
    };
  }
  runtimeStateByScope.set(key, entry);
}

export function clearSparcRuntimeState(input?: SparcDurableScopeInput): void {
  if (!input) {
    runtimeStateByScope.clear();
    hydratedUnitScopes.clear();
    unitHydrationPromises.clear();
    return;
  }
  runtimeStateByScope.delete(createScopeKey(input));
}
