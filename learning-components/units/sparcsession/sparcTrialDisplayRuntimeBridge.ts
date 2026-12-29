import { sparcSubmissionTiming } from '../../runtime/sparcReporting';
import { isSparcCategorizedPolicy, isSparcStudentPolicy } from '../../runtime/sparcInstructionalPolicies';
import { sparcTargetCategoryFields, sparcQuestionFormatFromAction, isSparcChoiceFormat } from '../../runtime/sparcTargetCategories';
import { savedSparcQuestions, parseSparcQuestionChoices, SparcStaleQuestionError } from './sparcMultipleChoiceQuestion';
import { createSparcDynamicInstructionRules } from './sparcDynamicInstructionRules';
import type {
  SparcTrialDisplay,
  SparcTrialResult,
} from '../../trial-displays/sparc/SparcTrialDisplayAdapter';
import { sparcTrialDisplayAdapter } from '../../trial-displays/sparc/SparcTrialDisplayAdapter';
import type { HistoryRuntime } from '../../runtime/LearningComponentContext';
import { validateSimulationConfig } from '../../../packages/phet-monitor/lesson';
import { assertSimulationActivityHistory } from '../../runtime/simulationActivityHistory';
import type { ModelPracticeRuntime } from '../../runtime/modelPracticeRuntime';
import type { CanonicalHistoryRecord } from '../../runtime/historyEnvelope';
import {
  commitSparcAuthoredProductionRuleEvent,
  evaluateSparcAuthoredProductionRules,
  type SparcCommittedProductionRuleEvaluation,
} from './sparcProductionRuleCommit';
import {
  commitSparcAutoTutorRules,
  type SparcAutoTutorRuleTurnResult,
  type SparcUtteranceGenerator,
} from './sparcAutoTutorRuleRuntime';
import { requireSparcDialogueText } from './sparcDialogueTurnNodes';
import { replaySparcDocumentHistory } from './sparcDocumentReplay';
import {
  applySparcStateTransition,
  replaySparcHistory,
  type SparcReplayState,
} from './sparcStateReplay';
import type { SparcPracticeHistoryCore } from './sparcPracticeHistoryBridge';
import type { SparcLearnerResponseScoringResult } from './sparcLearnerResponseScoring';
import type {
  SparcAutoTutorExpectation,
  SparcAutoTutorMisconception,
  SparcAuthoredDocument,
  SparcOutcome,
  SparcAuthoredNode,
  SparcClusterModelTarget,
  SparcProductionRule,
  SparcInterfaceEvent,
  SparcInstructionalControllerConfig,
  SparcStateWrite,
  SparcWorkingMemoryFact,
} from './sparcSessionContracts';
import type { SparcInstructionalCandidateOptions } from './sparcInstructionalCandidates';
import { assertSparcInstructionalControllerConfig } from './sparcInstructionalControl';
import { createSparcProgressiveScaffoldingRules } from './sparcProgressiveScaffoldingRules';
import { isSparcInstructionalCycle } from './sparcInstructionalControl';
import { commitSparcInstructionalCycle, currentSparcMenu, type SparcCycleResult } from './sparcInstructionalCycle';

type DisplayNodeRecord = {
  readonly id?: unknown;
  readonly value?: unknown;
  readonly nodeType?: unknown;
  readonly atomType?: unknown;
  readonly simulation?: unknown;
  readonly children?: unknown;
  readonly panels?: unknown;
  readonly clusterIndex?: unknown;
  readonly clusterIndices?: unknown;
};

type SaiResponseRecord = {
  readonly selection?: unknown;
  readonly action?: unknown;
  readonly input?: unknown;
  readonly nodeRef?: unknown;
};

export type SparcTrialDisplayProductionRuleCommit = {
  readonly event: SparcInterfaceEvent;
  readonly historyRecord?: CanonicalHistoryRecord;
};

export type SparcTrialDisplayProductionRuleCommitResult = {
  readonly document: SparcAuthoredDocument;
  readonly commits: readonly SparcTrialDisplayProductionRuleCommit[];
  readonly evaluations: readonly SparcCommittedProductionRuleEvaluation[];
};

export type SparcTrialDisplayProductionRuleEvaluationResult = {
  readonly document: SparcAuthoredDocument;
  readonly events: readonly SparcInterfaceEvent[];
  readonly evaluations: readonly SparcCommittedProductionRuleEvaluation[];
  readonly classifications: readonly (SparcOutcome | 'buggy')[];
  readonly messages: readonly {
    readonly messageType: 'hint' | 'buggy' | 'success' | 'feedback';
    readonly text: string;
  }[];
  readonly credits: readonly string[];
};

export type SparcTrialDisplayDialogueTurnScorer = (params: {
  readonly document: SparcAuthoredDocument;
  readonly display: SparcTrialDisplay;
  readonly result: SparcTrialResult;
  readonly event: SparcInterfaceEvent;
  readonly problemStatement: string;
  readonly learnerText: string;
  readonly replayState: SparcReplayState;
}) => Promise<SparcLearnerResponseScoringResult> | SparcLearnerResponseScoringResult;

export type SparcTrialDisplayAutoTutorRuleCommitResult = {
  readonly document: SparcAuthoredDocument;
  readonly event: SparcInterfaceEvent;
  readonly learnerText: string;
  readonly dialogueTurn: SparcAutoTutorRuleTurnResult | SparcCycleResult;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function stringOrUndefined(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}

function requireOptionalClusterIndex(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new Error(`${label} must be a non-negative integer`);
  }
  return value;
}

function requireNonBlank(value: unknown, label: string): string {
  const normalized = typeof value === 'string' ? value.trim() : '';
  if (!normalized) {
    throw new Error(`${label} is required`);
  }
  return normalized;
}

function normalizeCleanAutoTutorTargets(display: SparcTrialDisplay): SparcAuthoredDocument['autoTutorTargets'] | undefined {
  const cleanTargets = (display as Record<string, unknown>).autoTutorTargets;
  const controller = (display as Record<string, unknown>).instructionalController;
  const categorized = isSparcCategorizedPolicy(isRecord(controller) ? controller.policyId : undefined);
  const expectationEntries = isRecord(cleanTargets) && Array.isArray(cleanTargets.expectations)
    ? cleanTargets.expectations
    : [];
  const table = isRecord((display as Record<string, unknown>).misconceptionTable)
    ? (display as Record<string, unknown>).misconceptionTable as Record<string, unknown>
    : {};
  const misconceptionEntries = isRecord(cleanTargets) && Array.isArray(cleanTargets.misconceptions)
    ? cleanTargets.misconceptions
    : (Array.isArray(table.misconceptions) ? table.misconceptions : []);

  if (expectationEntries.length === 0 && misconceptionEntries.length === 0) {
    return undefined;
  }

  const expectations: SparcAutoTutorExpectation[] = expectationEntries.map((entry, index) => {
    if (!isRecord(entry)) {
      throw new Error(`SPARC AutoTutor autoTutorTargets.expectations[${index}] must be an object`);
    }
    return {
      clusterKC: requireNonBlank(entry.clusterKC, `SPARC AutoTutor autoTutorTargets.expectations[${index}].clusterKC`),
      text: requireNonBlank(entry.text, `SPARC AutoTutor autoTutorTargets.expectations[${index}].text`),
      ...sparcTargetCategoryFields(entry.category, `expectation ${entry.clusterKC}`, categorized),
    };
  });
  const misconceptions: SparcAutoTutorMisconception[] = misconceptionEntries.map((entry, index) => {
    if (!isRecord(entry)) {
      throw new Error(`SPARC AutoTutor autoTutorTargets.misconceptions[${index}] must be an object`);
    }
    return {
      id: requireNonBlank(entry.id, `SPARC AutoTutor autoTutorTargets.misconceptions[${index}].id`),
      text: requireNonBlank(entry.text, `SPARC AutoTutor autoTutorTargets.misconceptions[${index}].text`),
      ...sparcTargetCategoryFields(entry.category, `misconception ${entry.id}`, categorized),
    };
  });
  return { expectations, misconceptions };
}

const FORBIDDEN_AUTOTUTOR_FACT_TYPES = new Set([
  'learningTarget.source',
  'diagnostic.misconceptionSource',
  'dialogue.moveContent',
]);

const FORBIDDEN_AUTOTUTOR_FIELD_NAMES = new Set([
  'sourceId',
  'sourceAutoTutor',
  'stimulusKC',
  'KCId',
  'KCDefault',
  'KCCluster',
  'repair',
  'repairQuestion',
  'repairCriteria',
]);

function assertNoForbiddenAutoTutorTargetSchema(value: unknown, pathParts: readonly string[] = []): void {
  if (Array.isArray(value)) {
    value.forEach((entry, index) => assertNoForbiddenAutoTutorTargetSchema(entry, [...pathParts, String(index)]));
    return;
  }
  if (!isRecord(value)) {
    return;
  }
  for (const [key, entry] of Object.entries(value)) {
    const fieldPath = [...pathParts, key].join('.');
    if (FORBIDDEN_AUTOTUTOR_FIELD_NAMES.has(key)) {
      throw new Error(`SPARC AutoTutor content still contains forbidden target-schema field ${fieldPath}`);
    }
    if (key === 'factType' && typeof entry === 'string' && FORBIDDEN_AUTOTUTOR_FACT_TYPES.has(entry)) {
      throw new Error(`SPARC AutoTutor content still contains forbidden target-schema fact type ${entry}`);
    }
    assertNoForbiddenAutoTutorTargetSchema(entry, [...pathParts, key]);
  }
}

function nodeKind(node: DisplayNodeRecord): SparcAuthoredNode['kind'] {
  if (node.nodeType === 'group') {
    return 'panel';
  }
  switch (node.atomType) {
    case 'text-input':
    case 'fraction-input':
    case 'dropdown':
    case 'select':
    case 'checkbox':
    case 'button':
      return 'input';
    case 'panel-selector':
    case 'html-block':
    case 'learning-progress':
    case 'text-block':
    case 'static-text':
    case 'label':
      return 'output';
    default:
      return 'widget';
  }
}

function authoredNodeFromDisplayNode(node: DisplayNodeRecord): SparcAuthoredNode {
  const children = Array.isArray(node.children)
    ? node.children.filter(isRecord).map((child) => authoredNodeFromDisplayNode(child))
    : [];
  const nodeId = requireNonBlank(node.id, 'SPARC display node id');
  if (node.clusterIndices !== undefined && !Array.isArray(node.clusterIndices)) {
    throw new Error(`SPARC display node "${nodeId}" clusterIndices must be an array`);
  }
  const clusterIndices = Array.isArray(node.clusterIndices)
    ? node.clusterIndices.map((value, index) => requireOptionalClusterIndex(
        value,
        `SPARC display node "${nodeId}" clusterIndices[${index}]`,
      ))
    : (node.clusterIndex !== undefined
        ? [requireOptionalClusterIndex(node.clusterIndex, `SPARC display node "${nodeId}" clusterIndex`)]
        : []);
  return {
    id: nodeId,
    kind: nodeKind(node),
    ...(clusterIndices.length > 0 ? { clusterIndices } : {}),
    ...(children.length > 0 ? { children } : {}),
  };
}

function normalizeClusterTargets(display: SparcTrialDisplay): readonly SparcClusterModelTarget[] {
  if (!Array.isArray((display as Record<string, unknown>).clusterTargets)) {
    return [];
  }
  return ((display as Record<string, unknown>).clusterTargets as unknown[])
    .filter(isRecord)
    .map((entry, index) => {
      const clusterKC = requireNonBlank(entry.clusterKC, `SPARC clusterTargets[${index}].clusterKC`);
      const stimulusKC = entry.stimulusKC ?? clusterKC;
      const stimuliSetId = entry.stimuliSetId ?? `sparc:${clusterKC}`;
      return {
        clusterIndex: requireOptionalClusterIndex(entry.clusterIndex, `SPARC clusterTargets[${index}].clusterIndex`),
        ...(typeof entry.label === 'string' && entry.label.trim() ? { label: entry.label.trim() } : {}),
        stimuliSetId: stimuliSetId as string | number,
        stimulusKC: stimulusKC as string | number,
        clusterKC,
        KCId: (entry.KCId ?? stimulusKC) as string | number,
        KCDefault: (entry.KCDefault ?? stimulusKC) as string | number,
        KCCluster: (entry.KCCluster ?? clusterKC) as string | number,
        ...(isRecord(entry.response)
          ? {
              response: {
                responseKC: entry.response.responseKC as string | number,
                responseKey: String(entry.response.responseKey ?? ''),
              },
            }
          : {}),
        ...(typeof entry.stimulusRecordId === 'string' && entry.stimulusRecordId.trim()
          ? { stimulusRecordId: entry.stimulusRecordId.trim() }
          : {}),
      };
    });
}

function normalizeInstructionalController(
  display: SparcTrialDisplay,
): SparcInstructionalControllerConfig | undefined {
  if (!isRecord(display.instructionalController)) {
    return undefined;
  }
  const config: SparcInstructionalControllerConfig = {
    adapterId: requireNonBlank(
      display.instructionalController.adapterId,
      'SPARC instructionalController.adapterId',
    ),
    policyId: requireNonBlank(
      display.instructionalController.policyId,
      'SPARC instructionalController.policyId',
    ),
    policyVersion: requireOptionalClusterIndex(
      display.instructionalController.policyVersion,
      'SPARC instructionalController.policyVersion',
    ),
    ...(display.instructionalController.calculateProbability ? { calculateProbability: display.instructionalController.calculateProbability } : {}),
    ...(display.instructionalController.simulateProbability ? { simulateProbability: display.instructionalController.simulateProbability } : {}),
    ...(display.instructionalController.learningPreview === true ? { learningPreview: true } : {}),
    ...(isRecord(display.instructionalController.parameters)
      ? { parameters: display.instructionalController.parameters }
      : {}),
  };
  return config;
}

export function createSparcAuthoredDocumentFromTrialDisplay(params: {
  readonly pageKey: string;
  readonly display: SparcTrialDisplay;
}): SparcAuthoredDocument {
  const display = sparcTrialDisplayAdapter.normalizeDisplay(params.display);
  if (display.schema !== 'tutorscript-sparc/2.0') {
    throw new Error('SPARC display.schema must be tutorscript-sparc/2.0');
  }
  const autoTutorTargets = normalizeCleanAutoTutorTargets(display);
  const instructionalController = normalizeInstructionalController(display);
  if (isSparcCategorizedPolicy(instructionalController?.policyId)) requireSparcDialogueProblemStatement(display);
  if (display.unitType === 'sparc-autotutor-dialogue' || autoTutorTargets) {
    assertNoForbiddenAutoTutorTargetSchema({
      workingMemoryFacts: display.workingMemoryFacts,
      clusterTargets: display.clusterTargets,
      autoTutorTargets,
      misconceptionTable: display.misconceptionTable,
    });
    if (!autoTutorTargets || autoTutorTargets.expectations.length === 0) {
      throw new Error('SPARC AutoTutor content requires clean expectation targets');
    }
    assertSparcInstructionalControllerConfig(instructionalController);
  }
  const authoredFacts = Array.isArray(display.workingMemoryFacts)
    ? display.workingMemoryFacts as readonly SparcWorkingMemoryFact[]
    : [];
  const derivedFacts: NonNullable<SparcAuthoredDocument['derivedFacts']> = Array.isArray(display.derivedFacts)
    ? display.derivedFacts as NonNullable<SparcAuthoredDocument['derivedFacts']>
    : [];
  if (isRecord(display.behavior) && Array.isArray(display.behavior.authoredProductionRules)) {
    throw new Error('SPARC behavior.authoredProductionRules is not executable; use top-level productionRules');
  }
  const directProductionRules = Array.isArray(display.productionRules)
    ? display.productionRules as readonly SparcProductionRule[]
    : [];
  const productionRules = display.unitType === 'sparc-autotutor-dialogue'
    ? isSparcCategorizedPolicy(instructionalController?.policyId) ? createSparcDynamicInstructionRules(isSparcStudentPolicy(instructionalController?.policyId) ? 'student' : 'agent')
      : createSparcProgressiveScaffoldingRules()
    : directProductionRules;
  const initialState = Array.isArray(display.initialState)
    ? display.initialState as readonly SparcStateWrite[]
    : [];
  return {
    id: requireNonBlank(params.pageKey, 'SPARC document id'),
    schemaVersion: 2,
    layout: {
      scrollAxis: 'vertical',
      layoutMode: 'document',
    },
    clusterTargets: normalizeClusterTargets(display),
    ...(autoTutorTargets ? { autoTutorTargets } : {}),
    ...(instructionalController ? { instructionalController } : {}),
    ...(initialState.length > 0 ? { initialState } : {}),
    workingMemoryFacts: authoredFacts,
    ...(derivedFacts.length > 0 ? { derivedFacts } : {}),
    productionRules,
    root: {
      id: 'root',
      kind: 'document',
      children: display.nodes.filter(isRecord).map((node) => authoredNodeFromDisplayNode(node)),
    },
  };
}

function collectResponseMappingsFromBehavior(
  behavior: unknown,
): Map<string, SaiResponseRecord[]> {
  const responsesByNode = new Map<string, SaiResponseRecord[]>();
  if (!isRecord(behavior) || !Array.isArray(behavior.steps)) {
    return responsesByNode;
  }

  function addResponse(response: unknown): void {
    if (!isRecord(response)) {
      return;
    }
    const nodeRef = stringOrUndefined(response.nodeRef);
    if (!nodeRef) {
      return;
    }
    const responses = responsesByNode.get(nodeRef) ?? [];
    responsesByNode.set(nodeRef, [...responses, response]);
  }

  for (const step of behavior.steps) {
    if (!isRecord(step) || !Array.isArray(step.responses)) {
      continue;
    }
    for (const response of step.responses) {
      addResponse(response);
    }
  }
  if (Array.isArray(behavior.paths)) {
    for (const path of behavior.paths) {
      if (!isRecord(path) || !Array.isArray(path.responses)) {
        continue;
      }
      for (const response of path.responses) {
        addResponse(response);
      }
    }
  }
  return responsesByNode;
}

function selectMappedResponse(
  candidates: readonly SaiResponseRecord[],
  submittedValue: unknown,
): SaiResponseRecord | undefined {
  const exact = candidates.find((candidate) => String(candidate.input) === String(submittedValue));
  return exact ?? candidates[0];
}

function focusedNodePayload(
  focusedNodeId: string | undefined,
  responsesByNode: ReadonlyMap<string, readonly SaiResponseRecord[]>,
): Record<string, unknown> {
  const normalizedNodeId = typeof focusedNodeId === 'string' ? focusedNodeId.trim() : '';
  if (!normalizedNodeId) {
    return {};
  }
  const focusedSelection = responsesByNode.get(normalizedNodeId)
    ?.map((response) => stringOrUndefined(response.selection))
    .find((selection): selection is string => Boolean(selection));
  return {
    focusedNodeId: normalizedNodeId,
    ...(focusedSelection ? { focusedSelection } : {}),
  };
}

function collectDisplayNodesById(nodes: readonly unknown[] | undefined, nodesById = new Map<string, DisplayNodeRecord>()): Map<string, DisplayNodeRecord> {
  for (const node of nodes ?? []) {
    if (!isRecord(node)) {
      continue;
    }
    const nodeId = stringOrUndefined(node.id);
    if (nodeId) {
      nodesById.set(nodeId, node);
    }
    if (Array.isArray(node.children)) {
      collectDisplayNodesById(node.children, nodesById);
    }
    if (Array.isArray(node.panels)) {
      for (const panel of node.panels) {
        if (isRecord(panel) && Array.isArray(panel.children)) {
          collectDisplayNodesById(panel.children, nodesById);
        }
      }
    }
  }
  return nodesById;
}

export function requireSparcDialogueProblemStatement(display: SparcTrialDisplay): string {
  if (isSparcCategorizedPolicy(display.instructionalController?.policyId)) {
    const sources = (display.workingMemoryFacts as readonly SparcWorkingMemoryFact[] | undefined)
      ?.filter(fact => fact.factType === 'dialogue.source') ?? [];
    if (sources.length !== 1) throw new Error('Categorized AutoTutor requires exactly one dialogue.source lesson context');
    return requireNonBlank(sources[0]!.slots?.topic, 'Categorized AutoTutor dialogue.source.topic');
  }
  const opening = collectDisplayNodesById(display.nodes).get('opening-tutor-message');
  return requireNonBlank(
    opening?.value,
    'SPARC AutoTutor opening-tutor-message.value problem statement',
  );
}

function nodeIsAnswerable(node: DisplayNodeRecord | undefined): boolean {
  switch (node?.atomType) {
    case 'text-input':
    case 'fraction-input':
    case 'select':
    case 'dropdown':
    case 'checkbox':
      return true;
    default:
      return false;
  }
}

function isCompletionButtonAction(
  display: SparcTrialDisplay,
  selection: string | undefined,
  action: string | undefined,
): boolean {
  if (!selection || !action || !isRecord(display.response)) {
    return false;
  }
  const completion = display.response.completion;
  if (!isRecord(completion)) {
    return false;
  }
  return completion.doneSelection === selection
    && (completion.doneAction ?? 'ButtonPressed') === action;
}

function collectFirstMessageBoxId(nodes: readonly unknown[] | undefined): string | undefined {
  for (const node of nodes ?? []) {
    if (!isRecord(node)) {
      continue;
    }
    const nodeId = stringOrUndefined(node.id);
    if (nodeId && node.atomType === 'message-box') {
      return nodeId;
    }
    const childMessageBoxId = collectFirstMessageBoxId(Array.isArray(node.children) ? node.children : []);
    if (childMessageBoxId) {
      return childMessageBoxId;
    }
    if (Array.isArray(node.panels)) {
      for (const panel of node.panels) {
        if (isRecord(panel)) {
          const panelMessageBoxId = collectFirstMessageBoxId(Array.isArray(panel.children) ? panel.children : []);
          if (panelMessageBoxId) {
            return panelMessageBoxId;
          }
        }
      }
    }
  }
  return undefined;
}

function containsNodeId(nodes: readonly unknown[] | undefined, nodeId: string): boolean {
  for (const node of nodes ?? []) {
    if (!isRecord(node)) {
      continue;
    }
    if (stringOrUndefined(node.id) === nodeId) {
      return true;
    }
    if (containsNodeId(Array.isArray(node.children) ? node.children : [], nodeId)) {
      return true;
    }
    for (const panel of Array.isArray(node.panels) ? node.panels : []) {
      if (isRecord(panel) && containsNodeId(Array.isArray(panel.children) ? panel.children : [], nodeId)) {
        return true;
      }
    }
  }
  return false;
}

function followingMessageBoxIdForNode(
  nodes: readonly unknown[] | undefined,
  nodeId: string,
): string | undefined {
  const siblings = nodes ?? [];
  for (let index = 0; index < siblings.length; index += 1) {
    if (!containsNodeId([siblings[index]], nodeId)) {
      continue;
    }
    for (let followingIndex = index + 1; followingIndex < siblings.length; followingIndex += 1) {
      const messageBoxId = collectFirstMessageBoxId([siblings[followingIndex]]);
      if (messageBoxId) {
        return messageBoxId;
      }
    }
    return undefined;
  }
  return undefined;
}

function nearestMessageBoxIdForNode(
  nodes: readonly unknown[] | undefined,
  nodeId: string,
): string | undefined {
  for (const node of nodes ?? []) {
    if (!isRecord(node)) {
      continue;
    }
    const children = Array.isArray(node.children) ? node.children : [];
    if (containsNodeId(children, nodeId)) {
      return nearestMessageBoxIdForNode(children, nodeId)
        || followingMessageBoxIdForNode(children, nodeId)
        || collectFirstMessageBoxId(children);
    }
    for (const panel of Array.isArray(node.panels) ? node.panels : []) {
      if (!isRecord(panel)) {
        continue;
      }
      const panelChildren = Array.isArray(panel.children) ? panel.children : [];
      if (containsNodeId(panelChildren, nodeId)) {
        return nearestMessageBoxIdForNode(panelChildren, nodeId)
          || collectFirstMessageBoxId(panelChildren);
      }
    }
  }
  return undefined;
}

function directSparcActionForNode(node: DisplayNodeRecord, submittedValue: unknown): {
  readonly selection: string;
  readonly action: string;
  readonly input: unknown;
} | undefined {
  const nodeId = stringOrUndefined(node.id);
  if (!nodeId) {
    return undefined;
  }
  switch (node.atomType) {
    case 'button':
      return {
        selection: nodeId,
        action: 'ButtonPressed',
        input: submittedValue,
      };
    case 'select':
    case 'dropdown':
      return {
        selection: nodeId,
        action: 'UpdateComboBox',
        input: submittedValue,
      };
    case 'checkbox':
      return {
        selection: nodeId,
        action: 'UpdateCheckbox',
        input: submittedValue,
      };
    case 'text-input':
    case 'fraction-input':
    default:
      return {
        selection: nodeId,
        action: 'UpdateTextField',
        input: submittedValue,
      };
  }
}

export function createSparcProductionRuleEventsFromTrialResult(params: {
  readonly pageKey: string;
  readonly display: SparcTrialDisplay;
  readonly result: SparcTrialResult;
}): readonly SparcInterfaceEvent[] {
  const responsesByNode = collectResponseMappingsFromBehavior(params.display.behavior);
  const nodesById = collectDisplayNodesById(params.display.nodes);
  const focusPayload = focusedNodePayload(params.result.focusedNodeId, responsesByNode);
  const events: SparcInterfaceEvent[] = [];
  let index = 0;
  const submittedEntries = Object.entries(params.result.submittedNodes);
  if (params.result.eventType === 'simulation-observation') {
    if (submittedEntries.length !== 1) throw new Error('Simulation observation requires one source node');
    const [nodeId, submitted] = submittedEntries[0]!;
    const node = nodesById.get(nodeId);
    if (node?.atomType !== 'simulation' || !isRecord(submitted) || !isRecord(submitted.facts) || !isRecord(submitted.evidence)) throw new Error('Invalid simulation observation source');
    const config = validateSimulationConfig(node.simulation);
    const evidence = submitted.evidence;
    const facts = submitted.facts;
    assertSimulationActivityHistory(submitted.activity);
    if (submitted.activity.buildId !== config.buildId || submitted.activity.attemptId !== evidence.attemptId) throw new Error('Simulation activity identity mismatch');
    if (evidence.buildId !== config.buildId || typeof evidence.attemptId !== 'string'
      || !Number.isSafeInteger(evidence.checkpointSequence) || !Number.isSafeInteger(evidence.firstSequence)
      || !Number.isSafeInteger(evidence.lastSequence)
      || Number(evidence.firstSequence) > Number(evidence.checkpointSequence)
      || Number(evidence.checkpointSequence) > Number(evidence.lastSequence)) throw new Error('Invalid simulation evidence reference');
    const permitted = new Set([...config.bindings.flatMap(binding => [binding.name, `previous_${binding.name}`]), 'simulationEvent', 'interactionBinding', 'changeCount']);
    if (Object.keys(facts).some(key => !permitted.has(key)) || config.bindings.some(binding => !(binding.name in facts)) || Object.values(facts).some(value => {
      return value !== null && typeof value !== 'boolean' && typeof value !== 'string' && !(typeof value === 'number' && Number.isFinite(value));
    })) throw new Error('Invalid simulation observation facts');
    return [{ eventId: `${submitted.activity.sourceEventId}:${nodeId}`,
      type: 'simulation-observation', source: { pageKey: params.pageKey, nodeId }, time: params.result.timestamp,
      payload: { ...submitted.facts, simulationActivity: submitted.activity, evidence, evidenceComplete: true } }];
  }
  if (params.result.eventType === 'focus-changed' && submittedEntries.length === 0) {
    const nodeId = typeof params.result.triggeredBy === 'string' ? params.result.triggeredBy.trim() : '';
    if (nodeId) {
      events.push({
        eventId: `${params.pageKey}:${nodeId}:focus:trial-display`,
        type: 'focus-changed',
        source: {
          pageKey: params.pageKey,
          nodeId,
        },
        time: params.result.timestamp,
        payload: {
          selection: nodeId,
          action: 'Focus',
          input: '',
          triggeredBy: nodeId,
          ...focusedNodePayload(nodeId, responsesByNode),
        },
      });
    }
    return events;
  }
  for (const [nodeId, submittedValue] of submittedEntries) {
    if (submittedValue === undefined || submittedValue === null || submittedValue === '') {
      continue;
    }
    const response = selectMappedResponse(responsesByNode.get(nodeId) ?? [], submittedValue);
    const node = nodesById.get(nodeId);
    if (!response && !node) {
      throw new Error(`SPARC submitted node "${nodeId}" not found in display`);
    }
    const directAction = response ? undefined : directSparcActionForNode(node!, submittedValue);
    const selection = stringOrUndefined(response?.selection) ?? directAction?.selection;
    const action = stringOrUndefined(response?.action) ?? directAction?.action;
    const mappedAction = stringOrUndefined(response?.action);
    const input = response && mappedAction === 'ButtonPressed'
      ? response.input
      : (response ? submittedValue : directAction?.input);
    if (!selection || !action) {
      continue;
    }
    const defaultIncorrectFeedbackNodeId = nearestMessageBoxIdForNode(params.display.nodes, nodeId);
    events.push({
      eventId: params.result.simulationActivity ? `${params.result.simulationActivity.sourceEventId}:${nodeId}:${index}` : `${params.pageKey}:${nodeId}:${index}:trial-display`,
      type: 'response-submitted',
      source: {
        pageKey: params.pageKey,
        nodeId,
      },
      time: params.result.timestamp,
      payload: {
        selection,
        action,
        input,
        triggeredBy: params.result.triggeredBy ?? null,
        ...focusPayload,
        sparcAnswerable: nodeIsAnswerable(node) || isCompletionButtonAction(params.display, selection, action),
        ...(params.result.simulationActivity ? { simulationActivity: params.result.simulationActivity } : {}),
        sparcDefaultIncorrectMessage: 'No, this is not correct.',
        ...(defaultIncorrectFeedbackNodeId ? { sparcDefaultIncorrectFeedbackNodeId: defaultIncorrectFeedbackNodeId } : {}),
      },
    });
    index += 1;
  }
  return events;
}

function createSparcDialogueEventFromTrialResult(params: {
  readonly pageKey: string;
  readonly display: SparcTrialDisplay;
  readonly result: SparcTrialResult;
}): { readonly event: SparcInterfaceEvent; readonly learnerText: string } {
  const nodesById = collectDisplayNodesById(params.display.nodes);
  const answerEntries = Object.entries(params.result.submittedNodes)
    .map(([nodeId, submittedValue]) => ({
      nodeId,
      submittedValue,
      node: nodesById.get(nodeId),
      text: typeof submittedValue === 'string' ? submittedValue.trim() : String(submittedValue ?? '').trim(),
    }))
    .filter((entry) => entry.text && nodeIsAnswerable(entry.node));
  if (answerEntries.length !== 1) {
    throw new Error(`SPARC dialogue submit requires exactly one answerable submitted node; found ${answerEntries.length}`);
  }
  const entry = answerEntries[0]!;
  return {
    learnerText: entry.text,
    event: {
      eventId: `${params.pageKey}:${entry.nodeId}:dialogue:${params.result.timestamp}`,
      type: 'response-submitted',
      source: {
        pageKey: params.pageKey,
        nodeId: entry.nodeId,
      },
      time: params.result.timestamp,
      payload: {
        selection: entry.nodeId,
        action: 'SubmitDialogueResponse',
        input: entry.text,
        triggeredBy: params.result.triggeredBy ?? null,
      },
    },
  };
}

export async function commitSparcTrialDisplayAutoTutorRules(params: {
  readonly core: SparcPracticeHistoryCore;
  readonly pageKey: string;
  readonly display: SparcTrialDisplay;
  readonly result?: SparcTrialResult;
  readonly priorHistoryRecords: readonly CanonicalHistoryRecord[];
  readonly document?: SparcAuthoredDocument;
  readonly replayState?: SparcReplayState;
  readonly scoreLearnerResponse: SparcTrialDisplayDialogueTurnScorer;
  readonly generateTutorUtterance: SparcUtteranceGenerator;
  readonly generateOrientation?: import('./sparcTurnOrientation').SparcOrientationGenerator;
  readonly orientationMode?: import('../../runtime/sparcOrientationMode').SparcOrientationMode;
  readonly candidateOptions?: SparcInstructionalCandidateOptions;
  readonly maxProductionRuleCycles?: number;
  readonly history: Pick<HistoryRuntime, 'writeCanonicalHistory' | 'writeCanonicalHistoryBatch'>;
}): Promise<SparcTrialDisplayAutoTutorRuleCommitResult> {
  const document = params.document ?? createSparcAuthoredDocumentFromTrialDisplay({
    pageKey: params.pageKey,
    display: params.display,
  });
  const replayState = params.replayState ?? replaySparcDocumentHistory(document, params.priorHistoryRecords);
  const origin = params.priorHistoryRecords.find((record) => record.eventType === 'sparc'
    && !(record.sparc as { activeLearning?: unknown })?.activeLearning
    && (record.sparc as { pageKey?: string })?.pageKey === params.pageKey
    && record.userId === params.core.userId && record.TDFId === params.core.TDFId
    && record.levelUnit === params.core.levelUnit);
  const core = origin ? { ...params.core, sessionID: requireNonBlank(origin.sessionID, 'SPARC resumed attempt identity') } : params.core;
  const scoreResponse = (event: SparcInterfaceEvent, problemStatement: string, learnerText: string, result: SparcTrialResult) => {
    // The current answer is supplied separately, not duplicated in dialogue history.
    const beforeResponse = replaySparcDocumentHistory(document, params.priorHistoryRecords.filter(record =>
      (record.sparc as { stateTransition?: { event?: { eventId?: string } } })?.stateTransition?.event?.eventId !== event.eventId));
    return params.scoreLearnerResponse({ document, replayState: beforeResponse, event, problemStatement, learnerText, display: params.display, result });
  };
  if (!params.result) {
    if (!isSparcCategorizedPolicy(document.instructionalController?.policyId)) throw new Error('Automatic document startup requires a categorized policy');
    const previous = replayState.transitions;
    const last = previous.at(-1);
    // Continue the latest interrupted instructional event, including a response
    // whose assessment/feedback committed before generation failed.
    const latest = [...previous].reverse().find(entry => ['document-loaded', 'response-submitted', 'choice-selected'].includes(entry.event.type));
    const pending = latest && !previous.some(entry => entry.transitionId === `${latest.event.eventId}:cycle`) ? latest.event : undefined;
    if (last && !pending && previous.some(entry => entry.transitionId.endsWith(':cycle') || entry.event.type === 'response-submitted')) {
      return { document, event: last.event, learnerText: '', dialogueTurn: { transition: last } };
    }
    const event: SparcInterfaceEvent = pending ?? previous.find(entry => entry.event.type === 'document-loaded')?.event ?? {
      eventId: `${params.pageKey}:document-loaded`, type: 'document-loaded',
      source: { pageKey: params.pageKey, nodeId: 'root' }, time: Date.now(),
    };
    const problemStatement = requireSparcDialogueProblemStatement(params.display);
    const dialogueTurn = await commitSparcInstructionalCycle({ ...params, core, document, replayState, event, problemStatement,
      scoreLearnerResponse: () => {
        if (event.type !== 'response-submitted' || !previous.some(entry => entry.transitionId === `${event.eventId}:submission`)) {
          throw new Error('Resumed assessment requires a durably accepted learner submission');
        }
        const learnerText = requireSparcDialogueText(event.payload?.input, 'Saved learner response');
        const result: SparcTrialResult = { timestamp: event.time, triggeredBy: event.source.nodeId,
          submittedNodes: event.payload?.choiceId !== undefined
            ? { [event.source.nodeId]: event.payload.choiceId }
            : { 'learner-response-input': learnerText } };
        return scoreResponse(event, problemStatement, learnerText, result);
      },
      runtime: { history: params.history },
    });
    return { document, event, learnerText: String(event.payload?.input ?? ''), dialogueTurn };
  }
  const result = params.result;
  if (isSparcInstructionalCycle(document.instructionalController)) {
    const eventTime = replayState.transitions.reduce((time, transition) => Math.max(time, transition.event.time + 1), params.result.timestamp);
    const menu = currentSparcMenu(replayState);
    const menuId = String(menu?.slots?.menuId ?? '');
    const triggeredBy = String(params.result.triggeredBy ?? '');
    const priorChoice = replayState.transitions.find((transition) => transition.event.type === 'choice-selected' && transition.event.source.nodeId === triggeredBy)?.event;
    const option = (menu?.slots?.options as Record<string, unknown>[] | undefined)?.find((entry) => triggeredBy === `${menuId}:${String(entry.id)}`);
    let event: SparcInterfaceEvent;
    let learnerText: string;
    if (priorChoice || option) {
      // A factored menu submits the offered move and, optionally, the existing
      // next-target option together. Bind the move directly to that offered KC.
      const nextTarget = (menu?.slots?.options as Record<string, unknown>[] | undefined)?.find(entry => entry.id === 'next-target');
      const nextTargetNodeId = `${menuId}:next-target`;
      const selectsNext = Object.prototype.hasOwnProperty.call(result.submittedNodes, nextTargetNodeId);
      if (selectsNext && (!nextTarget || result.submittedNodes[nextTargetNodeId] !== 'next-target')) throw new Error('Invalid next-KC selection');
      const target = selectsNext ? nextTarget! : option;
      if (priorChoice && target && (priorChoice.payload?.targetId !== target.targetId || priorChoice.payload?.targetKind !== target.targetKind)) {
        throw new Error('Conflicting instructional choice target');
      }
      event = priorChoice ?? { eventId: `${menuId}:choice`, type: 'choice-selected', source: { pageKey: params.pageKey, nodeId: triggeredBy }, time: eventTime,
        payload: { menuId, optionId: option!.id, targetId: target!.targetId, targetKind: target!.targetKind } };
      learnerText = '';
    } else {
      const lastInstruction = replayState.transitions.filter((transition) => transition.transitionId.endsWith(':cycle')).at(-1);
      const questions = savedSparcQuestions(replayState);
      const question = questions.find(node => triggeredBy.startsWith(`${String(node.id)}:answer:`));
      const priorResponse = question ? replayState.transitions.find(transition => transition.event.type === 'response-submitted'
        && transition.event.source.nodeId === triggeredBy && transition.event.payload?.questionId === question.id)?.event : undefined;
      if (!priorResponse && (menu?.slots?.status === 'pending' || menu?.slots?.status === 'selected')) throw new Error('Select an offered instructional option before submitting another answer');
      if (question) {
        const format = sparcQuestionFormatFromAction(question.action);
        const choices = parseSparcQuestionChoices(question.choices, format === 'true-false' ? 'true-false' : 'multiple-choice');
        const selected = choices.find(choice => triggeredBy === `${String(question.id)}:answer:${choice.id}`);
        if (!selected || params.result.submittedNodes[triggeredBy] !== selected.id) throw new Error('Invalid multiple-choice answer binding');
        const questionAlreadyAnswered = replayState.transitions.some(transition => transition.event.payload?.questionId === question.id);
        if (!priorResponse && (question !== questions.at(-1) || question.turnEventId !== lastInstruction?.event.eventId || questionAlreadyAnswered)) {
          throw new SparcStaleQuestionError({
            submittedNodeId: triggeredBy,
            submittedQuestionId: String(question.id), currentQuestionId: String(questions.at(-1)!.id),
            submittedQuestionTurnEventId: typeof question.turnEventId === 'string' ? question.turnEventId : null,
            currentCycleEventId: lastInstruction?.event.eventId ?? null,
            questionIsLatest: question === questions.at(-1), questionMatchesCycle: question.turnEventId === lastInstruction?.event.eventId,
            questionAlreadyAnswered, transitionCount: replayState.transitions.length,
          });
        }
        learnerText = selected.label;
        event = priorResponse ?? { eventId: `${params.pageKey}:response:${lastInstruction!.event.time}`, type: 'response-submitted',
          source: { pageKey: params.pageKey, nodeId: triggeredBy }, time: eventTime,
          payload: { action: 'SubmitDialogueResponse', input: learnerText, triggeredBy, questionId: question.id, responseFormat: format, choiceId: selected.id, correct: selected.correct } };
        if (event.payload?.choiceId !== selected.id) throw new Error('Conflicting multiple-choice answer');
      } else {
        const currentQuestion = questions.at(-1);
        const format = sparcQuestionFormatFromAction(currentQuestion?.action);
        if (currentQuestion?.turnEventId === lastInstruction?.event.eventId && isSparcChoiceFormat(format)) throw new Error('Select an option for the current multiple-choice question');
        const response = createSparcDialogueEventFromTrialResult({ ...params, result });
        event = { ...response.event, time: eventTime, eventId: `${params.pageKey}:response:${lastInstruction?.event.time ?? 'opening'}`,
          payload: { ...response.event.payload, ...(format ? { questionId: currentQuestion!.id, responseFormat: format } : {}) } };
        learnerText = response.learnerText;
      }
    }
    if (event.type === 'response-submitted' && !replayState.transitions.some(t => t.event.eventId === event.eventId)) {
      const timing = sparcSubmissionTiming(result.questionPresentation, event.payload?.questionId, event.time);
      event = { ...event, payload: { ...event.payload, ...timing } };
    }
    const problemStatement = requireSparcDialogueProblemStatement(params.display);
    const dialogueTurn = await commitSparcInstructionalCycle({ ...params, core, document, replayState, event, problemStatement,
      scoreLearnerResponse: () => scoreResponse(event, problemStatement, learnerText, result),
      runtime: { history: params.history },
    });
    return { document, event, learnerText, dialogueTurn };
  }
  const response = createSparcDialogueEventFromTrialResult({
    pageKey: params.pageKey,
    display: params.display,
    result: params.result,
  });
  const pending = replayState.transitions.filter(t => t.transitionId === `${t.event.eventId}:submission`
    && !replayState.transitions.some(done => done.transitionId === `${t.event.eventId}:dialogue-turn`)).at(-1);
  if (pending && pending.event.payload?.input !== response.learnerText) throw new Error('Finish the accepted SPARC response before submitting a different answer');
  const event = pending?.event ?? response.event;
  const learnerText = requireSparcDialogueText(
    response.learnerText,
    'SPARC learner dialogue text',
  );
  const problemStatement = requireSparcDialogueProblemStatement(params.display);
  const dialogueTurn = await commitSparcAutoTutorRules({
    core,
    document,
    replayState,
    event,
    problemStatement,
    scoreLearnerResponse: () => params.scoreLearnerResponse({
      document,
      display: params.display,
      result,
      event,
      problemStatement,
      learnerText,
      replayState,
    }),
    ...(params.candidateOptions ? { candidateOptions: params.candidateOptions } : {}),
    ...(params.maxProductionRuleCycles !== undefined ? { maxProductionRuleCycles: params.maxProductionRuleCycles } : {}),
    generateTutorUtterance: params.generateTutorUtterance,
    ...(params.generateOrientation ? { generateOrientation: params.generateOrientation } : {}),
    runtime: {
      history: params.history,
    },
  });
  return {
    document,
    event,
    learnerText,
    dialogueTurn,
  };
}

export async function commitSparcTrialDisplayProductionRuleEvents(params: {
  readonly core: SparcPracticeHistoryCore;
  readonly pageKey: string;
  readonly display: SparcTrialDisplay;
  readonly result: SparcTrialResult;
  readonly priorHistoryRecords: readonly CanonicalHistoryRecord[];
  readonly document?: SparcAuthoredDocument;
  readonly replayState?: SparcReplayState;
  readonly history: Pick<HistoryRuntime, 'writeCanonicalHistory' | 'writeCanonicalHistoryBatch'>;
  readonly adaptiveModel?: ModelPracticeRuntime;
}): Promise<SparcTrialDisplayProductionRuleCommitResult> {
  const document = params.document ?? createSparcAuthoredDocumentFromTrialDisplay({
    pageKey: params.pageKey,
    display: params.display,
  });
  let replayState = params.replayState ?? replaySparcDocumentHistory(document, params.priorHistoryRecords);
  const commits: SparcTrialDisplayProductionRuleCommit[] = [];
  const evaluations: SparcCommittedProductionRuleEvaluation[] = [];
  for (const event of createSparcProductionRuleEventsFromTrialResult({
    pageKey: params.pageKey,
    display: params.display,
    result: params.result,
  })) {
    const commit = await commitSparcAuthoredProductionRuleEvent({
      core: params.core,
      document,
      replayState,
      event,
      runtime: {
        ...(params.adaptiveModel ? { adaptiveModel: params.adaptiveModel } : {}),
        ...(params.adaptiveModel ? { modelState: params.adaptiveModel } : {}),
        history: params.history,
      },
    });
    if (commit.historyRecord) {
      replayState = replaySparcHistory([commit.historyRecord], replayState);
    }
    commits.push({
      event,
      ...(commit.historyRecord ? { historyRecord: commit.historyRecord } : {}),
    });
    evaluations.push(commit);
  }
  return {
    document,
    commits,
    evaluations,
  };
}

export function evaluateSparcTrialDisplayProductionRuleEvents(params: {
  readonly pageKey: string;
  readonly display: SparcTrialDisplay;
  readonly result: SparcTrialResult;
  readonly priorHistoryRecords: readonly CanonicalHistoryRecord[];
  readonly document?: SparcAuthoredDocument;
  readonly replayState?: SparcReplayState;
}): SparcTrialDisplayProductionRuleEvaluationResult {
  const document = params.document ?? createSparcAuthoredDocumentFromTrialDisplay({
    pageKey: params.pageKey,
    display: params.display,
  });
  let replayState = params.replayState ?? replaySparcDocumentHistory(document, params.priorHistoryRecords);
  const events = createSparcProductionRuleEventsFromTrialResult({
    pageKey: params.pageKey,
    display: params.display,
    result: params.result,
  });
  const evaluations: SparcCommittedProductionRuleEvaluation[] = [];
  for (const event of events) {
    const evaluation = evaluateSparcAuthoredProductionRules({
      document,
      replayState,
      event,
    });
    if (evaluation.transition) {
      replayState = applySparcStateTransition(replayState, evaluation.transition);
    }
    evaluations.push(evaluation);
  }
  const firings = evaluations.flatMap((evaluation) => evaluation.execution.firings);
  return {
    document,
    events,
    evaluations,
    classifications: firings.flatMap((firing) => firing.classifications),
    messages: firings.flatMap((firing) => firing.messages),
    credits: firings.flatMap((firing) => firing.credits),
  };
}
