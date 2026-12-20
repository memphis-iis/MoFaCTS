import {
  assertCanonicalHistoryEnvelope,
  withCanonicalHistorySchemaVersion,
} from '../../runtime/historyEnvelope';
import { sparcResponseLatencies } from '../../runtime/sparcReporting';
import { simulationHistoryContext } from '../../runtime/simulationActivityHistory';
import type { SparcPracticeHistoryCore } from './sparcPracticeHistoryBridge';
import type {
  SparcCanonicalHistoryExtension,
  SparcCanonicalHistoryRecord,
  SparcStateTransition,
} from './sparcSessionContracts';

function requireNonBlank(value: unknown, label: string): string {
  const normalized = typeof value === 'string' ? value.trim() : '';
  if (!normalized) {
    throw new Error(`${label} is required`);
  }
  return normalized;
}

function assertTransitionWritesStayInSourceDocument(transition: SparcStateTransition): void {
  const sourcePageKey = requireNonBlank(
    transition.event.source.pageKey,
    'SPARC state-transition source pageKey',
  );
  transition.writes.forEach((write, index) => {
    if (write.target.pageKey !== sourcePageKey) {
      throw new Error(
        `SPARC state-transition write[${index}] target pageKey "${write.target.pageKey}" `
          + `does not match source document "${sourcePageKey}"`,
      );
    }
  });
}

export function createSparcStateTransitionHistoryRecord(params: {
  readonly core: SparcPracticeHistoryCore;
  readonly transition: SparcStateTransition;
  readonly action?: string;
  readonly outcome?: string;
  readonly responseValue?: unknown;
  readonly assessment?: SparcCanonicalHistoryExtension['assessment'];
  readonly activeLearning?: SparcCanonicalHistoryExtension['activeLearning'];
  readonly expectationLogitChanges?: SparcCanonicalHistoryExtension['expectationLogitChanges'];
}): SparcCanonicalHistoryRecord {
  const TDFId = requireNonBlank(params.core.TDFId, 'TDFId');
  const sessionID = requireNonBlank(params.core.sessionID, 'sessionID');
  if (!params.core.userId && !params.core.anonStudentId) {
    throw new Error('SPARC state-transition history requires userId or anonStudentId');
  }

  assertTransitionWritesStayInSourceDocument(params.transition);
  const sourceAddress = params.transition.event.source;
  const simulationActivity = simulationHistoryContext(params.transition.event, 'internal');
  const extension: SparcCanonicalHistoryExtension = {
    reportingVersion: 1,
    ...(params.core.personaCodes && params.transition.transitionId.endsWith(':primitive:question')
      ? { personaCodes: params.core.personaCodes } : {}),
    ...(params.assessment ? { assessment: params.assessment } : {}),
    ...(params.activeLearning ? { activeLearning: params.activeLearning } : {}),
    pageKey: sourceAddress.pageKey,
    sourceAddress,
    stateTransition: params.transition,
    ...(simulationActivity ? { simulationActivity } : {}),
    ...(params.expectationLogitChanges !== undefined ? { expectationLogitChanges: params.expectationLogitChanges } : {}),
  };
  const start = params.transition.event.payload?.problemStartTime;
  const record = withCanonicalHistorySchemaVersion({
    TDFId,
    sessionID,
    userId: params.core.userId,
    anonStudentId: params.core.anonStudentId,
    levelUnit: params.core.levelUnit,
    levelUnitName: params.core.levelUnitName ?? '',
    levelUnitType: 'sparc',
    time: params.transition.event.time,
    ...(params.transition.transitionId.endsWith(':submission')
      ? sparcResponseLatencies(start, params.transition.event.payload?.firstInputTime, params.transition.event.time) : {}),
    problemStartTime: params.transition.transitionId.endsWith(':submission') && typeof start === 'number'
      ? start : params.transition.event.time,
    selection: `${sourceAddress.pageKey}:${sourceAddress.nodeId}`,
    action: params.action ?? 'sparc-state-transition',
    outcome: params.outcome ?? 'unknown',
    typeOfResponse: 'sparc',
    responseValue: params.responseValue ?? '',
    input: params.responseValue ?? '',
    displayedStimulus: sourceAddress,
    eventType: 'sparc',
    sparc: extension,
  }) as SparcCanonicalHistoryRecord;

  assertCanonicalHistoryEnvelope(record);
  return record;
}

export type SparcFeedbackObserver = (eventId: string, save: (start: number, end?: number) => Promise<void>) => void;

/** Keep presentation times separate from the immutable response and generated
 * feedback. Each observation has one idempotent identity in the same session. */
export function observeSparcFeedback(record: Record<string, unknown>, write: (record: SparcCanonicalHistoryRecord) => Promise<void>,
  observer?: SparcFeedbackObserver) {
  if (!observer) return;
  const transition = (record.sparc as SparcCanonicalHistoryExtension).stateTransition;
  if (!transition || transition.transitionId !== transition.event.eventId + ':feedback') return;
  const { event } = transition;
  const core = { TDFId: String(record.TDFId), sessionID: String(record.sessionID),
    userId: String(record.userId), levelUnit: Number(record.levelUnit) };
  observer(event.eventId, (start, end) => {
    const suffix = end === undefined ? 'feedback-start' : 'review-end';
    const measurement = createSparcStateTransitionHistoryRecord({
      core, action: 'sparc-' + suffix,
      transition: { transitionId: event.eventId + ':' + suffix, writes: [],
        event: { ...event, time: end ?? start, payload: { policyId: event.payload?.policyId } } },
    });
    return write(end === undefined ? measurement : { ...measurement, CFFeedbackLatency: end - start });
  });
}
