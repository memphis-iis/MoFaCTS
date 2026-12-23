export type ReportingStats = {
  count: number;
  numCorrect: number;
  numIncorrect: number;
  totalTime: number | null;
};

export type ReportingTotals = Readonly<{
  count: number;
  percentCorrect: string;
  totalTimeMins: string;
}>;

export type ReportingPerformanceRow = ReportingStats & ReportingTotals & {
  userId: string;
  username: string;
  exception?: string | false | null;
};

/** Study and other unscored practice contributes to count and time only. */
export function formatReportingStats(stats: ReportingStats): ReportingTotals {
  const scored = stats.numCorrect + stats.numIncorrect;
  return {
    count: stats.count,
    percentCorrect: scored > 0 ? `${(100 * stats.numCorrect / scored).toFixed(2)}%` : 'N/A',
    totalTimeMins: stats.totalTime === null ? '-' : (stats.totalTime / 60000).toFixed(3),
  };
}
