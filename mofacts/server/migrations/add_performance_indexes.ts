/**
 * MoFaCTS Performance Optimization - Database Indexes
 *
 * Adds performance indexes for frequently queried collections.
 *
 * Date: 2025-01-06
 */

import { Meteor } from 'meteor/meteor';
import { isNamespaceMissing } from './requiredIntegrityIndexes';

const serverConsole = (...args: any[]) => {
  const disp = [(new Date()).toString()];
  for (let i = 0; i < args.length; ++i) {
    disp.push(args[i]);
  }
  console.log.apply(this, disp);
};

type IndexInfo = {
  name?: string;
  key?: Record<string, unknown>;
};

function sameIndexKey(left: unknown, right: Record<string, unknown>) {
  return JSON.stringify(left) === JSON.stringify(right);
}

async function ensureSectionsCourseIndex() {
  const collection = Sections.rawCollection();
  const indexKey = { courseId: 1 };
  let indexes: IndexInfo[];
  try {
    indexes = await collection.indexes() as IndexInfo[];
  } catch (error: unknown) {
    if (isNamespaceMissing(error)) {
      await collection.createIndex(
        indexKey,
        { name: 'section_courseId', background: true }
      );
      serverConsole('  Created: Sections.section_courseId');
      return;
    }
    throw error;
  }
  const canonicalIndex = indexes.find((index) => index.name === 'section_courseId');
  if (canonicalIndex) {
    if (!sameIndexKey(canonicalIndex.key, indexKey)) {
      throw new Error(`Existing section_courseId index has unexpected key: ${JSON.stringify(canonicalIndex.key)}`);
    }
    serverConsole('  Existing: Sections.section_courseId');
    return;
  }

  const legacyIndex = indexes.find((index) => index.name === 'perf_courseId');
  if (legacyIndex) {
    if (!sameIndexKey(legacyIndex.key, indexKey)) {
      throw new Error(`Existing perf_courseId index has unexpected key: ${JSON.stringify(legacyIndex.key)}`);
    }
    await collection.dropIndex('perf_courseId');
    serverConsole('  Dropped legacy: Sections.perf_courseId');
  }

  await collection.createIndex(
    indexKey,
    { name: 'section_courseId', background: true }
  );
  serverConsole('  Created: Sections.section_courseId');
}

async function optionalIndex(
  collection: { rawCollection: () => { createIndex: (key: any, options: any) => Promise<unknown> } },
  key: Record<string, number | string>,
  options: { name: string; background: boolean; partialFilterExpression?: Record<string, unknown> },
) {
  try {
    await collection.rawCollection().createIndex(key, options);
  } catch (error: unknown) {
    const code = (error as { code?: unknown })?.code;
    serverConsole('Warning: Optional performance index failed:', options.name, typeof code === 'number' ? code : 'unknown');
  }
}

/** An optional query accelerator must not prevent the next one from being attempted. */
export async function createPerformanceIndexes() {
  await optionalIndex(Histories,
    { userId: 1, TDFId: 1, levelUnitType: 1, recordedServerTime: -1 },
    { name: 'perf_userId_TDFId_type_time', background: true }
  );
  await optionalIndex(Histories,
    { TDFId: 1, userId: 1, tdfDeletedAt: 1, _id: 1 },
    { name: 'dashboard_history_archive_users', background: true }
  );
  await optionalIndex(Histories,
    { userId: 1, _id: 1 },
    { name: 'dashboard_history_initialization_cursor', background: true }
  );
  await optionalIndex(Histories,
    { userId: 1, TDFId: 1, levelUnit: 1, 'sparc.pageKey': 1, 'sparc.worksheet.checkpointIndex': 1, 'courseAssignment.courseId': 1, time: 1 },
    { name: 'worksheet_scoped_history', background: true }
  );
  await optionalIndex(Histories,
    { userId: 1, TDFId: 1, levelUnit: 1, 'sparc.pageKey': 1, time: 1, recordedServerTime: 1, eventId: 1 },
    { name: 'sparc_page_replay', partialFilterExpression: { eventType: 'sparc' }, background: true }
  );
  await optionalIndex(Histories,
    { userId: 1, TDFId: 1, recordedServerTime: 1, time: 1 },
    { name: 'adaptive_outcome_order', background: true }
  );
  await optionalIndex(Histories,
    { userId: 1, levelUnitType: 1, TDFId: 1, recordedServerTime: 1 },
    { name: 'dash_user_type_tdf_recorded_time', background: true }
  );
  await optionalIndex(Histories,
    { userId: 1, TDFId: 1, _id: 1 },
    { name: 'learner_analytics_user_tdf_history_cursor', background: true }
  );
  await optionalIndex(Histories,
    { TDFId: 1, levelUnitType: 1, recordedServerTime: -1 },
    { name: 'perf_TDFId_type_time', background: true }
  );
  await optionalIndex(Histories,
    { userId: 1, recordedServerTime: -1 },
    { name: 'perf_userId_time', background: true }
  );
  await optionalIndex(Histories,
    { userId: 1, levelUnitType: 1, 'courseAssignment.courseId': 1, clusterKC: 1, time: 1 },
    { name: 'history_course_shared_model_cluster_time', background: true }
  );
  await optionalIndex(Histories,
    { userId: 1, levelUnitType: 1, 'courseAssignment.courseId': 1, time: 1 },
    { name: 'history_course_model_time', background: true }
  );
  await optionalIndex(Assignments,
    { courseId: 1, TDFId: 1 },
    { name: 'perf_course_tdf', background: true }
  );
  await optionalIndex(Assignments,
    { courseId: 1, order: 1 },
    { name: 'assignment_course_order', background: true }
  );
  await optionalIndex(Assignments,
    { courseId: 1, memberTdfIds: 1 },
    {
      name: 'assignment_course_progressive_members',
      background: true,
      partialFilterExpression: { assignmentType: 'progressive' },
    }
  );
  await optionalIndex(Assignments,
    { courseId: 1, releaseAt: 1 },
    { name: 'assignment_course_release', background: true }
  );
  await optionalIndex(Assignments,
    { _id: 1, courseId: 1, TDFId: 1 },
    { name: 'assignment_identity_course_tdf', background: true }
  );
  await optionalIndex(SectionUserMap,
    { sectionId: 1, userId: 1 },
    { name: 'perf_section_user', background: true }
  );
  await optionalIndex(SectionUserMap,
    { userId: 1, sectionId: 1 },
    { name: 'section_user_lookup', background: true }
  );
  try {
    await ensureSectionsCourseIndex();
  } catch {
    serverConsole('Warning: Optional performance index failed: section_courseId');
  }
  await optionalIndex(Courses,
    { teacherUserId: 1 },
    { name: 'course_teacher', background: true }
  );
  await optionalIndex(Courses,
    { visibility: 1, beginDate: 1, endDate: 1, teacherUserId: 1 },
    { name: 'course_visibility_dates_teacher', background: true }
  );
  // Support both arms of the live condition lookup on a practice write.
  for (const field of ['conditionTdfId', 'currentTdfId']) {
    await optionalIndex(GlobalExperimentStates,
      { userId: 1, [`experimentState.${field}`]: 1, 'experimentState.lastActionTimeStamp': -1 },
      { name: `experiment_user_${field}_latest`, background: true },
    );
  }
  await optionalIndex(Tdfs,
    { 'content.fileName': 1 },
    { name: 'perf_fileName', background: true }
  );
  await optionalIndex(Tdfs,
    { 'content.tdfs.tutor.setspec.experimentTarget': 1 },
    { name: 'perf_experimentTarget', background: true }
  );
  await optionalIndex(Tdfs,
    { 'content.tdfs.tutor.setspec.userselect': 1 },
    { name: 'perf_userselect', background: true }
  );
  await optionalIndex(Tdfs,
    { stimuliSetId: 1 },
    { name: 'perf_stimuliSetId', background: true }
  );
  await optionalIndex(Tdfs,
    { ownerId: 1 },
    { name: 'perf_ownerId', background: true }
  );
  await optionalIndex(Tdfs,
    { ownerId: 1, 'content.tdfs.tutor.setspec.lessonname': 1, _id: 1 },
    { name: 'perf_owner_lessonname_id', background: true }
  );
  await optionalIndex(Tdfs,
    { packageAssetId: 1 },
    { name: 'perf_packageAssetId', background: true }
  );
  await optionalIndex(Tdfs,
    { packageFile: 1 },
    { name: 'perf_packageFile', background: true }
  );
  await optionalIndex(Tdfs,
    { 'content.tdfs.tutor.setspec.lessonname': 1 },
    { name: 'perf_lessonname', background: true }
  );
  await optionalIndex(Tdfs,
    { 'accessors.userId': 1 },
    { name: 'perf_accessors_userId', background: true }
  );
  await optionalIndex(Tdfs,
    { 'accessors.userId': 1, 'content.tdfs.tutor.setspec.lessonname': 1, _id: 1 },
    { name: 'perf_accessors_user_lessonname_id', background: true }
  );
  await optionalIndex(Tdfs,
    { 'content.tdfs.tutor.setspec.condition': 1 },
    { name: 'dash_condition_ref', background: true }
  );
  await optionalIndex(Tdfs,
    { 'content.tdfs.tutor.setspec.conditionTdfIds': 1 },
    { name: 'dash_condition_tdf_ids', background: true }
  );
  await optionalIndex(Stims,
    { 'meta.fileName': 1 },
    { name: 'perf_meta_fileName', background: true }
  );
  await optionalIndex(DynamicAssets.collection,
    { userId: 1, name: 1 },
    { name: 'perf_userId_name', background: true }
  );
  await optionalIndex(DynamicAssets.collection,
    { userId: 1, fileName: 1 },
    { name: 'perf_userId_fileName', background: true }
  );
  await optionalIndex(DynamicAssets.collection,
    { 'meta.stimuliSetId': 1, name: 1 },
    { name: 'perf_stimuliSetId_name', background: true }
  );
  await optionalIndex(DynamicAssets.collection,
    { 'meta.stimuliSetId': 1, fileName: 1 },
    { name: 'perf_stimuliSetId_fileName', background: true }
  );
  await optionalIndex(DynamicAssets.collection,
    { 'meta.stimuliSetId': 1, _id: 1 },
    { name: 'perf_stimuliSetId_id', background: true }
  );
  await optionalIndex(DynamicAssets.collection,
    { 'meta.public': 1, uploadedAt: -1 },
    { name: 'perf_public_uploadedAt', background: true }
  );
  await optionalIndex(Meteor.users,
    { username: 1 },
    { name: 'perf_username', background: true }
  );
  await optionalIndex(UserDashboardCache,
    { lastUpdated: 1 },
    { name: 'perf_lastUpdated', background: true }
  );
  await optionalIndex(UserDashboardCache,
    { 'usageSummary.totalTrials': -1 },
    { name: 'perf_usageSummary_totalTrials', background: true }
  );
  await optionalIndex(UserDashboardCache,
    { 'usageSummary.weightedAccuracy': -1 },
    { name: 'perf_usageSummary_weightedAccuracy', background: true }
  );
  await optionalIndex(UserDashboardCache,
    { 'usageSummary.totalTimeMinutes': -1 },
    { name: 'perf_usageSummary_totalTimeMinutes', background: true }
  );
  await optionalIndex(UserDashboardCache,
    { 'usageSummary.lastActivityDate': -1 },
    { name: 'perf_usageSummary_lastActivityDate', background: true }
  );
  await optionalIndex(CourseLearnerSnapshotCache,
    { userId: 1, version: 1, invalidatedAt: 1 },
    { name: 'course_snapshot_user_version_invalidated', background: true }
  );
  await optionalIndex(CourseLearnerSnapshotCache,
    { assignedCourseIds: 1, version: 1 },
    { name: 'course_snapshot_assigned_course_version', background: true }
  );
  await optionalIndex(CourseLearnerSnapshotCache,
    { publicCourseIds: 1, version: 1 },
    { name: 'course_snapshot_public_course_version', background: true }
  );
  await optionalIndex(CourseLearnerSnapshotCache,
    { assignmentIds: 1, version: 1 },
    { name: 'course_snapshot_assignment_version', background: true }
  );
  await optionalIndex(Histories,
    { userId: 1, 'courseAssignment.assignmentId': 1, recordedServerTime: -1 },
    { name: 'history_user_assignment_time', background: true }
  );
}
