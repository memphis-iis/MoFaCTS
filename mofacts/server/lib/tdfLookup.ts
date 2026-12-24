import { Meteor } from 'meteor/meteor';
import { assignedRootsForLesson, courseLessonIdsForUser, LESSON_ACCESS_FIELDS, requireCourseAssignmentContext, userHasReleasedProgressiveAccess } from './enrolledCourseLessons';
import type { MethodAuthorizationDeps } from './methodAuthorization';
import { COURSE_ASSIGNMENT_DIRECT_LAUNCH_DENIED_REASON, type CourseAssignmentHistoryContext } from '../../common/courseAssignments.contracts';
import { validateConditionFamilyTutor } from '../../common/lib/tdfIdentityContract';

type UnknownRecord = Record<string, unknown>;
type MethodContext = {
  userId?: string | null;
};
type TdfLookupOptions = {
  courseAssignment?: CourseAssignmentHistoryContext | null;
};
type TdfAccessDoc = {
  _id?: string;
  tdfFileName?: string;
  ownerId?: string;
  accessors?: Array<{ userId?: string }>;
  tdfAvailability?: string;
  content?: {
    fileName?: string;
    tdfs?: {
      tutor?: {
        setspec?: Record<string, unknown>;
      };
    };
  };
};

type TdfLookupDeps = {
  serverConsole: (...args: unknown[]) => void;
  Tdfs: {
    find: (selector: UnknownRecord, options?: UnknownRecord) => { fetchAsync: () => Promise<any[]> };
    findOneAsync: (selector: UnknownRecord, options?: UnknownRecord) => Promise<any>;
  };
  usersCollection: {
    findOneAsync: (selector: UnknownRecord, options?: UnknownRecord) => Promise<any>;
  };
  GlobalExperimentStates: {
    find: (selector: UnknownRecord, options?: UnknownRecord) => { fetchAsync: () => Promise<any[]> };
  };
  Assignments: {
    find: (selector: UnknownRecord, options?: UnknownRecord) => { fetchAsync: () => Promise<any[]> };
    findOneAsync: (selector: UnknownRecord, options?: UnknownRecord) => Promise<any>;
  };
  Courses: {
    find: (selector: UnknownRecord, options?: UnknownRecord) => { fetchAsync: () => Promise<any[]> };
  };
  Sections: {
    find: (selector: UnknownRecord, options?: UnknownRecord) => { fetchAsync: () => Promise<any[]> };
  };
  SectionUserMap: {
    find: (selector: UnknownRecord, options?: UnknownRecord) => { fetchAsync: () => Promise<any[]> };
  };
  normalizeCanonicalId: (value: unknown) => string | null;
  getMethodAuthorizationDeps: () => MethodAuthorizationDeps;
  canViewDashboardTdf: (userId: string, tdf: TdfAccessDoc | null | undefined) => boolean | Promise<boolean>;
  canAccessContentUploadTdf: (userId: string, tdf: TdfAccessDoc | null | undefined) => boolean | Promise<boolean>;
  isTdfOwner: (userId: string, tdf: TdfAccessDoc | null | undefined) => boolean;
  hasSharedTdfAccess: (userId: string, tdf: TdfAccessDoc | null | undefined) => boolean;
};

function normalizeTdfKeys(keys: unknown[]) {
  if (!Array.isArray(keys)) {
    return [];
  }
  return [...new Set(keys.map((key) => (typeof key === 'string' ? key.trim() : '')).filter(Boolean))];
}

function getTdfExperimentTarget(tdf: any) {
  const target = tdf?.content?.tdfs?.tutor?.setspec?.experimentTarget;
  return typeof target === 'string' ? target.trim().toLowerCase() : '';
}

const TDF_ACCESS_FIELDS = {
  ...LESSON_ACCESS_FIELDS,
  'content.tdfs.tutor.setspec.experimentTarget': 1,
};

export function createTdfLookupHelpers(deps: TdfLookupDeps) {
  function getUserExperimentTarget(user: any) {
    return typeof user?.profile?.experimentTarget === 'string'
      ? user.profile.experimentTarget.trim().toLowerCase()
      : '';
  }

  async function getTdfsByIds(keys: unknown[]) {
    const normalizedKeys = normalizeTdfKeys(keys);
    if (normalizedKeys.length === 0) {
      return [];
    }

    return await deps.Tdfs.find(
      {
        _id: { $in: normalizedKeys }
      },
      {
        fields: {
          _id: 1,
          ownerId: 1,
          accessors: 1
        }
      }
    ).fetchAsync();
  }

  async function getTdfById(this: MethodContext | void, TDFId: string, options: TdfLookupOptions = {}) {
    if (!this?.userId) {
      return await deps.Tdfs.findOneAsync({ _id: TDFId });
    }

    const tdfAccess = await deps.Tdfs.findOneAsync(
      { _id: TDFId },
      { fields: TDF_ACCESS_FIELDS }
    );
    if (!tdfAccess) {
      return null;
    }
    if (tdfAccess.tdfAvailability === 'repair-required') {
      throw new Meteor.Error('tdf-identity-repair-required', 'This lesson requires an identity repair before it can be used.');
    }

    const loadFullTdf = async () => await deps.Tdfs.findOneAsync({ _id: TDFId }, {
      fields: { conditionAllocation: 0, mediaReferenceKeys: 0 },
    });
    const requestedId = deps.normalizeCanonicalId(TDFId);
    if (!requestedId) throw new Meteor.Error(400, 'A lesson ID is required');
    if (options.courseAssignment !== undefined && options.courseAssignment !== null) {
      await requireCourseAssignmentContext(deps, this.userId, requestedId, options.courseAssignment, 'launch');
      return await loadFullTdf();
    }
    if (await deps.canViewDashboardTdf(this.userId, tdfAccess)
      || await userHasReleasedProgressiveAccess(deps, this.userId, requestedId)) {
      return await loadFullTdf();
    }

    const tdfExperimentTarget = getTdfExperimentTarget(tdfAccess);
    let user: any = null;
    let userExperimentTarget = '';
    if (tdfExperimentTarget) {
      user = await deps.usersCollection.findOneAsync(
        { _id: this.userId },
        { fields: { 'profile.experimentTarget': 1 } }
      );
      userExperimentTarget = getUserExperimentTarget(user);

      if (userExperimentTarget === tdfExperimentTarget) {
        return await loadFullTdf();
      }
    }

    const experimentStates = await deps.GlobalExperimentStates.find(
      { userId: this.userId },
      { fields: { TDFId: 1 } }
    ).fetchAsync();
    const rootTdfIds = [...new Set(
      experimentStates
        .map((stateDoc: { TDFId?: string }) => deps.normalizeCanonicalId(stateDoc?.TDFId))
        .filter((id: string | null): id is string => typeof id === 'string')
    )];

    const rootTdfDocs = !rootTdfIds.length ? [] : await deps.Tdfs.find(
      { _id: { $in: rootTdfIds }, 'content.tdfs.tutor.setspec.conditionTdfIds': requestedId },
      { fields: { _id: 1, ownerId: 1, accessors: 1, tdfAvailability: 1, 'content.tdfs.tutor': 1 } }
    ).fetchAsync();

    for (const rootTdf of rootTdfDocs) {
      const canViewRoot = await deps.canViewDashboardTdf(this.userId, rootTdf);
      const rootExperimentTarget = getTdfExperimentTarget(rootTdf);
      if (!user) {
        user = await deps.usersCollection.findOneAsync(
          { _id: this.userId },
          { fields: { 'profile.experimentTarget': 1 } }
        );
        userExperimentTarget = getUserExperimentTarget(user);
      }
      const canAccessExperimentRoot =
        !!rootExperimentTarget &&
        userExperimentTarget === rootExperimentTarget;
      if (!canViewRoot && !canAccessExperimentRoot) {
        continue;
      }
      if (rootTdf.tdfAvailability === 'repair-required') {
        continue;
      }
      const familyValidation = validateConditionFamilyTutor(rootTdf?.content?.tdfs?.tutor, { requireCanonicalIds: true });
      if (familyValidation.isConditionRoot && familyValidation.errors.length > 0) {
        throw new Meteor.Error('tdf-identity-repair-required', 'This lesson family requires an identity repair.');
      }
      if (familyValidation.conditionTdfIds.includes(TDFId)) {
        return await loadFullTdf();
      }
    }
    const assignedIds = await courseLessonIdsForUser(deps, this.userId, 'assignment-context');
    if (assignedIds.includes(requestedId) || (await assignedRootsForLesson(deps.Tdfs, assignedIds, requestedId)).length) {
      throw new Meteor.Error(403, COURSE_ASSIGNMENT_DIRECT_LAUNCH_DENIED_REASON);
    }
    throw new Meteor.Error(403, 'Not authorized to access this TDF');
  }

  async function userCanAccessContentUploadTdf(userId: string, tdf: TdfAccessDoc | null | undefined) {
    return deps.canAccessContentUploadTdf(userId, tdf);
  }

  async function userCanManageTdf(userId: string, tdf: TdfAccessDoc | null | undefined) {
    return deps.isTdfOwner(userId, tdf) || deps.hasSharedTdfAccess(userId, tdf);
  }

  async function assertUserOwnsTdfs(userId: string, keys: unknown[]) {
    if (!Array.isArray(keys)) {
      throw new Meteor.Error(400, 'Invalid TDF list');
    }
    const invalidKeys = keys.filter((key) => typeof key !== 'string' || key.trim().length === 0);
    if (invalidKeys.length > 0) {
      throw new Meteor.Error(400, 'Invalid TDF identifier');
    }
    const normalizedKeys = normalizeTdfKeys(keys);
    if (normalizedKeys.length === 0) {
      throw new Meteor.Error(400, 'No TDFs specified');
    }

    const tdfs = await getTdfsByIds(normalizedKeys);
    const tdfByKey = new Map();
    for (const tdf of tdfs) {
      if (tdf?._id) {
        tdfByKey.set(tdf._id, tdf);
      }
    }

    for (const key of normalizedKeys) {
      const tdf = tdfByKey.get(key);
      if (!tdf) {
        throw new Meteor.Error(404, 'TDF not found');
      }
      if (!deps.isTdfOwner(userId, tdf)) {
        throw new Meteor.Error(403, 'Not authorized to access one or more owned TDFs');
      }
    }
  }

  return {
    getTdfById,
    getTdfsByIds,
    userCanAccessContentUploadTdf,
    userCanManageTdf,
    assertUserOwnsTdfs,
  };
}
