import { createHash } from 'node:crypto';
import { requireAccountProgressSession } from '../lib/participantProgressScope';
import { analyticsModelTdf, analyticsStimulus, MODEL_TDF_FIELDS } from '../lib/learnerAnalyticsModel';
import { PRACTICE_HISTORY_FIELDS } from './dashboardCacheShared';
import { operationalHistorySelector } from '../../common/historyEnvelope';
import type {
  GetLearnerLessonAnalyticsHistoryPageRequest,
  GetLearnerLessonAnalyticsSourceRequest,
  LearnerAnalyticsHistoryPage,
  LearnerAnalyticsHistoryRow,
  LearnerAnalyticsLessonSummary,
  LearnerAnalyticsMeasurementContract,
  LearnerAnalyticsModelInput,
  LearnerAnalyticsOverview,
  LearnerLessonAnalyticsSource,
} from '../../common/learnerAnalytics.contracts';
import { validateConditionFamilyTutor } from '../../common/lib/tdfIdentityContract';

import { practiceLessonSelector } from '../lib/contentAccessPolicy';
import type { HistorySourceCheckpoint } from '../lib/historyCommitStorage';

const ANALYTICS_HISTORY_PAGE_SIZE = 1000;
const HISTORY_CURSOR_VERSION = 3;

type LearnerAnalyticsDeps = {
  Meteor: any;
  Tdfs: any;
  Histories: any;
  readHistorySource: (userId: string) => Promise<HistorySourceCheckpoint>;
  StimulusCrowdStats: any;
  getPracticeDashboardSnapshot: (context: any) => Promise<any>;
  getStimuliSetById: (stimuliSetId: string | number) => Promise<Record<string, unknown>[]>;
  getResponseKCMapForTdf: (tdfId: string) => Promise<Record<string, unknown>>;
  now: () => number;
};

type AuthorizedLessonContext = {
  practiceLesson: any;
  rootTdfDoc: any;
  tdfIds: string[];
};

type HistoryCursor = HistorySourceCheckpoint & {
  version: typeof HISTORY_CURSOR_VERSION;
  rootTdfId: string;
  familyDigest: string;
  afterId: string;
};

const HISTORY_FIELDS = {
  ...PRACTICE_HISTORY_FIELDS,
  _id: 1, TDFId: 1, levelUnit: 1, modelEvidenceSource: 1,
  recordedServerTime: 1, time: 1, responseDuration: 1, practiceDurationMs: 1,
  'sparc.practiceObservation.practiceDurationMs': 1,
  stimuliSetId: 1, stimulusKC: 1, clusterKC: 1, KCCluster: 1, KCId: 1, KCDefault: 1,
  CFCorrectAnswer: 1, responseKey: 1, CFItemRemoved: 1,
};

function measurementContract(lesson: any): LearnerAnalyticsMeasurementContract {
  if (lesson.firstContentUnitType === 'autotutor') return 'autotutor';
  if (lesson.firstContentUnitType === 'learning' || lesson.firstContentUnitType === 'sparc') return 'retrieval-model';
  return 'retrieval';
}

function asIsoDate(value: unknown): string | null {
  if (!value) return null;
  const date = new Date(value as string | number | Date);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

function lessonSummary(lesson: any): LearnerAnalyticsLessonSummary {
  return {
    rootTdfId: String(lesson.TDFId),
    title: String(lesson.displayName || lesson.TDFId),
    measurementContract: measurementContract(lesson),
    lastPracticedAt: asIsoDate(lesson.progress?.lastPracticed),
    launch: {
      rootTdfId: String(lesson.TDFId),
      lessonName: String(lesson.displayName || lesson.TDFId),
      currentStimuliSetId: lesson.currentStimuliSetId ?? null,
      isMultiTdf: lesson.isMultiTdf === true,
    },
  };
}

export function buildLearnerAnalyticsOverview(snapshot: any): LearnerAnalyticsOverview {
  const practiced: LearnerAnalyticsLessonSummary[] = (snapshot?.lessons || [])
    .map(lessonSummary)
    .filter((lesson: LearnerAnalyticsLessonSummary) => lesson.lastPracticedAt !== null);
  practiced.sort((left, right) => new Date(right.lastPracticedAt as string).getTime() - new Date(left.lastPracticedAt as string).getTime());
  return { version: 1, defaultLessonId: practiced[0]?.rootTdfId || null, lessons: practiced };
}

function requireRootTdfId(value: unknown, MeteorApi: any): string {
  const rootTdfId = typeof value === 'string' ? value.trim() : '';
  if (!rootTdfId) throw new MeteorApi.Error('invalid-args', 'A root TDF id is required');
  return rootTdfId;
}

function requireStringId(value: unknown, label: string): string {
  if (typeof value !== 'string' || !value) throw new Error(`Learner analytics ${label} must be a string id.`);
  return value;
}

function encodeCursor(cursor: HistoryCursor): string {
  return Buffer.from(JSON.stringify(cursor), 'utf8').toString('base64url');
}

function decodeCursor(value: unknown): HistoryCursor {
  if (typeof value !== 'string' || !value) throw new Error('Learner analytics history cursor is required.');
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
  } catch (_error) {
    throw new Error('Learner analytics history cursor is invalid.');
  }
  const cursor = parsed as Partial<HistoryCursor>;
  if (!cursor || cursor.version !== HISTORY_CURSOR_VERSION || typeof cursor.rootTdfId !== 'string'
    || typeof cursor.familyDigest !== 'string' || typeof cursor.afterId !== 'string' || !cursor.afterId
    || !Number.isSafeInteger(cursor.sequence) || Number(cursor.sequence) < 0
    || !Number.isSafeInteger(cursor.repairRevision) || Number(cursor.repairRevision) < 0) {
    throw new Error('Learner analytics history cursor has an invalid shape.');
  }
  return cursor as HistoryCursor;
}

// Detect a changed family without sending unpracticed condition IDs in a readable cursor.
// Only the newly authorized family supplies IDs for the history query.
function familyDigest(tdfIds: string[]): string {
  return createHash('sha256').update(JSON.stringify(tdfIds)).digest('base64url');
}

// Include one nested unit field to preserve the unit array for family validation on history pages.
const FAMILY_FIELDS = {
  _id: 1,
  'content.tdfs.tutor.setspec.condition': 1,
  'content.tdfs.tutor.setspec.conditionTdfIds': 1,
  'content.tdfs.tutor.unit.learningsession.clusterlist': 1,
};

async function authorizeLesson(
  deps: LearnerAnalyticsDeps, context: any, rootTdfId: string, read: 'source' | 'history',
): Promise<AuthorizedLessonContext> {
  // Only the initial response needs the Practice summary and learner settings.
  // Later pages use the same independent grants and valid-parent exclusion.
  const visibility = practiceLessonSelector(context.userId);
  let practiceLesson;
  if (read === 'source') {
    const snapshot = await deps.getPracticeDashboardSnapshot(context);
    practiceLesson = snapshot?.lessons?.find((lesson: any) => String(lesson.TDFId) === rootTdfId);
    if (!practiceLesson) throw new deps.Meteor.Error('not-authorized', 'The selected study set is not available to this learner');
  }
  const rootTdfDoc = await deps.Tdfs.findOneAsync(
    { _id: rootTdfId, ...visibility },
    { fields: read === 'source' ? { ...FAMILY_FIELDS, ...MODEL_TDF_FIELDS } : FAMILY_FIELDS },
  );
  if (!rootTdfDoc) throw new deps.Meteor.Error('not-authorized', 'The selected study set is not available to this learner');
  if (read === 'history') {
    const parents = await deps.Tdfs.find(
      { ...visibility, 'content.tdfs.tutor.setspec.conditionTdfIds': rootTdfId }, { fields: FAMILY_FIELDS },
    ).fetchAsync();
    if (parents.some((parent: any) => {
      const family = validateConditionFamilyTutor(parent?.content?.tdfs?.tutor, { requireCanonicalIds: true });
      return !family.errors.length && family.conditionTdfIds.includes(rootTdfId);
    })) throw new deps.Meteor.Error('not-authorized', 'The selected study set is not available to this learner');
  }
  const family = validateConditionFamilyTutor(rootTdfDoc?.content?.tdfs?.tutor, { requireCanonicalIds: true });
  if (family.errors.length > 0) {
    throw new deps.Meteor.Error('invalid-state', 'The selected study set has an invalid condition-family identity contract');
  }
  return { practiceLesson, rootTdfDoc, tdfIds: [rootTdfId, ...family.conditionTdfIds] };
}

// Random row IDs provide deterministic traversal only. The committed sequence
// freezes membership. Unsequenced rows are part of the original baseline.
function historySelector(userId: string, tdfIds: string[], source: HistorySourceCheckpoint) {
  return {
    userId, TDFId: { $in: tdfIds }, ...operationalHistorySelector(),
    $or: [{ historySequence: { $exists: false } }, { historySequence: { $lte: source.sequence } }],
  };
}

async function requireUnrepairedHistory(deps: LearnerAnalyticsDeps, userId: string, source: HistorySourceCheckpoint) {
  const current = await deps.readHistorySource(userId);
  if (source.repairRevision !== current.repairRevision || source.sequence > current.sequence) {
    throw new deps.Meteor.Error('invalid-state', 'History changed. Reload the report.');
  }
}

async function readHistoryPage(params: {
  deps: LearnerAnalyticsDeps; userId: string; rootTdfId: string; tdfIds: string[];
  source: HistorySourceCheckpoint; afterId?: string;
}): Promise<LearnerAnalyticsHistoryPage> {
  const rows = await params.deps.Histories.find({
    ...historySelector(params.userId, params.tdfIds, params.source),
    ...(params.afterId ? { _id: { $gt: params.afterId } } : {}),
  }, { fields: HISTORY_FIELDS, sort: { _id: 1 }, limit: ANALYTICS_HISTORY_PAGE_SIZE + 1 }).fetchAsync();
  const hasMore = rows.length > ANALYTICS_HISTORY_PAGE_SIZE;
  const pageRows = (hasMore ? rows.slice(0, ANALYTICS_HISTORY_PAGE_SIZE) : rows).map((row: Record<string, unknown>) => ({
    ...row,
    _id: requireStringId(row._id, 'history row'),
  })) as LearnerAnalyticsHistoryRow[];
  const lastId = pageRows.at(-1)?._id;
  if (hasMore && !lastId) throw new Error('Learner analytics history page cannot advance.');
  return {
    version: 1,
    rows: pageRows,
    nextCursor: hasMore ? encodeCursor({
      version: HISTORY_CURSOR_VERSION,
      rootTdfId: params.rootTdfId,
      familyDigest: familyDigest(params.tdfIds),
      sequence: params.source.sequence,
      repairRevision: params.source.repairRevision,
      afterId: lastId as string,
    }) : null,
  };
}

async function resolveModelInput(params: {
  deps: LearnerAnalyticsDeps; userId: string; authorized: AuthorizedLessonContext; source: HistorySourceCheckpoint;
}): Promise<LearnerAnalyticsModelInput | undefined> {
  const conditionIds = params.authorized.tdfIds.slice(1);
  const latestCondition = conditionIds.length === 0 ? null : (await params.deps.Histories.find(
    historySelector(params.userId, conditionIds, params.source),
    { fields: { TDFId: 1 }, sort: { recordedServerTime: -1, _id: -1 }, limit: 1 },
  ).fetchAsync())[0];
  // A family root without a practiced condition has no runnable model.
  if (conditionIds.length && !latestCondition) return undefined;
  const modelTdfId = latestCondition ? String(latestCondition.TDFId) : String(params.authorized.rootTdfDoc._id);
  const modelTdfDoc = latestCondition
    ? await params.deps.Tdfs.findOneAsync({ _id: modelTdfId }, { fields: MODEL_TDF_FIELDS })
    : params.authorized.rootTdfDoc;
  if (!modelTdfDoc) throw new params.deps.Meteor.Error('invalid-state', 'The practiced condition TDF cannot be resolved');
  const tdfDoc = analyticsModelTdf(modelTdfDoc, params.authorized.practiceLesson.learnerConfig);
  if (!tdfDoc) return undefined;
  const flatStimuli = modelTdfDoc.stimuliSetId === null || modelTdfDoc.stimuliSetId === undefined
    ? [] : await params.deps.getStimuliSetById(modelTdfDoc.stimuliSetId);
  const [responseKCMap, crowdStats] = await Promise.all([
    params.deps.getResponseKCMapForTdf(modelTdfId),
    params.deps.StimulusCrowdStats.find(
      { stimuliSetId: modelTdfDoc.stimuliSetId },
      { fields: { _id: 0, stimuliSetId: 1, stimulusKC: 1, correctCount: 1, incorrectCount: 1, totalCount: 1 } },
    ).fetchAsync(),
  ]);
  return {
    tdfDoc,
    flatStimuli: flatStimuli.map(analyticsStimulus),
    responseKCMap,
    crowdStats,
  };
}

export function createLearnerAnalyticsMethods(deps: LearnerAnalyticsDeps) {
  return {
    getLearnerAnalyticsOverview: async function(this: any): Promise<LearnerAnalyticsOverview> {
      if (!this.userId) throw new deps.Meteor.Error('not-authorized', 'Must be logged in');
      requireAccountProgressSession(this);
      return buildLearnerAnalyticsOverview(await deps.getPracticeDashboardSnapshot(this));
    },

    getLearnerLessonAnalyticsSource: async function(
      this: any, request: GetLearnerLessonAnalyticsSourceRequest,
    ): Promise<LearnerLessonAnalyticsSource> {
      if (!this.userId) throw new deps.Meteor.Error('not-authorized', 'Must be logged in');
      requireAccountProgressSession(this);
      const rootTdfId = requireRootTdfId(request?.rootTdfId, deps.Meteor);
      const userId = String(this.userId);
      const authorized = await authorizeLesson(deps, this, rootTdfId, 'source');
      const source = await deps.readHistorySource(userId);
      const [rowCount, historyPage, modelInput] = await Promise.all([
        deps.Histories.find(historySelector(userId, authorized.tdfIds, source)).countAsync(),
        readHistoryPage({ deps, userId, rootTdfId, tdfIds: authorized.tdfIds, source }),
        resolveModelInput({ deps, userId, authorized, source }),
      ]);
      await requireUnrepairedHistory(deps, userId, source);
      return {
        version: 1,
        lesson: lessonSummary(authorized.practiceLesson),
        calculatedAt: new Date(deps.now()).toISOString(),
        historyRowCount: rowCount,
        historyPage,
        ...(modelInput ? { modelInput } : {}),
      };
    },

    getLearnerLessonAnalyticsHistoryPage: async function(
      this: any, request: GetLearnerLessonAnalyticsHistoryPageRequest,
    ): Promise<LearnerAnalyticsHistoryPage> {
      if (!this.userId) throw new deps.Meteor.Error('not-authorized', 'Must be logged in');
      requireAccountProgressSession(this);
      const rootTdfId = requireRootTdfId(request?.rootTdfId, deps.Meteor);
      let cursor: HistoryCursor;
      try {
        cursor = decodeCursor(request?.cursor);
      } catch (error) {
        throw new deps.Meteor.Error('invalid-args', error instanceof Error ? error.message : 'Invalid history cursor');
      }
      const authorized = await authorizeLesson(deps, this, rootTdfId, 'history');
      if (cursor.rootTdfId !== rootTdfId || cursor.familyDigest !== familyDigest(authorized.tdfIds)) {
        throw new deps.Meteor.Error('invalid-args', 'The history cursor does not match the selected study set');
      }
      const userId = String(this.userId);
      await requireUnrepairedHistory(deps, userId, cursor);
      const page = await readHistoryPage({
        deps, userId, rootTdfId, tdfIds: authorized.tdfIds, source: cursor, afterId: cursor.afterId,
      });
      await requireUnrepairedHistory(deps, userId, cursor);
      return page;
    },
  };
}
