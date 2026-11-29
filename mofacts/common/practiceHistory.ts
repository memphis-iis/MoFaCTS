import { isOperationalHistoryRecord } from './historyEnvelope';

/** Shared response-count contract for Practice and My Learning. */
export function isPracticeResponseHistoryRecord(record: {
  levelUnitType?: unknown;
  modelEvidenceSource?: unknown;
  tdfDeletedAt?: unknown;
  outcome?: unknown;
  sparc?: unknown;
}): boolean {
  if (!isOperationalHistoryRecord(record)) return false;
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

type ReportingRow = Parameters<typeof isPracticeResponseHistoryRecord>[0] & {
  TDFId?: unknown; levelUnit?: unknown; stimuliSetId?: unknown; stimulusKC?: unknown; KCId?: unknown; KCDefault?: unknown;
};

/** Both dashboards consume the same recorded evidence, including non-answer time intervals. */
export function practiceHistoryMetrics(record: ReportingRow) {
  const response = isPracticeResponseHistoryRecord(record);
  const operational = isOperationalHistoryRecord(record);
  const sparc = record.sparc as {
    pageKey?: string; reportingVersion?: number;
    assessment?: import('../../learning-components/runtime/sparcReporting').SparcAssessmentReport;
    activeLearning?: import('../../learning-components/runtime/sparcReporting').SparcActiveLearningInterval;
    stateTransition?: { event?: { payload?: { choiceId?: string; correct?: boolean } } };
  } | undefined;
  const isSparc = record.levelUnitType === 'sparc';
  const payload = sparc?.stateTransition?.event?.payload;
  const binaryOutcome = !response || record.levelUnitType === 'autotutor' ? null
    : isSparc && payload?.choiceId !== undefined && typeof payload.correct === 'boolean' ? (payload.correct ? 'correct' : 'incorrect')
      : record.outcome === 'correct' || record.outcome === 'incorrect' ? record.outcome : null;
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
