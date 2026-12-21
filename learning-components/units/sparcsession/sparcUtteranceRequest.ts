import { parseSparcVideoSegment } from '../../runtime/sparcVideo';
import type { SparcPersonas } from '../../runtime/sparcPersonas';
import { sparcEvidenceContext } from './sparcEvidenceHistory';
import type { SparcPrimitiveReference, SparcInstructionCheckpoint } from './sparcMoveLibrary';
import { parseSparcPromptFigure, type SparcPromptFigure } from './sparcSupportedPrompt';
import type { SparcInstructionComponents } from './sparcInstructionalPrimitives';
import type { SparcWorkingMemoryFact } from './sparcSessionContracts';
import { requireSparcTargetCategory } from '../../runtime/sparcTargetCategories';
import { composeSparcCategoryInstructions } from './sparcCategoryInstructions';
import {
  requireActiveSparcMoveDefinition,
  type SparcMoveDefinition,
} from './sparcMoveDefinitions';

export type SparcUtteranceRequest = {
  readonly learningPreview?: true;
  readonly personas?: SparcPersonas;
  readonly contentLanguage?: string;
  /** Categorized turns have a separate, saved owner for orientation prose. */
  readonly orientationOwned?: boolean;
  /** Canonical lesson-session identity; distinct from provider prefix-cache correlation. */
  readonly historySessionId?: string;
  /** Lesson page that owns the selected target. */
  readonly pageId?: string;
  readonly instructionCheckpoint?: SparcInstructionCheckpoint;
  readonly onInstructionCheckpoint?: (checkpoint: SparcInstructionCheckpoint) => Promise<void>;
  readonly realizedInstruction?: Readonly<Partial<SparcInstructionComponents>>;
  readonly onInstructionComponent?: (component: 'question', text: string, figure?: SparcPromptFigure, details?: Pick<SparcInstructionComponents, 'choices' | 'referenceAnswer' | 'supportHeading' | 'video'> & { primitiveReference?: SparcPrimitiveReference; administrativeRemoval?: true }) => Promise<void>;
  readonly problemStatement: string;
  readonly targetType: 'learningTarget' | 'misconception' | 'learnerQuestion' | 'completion' | 'feedback';
  readonly action: string;
  readonly targetId: string;
  readonly contentTexts: readonly string[];
  readonly selectedAction: Readonly<Record<string, unknown>>;
  readonly moveDefinition: SparcMoveDefinition;
  readonly responseModifiers: readonly {
    readonly action: string;
    readonly sourceRuleId?: string;
    readonly moveDefinition: SparcMoveDefinition;
  }[];
  readonly sourceRuleId?: string;
  readonly learnerText?: string;
  readonly learnerContribution?: Readonly<Record<string, unknown>>;
  readonly pedagogicalState?: Readonly<Record<string, unknown>>;
  readonly targetContent?: unknown;
  readonly plannerState?: unknown;
  readonly competition?: Readonly<Record<string, number>>;
  readonly selectionDiagnostic?: {
    readonly targetKind: 'expectation' | 'misconception';
    readonly currentValue: number;
    readonly goalValue: number;
    readonly rankWithinKind: number;
  };
  readonly dialogueHistory?: readonly Readonly<Record<string, unknown>>[];
};

function stringSlot(fact: SparcWorkingMemoryFact, slotName: string): string | undefined {
  const value = fact.slots?.[slotName];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function selectedActionFacts(facts: readonly SparcWorkingMemoryFact[]): readonly SparcWorkingMemoryFact[] {
  return facts.filter((fact) => fact.factType === 'controller.selectedAction');
}

function requireSelectedAction(facts: readonly SparcWorkingMemoryFact[]): SparcWorkingMemoryFact {
  const matches = selectedActionFacts(facts);
  if (matches.length !== 1) {
    throw new Error(`SPARC utterance request requires exactly one controller.selectedAction fact; found ${matches.length}`);
  }
  return matches[0]!;
}

function selectedTargetId(selectedAction: SparcWorkingMemoryFact, targetType: string): string {
  const generalTargetId = stringSlot(selectedAction, 'targetId');
  if (generalTargetId) {
    return generalTargetId;
  }
  if (targetType === 'learningTarget') {
    const clusterKC = stringSlot(selectedAction, 'clusterKC');
    if (!clusterKC) {
      throw new Error('SPARC selected learningTarget action requires clusterKC');
    }
    return clusterKC;
  }
  if (targetType === 'misconception') {
    const id = stringSlot(selectedAction, 'id');
    if (!id) {
      throw new Error('SPARC selected misconception action requires id');
    }
    return id;
  }
  if (targetType === 'completion') {
    return stringSlot(selectedAction, 'id') ?? 'completion';
  }
  if (targetType === 'learnerQuestion') {
    return 'learner-question';
  }
  throw new Error(`SPARC selected action targetType "${targetType}" is not supported for utterance generation`);
}

function factsByType(facts: readonly SparcWorkingMemoryFact[], factType: string): readonly SparcWorkingMemoryFact[] {
  return facts.filter((fact) => fact.factType === factType);
}

function latestFact(facts: readonly SparcWorkingMemoryFact[], factType: string): SparcWorkingMemoryFact | undefined {
  return factsByType(facts, factType).at(-1);
}

function finiteSlot(fact: SparcWorkingMemoryFact, slotName: string): number | undefined {
  const value = Number(fact.slots?.[slotName]);
  return Number.isFinite(value) ? value : undefined;
}

function selectionDiagnostic(params: {
  readonly facts: readonly SparcWorkingMemoryFact[];
  readonly targetType: SparcUtteranceRequest['targetType'];
  readonly targetId: string;
}): SparcUtteranceRequest['selectionDiagnostic'] {
  const targetKind = params.targetType === 'learningTarget'
    ? 'expectation'
    : params.targetType === 'misconception'
      ? 'misconception'
      : undefined;
  if (!targetKind) return undefined;
  const candidate = factsByType(params.facts, 'instructional.candidate').find((fact) => (
    stringSlot(fact, 'targetKind') === targetKind
    && stringSlot(fact, 'targetId') === params.targetId
  ));
  if (!candidate) return undefined;
  const currentValue = finiteSlot(candidate, 'currentValue');
  const goalValue = finiteSlot(candidate, 'goalValue');
  const rankWithinKind = finiteSlot(candidate, 'rankWithinKind');
  if (currentValue === undefined || goalValue === undefined || rankWithinKind === undefined) return undefined;
  return { targetKind, currentValue, goalValue, rankWithinKind };
}

export function buildSparcDialogueHistory(
  facts: readonly SparcWorkingMemoryFact[],
): readonly Readonly<Record<string, unknown>>[] {
  return factsByType(facts, 'dialogue.utterance')
    .map((fact) => ({
      role: fact.slots?.speaker === 'learner' ? 'student' : 'tutor',
      responseId: fact.factId,
      ...(fact.slots?.component ? { component: fact.slots.component } : {}),
      ...(fact.slots?.primitiveReference ? { primitiveReference: fact.slots.primitiveReference } : {}),
      text: stringSlot(fact, 'text') ?? '',
      ...(fact.slots?.responseFormat ? { responseFormat: fact.slots.responseFormat } : {}),
      ...(fact.slots?.video !== undefined ? { video: parseSparcVideoSegment(fact.slots.video) } : {}),
      ...(fact.slots?.figure !== undefined ? { figure: parseSparcPromptFigure(fact.slots.figure) } : {}),
    }))
    .filter((entry) => entry.text);
}

/** Keep assessment and production diagnostics in history, outside the preview generation and retrieval request. */
export function previewInstructionRequest(request: SparcUtteranceRequest, facts: readonly SparcWorkingMemoryFact[]): SparcUtteranceRequest {
  const { problemStatement, targetType, action, targetId, contentTexts, targetContent, moveDefinition,
    historySessionId, pageId, orientationOwned, sourceRuleId } = request;
  const snapshotId = request.selectedAction.snapshotId;
  const dialogueHistory = factsByType(facts, 'dialogue.utterance').flatMap(fact => {
    const slots = fact.slots;
    // A resumed turn supplies its current composition separately through the checkpoint.
    if (slots?.speaker !== 'tutor' || slots.eventId === snapshotId) return [];
    const component = slots.component;
    const question = component === 'question' || fact.factId?.endsWith(':question');
    if (!question && ((component !== 'explanation' && component !== 'richContent')
      || slots.targetId !== targetId || slots.targetType !== targetType)) return [];
    const text = stringSlot(fact, 'text');
    return text ? [{ role: 'tutor', component: question ? 'question' : component, text }] : [];
  });
  return { learningPreview: true, problemStatement, targetType, action, targetId, contentTexts, targetContent,
    selectedAction: { snapshotId }, moveDefinition, responseModifiers: [], dialogueHistory,
    ...(historySessionId ? { historySessionId } : {}), ...(pageId ? { pageId } : {}), ...(orientationOwned ? { orientationOwned } : {}),
    ...(sourceRuleId ? { sourceRuleId } : {}) };
}

/** Assessment sees questions, learner contributions and conversational feedback, not teaching prose.
 * Response identities stay local for citation resolution; they are not model context.
 * Independent tutor dialogue has no composite component and remains conversational context.
 */
export function buildSparcAssessmentDialogueHistory(facts: readonly SparcWorkingMemoryFact[]) {
  return factsByType(facts, 'dialogue.utterance')
    .filter(fact => fact.slots?.speaker === 'learner'
      || !['explanation', 'richContent', 'orientation'].includes(String(fact.slots?.component)))
    .map(fact => ({
      role: fact.slots?.speaker === 'learner' ? 'student' as const : 'tutor' as const,
      responseId: fact.factId,
      text: stringSlot(fact, 'text') ?? '',
      ...(stringSlot(fact, 'targetId') ? { targetId: stringSlot(fact, 'targetId') } : {}),
      ...(stringSlot(fact, 'responseFormat') ? { responseFormat: stringSlot(fact, 'responseFormat') } : {}),
    })).filter(entry => entry.text);
}

function learningTargetContent(facts: readonly SparcWorkingMemoryFact[], clusterKC: string): unknown {
  const source = factsByType(facts, 'autotutor.expectation')
    .find((fact) => stringSlot(fact, 'clusterKC') === clusterKC);
  return source?.slots ?? { clusterKC, text: '' };
}

function misconceptionContent(facts: readonly SparcWorkingMemoryFact[], id: string): unknown {
  const source = factsByType(facts, 'autotutor.misconception')
    .find((fact) => stringSlot(fact, 'id') === id);
  return {
    selectedMisconception: source?.slots ?? { id, text: '' },
  };
}

function responseModifiers(facts: readonly SparcWorkingMemoryFact[]): SparcUtteranceRequest['responseModifiers'] {
  return facts
    .filter((fact) => fact.factType === 'dialogue.responseModifier')
    .map((fact) => {
      const action = stringSlot(fact, 'action');
      if (!action) {
        throw new Error('SPARC dialogue.responseModifier requires action');
      }
      const sourceRuleId = stringSlot(fact, 'sourceRuleId');
      return {
        action,
        ...(sourceRuleId ? { sourceRuleId } : {}),
        moveDefinition: requireActiveSparcMoveDefinition(action),
      };
    });
}

function targetContent(params: {
  readonly facts: readonly SparcWorkingMemoryFact[];
  readonly targetType: string;
  readonly targetId: string;
  readonly contentTexts: readonly string[];
}): unknown {
  if (params.targetType === 'learningTarget') {
    return learningTargetContent(params.facts, params.targetId);
  }
  if (params.targetType === 'misconception') {
    return misconceptionContent(params.facts, params.targetId);
  }
  if (params.targetType === 'learnerQuestion') {
    return latestFact(params.facts, 'dialogue.learnerQuestion')?.slots ?? {};
  }
  const completionState = latestFact(params.facts, 'controller.completionState')?.slots ?? {};
  const coverageThresholdValue = Number(completionState.coverageThreshold);
  const coverageThreshold = Number.isFinite(coverageThresholdValue) ? coverageThresholdValue : 0.8;
  const misconceptionThresholdValue = Number(completionState.misconceptionThreshold);
  const misconceptionThreshold = Number.isFinite(misconceptionThresholdValue) ? misconceptionThresholdValue : 0.2;
  const expectationScores = new Map(factsByType(params.facts, 'learningTarget.score').flatMap((fact) => {
    const id = stringSlot(fact, 'clusterKC');
    const coverage = Number(fact.slots?.coverage);
    return id && Number.isFinite(coverage) ? [[id, coverage] as const] : [];
  }));
  const misconceptionScores = new Map(factsByType(params.facts, 'diagnostic.misconceptionScore').flatMap((fact) => {
    const id = stringSlot(fact, 'id');
    const supportStrength = Number(fact.slots?.supportStrength);
    return id && Number.isFinite(supportStrength) ? [[id, supportStrength] as const] : [];
  }));
  return {
    completion: completionState,
    expectations: factsByType(params.facts, 'autotutor.expectation').map((fact) => {
      const clusterKC = stringSlot(fact, 'clusterKC') ?? '';
      const coverage = expectationScores.get(clusterKC) ?? 0;
      return {
        clusterKC,
        text: stringSlot(fact, 'text') ?? '',
      ...(fact.slots?.video !== undefined ? { video: parseSparcVideoSegment(fact.slots.video) } : {}),
      ...(fact.slots?.figure !== undefined ? { figure: parseSparcPromptFigure(fact.slots.figure) } : {}),
        coverage,
        status: coverage >= coverageThreshold ? 'covered' : 'uncovered',
      };
    }),
    misconceptions: factsByType(params.facts, 'autotutor.misconception').map((fact) => {
      const id = stringSlot(fact, 'id') ?? '';
      const supportStrength = misconceptionScores.get(id) ?? 0;
      return {
        id,
        text: stringSlot(fact, 'text') ?? '',
      ...(fact.slots?.video !== undefined ? { video: parseSparcVideoSegment(fact.slots.video) } : {}),
      ...(fact.slots?.figure !== undefined ? { figure: parseSparcPromptFigure(fact.slots.figure) } : {}),
        supportStrength,
        status: supportStrength >= misconceptionThreshold ? 'active' : 'inactive',
      };
    }),
  };
}

function cleanContentTextForTarget(params: {
  readonly facts: readonly SparcWorkingMemoryFact[];
  readonly targetType: string;
  readonly targetId: string;
}): readonly string[] {
  if (params.targetType === 'learningTarget') {
    const target = factsByType(params.facts, 'autotutor.expectation')
      .find((fact) => stringSlot(fact, 'clusterKC') === params.targetId);
    const text = target ? stringSlot(target, 'text') : undefined;
    if (!text) {
      throw new Error(`SPARC utterance request missing clean expectation text for clusterKC "${params.targetId}"`);
    }
    return [text];
  }
  if (params.targetType === 'misconception') {
    const misconception = factsByType(params.facts, 'autotutor.misconception')
      .find((fact) => stringSlot(fact, 'id') === params.targetId);
    const text = misconception ? stringSlot(misconception, 'text') : undefined;
    if (!text) {
      throw new Error(`SPARC utterance request missing clean misconception text for id "${params.targetId}"`);
    }
    return [text];
  }
  if (params.targetType === 'learnerQuestion') {
    return [];
  }
  const expectationTexts = factsByType(params.facts, 'autotutor.expectation')
    .map((fact) => stringSlot(fact, 'text'))
    .filter(Boolean) as string[];
  if (expectationTexts.length === 0) {
    throw new Error('SPARC utterance request missing clean expectation text for completion summary');
  }
  return expectationTexts;
}

function plannerState(facts: readonly SparcWorkingMemoryFact[]): unknown {
  const latestByIdentity = (factType: string, identitySlot: string) => {
    const latest = new Map<string, Readonly<Record<string, unknown>>>();
    for (const fact of factsByType(facts, factType)) {
      const identity = stringSlot(fact, identitySlot);
      if (identity) latest.set(identity, fact.slots ?? {});
    }
    return [...latest.values()];
  };
  return {
    evidence: factsByType(facts, 'instructional.evidence').map(fact => sparcEvidenceContext(fact.slots ?? {})),
    expectations: latestByIdentity('learningTarget.score', 'clusterKC'),
    misconceptions: latestByIdentity('diagnostic.misconceptionScore', 'id'),
    activeCycle: latestFact(facts, 'instructional.activeCycle')?.slots ?? null,
    decision: latestFact(facts, 'instructional.decision')?.slots ?? null,
    completionState: latestFact(facts, 'controller.completionState')?.slots ?? null,
    candidates: factsByType(facts, 'instructional.candidate').map((fact) => fact.slots ?? {}),
  };
}

function pedagogicalState(selectedAction: SparcWorkingMemoryFact): Readonly<Record<string, unknown>> {
  const slots = selectedAction.slots ?? {};
  return {
    targetType: slots.targetType,
    targetId: slots.targetId ?? slots.clusterKC ?? slots.id ?? null,
    selectedMove: slots.action,
  };
}

function assertSelectedActionMatchesActiveTarget(params: {
  readonly facts: readonly SparcWorkingMemoryFact[];
  readonly targetType: string;
  readonly targetId: string;
}): void {
  const activeTarget = latestFact(params.facts, 'instructional.activeCycle');
  if (!activeTarget) return;
  const activeKind = stringSlot(activeTarget, 'targetKind');
  const activeId = stringSlot(activeTarget, 'targetId');
  const requestKind = params.targetType === 'learningTarget' ? 'expectation' : params.targetType;
  if (activeKind !== requestKind || activeId !== params.targetId) {
    throw new Error(
      `SPARC selected action target "${requestKind}:${params.targetId}" does not match active instructional target "${activeKind ?? 'missing'}:${activeId ?? 'missing'}"`,
    );
  }
}

export function createSparcUtteranceRequestFromFacts(
  facts: readonly SparcWorkingMemoryFact[],
): SparcUtteranceRequest {
  const problemStatement = stringSlot(
    latestFact(facts, 'dialogue.problemStatement') ?? { factType: 'dialogue.problemStatement' },
    'text',
  );
  if (!problemStatement) {
    throw new Error('SPARC utterance request requires dialogue.problemStatement.text');
  }
  const selectedAction = requireSelectedAction(facts);
  const authoredTargetType = stringSlot(selectedAction, 'targetType');
  const action = stringSlot(selectedAction, 'action');
  if (!authoredTargetType || !action) {
    throw new Error('SPARC selected action requires targetType and action');
  }
  const targetType = authoredTargetType === 'expectation' ? 'learningTarget' : authoredTargetType;
  if (targetType !== 'learningTarget' && targetType !== 'misconception' && targetType !== 'learnerQuestion' && targetType !== 'completion') {
    throw new Error(`SPARC selected action targetType "${targetType}" is not supported for utterance generation`);
  }
  let moveDefinition = requireActiveSparcMoveDefinition(action);
  const targetId = selectedTargetId(selectedAction, targetType);
  if (moveDefinition.responseFormat) {
    const target = facts.find(fact => targetType === 'learningTarget'
      ? fact.factType === 'autotutor.expectation' && fact.slots?.clusterKC === targetId
      : fact.factType === 'autotutor.misconception' && fact.slots?.id === targetId);
    const category = requireSparcTargetCategory(target?.slots?.category, `Selected target ${targetId}`);
    moveDefinition = { ...moveDefinition, promptPolicy: composeSparcCategoryInstructions(category, moveDefinition.components!, moveDefinition.responseFormat) };
  }
  if (targetType !== 'completion' && targetType !== 'learnerQuestion') {
    assertSelectedActionMatchesActiveTarget({ facts, targetType, targetId });
  }
  const contentTexts = cleanContentTextForTarget({
    facts,
    targetType,
    targetId,
  });
  const sourceRuleId = stringSlot(selectedAction, 'sourceRuleId');
  const contribution = latestFact(facts, 'learnerResponse.contribution')?.slots;
  const selectedResponseModifiers = responseModifiers(facts);
  const selectedDiagnostic = selectionDiagnostic({ facts, targetType, targetId });

  return {
    problemStatement,
    targetType,
    action,
    targetId,
    contentTexts,
    selectedAction: selectedAction.slots ?? {},
    moveDefinition,
    responseModifiers: selectedResponseModifiers,
    ...(contribution ? { learnerContribution: contribution } : {}),
    pedagogicalState: pedagogicalState(selectedAction),
    targetContent: targetContent({ facts, targetType, targetId, contentTexts }),
    plannerState: plannerState(facts),
    ...(latestFact(facts, 'instructional.decision')?.slots?.utility !== undefined ? { competition: Object.fromEntries(['expectancyLogit', 'assistance', 'oetLogit', 'utility', 'temperature', 'selectionProbability'].map((key) => [key, Number(latestFact(facts, 'instructional.decision')!.slots![key])])) } : {}),
    ...(selectedDiagnostic ? { selectionDiagnostic: selectedDiagnostic } : {}),
    dialogueHistory: buildSparcDialogueHistory(facts),
    ...(sourceRuleId ? { sourceRuleId } : {}),
  };
}
