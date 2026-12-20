import { isDownloadableHistoryRecord, isOperationalHistoryRecord } from './historyEnvelope';

type HistoryRow = {
  isMockUser?: unknown;
  levelUnitType?: unknown;
  modelEvidenceSource?: unknown;
  tdfDeletedAt?: unknown;
  outcome?: unknown;
  sparc?: unknown;
};

function isAnswerEvent(record: HistoryRow): boolean {
  const sparc = record.sparc as {
    activeLearning?: unknown;
    assessment?: unknown;
    worksheet?: { kind?: string };
    reportingVersion?: number;
    stateTransition?: { transitionId?: string; event?: { type?: string; eventId?: string }; writes?: { value?: { node?: { speaker?: string } } }[] };
  } | undefined;
  if (sparc?.worksheet) return sparc.worksheet.kind === 'answer';
  if (sparc?.activeLearning || sparc?.assessment) return false;
  if (record.levelUnitType === 'video') {
    return ['correct', 'incorrect', 'timeout'].includes(String(record.outcome));
  }
  if (!['model', 'schedule', 'autotutor', 'sparc'].includes(String(record.levelUnitType))) return false;
  const transition = sparc?.stateTransition;
  if (record.levelUnitType !== 'sparc' || !transition) return true;
  const event = transition.event;
  if (event?.type !== 'response-submitted' || typeof event.eventId !== 'string') return false;
  if (transition.transitionId === `${event.eventId}:submission`) return true;
  // Historical bundled turns owned receipt of the answer. New turns have a
  // separate submission checkpoint, accepted before any provider call.
  if (sparc?.reportingVersion === 1) return false;
  return transition.transitionId === `${event.eventId}:dialogue-turn`
    || (transition.transitionId === `${event.eventId}:assessment`
      && !!transition.writes?.some(write => write.value?.node?.speaker === 'learner'));
}

export function isPracticeResponseHistoryRecord(record: HistoryRow): boolean {
  return isOperationalHistoryRecord(record) && isAnswerEvent(record);
}

/** Classify a saved answer independently of which learners a report includes. */
export function historyResponseMetrics(record: HistoryRow) {
  const response = isDownloadableHistoryRecord(record) && isAnswerEvent(record);
  const sparc = record.sparc as {
    stateTransition?: { event?: { payload?: { choiceId?: string; correct?: boolean } } };
  } | undefined;
  const payload = sparc?.stateTransition?.event?.payload;
  // Simulated typed responses also record a sampled outcome, even for a blank miss.
  const scoredSubmission = record.levelUnitType === 'sparc' && (record.isMockUser === true || payload?.choiceId !== undefined);
  const binaryOutcome = !response || record.levelUnitType === 'autotutor' ? null
    : scoredSubmission && typeof payload?.correct === 'boolean' ? (payload.correct ? 'correct' : 'incorrect')
      : record.outcome === 'correct' || record.outcome === 'incorrect' ? record.outcome : null;
  return { response, binaryOutcome };
}

type ReportingRow = HistoryRow & {
  TDFId?: unknown; levelUnit?: unknown; stimuliSetId?: unknown; stimulusKC?: unknown; KCId?: unknown; KCDefault?: unknown;
};

/** Both dashboards consume the same recorded evidence, including non-answer time intervals. */
export function practiceHistoryMetrics(record: ReportingRow) {
  const operational = isOperationalHistoryRecord(record);
  const { response, binaryOutcome } = operational ? historyResponseMetrics(record) : { response: false, binaryOutcome: null };
  const sparc = record.sparc as {
    pageKey?: string; reportingVersion?: number;
    assessment?: import('../../learning-components/runtime/sparcReporting').SparcAssessmentReport;
    activeLearning?: import('../../learning-components/runtime/sparcReporting').SparcActiveLearningInterval;
  } | undefined;
  const isSparc = record.levelUnitType === 'sparc';
  const durationMs = operational && isSparc ? sparc?.activeLearning?.durationMs ?? 0 : 0;
  const itemKeys = !operational ? [] : isSparc
    ? (sparc?.assessment?.practicedTargetIds ?? []).map(id => JSON.stringify(['sparc', record.TDFId, id]))
    : response && record.levelUnitType === 'autotutor' && record.TDFId && record.levelUnit != null && (record.stimulusKC ?? record.KCId ?? record.KCDefault) != null
      ? [`autotutor:${record.TDFId}:${record.levelUnit}:${record.stimulusKC ?? record.KCId ?? record.KCDefault}`]
    : response && record.stimuliSetId != null && record.stimulusKC != null ? [`${record.stimuliSetId}:${record.stimulusKC}`] : [];
  return {
    response, binaryOutcome, durationMs, itemKeys,
    relevant: response || (operational && isSparc && !!(sparc?.assessment || durationMs > 0)),
    timeRecorded: !isSparc || !response || sparc?.reportingVersion === 1,
    itemsRecorded: !isSparc || !response || sparc?.reportingVersion === 1,
    itemsApply: isSparc ? sparc?.reportingVersion === 1 : itemKeys.length > 0,
  };
}
