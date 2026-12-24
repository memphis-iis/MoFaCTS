type UnknownRecord = Record<string, unknown>;

export type DeletedAssignment = { _id: string; courseId?: string };

type TdfRuntimeLifecycleDeps = {
  archiveHistory: (tdfId: string) => Promise<unknown>;
  GlobalExperimentStates: {
    updateAsync: (selector: UnknownRecord, modifier: UnknownRecord, options: UnknownRecord) => Promise<unknown>;
  };
  invalidateCourseSnapshotsForCourse: (courseId: string, reason: string) => Promise<unknown>;
  invalidateCourseSnapshotsForAssignment: (assignmentId: string, reason: string) => Promise<unknown>;
};

function nonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function createTdfRuntimeLifecycleHelpers(deps: TdfRuntimeLifecycleDeps) {
  async function archiveTdfRuntimeData(tdfId: string) {
    const normalizedTdfId = nonEmptyString(tdfId);
    if (!normalizedTdfId) throw new Error('Archival requires a TDF id');
    // Retain source records, but permanently exclude this installation's data.
    // The selector makes retrying deletion preserve its original archive time.
    const selector = { TDFId: normalizedTdfId, tdfDeletedAt: { $exists: false } };
    const modifier = { $set: { tdfDeletedAt: new Date() } };
    await deps.archiveHistory(normalizedTdfId);
    await deps.GlobalExperimentStates.updateAsync(selector, modifier, { multi: true });
  }

  // The deletion transaction has already detached these assignments. A retry
  // must invalidate the original snapshots even though the rows are gone.
  async function invalidateDeletedAssignments(assignments: DeletedAssignment[]) {
    const affectedCourseIds = new Set<string>();
    for (const { _id: assignmentId, courseId } of assignments) {
      const course = nonEmptyString(courseId);
      if (course) affectedCourseIds.add(course);
      await deps.invalidateCourseSnapshotsForAssignment(assignmentId, 'tdf-deleted');
    }
    for (const courseId of affectedCourseIds) {
      await deps.invalidateCourseSnapshotsForCourse(courseId, 'tdf-deleted');
    }
  }

  return {
    archiveTdfRuntimeData,
    invalidateDeletedAssignments,
  };
}
