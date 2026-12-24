import { Meteor } from 'meteor/meteor';
import { normalizeTdfIdentity } from '../../common/lib/tdfIdentityContract';
import { requireCourseAssignmentContext, userHasReleasedProgressiveAccess } from './enrolledCourseLessons';
import { collectLessonFamilyRefs } from './tdfLessonFamilyResolver';
import { normalizeStimSetIds } from './tdfPublicationAccess';

type Dependencies = Parameters<typeof requireCourseAssignmentContext>[0] & {
  findAccessibleAssetRoot: (userId: string, rootTdfId: string) => Promise<any>;
  Tdfs: { find(selector: Record<string, unknown>, options: Record<string, unknown>): { fetchAsync(): Promise<any[]> } };
};

/** The client supplies lesson identity only. Authorization, membership, prefix
 * and the mapping to stimulus sets are all established on the server. */
export async function resolveLessonAssetAccess(deps: Dependencies, userId: string, request: unknown) {
  const scope = request as { rootTdfId?: unknown; tdfId?: unknown; courseAssignment?: unknown } | null;
  const rootId = normalizeTdfIdentity(scope?.rootTdfId);
  const lessonId = normalizeTdfIdentity(scope?.tdfId);
  if (!rootId || !lessonId) throw new Meteor.Error('invalid-args', 'Lesson media requires a root and an active lesson');

  let lessonIds = [lessonId];
  if (scope?.courseAssignment != null) {
    const grant = await requireCourseAssignmentContext(deps, userId, lessonId, scope.courseAssignment, 'launch');
    if (rootId !== grant.contextTdfId) throw new Meteor.Error(403, 'Course media does not match its launch');
    if (grant.launchMode === 'progressive') lessonIds = grant.memberTdfIds;
  } else {
    const root = await deps.findAccessibleAssetRoot(userId, rootId);
    if (root) {
      if (lessonId === rootId) return { live: true, setIds: normalizeStimSetIds([root.stimuliSetId]) };
      if (!collectLessonFamilyRefs([root]).conditionTdfIds.includes(lessonId)) {
        throw new Meteor.Error(403, 'Lesson media does not match its root');
      }
    } else if (lessonId !== rootId || !await userHasReleasedProgressiveAccess(deps, userId, lessonId)) {
      throw new Meteor.Error(403, 'Lesson media is unavailable');
    }
    if (root) {
      const child = await deps.Tdfs.findOneAsync(
        { _id: lessonId, tdfAvailability: { $ne: 'repair-required' } }, { fields: { stimuliSetId: 1 } },
      );
      if (!child) throw new Meteor.Error(403, 'Lesson media is unavailable');
      return { live: true, setIds: normalizeStimSetIds([child.stimuliSetId]) };
    }
  }
  const lessons = await deps.Tdfs.find(
    { _id: { $in: lessonIds }, tdfAvailability: { $ne: 'repair-required' } },
    { fields: { _id: 1, stimuliSetId: 1 } },
  ).fetchAsync();
  if (!lessons.length || lessons.length !== new Set(lessonIds).size) throw new Meteor.Error(403, 'Course media is unavailable');
  return { live: false, setIds: normalizeStimSetIds(lessons.map(lesson => lesson.stimuliSetId)) };
}
