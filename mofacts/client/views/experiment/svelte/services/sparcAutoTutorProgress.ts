import { SPARC_FIXED_GAIN_CRITERION } from '../../../../../../learning-components/units/sparcsession/sparcFixedGainModel';
import type { SparcControllerDisplay } from './sparcController';
import { SPARC_DIALOGUE_PROGRESS_FACTS_VALUE_KEY } from './sparcDialogueRuntimeValues';
const DEFAULT_COVERAGE_THRESHOLD = 0.8;

type SparcFact = {
  readonly factType?: unknown;
  readonly slots?: Record<string, unknown>;
};

export type SparcAutoTutorProgressTarget = {
  readonly id: string;
  readonly label: string;
  readonly coverage: number;
  readonly covered: boolean;
};

export type SparcAutoTutorProgressMisconception = {
  readonly id: string;
  readonly label: string;
  readonly supportStrength: number;
  readonly active: boolean;
};

export type SparcAutoTutorProgressSnapshot = {
  readonly available: boolean;
  readonly completed: boolean;
  readonly completionReason: string;
  readonly coverageThreshold: number;
  readonly coveredExpectations: number;
  readonly coverageCredit: number;
  readonly activeMisconceptions: number;
  readonly requiredExpectations: number;
  readonly neededExpectations: number;
  readonly misconceptionScore: number;
  readonly totalMisconceptions: number;
  readonly maxActiveMisconceptions: number;
  readonly turnCount: number;
  readonly targets: readonly SparcAutoTutorProgressTarget[];
  readonly misconceptions: readonly SparcAutoTutorProgressMisconception[];
};

export function selectSparcAutoTutorProgressSnapshotForRender(params: {
  readonly currentSnapshot: SparcAutoTutorProgressSnapshot;
  readonly pendingSnapshot?: SparcAutoTutorProgressSnapshot | null;
  readonly submissionPending: boolean;
}): SparcAutoTutorProgressSnapshot {
  if (params.submissionPending && params.pendingSnapshot) {
    return params.pendingSnapshot;
  }
  return params.currentSnapshot;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function stringSlot(fact: SparcFact, slotName: string): string {
  const value = fact.slots?.[slotName];
  return typeof value === 'string' && value.trim() ? value.trim() : '';
}

function numberSlot(fact: SparcFact, slotName: string, fallback: number): number {
  const value = Number(fact.slots?.[slotName]);
  return Number.isFinite(value) ? value : fallback;
}

function unitSlot(fact: SparcFact, slotName: string): number {
  const value = numberSlot(fact, slotName, 0);
  return Math.max(0, Math.min(1, value));
}

function displayFacts(display: SparcControllerDisplay | null | undefined): SparcFact[] {
  const facts = isRecord(display) && Array.isArray(display.workingMemoryFacts)
    ? display.workingMemoryFacts
    : [];
  return facts.filter(isRecord) as SparcFact[];
}

function runtimeFacts(runtimeNodeValues: Record<string, unknown> | null | undefined): SparcFact[] {
  const facts = isRecord(runtimeNodeValues)
    ? runtimeNodeValues[SPARC_DIALOGUE_PROGRESS_FACTS_VALUE_KEY]
    : [];
  return (Array.isArray(facts) ? facts : []).filter(isRecord) as SparcFact[];
}

function factsByType(facts: readonly SparcFact[], factType: string): SparcFact[] {
  return facts.filter((fact) => fact.factType === factType);
}

function cleanExpectations(display: SparcControllerDisplay | null | undefined): Record<string, unknown>[] {
  const targets = isRecord(display) && isRecord(display.autoTutorTargets) && Array.isArray(display.autoTutorTargets.expectations)
    ? display.autoTutorTargets.expectations
    : [];
  return targets.filter(isRecord);
}

function cleanMisconceptions(display: SparcControllerDisplay | null | undefined): Record<string, unknown>[] {
  if (isRecord(display) && isRecord(display.autoTutorTargets) && Array.isArray(display.autoTutorTargets.misconceptions)) {
    return display.autoTutorTargets.misconceptions.filter(isRecord);
  }
  const table = isRecord(display) && isRecord(display.misconceptionTable) && Array.isArray(display.misconceptionTable.misconceptions)
    ? display.misconceptionTable.misconceptions
    : [];
  return table.filter(isRecord);
}

function latestFactById(
  facts: readonly SparcFact[],
  factType: string,
  idSlot: string,
): Map<string, SparcFact> {
  const map = new Map<string, SparcFact>();
  for (const fact of factsByType(facts, factType)) {
    const id = stringSlot(fact, idSlot);
    if (id) {
      map.set(id, fact);
    }
  }
  return map;
}

function progressPolicy(facts: readonly SparcFact[], targetCount: number): {
  readonly coverageThreshold: number;
  readonly misconceptionThreshold: number;
  readonly requiredTargetCount: number;
  readonly maxActiveMisconceptions: number;
} {
  const thresholds = factsByType(facts, 'dialogue.thresholds').at(-1);
  const graduation = factsByType(facts, 'dialogue.graduation').at(-1);
  const policy = factsByType(facts, 'controller.targetSelectionPolicy').at(-1);
  const coverageThreshold = numberSlot(thresholds ?? {}, 'coverageThreshold', numberSlot(policy ?? {}, 'coverageThreshold', DEFAULT_COVERAGE_THRESHOLD));
  const boundedCoverageThreshold = Math.max(0, Math.min(1, coverageThreshold));
  const requiredTargetCount = Math.max(0, Math.min(
    targetCount,
    Math.ceil(numberSlot(graduation ?? {}, 'requiredTargetCount', targetCount)),
  ));
  const maxActiveMisconceptions = Math.max(0, Math.floor(
    numberSlot(graduation ?? {}, 'maxActiveMisconceptions', 0),
  ));
  return {
    coverageThreshold: boundedCoverageThreshold,
    misconceptionThreshold: Math.max(0, Math.min(1, numberSlot(thresholds ?? {}, 'misconceptionThreshold', numberSlot(policy ?? {}, 'misconceptionThreshold', 0.2)))),
    requiredTargetCount,
    maxActiveMisconceptions,
  };
}

export function buildSparcAutoTutorProgressSnapshot(params: {
  readonly display: SparcControllerDisplay | null | undefined;
  readonly runtimeNodeValues?: Record<string, unknown> | null;
}): SparcAutoTutorProgressSnapshot {
  const authoredFacts = displayFacts(params.display);
  const currentFacts = [...authoredFacts, ...runtimeFacts(params.runtimeNodeValues)];
  const scoreByClusterKC = latestFactById(currentFacts, 'learningTarget.score', 'clusterKC');
  const misconceptionScoreById = latestFactById(currentFacts, 'diagnostic.misconceptionScore', 'id');
  const expectations = cleanExpectations(params.display);
  const misconceptionEntries = cleanMisconceptions(params.display);
  const basePolicy = progressPolicy(currentFacts, expectations.length);
  const policy = params.display?.instructionalController?.learningPreview
    ? { ...basePolicy, coverageThreshold: SPARC_FIXED_GAIN_CRITERION, misconceptionThreshold: 1 - SPARC_FIXED_GAIN_CRITERION }
    : basePolicy;
  const targets = expectations.map((expectation, index) => {
    const clusterKC = typeof expectation.clusterKC === 'string' && expectation.clusterKC.trim()
      ? expectation.clusterKC.trim()
      : `target-${index + 1}`;
    const score = scoreByClusterKC.get(clusterKC);
    const coverage = score ? unitSlot(score, 'coverage') : 0;
    return {
      id: clusterKC,
      label: typeof expectation.text === 'string' && expectation.text.trim()
        ? expectation.text.trim()
        : `Expectation ${index + 1}`,
      coverage,
      covered: coverage >= policy.coverageThreshold,
    };
  });
  const misconceptions = misconceptionEntries.map((misconception, index) => {
    const id = typeof misconception.id === 'string' && misconception.id.trim()
      ? misconception.id.trim()
      : `misconception-${index + 1}`;
    const score = misconceptionScoreById.get(id);
    const supportStrength = score ? unitSlot(score, 'supportStrength') : 0;
    return {
      id,
      label: typeof misconception.text === 'string' && misconception.text.trim()
        ? misconception.text.trim()
        : `Misconception ${index + 1}`,
      supportStrength,
      active: supportStrength >= policy.misconceptionThreshold,
    };
  });
  const completionState = factsByType(currentFacts, 'controller.completionState').at(-1);
  const turnState = factsByType(currentFacts, 'session.turnState').at(-1);
  return {
    available: targets.length > 0 || misconceptions.length > 0,
    completed: completionState?.slots?.completed === true,
    completionReason: stringSlot(completionState ?? {}, 'reason'),
    coverageThreshold: policy.coverageThreshold,
    coveredExpectations: targets.filter(target => target.covered).length,
    coverageCredit: targets.reduce((sum, target) => sum + target.coverage, 0),
    activeMisconceptions: misconceptions.filter(target => target.active).length,
    requiredExpectations: targets.length,
    neededExpectations: policy.requiredTargetCount,
    misconceptionScore: misconceptions.reduce(
      (sum, misconception) => sum + misconception.supportStrength,
      0,
    ),
    totalMisconceptions: misconceptions.length,
    maxActiveMisconceptions: policy.maxActiveMisconceptions,
    turnCount: Math.max(0, Math.floor(numberSlot(completionState ?? turnState ?? {}, 'turnCount', 0))),
    targets,
    misconceptions,
  };
}
