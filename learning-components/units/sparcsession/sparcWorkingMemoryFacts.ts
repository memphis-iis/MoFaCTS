import { parseSparcVideoSegment } from '../../runtime/sparcVideo';
import { parseSparcPromptFigure } from './sparcSupportedPrompt';
import { isSparcCategorizedPolicy } from '../../runtime/sparcInstructionalPolicies';
import { requireSparcTargetCategory, sparcQuestionFormatFromAction } from '../../runtime/sparcTargetCategories';
import type {
  SparcAuthoredDocument,
  SparcAuthoredNode,
  SparcDerivedFactRule,
  SparcInterfaceEvent,
  SparcProductionRule,
  SparcProductionRuleExecution,
  SparcWorkingMemoryFact,
} from './sparcSessionContracts';
import { SPARC_PROGRESSIVE_NODE_OPERATION_STATE_KEY } from '../../trial-displays/sparc/sparcProgressiveNodes';
import { runSparcProductionRules } from './sparcProductionRuleEvaluator';
import type { SparcReplayState } from './sparcStateReplay';
import {
  SPARC_STABLE_WORKING_MEMORY_FACT_STATE_KEY_PREFIX,
  SPARC_WORKING_MEMORY_FACT_STATE_KEY_PREFIX,
  stateValueToSparcWorkingMemoryFact,
} from './sparcWorkingMemoryState';

export type SparcWorkingMemoryFactBuildInput = {
  readonly document: SparcAuthoredDocument;
  readonly replayState?: SparcReplayState;
  readonly event?: SparcInterfaceEvent;
  readonly extraFacts?: readonly SparcWorkingMemoryFact[];
};

export type SparcWorkingMemoryFactBuildResult = {
  readonly facts: readonly SparcWorkingMemoryFact[];
  readonly derivedRuleExecution?: SparcProductionRuleExecution;
};

function requireNonBlank(value: unknown, label: string): string {
  const normalized = typeof value === 'string' ? value.trim() : '';
  if (!normalized) {
    throw new Error(`${label} is required`);
  }
  return normalized;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function authoredFactWithId(
  fact: SparcWorkingMemoryFact,
  index: number,
): SparcWorkingMemoryFact {
  return {
    ...fact,
    factType: requireNonBlank(fact.factType, `SPARC authored workingMemoryFacts[${index}].factType`),
  };
}

function collectNodeFacts(params: {
  readonly document: SparcAuthoredDocument;
  readonly node: SparcAuthoredNode;
  readonly parentId?: string;
  readonly facts: SparcWorkingMemoryFact[];
}): void {
  params.facts.push({
    factType: 'node',
    slots: {
      pageKey: params.document.id,
      node: params.node.id,
      kind: params.node.kind,
      ...(params.parentId ? { parent: params.parentId } : {}),
    },
  });

  for (const reference of params.node.refs ?? []) {
    params.facts.push({
      factType: 'node-reference',
      slots: {
        pageKey: params.document.id,
        sourceNode: params.node.id,
        targetNode: reference.target.nodeId,
        relation: reference.relation ?? null,
        ...(reference.stateKey ? { stateKey: reference.stateKey } : {}),
        ...(reference.modelMetric ? { modelMetric: reference.modelMetric } : {}),
      },
    });
  }

  if (params.node.modelTarget) {
    params.facts.push({
      factType: 'node-model-target',
      slots: {
        pageKey: params.document.id,
        node: params.node.id,
        stimuliSetId: params.node.modelTarget.stimuliSetId,
        stimulusKC: params.node.modelTarget.stimulusKC,
        clusterKC: params.node.modelTarget.clusterKC,
        KCId: params.node.modelTarget.KCId,
        KCDefault: params.node.modelTarget.KCDefault,
        KCCluster: params.node.modelTarget.KCCluster,
      },
    });
  }

  for (const clusterIndex of params.node.clusterIndices ?? []) {
    params.facts.push({
      factType: 'node-cluster-attachment',
      slots: {
        pageKey: params.document.id,
        node: params.node.id,
        clusterIndex,
      },
    });
  }

  for (const child of params.node.children ?? []) {
    collectNodeFacts({
      ...params,
      node: child,
      parentId: params.node.id,
    });
  }
}

function replayStateFacts(replayState: SparcReplayState, learningPreview: boolean): readonly SparcWorkingMemoryFact[] {
  // Preview has one assessment per answered turn. Reconstruct that count on
  // resume because older snapshots omitted scored blanks from both counters.
  const assessedTurns = learningPreview
    ? replayState.transitions.filter(t => t.transitionId === t.event.eventId + ':assessment').length
    : undefined;
  return Object.values(replayState.cells).flatMap((cell) => {
    const facts: SparcWorkingMemoryFact[] = [{
      factType: 'interface-state',
      slots: {
        pageKey: cell.address.pageKey,
        node: cell.address.nodeId,
        key: cell.key,
        value: cell.value,
        transitionId: cell.transitionId,
        eventId: cell.eventId,
        time: cell.time,
      },
    }];

    if (
      cell.key.startsWith(SPARC_WORKING_MEMORY_FACT_STATE_KEY_PREFIX)
      || cell.key.startsWith(SPARC_STABLE_WORKING_MEMORY_FACT_STATE_KEY_PREFIX)
    ) {
      const workingMemoryFact = stateValueToSparcWorkingMemoryFact(cell.value);
      if (assessedTurns !== undefined && (workingMemoryFact?.factType === 'session.turnState'
        || workingMemoryFact?.factType === 'controller.completionState')) {
        facts.push({ ...workingMemoryFact, slots: { ...workingMemoryFact.slots, turnCount: assessedTurns } });
      } else if (workingMemoryFact) {
        facts.push(workingMemoryFact);
      }
    }

    return facts;
  });
}

export function progressiveDialogueFacts(replayState: Pick<SparcReplayState, 'transitions'>): readonly SparcWorkingMemoryFact[] {
  const utterances = new Map<string, SparcWorkingMemoryFact>();
  for (const transition of replayState.transitions) for (const write of transition.writes) {
    if (write.key !== SPARC_PROGRESSIVE_NODE_OPERATION_STATE_KEY || !isRecord(write.value)) {
      continue;
    }
    const operation = write.value;
    if (
      (operation.type !== 'append-node' && operation.type !== 'append-node-if-missing' && operation.type !== 'insert-node')
      || !isRecord(operation.node)
    ) {
      continue;
    }
    const node = operation.node;
    const id = typeof node.id === 'string' ? node.id.trim() : '';
    const speaker = node.speaker === 'learner' || node.speaker === 'tutor' ? node.speaker : '';
    const text = typeof node.value === 'string' ? node.value.trim() : '';
    // Navigation identifies the path; it is never evidence or assessment context.
    if (node.navigationOnly === true) continue;
    if ((node.atomType !== 'dialogue-utterance' && !(node.atomType === 'html-block' && node.turnEventId)) || !id || !speaker || !text) {
      continue;
    }
    if (operation.type === 'append-node-if-missing' && utterances.has(id)) continue;
    const optionalStringSlots = [
      'action',
      'targetType',
      'targetId',
      'productionRuleId',
      'productionRuleName',
      'selectionTargetKind',
      'promptId',
      'promptVersion',
      'outputSchemaId',
      'outputSchemaVersion',
      'renderer',
      'historyAction',
    ] as const;
    const optionalNumberSlots = [
      'selectionCurrentValue',
      'selectionGoalValue',
      'selectionRankWithinKind',
    ] as const;
    const slots: Record<string, unknown> = {
      utteranceId: id,
      speaker,
      text,
      pageKey: transition.event.source.pageKey,
      sourceNode: transition.event.source.nodeId,
      eventId: transition.event.eventId,
      time: transition.event.time,
    };
    for (const key of ['primitiveReference', 'component']) if (node[key] !== undefined) slots[key] = node[key];
    if (node.video !== undefined) slots.video = parseSparcVideoSegment(node.video);
    if (node.figure !== undefined) slots.figure = parseSparcPromptFigure(node.figure);
    const questionFormat = sparcQuestionFormatFromAction(node.action);
    if (questionFormat) slots.responseFormat = questionFormat;
    if (speaker === 'learner' && transition.event.type === 'response-submitted' && transition.event.payload?.questionId) {
      const question = utterances.get(String(transition.event.payload.questionId));
      slots.responseFormat = question?.slots?.responseFormat;
    }
    for (const slot of optionalStringSlots) {
      if (typeof node[slot] === 'string' && node[slot].trim()) {
        slots[slot] = node[slot];
      }
    }
    for (const slot of optionalNumberSlots) {
      if (typeof node[slot] === 'number' && Number.isFinite(node[slot])) {
        slots[slot] = node[slot];
      }
    }
    // A correction appends a new operation; its prior journal row stays intact.
    utterances.delete(id);
    utterances.set(id, {
      factId: id,
      factType: 'dialogue.utterance',
      slots,
    });
  }
  return [...utterances.values()];
}

function eventFacts(event: SparcInterfaceEvent): readonly SparcWorkingMemoryFact[] {
  const payloadSlots = isRecord(event.payload) ? event.payload : {};
  const facts: SparcWorkingMemoryFact[] = [{
    factType: 'interface-event',
    slots: {
      pageKey: event.source.pageKey,
      sourceNode: event.source.nodeId,
      eventId: event.eventId,
      eventType: event.type,
      time: event.time,
      ...payloadSlots,
    },
  }];

  if (event.practiceObservation) {
    facts.push({
      factType: 'practice-observation',
      slots: {
        observationId: event.practiceObservation.observationId,
        pageKey: event.practiceObservation.sourceAddress.pageKey,
        sourceNode: event.practiceObservation.sourceAddress.nodeId,
        outcome: event.practiceObservation.outcome,
        responseValue: event.practiceObservation.responseValue,
        time: event.practiceObservation.time,
        problemStartTime: event.practiceObservation.problemStartTime,
        ...(event.practiceObservation.practiceDurationMs !== undefined
          ? { practiceDurationMs: event.practiceObservation.practiceDurationMs }
          : {}),
      },
    });
  }

  return facts;
}

function derivedFactProductionRule(rule: SparcDerivedFactRule): SparcProductionRule {
  return {
    id: `derived-fact:${rule.id}`,
    salience: 0,
    when: rule.when,
    ...(rule.tests ? { tests: rule.tests } : {}),
    then: [{
      type: 'assert-fact',
      persist: false,
      fact: rule.fact,
    }],
  };
}

function autoTutorTargetFacts(document: SparcAuthoredDocument): readonly SparcWorkingMemoryFact[] {
  const targets = document.autoTutorTargets;
  if (!targets) {
    return [];
  }
  if (isSparcCategorizedPolicy(document.instructionalController?.policyId)) {
    for (const target of [...targets.expectations, ...targets.misconceptions]) {
      requireSparcTargetCategory(target.category, `Authored target ${'clusterKC' in target ? target.clusterKC : target.id}`);
    }
  }
  return [
    ...targets.expectations.map((expectation) => ({
      factType: 'autotutor.expectation',
      slots: {
        clusterKC: expectation.clusterKC,
        text: expectation.text,
        ...(expectation.category ? { category: expectation.category } : {}),
      },
    })),
    ...targets.misconceptions.map((misconception) => ({
      factType: 'autotutor.misconception',
      slots: {
        id: misconception.id,
        text: misconception.text,
        ...(misconception.category ? { category: misconception.category } : {}),
      },
    })),
  ];
}

function appendDerivedFacts(
  facts: SparcWorkingMemoryFact[],
  derivedFacts: readonly SparcDerivedFactRule[] | undefined,
): SparcProductionRuleExecution | undefined {
  if (!derivedFacts?.length) {
    return undefined;
  }
  const existingFactKeys = new Set(facts.map((fact) => JSON.stringify(fact)));
  const execution = runSparcProductionRules({
    facts,
    rules: derivedFacts.map(derivedFactProductionRule),
  });
  for (const firing of execution.firings) {
    for (const fact of firing.assertedFacts) {
      const key = JSON.stringify(fact);
      if (existingFactKeys.has(key)) {
        continue;
      }
      existingFactKeys.add(key);
      facts.push(fact);
    }
  }
  return execution;
}

export function buildSparcWorkingMemoryFactsWithDerivations(
  input: SparcWorkingMemoryFactBuildInput,
): SparcWorkingMemoryFactBuildResult {
  requireNonBlank(input.document.id, 'SPARC authored document id');
  const facts: SparcWorkingMemoryFact[] = [
    ...autoTutorTargetFacts(input.document),
    ...((input.document.workingMemoryFacts ?? []).map(authoredFactWithId)),
  ];

  collectNodeFacts({
    document: input.document,
    node: input.document.root,
    facts,
  });

  if (input.replayState) {
    facts.push(...replayStateFacts(input.replayState, input.document.instructionalController?.learningPreview === true));
    // Dialogue nodes are the durable source of truth; working-memory facts are
    // projected from their replayable operations rather than persisted twice.
    facts.push(...progressiveDialogueFacts(input.replayState));
  }
  if (input.event) {
    facts.push(...eventFacts(input.event));
  }
  facts.push(...(input.extraFacts ?? []));
  const derivedRuleExecution = appendDerivedFacts(facts, input.document.derivedFacts);

  return {
    facts,
    ...(derivedRuleExecution ? { derivedRuleExecution } : {}),
  };
}

export function buildSparcWorkingMemoryFacts(
  input: SparcWorkingMemoryFactBuildInput,
): readonly SparcWorkingMemoryFact[] {
  return buildSparcWorkingMemoryFactsWithDerivations(input).facts;
}
