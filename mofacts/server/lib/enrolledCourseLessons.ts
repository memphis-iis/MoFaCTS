import { Meteor } from 'meteor/meteor';
import { normalizeOptionalStringId } from './tdfPublicationAccess';
import { hasUserRole, type MethodAuthorizationDeps } from './methodAuthorization';
import { assignmentMemberTdfIds } from '../../common/progressiveAssignments';
import type { CourseAssignmentAvailability } from '../../common/courseAssignments.contracts';
import { collectLessonFamilyRefs, LESSON_FAMILY_ROOT_FIELDS } from './tdfLessonFamilyResolver';
import { progressiveRevisionPrefix } from './progressiveAssignmentRevision';

type Collection = {
  find(selector: Record<string, unknown>, options: Record<string, unknown>): { fetchAsync(): Promise<any[]> };
};
type CourseCollections = { SectionUserMap: Collection; Sections: Collection; Courses: Collection; Assignments: Collection };
type CourseAccessDeps = CourseCollections & { getMethodAuthorizationDeps(): MethodAuthorizationDeps };
type Lookup = { findOneAsync(selector: Record<string, unknown>, options: Record<string, unknown>): Promise<any> };
type AssignmentContextDeps = CourseAccessDeps & {
  normalizeCanonicalId(value: unknown): string | null;
  Assignments: Lookup;
  Tdfs: Lookup;
};
type CourseWindow = { beginDate?: unknown; endDate?: unknown; teacherUserId?: string };

export function parseNullablePersistedDate(value: unknown): Date | null {
  if (value === undefined || value === null || value === '') return null;
  const date = value instanceof Date ? value : new Date(value as string | number);
  return Number.isFinite(date.getTime()) ? date : null;
}

export function courseIsDateVisible(course: CourseWindow, now = new Date()) {
  const beginDate = parseNullablePersistedDate(course.beginDate);
  const endDate = parseNullablePersistedDate(course.endDate);
  return (!beginDate || now >= beginDate) && (!endDate || now <= endDate);
}

export function canPreviewCourse(course: CourseWindow, userId: string, admin: boolean) {
  return admin || course.teacherUserId === userId;
}

/** Public visibility permits discovery. Only membership or staff preview permits a course launch. */
export function assignmentAvailability(
  course: CourseWindow, preview: boolean, enrolled: boolean, releaseAt: Date | null, now: Date,
): CourseAssignmentAvailability {
  if (preview) return 'available';
  if (!enrolled || !courseIsDateVisible(course, now)) return 'unavailable';
  return releaseAt && releaseAt > now ? 'scheduled' : 'available';
}

export async function enrolledCourseIdsForUser(
  { SectionUserMap, Sections }: Pick<CourseCollections, 'SectionUserMap' | 'Sections'>,
  userId: string,
) {
  const enrollments = await SectionUserMap.find({ userId }, { fields: { sectionId: 1 } }).fetchAsync();
  const sectionIds = [...new Set(enrollments.map(row => normalizeOptionalStringId(row.sectionId)).filter(Boolean))];
  if (!sectionIds.length) return new Set<string>();
  const sections = await Sections.find({ _id: { $in: sectionIds } }, { fields: { courseId: 1 } }).fetchAsync();
  return new Set(sections.map(row => normalizeOptionalStringId(row.courseId)).filter((id): id is string => !!id));
}

/** Always recheck the selected course on the server, including after a cached listing or resume. */
export async function requireCourseAssignmentAccess(
  deps: CourseAccessDeps, userId: string, courseId: string, releaseAt: unknown,
) {
  const [course] = await deps.Courses.find(
    { _id: courseId }, { fields: { _id: 1, teacherUserId: 1, beginDate: 1, endDate: 1 }, limit: 1 },
  ).fetchAsync();
  if (!course) throw new Meteor.Error(404, 'Course no longer exists');
  const now = new Date();
  const release = parseNullablePersistedDate(releaseAt);
  if (canPreviewCourse(course, userId, false)) return;
  const enrolled = (await enrolledCourseIdsForUser(deps, userId)).has(courseId);
  const availability = assignmentAvailability(course, false, enrolled, release, now);
  if (availability === 'available' || await hasUserRole(deps.getMethodAuthorizationDeps(), userId, ['admin'])) return;
  if (!courseIsDateVisible(course, now)) throw new Meteor.Error(403, 'Course is not currently available');
  if (!enrolled) throw new Meteor.Error(403, 'User is not enrolled in this course');
  throw new Meteor.Error(403, 'Course assignment has not been released');
}

/** A course launch and its subsequent history reads and writes use the same live assignment. */
export async function requireCourseAssignmentContext(
  deps: AssignmentContextDeps, userId: string, tdfId: string, context: unknown, operation: 'launch' | 'history',
) {
  if (!context || typeof context !== 'object' || Array.isArray(context)) {
    throw new Meteor.Error(400, 'Course assignment context must be an object');
  }
  const record = context as Record<string, unknown>;
  const assignmentId = deps.normalizeCanonicalId(record.assignmentId);
  const courseId = deps.normalizeCanonicalId(record.courseId);
  const contextTdfId = deps.normalizeCanonicalId(record.TDFId);
  const endpointTdfId = deps.normalizeCanonicalId(record.progressiveEndpointTdfId);
  const launchMode = record.launchMode;
  if (record.launchSource !== 'courses' || !assignmentId || !courseId || !contextTdfId
    || (launchMode !== 'individual' && launchMode !== 'progressive')) {
    throw new Meteor.Error(400, 'Course assignment context is incomplete');
  }
  if (launchMode === 'individual' && endpointTdfId) {
    throw new Meteor.Error(400, 'Individual course launch must not include a progressive endpoint');
  }
  const assignment = await deps.Assignments.findOneAsync(
    { _id: assignmentId, courseId },
    { fields: { _id: 1, assignmentType: 1, TDFId: 1, memberTdfIds: 1, releaseAt: 1,
      ...(launchMode === 'progressive' ? { progressiveRevisions: 1 } : {}) } },
  );
  if (!assignment) throw new Meteor.Error(400, 'Course assignment context does not match an assignment');
  await requireCourseAssignmentAccess(deps, userId, courseId, assignment.releaseAt);
  let memberTdfIds: string[] = [];
  if (assignment.assignmentType === 'lesson') {
    if (launchMode !== 'individual' || assignment.TDFId !== contextTdfId) {
      throw new Meteor.Error(400, 'Course assignment context does not match the assigned lesson');
    }
    if (contextTdfId !== tdfId) {
      const root = await deps.Tdfs.findOneAsync({ _id: contextTdfId }, { fields: { ...LESSON_FAMILY_ROOT_FIELDS, tdfAvailability: 1 } });
      if (root?.tdfAvailability === 'repair-required') {
        throw new Meteor.Error('tdf-identity-repair-required', 'This lesson family requires an identity repair.');
      }
      if (!root || !collectLessonFamilyRefs([root]).conditionTdfIds.includes(tdfId)) {
        throw new Meteor.Error(400, 'Course assignment context does not match requested TDF');
      }
    }
  } else if (assignment.assignmentType === 'progressive') {
    memberTdfIds = assignmentMemberTdfIds(assignment);
    if (!memberTdfIds.includes(contextTdfId) || !memberTdfIds.includes(tdfId)
      || (launchMode === 'progressive' && !memberTdfIds.includes(endpointTdfId || ''))) {
      throw new Meteor.Error(403, 'Progressive source or endpoint is no longer assigned');
    }
    if ((launchMode === 'individual' && tdfId !== contextTdfId)
      || (operation === 'launch' && launchMode === 'progressive' && (tdfId !== contextTdfId || endpointTdfId !== contextTdfId))) {
      throw new Meteor.Error(400, 'Course assignment context does not match requested TDF');
    }
    if (launchMode === 'progressive') {
      const prefix = progressiveRevisionPrefix(assignment, record.progressiveRevisionId, endpointTdfId || '');
      memberTdfIds = prefix.filter(id => memberTdfIds.includes(id));
      if (!memberTdfIds.includes(contextTdfId) || !memberTdfIds.includes(tdfId)) {
        throw new Meteor.Error(400, 'Source TDF is outside the authorized progressive lessons');
      }
    }
  } else {
    throw new Meteor.Error(400, 'Course assignment has an invalid assignment type');
  }
  return { assignment, courseId, contextTdfId, endpointTdfId, launchMode, memberTdfIds };
}

/** The assignment check includes scheduled rows. Media access requires release or an owner preview. */
export async function courseLessonIdsForUser(
  deps: CourseCollections, userId: string, purpose: 'assignment-context' | 'runtime-assets',
) {
  const enrolled = await enrolledCourseIdsForUser(deps, userId);
  if (!enrolled.size && purpose === 'assignment-context') return [];
  const enrolledSelector = { _id: { $in: [...enrolled] } };
  const courses = await deps.Courses.find(
    purpose === 'runtime-assets' ? { $or: [enrolledSelector, { teacherUserId: userId }] } : enrolledSelector,
    { fields: { _id: 1, teacherUserId: 1, beginDate: 1, endDate: 1 } },
  ).fetchAsync();
  const now = new Date();
  const visible = new Map(courses.filter(course => courseIsDateVisible(course, now)
    || (purpose === 'runtime-assets' && canPreviewCourse(course, userId, false))).map(course => [course._id, course]));
  if (!visible.size) return [];
  const assignments = await deps.Assignments.find(
    { courseId: { $in: [...visible.keys()] } },
    { fields: { courseId: 1, assignmentType: 1, TDFId: 1, memberTdfIds: 1, releaseAt: 1 } },
  ).fetchAsync();
  const ids = new Set<string>();
  for (const row of assignments) {
    const course = visible.get(row.courseId);
    if (!course) continue;
    if (purpose === 'runtime-assets' && assignmentAvailability(course, canPreviewCourse(course, userId, false),
      enrolled.has(row.courseId), parseNullablePersistedDate(row.releaseAt), now) !== 'available') continue;
    for (const id of assignmentMemberTdfIds(row)) ids.add(id);
  }
  return [...ids];
}

export const LESSON_ACCESS_FIELDS = {
  _id: 1, ownerId: 1, accessors: 1, tdfAvailability: 1, 'content.tdfs.tutor.setspec.userselect': 1,
};

export async function assignedRootsForLesson(tdfs: Collection, assignedIds: string[], tdfId: string) {
  if (!assignedIds.length) return [];
  return tdfs.find(
    { _id: { $in: assignedIds }, $or: [{ _id: tdfId }, { 'content.tdfs.tutor.setspec.conditionTdfIds': tdfId }] },
    { fields: LESSON_ACCESS_FIELDS },
  ).fetchAsync();
}

/** A released progressive member can still be opened individually by an enrolled learner. */
export async function userHasReleasedProgressiveAccess(deps: CourseCollections, userId: string, tdfId: string) {
  const now = new Date();
  const assignments = await deps.Assignments.find(
    { assignmentType: 'progressive', memberTdfIds: tdfId, $or: [{ releaseAt: null }, { releaseAt: { $lte: now } }] },
    { fields: { courseId: 1 } },
  ).fetchAsync();
  if (!assignments.length) return false;
  const enrolled = await enrolledCourseIdsForUser(deps, userId);
  const ids = [...new Set(assignments.map(row => row.courseId).filter(id => enrolled.has(id)))];
  if (!ids.length) return false;
  const courses = await deps.Courses.find(
    { _id: { $in: ids } }, { fields: { beginDate: 1, endDate: 1 } },
  ).fetchAsync();
  return courses.some(course => courseIsDateVisible(course, now));
}
