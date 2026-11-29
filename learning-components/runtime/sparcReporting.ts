/** Versioned, bounded reporting evidence. No pedagogical inference belongs here. */
export type SparcAssessmentReport = {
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
  if (assessment !== undefined) {
    if (extension.reportingVersion !== 1 || !Array.isArray(assessment.targets) || !Array.isArray(assessment.practicedTargetIds)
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
