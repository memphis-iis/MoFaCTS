import type { DueDateException } from '../../common/courseAssignments.contracts';
import { operationalHistorySelector } from '../../common/historyEnvelope';
import { formatReportingStats, type ReportingPerformanceRow } from '../../common/lib/courseReportingStats';
import { reportingTimestamp } from '../../common/lib/courseReportingTime';
import { computePracticeTimeMs } from '../../lib/practiceTime';
import type { DashboardHistoryRecord } from '../methods/dashboardCacheMethods.contracts';
import {
  applyPracticeHistoryTotals,
  DASHBOARD_LEVEL_UNIT_TYPES,
  PRACTICE_HISTORY_FIELDS,
  type PracticeTotals,
} from '../methods/dashboardCacheShared';

export type ClassPerformanceHistoryReader = {
  find: (
    selector: Record<string, unknown>,
    options: { projection: Record<string, number>; batchSize: number },
  ) => AsyncIterable<DashboardHistoryRecord>;
};

type UserDoc = {
  _id?: unknown;
  username?: unknown;
  dueDateExceptions?: DueDateException[];
};

type GetClassPerformanceByTdfDeps = {
  serverConsole: (...args: unknown[]) => void;
  Sections: {
    find: (selector: Record<string, unknown>, options: { fields: Record<string, number> }) => { fetchAsync: () => Promise<Array<{ _id: string }>> };
  };
  SectionUserMap: {
    find: (selector: Record<string, unknown>, options: { fields: Record<string, number> }) => { fetchAsync: () => Promise<Array<{ userId: string }>> };
  };
  Histories: { rawCollection: () => ClassPerformanceHistoryReader };
  findUsersByIds: (userIds: string[]) => Promise<UserDoc[]>;
};

type UserPerformanceMeta = {
  username: string;
  exception: string | false;
  cutoff: number | null;
};

function buildUserPerformanceMetaById(
  users: UserDoc[],
  classId: string,
  assignmentId: string,
  cutoff: number | null,
) {
  const metaByUserId = new Map<string, UserPerformanceMeta>();

  for (const user of users) {
    const userId = String(user._id ?? '').trim();
    if (!userId) {
      continue;
    }

    const exceptions = Array.isArray(user.dueDateExceptions) ? user.dueDateExceptions : [];
    const exceptionEntry = exceptions.find((item) => item.assignmentId === assignmentId && item.courseId === classId);
    const extension = reportingTimestamp(exceptionEntry?.date);

    metaByUserId.set(userId, {
      username: String(user.username ?? ''),
      exception: extension === null ? false : new Date(extension).toISOString(),
      cutoff: cutoff !== null && extension !== null && extension > cutoff ? extension : cutoff,
    });
  }

  return metaByUserId;
}

function reportRows(
  userIds: string[],
  metaByUserId: Map<string, UserPerformanceMeta>,
  totalsByUserId: Map<string, PracticeTotals>,
): ReportingPerformanceRow[] {
  const rows: ReportingPerformanceRow[] = [];
  for (const userId of userIds) {
    const totals = totalsByUserId.get(userId);
    if (!totals || (totals.totalTrials === 0 && totals.totalTimeMs <= 0)) continue;
    const user = metaByUserId.get(userId);
    const stats = {
      count: totals.totalTrials,
      numCorrect: totals.correctTrials,
      numIncorrect: totals.incorrectTrials,
      totalTime: totals.timeRecorded === false ? null : totals.totalTimeMs,
    };
    rows.push({
      userId, username: user?.username ?? '', exception: user?.exception ?? false,
      ...stats, ...formatReportingStats(stats),
    });
  }
  return rows;
}

export async function getClassPerformanceByTdfWorkflow(
  classId: string,
  tdfIds: string[],
  cutoffDate: number | null,
  deps: GetClassPerformanceByTdfDeps,
  assignmentContext: { assignmentId: string },
): Promise<[before: ReportingPerformanceRow[], atOrAfter: ReportingPerformanceRow[]]> {
  deps.serverConsole('getClassPerformanceByTDF', classId, tdfIds.length, cutoffDate);

  const sections = await deps.Sections.find({ courseId: classId }, { fields: { _id: 1 } }).fetchAsync();
  const sectionIds = sections.map((section) => section._id);
  if (!sectionIds.length) return [[], []];
  const memberships = await deps.SectionUserMap.find(
    { sectionId: { $in: sectionIds } }, { fields: { userId: 1 } },
  ).fetchAsync();
  const enrolledUserIds = [...new Set(memberships.map(row => row.userId?.trim()).filter(Boolean))];
  if (!enrolledUserIds.length) return [[], []];

  const users = await deps.findUsersByIds(enrolledUserIds);
  const metaByUserId = buildUserPerformanceMetaById(users, classId, assignmentContext.assignmentId, cutoffDate);
  const before = new Map<string, PracticeTotals>();
  const atOrAfter = new Map<string, PracticeTotals>();

  // Stream the enrolled learners' practice once, regardless of where they launched the lesson.
  const history = deps.Histories.rawCollection().find({
    userId: { $in: enrolledUserIds },
    TDFId: { $in: tdfIds },
    levelUnitType: { $in: DASHBOARD_LEVEL_UNIT_TYPES },
    ...operationalHistorySelector(),
  }, {
    projection: { _id: 0, userId: 1, recordedServerTime: 1, ...PRACTICE_HISTORY_FIELDS },
    batchSize: 500,
  });
  for await (const row of history) {
    if (!row.userId) continue;
    const deadline = metaByUserId.get(row.userId)?.cutoff ?? cutoffDate;
    const group = deadline === null || (reportingTimestamp(row.recordedServerTime) ?? 0) < deadline
      ? before : atOrAfter;
    const totals = group.get(row.userId) ?? {
      totalTrials: 0, correctTrials: 0, incorrectTrials: 0, totalTimeMs: 0, timeRecorded: true,
    };
    const metrics = applyPracticeHistoryTotals(totals, row, computePracticeTimeMs);
    if (metrics.relevant) group.set(row.userId, totals);
  }

  return [reportRows(enrolledUserIds, metaByUserId, before), reportRows(enrolledUserIds, metaByUserId, atOrAfter)];
}
