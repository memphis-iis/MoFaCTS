import { computePracticeTimeMs } from '../../lib/practiceTime';
import { isBlankIdentityValue, isOperationalHistoryRecord } from '../historyEnvelope';
import { normalizeClusterKC } from '../../../learning-components/runtime/sharedModelPracticeIdentity';
import { createStimulusKey } from '../../../learning-components/runtime/historyStimulusIdentity';

export type LearningOutcome = 'study' | 'correct' | 'incorrect';

export type LearningHistoryRecord = {
  TDFId?: string | null;
  sessionID?: string | null;
  levelUnit?: number | string | null;
  eventType?: string | null;
  levelUnitType?: string | null;
  modelEvidenceSource?: string | null;
  time?: number | string | null;
  problemStartTime?: number | string | null;
  outcome?: LearningOutcome | string | null;
  stimuliSetId?: string | number | null;
  stimulusKC?: string | number | null;
  clusterKC?: string | number | null;
  KCCluster?: string | number | null;
  KCId?: string | number | null;
  KCDefault?: string | number | null;
  CFCorrectAnswer?: string | number | null;
  responseKey?: string | number | null;
  responseDuration?: number | string | null;
  practiceDurationMs?: number | string | null;
  responseValue?: unknown;
  CFEndLatency?: number | string | null;
  CFFeedbackLatency?: number | string | null;
  sparc?: unknown;
  selection?: string;
  learningTime?: number;
  practiceFormat?: import('../../../learning-components/runtime/practiceEvidence').PracticeEvidence['format'];
  historySequence?: number;
  practiceEvidence?: import('../../../learning-components/runtime/practiceEvidence').PracticeEvidence;
};

type AggregateEntry = {
  firstSeen: number;
  lastSeen: number;
  priorCorrect: number;
  priorIncorrect: number;
  allTimeCorrect: number;
  allTimeIncorrect: number;
  priorStudy: number;
  outcomeStack: number[];
  timeHistory: number[];
  totalPracticeDuration: number;
  allTimeTotalPracticeDuration: number;
};

type ClusterAggregate = AggregateEntry & {
  practiceHistory?: import('../../../learning-components/runtime/practiceEvidence').PracticeEvidence[];
  trialsSinceLastSeen: number;
  hasBeenIntroduced: boolean;
  otherPracticeTime: number;
};

type StimulusAggregate = AggregateEntry & {
  curSessionPriorCorrect: number;
  curSessionPriorIncorrect: number;
  hasBeenIntroduced: boolean;
  timesSeen: number;
  otherPracticeTime: number;
};

type ResponseAggregate = AggregateEntry & {
};

type LearningReconstructionResult = {
  clusterState: Record<string, ClusterAggregate>;
  stimulusState: Record<string, StimulusAggregate>;
  responseState: Record<string, ResponseAggregate>;
  numQuestionsAnswered: number;
  numQuestionsAnsweredCurrentSession: number;
  numCorrectAnswers: number;
  overallOutcomeHistory: number[];
  overallStudyHistory: number[];
  orderedRows: Array<Required<Pick<LearningHistoryRecord, 'time' | 'outcome'>> & LearningHistoryRecord>;
};

type LearningReconstructionOptions = {
  allowResponseLessSparcModelPractice?: boolean;
};

type OrderedLearningHistoryRecord = Required<Pick<LearningHistoryRecord, 'time' | 'outcome'>> &
  LearningHistoryRecord & {
    __originalIndex: number;
  };

function toFiniteTime(value: unknown, fieldName: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(`[History Reconstruction] Missing or invalid ${fieldName}`);
  }
  return parsed;
}

function requireKey(value: unknown, fieldName: string): string {
  if (isBlankIdentityValue(value)) {
    throw new Error(`[History Reconstruction] Missing required field ${fieldName}`);
  }
  return String(value);
}

function requireLearningHistoryIdentityKey(
  row: LearningHistoryRecord,
  explicitFieldName: 'clusterKC' | 'stimulusKC',
  aliasFieldName: 'KCCluster' | 'KCId',
): string {
  const explicitKey = explicitFieldName === 'clusterKC'
    ? normalizeClusterKC(row[explicitFieldName])
    : requireKey(row[explicitFieldName], explicitFieldName);
  const aliasValue = row[aliasFieldName];
  const aliasKey = !isBlankIdentityValue(aliasValue) && explicitFieldName === 'clusterKC'
    ? normalizeClusterKC(aliasValue)
    : !isBlankIdentityValue(aliasValue)
      ? String(aliasValue)
      : null;
  if (aliasKey !== null && aliasKey !== explicitKey) {
    throw new Error(
      `[History Reconstruction] Identity mismatch: ${aliasFieldName} must equal ${explicitFieldName}`,
    );
  }
  return explicitKey;
}

function requireLearningHistoryResponseKey(row: LearningHistoryRecord): string {
  const legacyResponseKey = isBlankIdentityValue(row.CFCorrectAnswer)
    ? undefined
    : String(row.CFCorrectAnswer);
  const sharedResponseKey = isBlankIdentityValue(row.responseKey)
    ? undefined
    : String(row.responseKey);

  if (legacyResponseKey && sharedResponseKey && legacyResponseKey !== sharedResponseKey) {
    throw new Error('[History Reconstruction] Identity mismatch: responseKey must equal CFCorrectAnswer');
  }
  if (sharedResponseKey) {
    return sharedResponseKey;
  }
  if (legacyResponseKey) {
    return legacyResponseKey;
  }
  throw new Error('[History Reconstruction] Missing required field responseKey or CFCorrectAnswer');
}

function resolveLearningHistoryResponseKey(
  row: LearningHistoryRecord,
  options: LearningReconstructionOptions,
): string | null {
  try {
    return requireLearningHistoryResponseKey(row);
  } catch (error) {
    if (
      options.allowResponseLessSparcModelPractice
      && row.eventType === 'sparc'
      && row.levelUnitType === 'model'
    ) {
      return null;
    }
    throw error;
  }
}

function isDurationOptionalSparcModelPractice(
  row: LearningHistoryRecord,
  options: LearningReconstructionOptions,
): boolean {
  return options.allowResponseLessSparcModelPractice === true
    && row.eventType === 'sparc'
    && row.levelUnitType === 'model';
}

function readFiniteOptionalNumber(value: unknown): number | undefined {
  if (isBlankIdentityValue(value)) {
    return undefined;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return undefined;
  }
  return parsed;
}

function readSparcPracticeObservationDurationMs(row: LearningHistoryRecord): number | undefined {
  if (!row.sparc || typeof row.sparc !== 'object') {
    return undefined;
  }
  const observation = (row.sparc as Record<string, unknown>).practiceObservation;
  if (!observation || typeof observation !== 'object') {
    return undefined;
  }
  return readFiniteOptionalNumber((observation as Record<string, unknown>).practiceDurationMs);
}

function requireLearningHistoryPracticeTimeMs(
  row: LearningHistoryRecord,
  options: LearningReconstructionOptions,
): number {
  const responseDuration = readFiniteOptionalNumber(row.responseDuration);
  const practiceDurationMs = readFiniteOptionalNumber(row.practiceDurationMs);
  if (
    responseDuration !== undefined
    && practiceDurationMs !== undefined
    && responseDuration !== practiceDurationMs
  ) {
    throw new Error('[History Reconstruction] Duration mismatch: practiceDurationMs must equal responseDuration');
  }

  const sharedDuration = responseDuration ?? practiceDurationMs;
  if (sharedDuration !== undefined) {
    return sharedDuration;
  }

  const sparcObservationDurationMs = readSparcPracticeObservationDurationMs(row);
  if (sparcObservationDurationMs !== undefined) {
    return sparcObservationDurationMs;
  }

  if (
    isBlankIdentityValue(row.CFEndLatency)
    && isBlankIdentityValue(row.CFFeedbackLatency)
  ) {
    if (isDurationOptionalSparcModelPractice(row, options)) {
      return 0;
    }
    throw new Error('[History Reconstruction] Missing required field responseDuration or CF latency fields');
  }
  return computePracticeTimeMs(row.CFEndLatency, row.CFFeedbackLatency);
}

function requireOutcome(value: unknown): LearningOutcome {
  if (value === 'study' || value === 'correct' || value === 'incorrect') {
    return value;
  }
  throw new Error('[History Reconstruction] Missing or invalid outcome');
}

function createAggregateEntry(): AggregateEntry {
  return {
    firstSeen: 0,
    lastSeen: 0,
    priorCorrect: 0,
    priorIncorrect: 0,
    allTimeCorrect: 0,
    allTimeIncorrect: 0,
    priorStudy: 0,
    outcomeStack: [],
    timeHistory: [],
    totalPracticeDuration: 0,
    allTimeTotalPracticeDuration: 0,
  };
}

function createClusterAggregate(): ClusterAggregate {
  return {
    ...createAggregateEntry(),
    trialsSinceLastSeen: 3,
    hasBeenIntroduced: false,
    otherPracticeTime: 0,
  };
}

function createStimulusAggregate(): StimulusAggregate {
  return {
    ...createAggregateEntry(),
    curSessionPriorCorrect: 0,
    curSessionPriorIncorrect: 0,
    hasBeenIntroduced: false,
    timesSeen: 0,
    otherPracticeTime: 0,
  };
}

function createResponseAggregate(): ResponseAggregate {
  return {
    ...createAggregateEntry(),
  };
}

function applyAggregateTrial(
  entry: AggregateEntry,
  outcome: LearningOutcome,
  practiceTimeMs: number,
  time: number
): void {
  entry.lastSeen = time;
  if (!entry.timeHistory.length) {
    entry.firstSeen = time;
  }
  entry.timeHistory.push(time);

  entry.totalPracticeDuration += practiceTimeMs;
  entry.allTimeTotalPracticeDuration += practiceTimeMs;

  if (outcome === 'study') {
    entry.priorStudy += 1;
    return;
  }

  const outcomeValue = outcome === 'correct' ? 1 : 0;
  entry.outcomeStack.push(outcomeValue);

  if (outcome === 'correct') {
    entry.priorCorrect += 1;
    entry.allTimeCorrect += 1;
    return;
  }

  entry.priorIncorrect += 1;
  entry.allTimeIncorrect += 1;
}

function updateOverallStudyHistory(overallStudyHistory: number[], row: LearningHistoryRecord, outcome: LearningOutcome): void {
  if (outcome === 'study') {
    overallStudyHistory.push(1);
    return;
  }

  const feedbackLatency = Number(row.CFFeedbackLatency);
  if (Number.isFinite(feedbackLatency) && feedbackLatency !== -1) {
    overallStudyHistory.push(0);
  }
}

// Within a learner's scoped history, retain the canonical model identity when
// the same SPARC answer is also present as a transition. Only explicit IDs link.
function uniquePractice(rows: LearningHistoryRecord[]) {
  const result: LearningHistoryRecord[] = [];
  const positions = new Map<string, number>();
  for (const row of rows) {
    if (!isOperationalHistoryRecord(row)) continue;
    const link = row.modelEvidenceSource === 'sparc'
      ? (row.sparc as { practiceObservation?: { observationId?: string } })?.practiceObservation?.observationId
      : row.practiceEvidence?.eventId;
    if (!link || !row.sessionID || !row.TDFId) {
      result.push(row);
      continue;
    }
    const key = JSON.stringify([row.TDFId, row.sessionID, row.levelUnit, normalizeClusterKC(row.clusterKC ?? row.KCCluster), link]);
    const index = positions.get(key);
    if (index === undefined) {
      positions.set(key, result.length);
      result.push(row);
    } else {
      const prior = result[index]!;
      if (row.outcome !== prior.outcome) throw new Error('Conflicting outcomes for a shared SPARC answer');
      const evidence = prior.practiceEvidence ?? row.practiceEvidence;
      const primary = row.modelEvidenceSource === 'sparc' ? row : prior;
      result[index] = evidence ? { ...primary, practiceEvidence: evidence } : primary;
    }
  }
  return result;
}

export function reconstructLearningStateFromHistory(
  historyRows: LearningHistoryRecord[],
  options: LearningReconstructionOptions = {},
): LearningReconstructionResult {
  const orderedRows: OrderedLearningHistoryRecord[] = uniquePractice(historyRows || [])
    .map((row, index) => ({
      ...row,
      time: toFiniteTime(row?.time, 'time'),
      outcome: requireOutcome(row?.outcome),
      __originalIndex: index,
    }))
    .sort((a, b) => {
      if (a.time !== b.time) {
        return a.time - b.time;
      }
      if (a.historySequence !== undefined && b.historySequence !== undefined) return a.historySequence - b.historySequence;
      return a.__originalIndex - b.__originalIndex;
    });

  const clusterState: Record<string, ClusterAggregate> = {};
  const stimulusState: Record<string, StimulusAggregate> = {};
  const responseState: Record<string, ResponseAggregate> = {};
  const lastSeenTrialIndexByCluster: Record<string, number> = {};
  const overallOutcomeHistory: number[] = [];
  const overallStudyHistory: number[] = [];

  for (let trialIndex = 0; trialIndex < orderedRows.length; trialIndex += 1) {
    const row = orderedRows[trialIndex];
    if (!row) {
      continue;
    }
    const outcome = row.outcome as LearningOutcome;
    const time = row.learningTime === undefined ? row.time as number : toFiniteTime(row.learningTime, 'learningTime');
    const clusterKey = requireLearningHistoryIdentityKey(row, 'clusterKC', 'KCCluster');
    if (row.levelUnitType === 'sparc' && row.practiceEvidence) {
      const cluster = clusterState[clusterKey] || (clusterState[clusterKey] = createClusterAggregate());
      (cluster.practiceHistory ??= []).push(row.practiceEvidence);
      applyAggregateTrial(cluster, outcome, 0, time);
      cluster.hasBeenIntroduced = true;
      overallOutcomeHistory.push(Number(row.practiceEvidence.correct));
      lastSeenTrialIndexByCluster[clusterKey] = trialIndex;
      continue;
    }
    const stimulusKC = requireLearningHistoryIdentityKey(row, 'stimulusKC', 'KCId');
    const stimulusKey = createStimulusKey({
      stimuliSetId: requireKey(row.stimuliSetId, 'stimuliSetId'),
      stimulusKC,
    });
    const responseKey = resolveLearningHistoryResponseKey(row, options);
    const practiceTimeMs = requireLearningHistoryPracticeTimeMs(row, options);

    const cluster = clusterState[clusterKey] || (clusterState[clusterKey] = createClusterAggregate());
    const stimulus = stimulusState[stimulusKey] || (stimulusState[stimulusKey] = createStimulusAggregate());
    const response = responseKey
      ? responseState[responseKey] || (responseState[responseKey] = createResponseAggregate())
      : null;

    const format = row.practiceFormat ?? (row.selection === 'answer' ? 'text' : row.selection === 'multiple choice' ? 'multiple-choice' : undefined);
    (cluster.practiceHistory ??= []).push(row.practiceEvidence ?? { correct: outcome === 'study' ? null : outcome === 'correct',
      time, format, unit: row.levelUnitType ?? undefined, instructionAssistance: format ? 0 : undefined,
      formatAssistance: format ? Number((format === 'multiple-choice' || format === 'true-false')) * .5 : undefined });
    applyAggregateTrial(cluster, outcome, practiceTimeMs, time);
    applyAggregateTrial(stimulus, outcome, practiceTimeMs, time);
    if (response) {
      applyAggregateTrial(response, outcome, practiceTimeMs, time);
    }

    stimulus.timesSeen += 1;
    cluster.hasBeenIntroduced = cluster.timeHistory.length > 0;
    stimulus.hasBeenIntroduced = stimulus.timeHistory.length > 0;

    if (outcome === 'correct') {
      stimulus.curSessionPriorCorrect += 1;
      overallOutcomeHistory.push(1);
    } else if (outcome === 'incorrect') {
      stimulus.curSessionPriorIncorrect += 1;
      overallOutcomeHistory.push(0);
    }
    updateOverallStudyHistory(overallStudyHistory, row, outcome);

    for (const [otherClusterKey, otherCluster] of Object.entries(clusterState)) {
      if (otherClusterKey !== clusterKey && otherCluster.firstSeen > 0) {
        otherCluster.otherPracticeTime += practiceTimeMs;
      }
    }

    for (const [otherStimulusKey, otherStimulus] of Object.entries(stimulusState)) {
      if (otherStimulusKey !== stimulusKey && otherStimulus.firstSeen > 0) {
        otherStimulus.otherPracticeTime += practiceTimeMs;
      }
    }

    lastSeenTrialIndexByCluster[clusterKey] = trialIndex;
  }

  const lastTrialIndex = orderedRows.length - 1;
  for (const [clusterKey, cluster] of Object.entries(clusterState)) {
    const lastSeenTrialIndex = lastSeenTrialIndexByCluster[clusterKey];
    cluster.trialsSinceLastSeen = typeof lastSeenTrialIndex === 'number'
      ? Math.max(lastTrialIndex - lastSeenTrialIndex, 0)
      : 3;
    cluster.hasBeenIntroduced = cluster.timeHistory.length > 0;
  }

  let numQuestionsAnswered = 0;
  let numQuestionsAnsweredCurrentSession = 0;
  let numCorrectAnswers = 0;
  for (const stimulus of Object.values(stimulusState)) {
    numQuestionsAnswered += stimulus.priorCorrect + stimulus.priorIncorrect;
    numQuestionsAnsweredCurrentSession += stimulus.curSessionPriorCorrect + stimulus.curSessionPriorIncorrect;
    numCorrectAnswers += stimulus.priorCorrect;
  }

  return {
    clusterState,
    stimulusState,
    responseState,
    numQuestionsAnswered,
    numQuestionsAnsweredCurrentSession,
    numCorrectAnswers,
    overallOutcomeHistory,
    overallStudyHistory,
    orderedRows: orderedRows.map(({ __originalIndex, ...row }) => row),
  };
}
