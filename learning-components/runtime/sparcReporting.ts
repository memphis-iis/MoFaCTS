import { assertSparcMockOutcome } from './sparcSimulationModel';

/** Versioned, bounded reporting evidence. No pedagogical inference belongs here. */
export type SparcAssessmentReport = {
  answerCorrect?: boolean;
  targets: { kind: 'expectation' | 'misconception'; id: string; before: number; after: number; change: number }[];
  practicedTargetIds: string[];
};

export type SparcActiveLearningInterval = {
  startedAt: number;
  endedAt: number;
  durationMs: number;
};

export function assertSparcReporting(extension: Record<string, unknown>): void {
  if (extension.reportingVersion !== undefined && extension.reportingVersion !== 1) throw new Error('Unsupported SPARC reporting version');
  const assessment = extension.assessment as SparcAssessmentReport | undefined;
  if (extension.mockOutcome !== undefined) {
    if (!assessment) throw new Error('Simulated outcomes require an assessment');
    assertSparcMockOutcome(extension.mockOutcome);
  }
  if (assessment !== undefined) {
    if (extension.reportingVersion !== 1 || (assessment.answerCorrect !== undefined && typeof assessment.answerCorrect !== 'boolean')
      || !Array.isArray(assessment.targets) || !Array.isArray(assessment.practicedTargetIds)
      || assessment.targets.length > 200 || assessment.practicedTargetIds.length > 200
      || assessment.targets.some(t => !['expectation', 'misconception'].includes(t.kind) || typeof t.id !== 'string' || !t.id || t.id.length > 600
        || !Number.isFinite(t.before) || t.before < 0 || t.before > 1 || !Number.isFinite(t.after) || t.after < 0 || t.after > 1
        || !Number.isFinite(t.change) || Math.abs(t.change - (t.after - t.before)) > 1e-10)
      || assessment.practicedTargetIds.some(id => !assessment.targets.some(t => t.kind === 'expectation' && t.id === id))) {
      throw new Error('Invalid SPARC assessment reporting evidence');
    }
  }
  const interval = extension.activeLearning as SparcActiveLearningInterval | undefined;
  if (interval !== undefined && (extension.reportingVersion !== 1 || !Number.isFinite(interval.startedAt)
    || !Number.isFinite(interval.endedAt) || interval.endedAt < interval.startedAt
    || !Number.isFinite(interval.durationMs) || interval.durationMs < 0
    || interval.durationMs > interval.endedAt - interval.startedAt + 1000)) {
    throw new Error('Invalid SPARC active learning interval');
  }
}

/** Client-clock observations for one displayed SPARC question, in milliseconds. */
export type SparcQuestionPresentation = {
  questionId: string;
  problemStartTime: number;
  turnStartTime?: number;
  firstInputTime?: number;
};

export function sparcSubmissionTiming(presentation: SparcQuestionPresentation | undefined, questionId: unknown, time: number) {
  if (!presentation || presentation.questionId !== questionId) return {};
  const { problemStartTime, turnStartTime, firstInputTime } = presentation;
  if (!Number.isFinite(problemStartTime) || problemStartTime > time) return {};
  return {
    problemStartTime,
    ...(turnStartTime !== undefined && Number.isFinite(turnStartTime) && turnStartTime <= problemStartTime ? { turnStartTime } : {}),
    ...(firstInputTime !== undefined && firstInputTime >= problemStartTime && firstInputTime <= time ? { firstInputTime } : {}),
  };
}

export function sparcResponseLatencies(start: unknown, first: unknown, submitted: number) {
  if (typeof start !== 'number' || !Number.isFinite(start) || start > submitted) return {};
  const action = typeof first === 'number' && first >= start && first <= submitted ? first : submitted;
  return { CFStartLatency: action - start, responseDuration: submitted - action, CFEndLatency: submitted - start };
}
