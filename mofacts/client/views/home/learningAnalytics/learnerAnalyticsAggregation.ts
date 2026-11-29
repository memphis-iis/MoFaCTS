import { practiceHistoryMetrics } from '../../../../common/practiceHistory';
import type {
  LearnerAnalyticsActivityDay,
  LearnerAnalyticsHistoryRow,
  LearnerAnalyticsPeriodSnapshot,
} from '../../../../common/learnerAnalytics.contracts';
import { computePracticeTimeMs } from '../../../../lib/practiceTime';

type AggregationResult = {
  periods: {
    '7d': LearnerAnalyticsPeriodSnapshot;
    '30d': LearnerAnalyticsPeriodSnapshot;
    all: LearnerAnalyticsPeriodSnapshot;
  };
  latest28Days: LearnerAnalyticsActivityDay[];
  lastPracticedAt: string | null;
};

function rowTimestamp(row: LearnerAnalyticsHistoryRow): number {
  const value = row.levelUnitType === 'sparc' ? row.time ?? row.recordedServerTime : row.recordedServerTime ?? row.time;
  const timestamp = new Date(value as string | number | Date).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function localDateKey(timestamp: number, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(timestamp));
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function recentDateKeys(nowMs: number, timeZone: string, count: number): string[] {
  const today = localDateKey(nowMs, timeZone);
  const [year, month, day] = today.split('-').map(Number);
  if (year === undefined || month === undefined || day === undefined) {
    throw new Error(`Cannot construct an analytics calendar date for ${today}.`);
  }
  const anchor = Date.UTC(year, month - 1, day);
  return Array.from({ length: count }, (_, index) => (
    new Date(anchor - (count - index - 1) * 86_400_000).toISOString().slice(0, 10)
  ));
}

function summarize(
  rows: LearnerAnalyticsHistoryRow[],
  dateKeys: Set<string> | null,
  timeZone: string,
): LearnerAnalyticsPeriodSnapshot {
  let attempts = 0;
  let correct = 0;
  let incorrect = 0;
  let activeMs = 0;
  let timeRecorded = true;
  let itemsRecorded = true;
  const items = new Set<string>();
  const days = new Set<string>();

  for (const row of rows) {
    const metrics = practiceHistoryMetrics(row);
    if (!metrics.relevant) continue;
    const timestamp = rowTimestamp(row);
    if (timestamp <= 0) continue;
    const dateKey = localDateKey(timestamp, timeZone);
    if (dateKeys && !dateKeys.has(dateKey)) continue;
    attempts += metrics.response ? 1 : 0;
    activeMs += row.levelUnitType === 'sparc' ? metrics.durationMs : computePracticeTimeMs(row.CFEndLatency, row.CFFeedbackLatency);
    timeRecorded &&= metrics.timeRecorded;
    itemsRecorded &&= metrics.itemsRecorded;
    days.add(dateKey);
    for (const key of metrics.itemKeys) items.add(key);
    if (metrics.binaryOutcome === 'correct') correct += 1;
    if (metrics.binaryOutcome === 'incorrect') incorrect += 1;
  }

  const answered = correct + incorrect;
  return {
    attempts,
    ...(answered > 0 ? { accuracy: { correct, total: answered } } : {}),
    uniqueItems: items.size,
    ...(itemsRecorded ? {} : { itemsRecorded: false }),
    ...(timeRecorded ? {} : { timeRecorded: false }),
    practiceDays: days.size,
    activeMinutes: Number((activeMs / 60_000).toFixed(1)),
  };
}

export function buildLearnerAnalyticsAggregates(params: {
  rows: LearnerAnalyticsHistoryRow[];
  nowMs: number;
  timeZone: string;
}): AggregationResult {
  const rows = params.rows.filter(row => practiceHistoryMetrics(row).relevant);
  const dates30 = recentDateKeys(params.nowMs, params.timeZone, 30);
  const dates28 = dates30.slice(-28);
  const dates7 = dates30.slice(-7);
  const activityByDate = new Map<string, LearnerAnalyticsHistoryRow[]>();
  for (const date of dates28) activityByDate.set(date, []);
  let lastPracticedTimestamp = 0;
  for (const row of rows) {
    const timestamp = rowTimestamp(row);
    if (timestamp > lastPracticedTimestamp) lastPracticedTimestamp = timestamp;
    if (timestamp <= 0) continue;
    const date = localDateKey(timestamp, params.timeZone);
    activityByDate.get(date)?.push(row);
  }

  return {
    periods: {
      '7d': summarize(rows, new Set(dates7), params.timeZone),
      '30d': summarize(rows, new Set(dates30), params.timeZone),
      all: summarize(rows, null, params.timeZone),
    },
    latest28Days: dates28.map((date) => {
      const summary = summarize(
        activityByDate.get(date) || [],
        new Set([date]),
        params.timeZone,
      );
      return { date, attempts: summary.attempts, activeMinutes: summary.activeMinutes, ...(summary.timeRecorded === false ? { timeRecorded: false } : {}) };
    }),
    lastPracticedAt: lastPracticedTimestamp > 0
      ? new Date(lastPracticedTimestamp).toISOString()
      : null,
  };
}

export function assertValidAnalyticsTimeZone(timeZone: unknown): string {
  const normalized = typeof timeZone === 'string' ? timeZone.trim() : '';
  if (!normalized) throw new Error('Analytics refresh requires an IANA time zone');
  new Intl.DateTimeFormat('en-US', { timeZone: normalized }).format(new Date());
  return normalized;
}
