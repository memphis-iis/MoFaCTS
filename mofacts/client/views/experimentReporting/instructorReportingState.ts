import type { ClassReportingTiming } from '../../../common/lib/courseReportingTime';
import {
  formatReportingStats,
  type ReportingPerformanceRow,
  type ReportingStats,
  type ReportingTotals,
} from '../../../common/lib/courseReportingStats';

export type { ReportingPerformanceRow, ReportingTotals };

export type ReportingCourse = {
  _id: string;
  courseName?: string;
};

export type ReportingAssignment = {
  assignmentId?: string | null;
  TDFId: string;
  displayName?: string;
};

export type ReportingAssignmentsByCourseId = Record<string, ReportingAssignment[]>;

export type ReportingPerformanceReport = Readonly<{
  met: ReportingPerformanceRow[];
  notMet: ReportingPerformanceRow[];
  timing: ClassReportingTiming;
}>;

export function normalizePerformanceReport(raw: unknown): ReportingPerformanceReport {
  const timing = Array.isArray(raw) ? raw[2] : null;
  if (!Array.isArray(raw) || !Array.isArray(raw[0]) || !Array.isArray(raw[1]) || typeof timing?.timezone !== 'string'
    || (timing.assignmentDueAt !== null && !Number.isFinite(timing.assignmentDueAt))
    || (timing.cutoffAt !== null && !Number.isFinite(timing.cutoffAt))) {
    throw new Error('Invalid instructor report response');
  }
  return {
    met: raw[0] as ReportingPerformanceRow[],
    notMet: raw[1] as ReportingPerformanceRow[],
    timing: timing as ClassReportingTiming,
  };
}

export function rowsHaveData(rows: ReportingPerformanceRow[]): boolean {
  return rows.length > 0;
}

export function getCourseAssignments(
  assignmentsByCourseId: ReportingAssignmentsByCourseId,
  courseId: string,
): ReportingAssignment[] {
  return assignmentsByCourseId[courseId] || [];
}

export function findAssignmentForTdf(
  assignmentsByCourseId: ReportingAssignmentsByCourseId,
  courseId: string,
  tdfId: string,
): ReportingAssignment | null {
  return getCourseAssignments(assignmentsByCourseId, courseId)
    .find((assignment) => String(assignment?.TDFId || '') === String(tdfId || '')) || null;
}

function addReportingStats(left: ReportingStats, right: ReportingStats): ReportingStats {
  return {
    count: left.count + right.count,
    numCorrect: left.numCorrect + right.numCorrect,
    numIncorrect: left.numIncorrect + right.numIncorrect,
    totalTime: left.totalTime === null || right.totalTime === null ? null : left.totalTime + right.totalTime,
  };
}

export function mergeReportingRows(rows: ReportingPerformanceRow[]): ReportingPerformanceRow[] {
  const byUser = new Map<string, ReportingPerformanceRow>();
  for (const row of rows) {
    const prior = byUser.get(row.userId);
    if (!prior) {
      byUser.set(row.userId, row);
      continue;
    }
    const combined = addReportingStats(prior, row);
    byUser.set(row.userId, { ...prior, ...combined, ...formatReportingStats(combined) });
  }
  return [...byUser.values()];
}

export function getReportingTotals(rows: ReportingPerformanceRow[]): ReportingTotals {
  return formatReportingStats(rows.reduce<ReportingStats>(addReportingStats, {
    count: 0, numCorrect: 0, numIncorrect: 0, totalTime: 0,
  }));
}
