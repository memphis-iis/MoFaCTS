import { publishContentUploadMetadata } from './lib/contentUploadMetadataPublication';
import { createSimulationTelemetryRegistration } from './methods/simulationTelemetryMethods';
import { ensureSimulationTelemetryIndexes, removeSimulationResearchUserRecords } from './lib/simulationTelemetry';
import { createSparcVideoCatalogMethods } from './methods/sparcVideoCatalogMethods';
import { createSparcLibraryCurationMethods } from './methods/sparcLibraryCurationMethods';
import { SPARC_PROMPT_IMAGE_PURPOSE } from '../common/lib/sparcPromptImage';
import { createSparcLibraryCuration, isSparcAdministrativeRemoval, readSparcAdministrativeRemovals } from './lib/sparcLibraryCurationStorage';
import { ensureSparcVideoCatalogIndexes, sparcVideoReuseStatus } from './lib/sparcVideoCatalog';
import { SparcCandidateUnusableError } from './lib/sparcMoveLibraryService';
import { createSparcMoveLibraryMethods } from './methods/sparcMoveLibraryMethods';
import { createSparcInstructionalBrowseMethods } from './methods/sparcInstructionalBrowseMethods';
import { createInstructionalBrowseStore } from './lib/sparcInstructionalBrowseStorage';
import { createSparcMoveStore, ensureSparcMoveLibraryIndexes, removeSparcMoveUserRecords } from './lib/sparcMoveLibraryStorage';
import { createProlificMethodRegistration } from './methods/prolificMethods';
import { createProlificTestExperiment } from './lib/prolificTestExperiment';
import { createProlificParticipationService } from './lib/prolificParticipation';
import { createProlificManagementService } from './lib/prolificManagement';
import { saveProlificStudyBinding } from './lib/prolificStudyBinding';
import { ensureProlificIndexes, ProlificParticipations, ProlificStudies } from './lib/prolificCollections';
import {Roles} from 'meteor/alanning:roles';
// import * as ElaboratedFeedback from './lib/CachedElaboratedFeedback';
// import * as DefinitionalFeedback from '../server/lib/DefinitionalFeedback.js';
// import * as ClozeAPI from '../server/lib/ClozeAPI.js';
import {getNewItemFormat} from './conversions/convert';
import { legacyTrim } from '../common/underscoreCompat';
import _ from 'underscore';
const underscoreAny = _ as {
  trim?: (str: unknown) => string;
  intval?: (val: unknown) => number;
  display?: (val: unknown) => string;
};

// The npm 'underscore' package (used in Meteor 3 / rspack builds) does not include trim/intval/display helpers.
if (typeof underscoreAny.trim !== 'function') {
  underscoreAny.trim = function(str: unknown) {
    return str == null ? '' : String(str).trim();
  };
}
if (typeof underscoreAny.intval !== 'function') {
  underscoreAny.intval = function(val: unknown) {
    return parseInt(String(val), 10) || 0;
  };
}
if (typeof underscoreAny.display !== 'function') {
  underscoreAny.display = function(val: unknown) {
    return val == null ? '' : String(val);
  };
}
import { BackupJobs, TdfMutationJobs } from '../common/Collections';
import { runServerStartup } from './startup/serverStartup';
import { formatMongoConnectionValidation, validateMongoConnection } from './lib/mongoConnectionValidation';
import { createStorageBoundary, getLocalStoragePaths } from './lib/storageBoundary';
import { createRedisBoundary } from './lib/redisBoundary';
import { registerServerRuntime } from './runtime/serverRuntime';
import { getResponseKCAnswerKey } from '../common/lib/responseKCAnswerKey';
import { createServerUtilityHelpers } from './lib/serverUtilities';
import { createTdfRuntimeLifecycleHelpers } from './lib/tdfRuntimeLifecycle';
import { createPackageDeletionService } from './lib/packageDeletion';
import { createAssignmentTransaction } from './lib/lessonReferences';
import { MongoInternals } from 'meteor/mongo';
import { createStimulusLookupHelpers, prepareStimuliSetForRuntime } from './lib/stimulusLookup';
import { DEFAULT_AUDIO_SETTINGS } from '../common/personalAudioSettings';
import { accountDiagnosticsPolicy } from './lib/participantSession';
import { PUBLIC_READ_RATE_LIMIT, PUBLIC_ACCOUNT_RATE_LIMITS } from './runtime/ddpRateLimits';
import { requireAccountProgressSession, requireParticipantProgressLesson } from './lib/participantProgressScope';
import { assetDeletionPolicy, packageDeletionPolicy } from './methods/contentAssetMaintenanceMethods';
import { AUDIO_PROVIDER_VERIFICATIONS, GENERATED_PACKAGE_VERIFICATION, LESSON_EDIT_VERIFICATIONS, PACKAGE_DOWNLOAD_VERIFICATION, LESSON_COPY_VERIFICATION, PACKAGE_UPLOAD_VERIFICATIONS, PACKAGE_DELETION_VERIFICATION, CONTENT_MAINTENANCE_VERIFICATIONS, PUBLIC_READ_VERIFICATIONS, LEARNER_PROGRESS_VERIFICATIONS, PUBLIC_ACCOUNT_VERIFICATIONS, RUNTIME_LESSON_VERIFICATIONS, SPARC_LESSON_VERIFICATIONS, ACCOUNT_SELF_VERIFICATIONS, ACCOUNT_DIAGNOSTIC_VERIFICATIONS, PROFILE_OPERATION_VERIFICATIONS, ADMIN_OPERATION_VERIFICATIONS, ADMIN_ROLE_CHANGE_VERIFICATION, UPLOAD_READ_VERIFICATIONS, MANUAL_DRAFT_VERIFICATIONS, STIMULUS_FILE_VERIFICATION, SSO_PROFILE_VERIFICATION, AUDIO_SAVE_VERIFICATION, PREFERENCE_VERIFICATIONS, STUDY_WAIT_VERIFICATION, ACCESSOR_READ_VERIFICATIONS, LESSON_ACCESS_VERIFICATIONS, LESSON_SHARING_VERIFICATION, RECIPIENT_LOOKUP_VERIFICATION } from '../common/securityAudit/verificationCatalog';
import { createAccessMethods, accessorReadPolicy, lessonSharingPolicy, ownLessonListPolicy } from './methods/accessMethods';
import { configuredStudyWait, readStudyProgress } from './lib/studyWaitingPeriod';
import { participantConnectionRoot, privateParticipantActivity } from './lib/participantSession';
import { transferOwnerPolicy } from './lib/tdfOwnershipTransfer';
import { transferTdfOwnership } from './lib/tdfOwnershipTransferMongo';
import { createAdminMethods } from './methods/adminMethods';
import { createSparcMockRegistration } from './methods/sparcMockMethods';
import { loadSparcHistorySources } from './lib/sparcHistorySourcesMongo';
import { createAnalyticsMethodRegistration } from './methods/analyticsMethods';
import { insertSparcHistoryBatch } from './lib/sparcHistoryBatchStorage';
import { Random } from 'meteor/random';
import { HistoryCommitState, historyCommitStorage } from './lib/historyCommitMongo';
import { refreshDashboardHistory } from './lib/dashboardHistoryMongo';
import { archiveDashboardHistory } from './lib/dashboardHistoryArchive';
import { writeConditionState } from './lib/conditionAllocationMongo';
import { createAuthMethods, accountSelfPolicy, ssoProfilePolicy } from './methods/authMethods';
import { createContentMethods, manualDraftPolicy, uploadReadPolicy, packageDownloadPolicy, lessonVisibilityPolicy } from './methods/contentMethods';
import { createCourseService } from './methods/courseMethods';
import type { CourseAssignmentHistoryContext } from '../common/courseAssignments.contracts';
import { createDashboardCacheMethods } from './methods/dashboardCacheMethods';
import { createLearnerAnalyticsMethods } from './methods/learnerAnalyticsMethods';
import { createDeploymentReadinessRegistration } from './methods/deploymentReadinessMethods';
import { createBackupMethodRegistration, createBackupRegistry } from './methods/backupMethods';
import { createSecurityAuditRuntimeV2 } from './securityAudit/securityAuditRuntimeV2';
import { SecurityAuditReportsV2 } from './securityAudit/securityAuditCollectionsV2';
import { AUDIT_CATALOG_V3 } from '../common/securityAudit/catalogRegistry';
import { registerSecurityAuditHttp } from './http/securityAudits';
import { reconcileInterruptedBackupJobs } from './lib/backup/backupService';
import { createExperimentMethodRegistration, issueExperimentLoginToken } from './methods/experimentMethods';
import { createExperimentTargetFamilyResolver } from './lib/experimentTargetFamilyResolver';
import { generatedPackagePolicy } from './methods/packageGeneratedContentMethods';
import { createPackageService, packageUploadPolicy, packageUploadPlanPolicy, lessonCopyPolicy } from './methods/packageMethods';
import {
  createOpenRouterCatalogMethods, modelCatalogPolicy,
  createOpenRouterModelCatalogService,
} from './methods/openRouterCatalogMethods';
import { createOpenRouterRegistration } from './methods/openRouterMethods';
import { createSparcPromptImageMethods } from './methods/sparcPromptImageMethods';
import { createSparcFigureLibraryStore, ensureSparcFigureLibraryIndexes,
  removeSparcFigureUserDecisions, withSparcFigureLibraryLock } from './lib/sparcFigureLibraryStorage';
import { startSparcFigureBrowseIndexer } from './lib/sparcFigureBrowseService';
import { createSparcFigureBrowseStore, ensureSparcFigureBrowseIndexes, recordBrowseChanges, withInstructionalTransaction } from './lib/sparcFigureBrowseStorage';
import { consolidateSparcInstructionalLibrary, SparcInstructionalLibrary } from './lib/sparcInstructionalLibraryStorage';
import { createSparcFigureClusterLabeler } from './lib/sparcFigureClusterLabels';
import { createProfileMethods, profileEditPolicy, personalProviderPolicy } from './methods/profileMethods';
import { createSpeechMethods, audioProviderPolicy } from './methods/speechMethods';
import { createSystemMethods, preferencePolicy, audioSavePolicy } from './methods/systemMethods';
import { createRecoverableWarningRegistration } from './methods/recoverableWarningMethods';
import { createTdfIdentityMigrationRegistration } from './methods/tdfIdentityMigrationMethods';
import {
  createThemeMethods,
  createUpdateActiveThemeDocument,
} from './methods/themeMethods';
import { createDeploymentBrandProfileRegistration } from './methods/deploymentBrandProfileMethods';
import { getOrBuildCurrentPackageAsset } from './lib/packageExport';
import { getClassPerformanceByTdfWorkflow } from './lib/classPerformance';
import { createAuthSupport } from './lib/authSupport';
import { createMediaReferenceHelpers } from './lib/mediaReferences';
import { getMemphisSamlClientConfig } from './lib/memphisSaml';
import { createTdfLookupHelpers } from './lib/tdfLookup';
import { cloneJsonLike, removeRuntimeTdfSecrets } from './lib/runtimeTdf';
import { registerSparcRetrievalPublication } from './lib/sparcRetrievalPublication';
import { registerNamedPublication } from './securitySurfaces/registerNamedPublication.ts';
import { DEFAULT_PUBLICATION_VERIFICATIONS, NAMED_PUBLICATION_VERIFICATIONS } from '../common/securityAudit/verificationCatalog.ts';
import { registerDefaultPublication } from './securitySurfaces/registerDefaultPublication.ts';
import { bindAssetUploadSurfaceOwner } from './securitySurfaces/bindAssetUploadSurfaces.ts';
import { createSecurityAuditInventoryRegistration } from './securitySurfaces/securityAuditSurfaceInventoryMethod';
import { completeStartupSurfaceRegistration } from './securitySurfaces/startupSurfaceInventory';
import { registerMeteorMethods } from './securitySurfaces/registerMeteorMethods.ts';
import { createSparcDemoAccess } from './lib/sparcDemoAccess';
import { createSparcLessonAuthorizer, requireSparcLessonAccess } from './lib/sparcLessonAccess';
import {
} from './lib/mappingPolicyClassifier';
import {
  canAccessContentUploadTdf,
  canViewDashboardTdf,
  hasSharedTdfAccess,
  isTdfOwner,
} from './lib/contentAccessPolicy';
import {
  ADMIN_API_KEY_SETTINGS_KEY,
  createAudioKeyResolver,
  type ApiKeyResolutionDeps,
} from './lib/apiKeyResolution';
import {
  requireAuthenticatedUser,
  getUserRoleFlags,
  type MethodAuthorizationDeps,
} from './lib/methodAuthorization';
import { encryptData, decryptData } from './lib/encryption';
import {
  SERVER_VERBOSITY_SETTING,
  type LoggingVerbosityLevel,
  parseLoggingVerbosityLevel,
  shouldEmitLogMessage,
} from '../common/loggingSettings';
import { createServerVerbosityObserverCallbacks } from './lib/serverVerbosityObserver';
import { ensurePublicDemoCleanupIndex, purgeExpiredPublicDemoUsers } from './lib/publicDemoCleanup';

const MeteorAny = Meteor as any;

const AssetsAny = Assets as unknown as { getTextAsync: (path: string) => Promise<string> };




export { getTdfById, getStimuliSetById, serverConsole, decryptData };

/* jshint sub:true*/

// The jshint inline option above suppresses a warning about using sqaure
// brackets instead of dot notation - that's because we prefer square brackets
// for creating some MongoDB queries
let serverVerbosityLevel: LoggingVerbosityLevel = SERVER_VERBOSITY_SETTING.defaultValue;
let serverVerbosityObserverHandle: { stop(): void } | undefined;
let prolificReminderInterval: ReturnType<typeof setInterval> | undefined;
let publicDemoCleanupInterval: ReturnType<typeof setInterval> | undefined;

function setServerVerbosityLevel(value: unknown): void {
  serverVerbosityLevel = parseLoggingVerbosityLevel(value);
}

type UnknownRecord = Record<string, unknown>;
type MethodContext = {
  userId?: string | null;
  unblock?: () => void;
  connection?: { id?: string; clientAddress?: string | null } | null;
};
const AuthThrottleStateAny = (globalThis as any).AuthThrottleState as {
  findOneAsync(selector: UnknownRecord): Promise<UnknownRecord | null>;
  upsertAsync(selector: UnknownRecord, modifier: UnknownRecord): Promise<unknown>;
  updateAsync(selector: UnknownRecord, modifier: UnknownRecord): Promise<unknown>;
  removeAsync(selector: UnknownRecord): Promise<unknown>;
  rawCollection(): { createIndex(keys: UnknownRecord, options?: UnknownRecord): Promise<unknown> };
};

function getApiKeyResolutionDeps(): ApiKeyResolutionDeps {
  return {
    getUserById: async (userId: string) => await MeteorAny.users.findOneAsync({ _id: userId }),
    getTdfById: async (tdfId: string) => await Tdfs.findOneAsync({ _id: tdfId }),
    getAdminApiKeySettings: async () => await DynamicSettings.findOneAsync({ key: ADMIN_API_KEY_SETTINGS_KEY }),
    hasHistoryWithTdf: async (userId: string, tdfId: string) =>
      await Histories.findOneAsync({ userId, TDFId: tdfId }),
    userIsInRoleAsync: async (userId: string, roles: string[]) =>
      await Roles.userIsInRoleAsync(userId, roles),
    decryptData,
  };
}

const getAudioApiKeyResolutionDeps = createAudioKeyResolver(
  getApiKeyResolutionDeps(),
  (userId, tdfId, courseAssignment) => getTdfById.call({ userId }, tdfId, { courseAssignment }),
);

function getSparcApiKeyResolutionDeps(): ApiKeyResolutionDeps {
  return { ...getApiKeyResolutionDeps(), authorizeTdfExecution: async (userId, tdfId) => {
    await requireSparcLessonAccess(getMethodAuthorizationDeps(), userId, tdfId);
  } };
}

function getApiKeyResolutionErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function getMethodAuthorizationDeps(): MethodAuthorizationDeps {
  return {
    requireSparcLessonAccess: createSparcLessonAuthorizer({
      async readAssignmentContext(userId, tdfId) {
        const state = await GlobalExperimentStates.findOneAsync({ userId, $or: [
          { TDFId: tdfId }, { 'experimentState.currentTdfId': tdfId }, { 'experimentState.conditionTdfId': tdfId },
        ] }, { fields: { 'experimentState.courseAssignmentLaunchContext': 1 }, sort: { 'experimentState.lastActionTimeStamp': -1 } });
        return state?.experimentState?.courseAssignmentLaunchContext ?? null;
      },
      readAuthorizedLesson: (userId, tdfId, courseAssignment) => getTdfById.call({ userId }, tdfId, { courseAssignment }),
      assertDemoExpiry: assertSparcDemoExpiry,
    }),
    userIsInRoleAsync: async (userId: string, roles: string[]) =>
      await Roles.userIsInRoleAsync(userId, roles),
  };
}

function isPlainRecord(value: unknown): value is UnknownRecord {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

const authSupport = createAuthSupport({
  usersCollection: MeteorAny.users,
  AuditLog,
  AuthThrottleState: AuthThrottleStateAny,
  serverConsole,
  getMethodAuthorizationDeps,
});
const securityAuditRuntime = createSecurityAuditRuntimeV2({
  catalog: AUDIT_CATALOG_V3,
  createReports: () => SecurityAuditReportsV2,
  requireAdminUser: authSupport.requireAdminUser,
  targetOrigin: () => new URL(String(process.env.ROOT_URL || '')).origin,
  ingestSecret: () => String(process.env.MOFACTS_SECURITY_AUDIT_INGEST_SECRET || ''),
  now: () => new Date(),
});
registerSecurityAuditHttp(securityAuditRuntime);
const securityAuditInventory = createSecurityAuditInventoryRegistration(authSupport.requireAdminUser);
const {
  minPasswordLength,
  experimentUsernameRegex,
  normalizeAccountUsername,
  normalizeCanonicalEmail,
  isEmailVerificationRequired,
  isArgon2Enabled,
  getPasswordHashRuntimeInfo,
  buildAccountAuthState,
  buildSessionAuthState,
  syncUserAuthState,
  normalizeAuthIdentifier,
  getAuthClientIp,
  assertAuthThrottle,
  recordAuthThrottle,
  clearAuthThrottle,
  assertSoftLock,
  recordSoftLockFailure,
  applyMethodRateLimit,
  extractLoginAttemptIdentifier,
  exactCaseInsensitiveRegex,
  findNormalAccountUserByCanonicalEmail,
  isNormalAccountUser,
  isUserEmailVerified,
  getUserDisplayIdentifier,
  syncUsernameCaches,
  enforceCanonicalEmailIdentity,
  sendVerificationEmailForUser,
  escapeRegexLiteral,
  assertStrongPassword,
  isValidEmailAddress,
  createUserWithRetry,
  withSignUpLock,
  writeAuditLog,
  requireAdminUser,
  assertRequiredMeteorSettings,
  requireAllowPublicSignupSetting,
} = authSupport;

assertRequiredMeteorSettings();
const storageBoundary = createStorageBoundary(Meteor.settings);
const sparcLibraryCuration = createSparcLibraryCuration(async id => {
  const asset = await DynamicAssets.collection.findOneAsync({ _id: id });
  if (!asset) return;
  if (asset.meta?.uploadPurpose !== SPARC_PROMPT_IMAGE_PURPOSE || asset.meta?.public !== false) throw new Error('Administrative removal requires a private SPARC teaching asset');
  if (asset.meta.storageBackend === 's3') {
    if (storageBoundary.backend !== 's3' || typeof asset.meta.storageKey !== 'string') throw new Error('SPARC asset storage owner mismatch');
    await storageBoundary.deleteObject(asset.meta.storageKey);
  }
  await DynamicAssets.removeAsync({ _id: id });
});
const redisBoundary = createRedisBoundary(Meteor.settings);

// SECURITY FIX: Removed insecure TLS configuration
// Setting NODE_TLS_REJECT_UNAUTHORIZED = 0 disables certificate verification
// for ALL outbound HTTPS connections, making the app vulnerable to MITM attacks.
// This app should never disable TLS verification globally.



let nextStimuliSetId = 1;
let nextEventId = 1;

process.env.MAIL_URL = Meteor.settings.MAIL_URL;
const adminUsers = Meteor.settings.initRoles?.admins || [];
const ownerEmail = Meteor.settings.owner;
const emailFrom = Meteor.settings.emailFrom;
const emailReplyTo = Meteor.settings.emailReplyTo;
const isProd = Meteor.settings.prod || false;
serverConsole('isProd: ' + isProd);

const thisServerUrl = Meteor.settings.ROOT_URL;
serverConsole('thisServerUrl: ' + thisServerUrl);

// const clozeGeneration = require('./lib/Process.js');

const serverUtilities = createServerUtilityHelpers({
  ErrorReports,
  findUsersByIds: (userIds) => MeteorAny.users.find(
    { _id: { $in: userIds } },
    { fields: { _id: 1, username: 1, emails: 1, 'profile.experiment': 1, 'profile.createdBy': 1 } }
  ).fetchAsync(),
  adminUsers,
  ownerEmail,
  emailFrom,
  emailReplyTo,
  thisServerUrl,
  isProd,
  serverConsole,
});
const {
  getDiskUsageInfo,
  buildDiskUsageStatus,
  sendEmail,
  sendErrorReportSummaries,
  sendEmailAsync,
} = serverUtilities;

const stimulusLookupHelpers = createStimulusLookupHelpers({ Tdfs });
const {
  getStimuliSetById,
  getStimuliSetIdByFilename,
} = stimulusLookupHelpers;

const updateActiveThemeDocument = createUpdateActiveThemeDocument({
  serverConsole,
  DynamicSettings,
  usersCollection: MeteorAny.users,
});

const lessonCollections = {
  startSession: () => MongoInternals.defaultRemoteCollectionDriver().mongo.client.startSession(),
  lessons: Tdfs.rawCollection(),
  assignments: Assignments.rawCollection(),
  jobs: TdfMutationJobs.rawCollection(),
};
const { methods: publicCourseMethods, methodBindings: courseReadBindings, resolveAssignedRootTdfIdsForUser,
  invalidateCourseSnapshotsForCourse, invalidateCourseSnapshotsForAssignment } = createCourseService({
  withAssignmentTransaction: createAssignmentTransaction({
    ...lessonCollections, newId: () => Random.id(),
    changed: () => new Meteor.Error(409, 'An assigned lesson changed. Reload before editing.'),
  }),
  Roles,
  DynamicAssets,
  serverConsole,
  Courses,
  Sections,
  SectionUserMap,
  Assignments,
  Tdfs,
  UserDashboardCache,
  ensureDashboardCacheCurrent: (context) => dashboardCacheMethods.ensureDashboardCacheCurrent.call(context),
  CourseLearnerSnapshotCache,
  Histories,
  itemSourceSentences,
  usersCollection: MeteorAny.users,
  sendEmail: sendEmailAsync,
  emailFrom,
  thisServerUrl,
  getMethodAuthorizationDeps,
  getUserDisplayIdentifier,
  normalizeCanonicalId,
  removeRuntimeTdfSecrets,
});

const tdfRuntimeLifecycle = createTdfRuntimeLifecycleHelpers({
  archiveHistory: tdfId => archiveDashboardHistory(tdfId, {
    histories: Histories.rawCollection() as any,
    mutate: historyCommitStorage.mutate,
    reportProgress: progress => serverConsole('[Dashboard history archive]', progress),
  }),
  GlobalExperimentStates,
  invalidateCourseSnapshotsForCourse,
  invalidateCourseSnapshotsForAssignment,
});

const tdfLookupHelpers = createTdfLookupHelpers({
  serverConsole,
  Tdfs,
  usersCollection: MeteorAny.users,
  GlobalExperimentStates,
  Assignments,
  Courses,
  Sections,
  SectionUserMap,
  normalizeCanonicalId,
  getMethodAuthorizationDeps,
  canViewDashboardTdf,
  canAccessContentUploadTdf,
  isTdfOwner,
  hasSharedTdfAccess,
});
const {
  getTdfById,
  userCanManageTdf,
} = tdfLookupHelpers;

registerSparcRetrievalPublication(getMethodAuthorizationDeps);

const mediaReferenceHelpers = createMediaReferenceHelpers({
  DynamicAssets,
  serverConsole,
});
const {
  normalizeUploadedMediaLookupKey,
  extractSrcFromHtml,
  getMimeTypeForAssetName,
  getStimuliSetIdCandidates,
  parseLocalMediaReference,
  toCanonicalDynamicAssetPath,
  findDynamicAssetScoped,
  findDynamicAssetsScopedBatch,
  processAudioFilesForTDF,
  canonicalizeStimDisplayMediaRefs,
  canonicalizeFlatStimuliMediaRefs,
} = mediaReferenceHelpers;

const packageDeletion = createPackageDeletionService({
  ...tdfRuntimeLifecycle,
  ...lessonCollections,
  assets: DynamicAssets.collection.rawCollection(),
  removeAsset: selector => DynamicAssets.removeAsync(selector, { requireUnlink: true }),
  storage: storageBoundary,
  serverConsole,
  scheduleRetry: (retry, delay) => Meteor.setTimeout(retry, delay),
});

const packageService = createPackageService({
  storageRoot: getLocalStoragePaths(Meteor.settings, process.env).dynamicAssetsPath,
  Tdfs,
  TdfMutationJobs,
  usersCollection: MeteorAny.users,
  DynamicAssets,
  ManualContentDrafts,
  storageBoundary,
  UserUploadQuota,
  AuditLog,
  ownerEmail,
  serverConsole,
  sendEmail,
  getCurrentUser: () => MeteorAny.userAsync(),
  userIsInRoleAsync: (userId, roles) => Roles.userIsInRoleAsync(userId, roles),
  normalizeCanonicalId,
  getResponseKCAnswerKey,
  getStimuliSetIdByFilename,
  userCanManageTdf,
  allocateNextStimuliSetId: () => {
    const stimuliSetId = nextStimuliSetId;
    nextStimuliSetId += 1;
    return stimuliSetId;
  },
  getNewItemFormat,
  legacyTrim,
  encryptData,
  getApiKeyResolutionDeps,
  getMimeTypeForAssetName,
  parseLocalMediaReference,
  findDynamicAssetScoped,
  toCanonicalDynamicAssetPath,
  normalizeUploadedMediaLookupKey,
  processAudioFilesForTDF,
  canonicalizeStimDisplayMediaRefs,
  canonicalizeFlatStimuliMediaRefs,
});
const { getResponseKCMapForTdf, upsertStimFile, importPrivateRepoTdfBatch, normalizeOptionalString } = packageService;
const {
  processPackageUpload,
  confirmPackageUpload,
  cancelPackageUpload,
  saveAiGeneratedPackageContent,
  saveTdfStimuli,
  saveTdfContent,
  copyTdf,
} = packageService.methods;

const dashboardCacheMethods = createDashboardCacheMethods({
  getAccessibleTdf: (userId, tdfId, options) => getTdfById.call({ userId }, tdfId, options),
  Meteor,
  Roles,
  refreshDashboardHistory: (userId, options) => refreshDashboardHistory(userId, options,
    (mode, rows) => serverConsole(`[Dashboard] ${mode}: processed ${rows} history rows`)),
  removeLessonHistory: async (userId, tdfIds) => {
    const { result } = await historyCommitStorage.mutate(userId, async session =>
      await Histories.rawCollection().deleteMany({ userId, TDFId: { $in: tdfIds } }, { session }));
    return result.deletedCount;
  },
  GlobalExperimentStates,
  Tdfs,
  Courses,
  Assignments,
  Sections,
  SectionUserMap,
  UserDashboardCache,
  usersCollection: MeteorAny.users,
  DynamicSettings,
  decryptData,
  serverConsole,
  canViewDashboardTdf,
  redisBoundary
});
const publicDashboardCacheMethods = dashboardCacheMethods;

const learnerAnalyticsMethods = createLearnerAnalyticsMethods({
  Meteor,
  Tdfs,
  Histories,
  readHistorySource: historyCommitStorage.readSource,
  StimulusCrowdStats,
  getPracticeDashboardSnapshot: async (context) => (
    await dashboardCacheMethods.getPracticeDashboardSnapshot.call(context)
  ),
  getStimuliSetById,
  getResponseKCMapForTdf,
  now: () => Date.now(),
});

const analyticsRegistration = createAnalyticsMethodRegistration({
  writeConditionState,
  serverConsole,
  Histories,
  commitHistory: async (userId, record, expectedSequence) => {
    const rows = await historyCommitStorage.insert(userId, [{ ...record,
      _id: typeof record._id === 'string' ? record._id : Random.id(), userId }], expectedSequence);
    return rows.length > 0;
  },
  insertSparcHistoryBatch: (records, expectedSequence) => insertSparcHistoryBatch(historyCommitStorage, records, expectedSequence),
  StimulusCrowdStats,
  GlobalExperimentStates,
  Tdfs,
  Assignments,
  Courses,
  Sections,
  SectionUserMap,
  usersCollection: MeteorAny.users,
  getMethodAuthorizationDeps,
  normalizeCanonicalId,
  normalizeOptionalString,
  canViewDashboardTdf,
  resolveAssignedRootTdfIdsForUser,
  allocateNextEventId: () => {
    const eventId = nextEventId;
    nextEventId += 1;
    return eventId;
  },
  syncUsernameCaches,
  getClassPerformanceByTdfWorkflow,

});

const speechMethods = createSpeechMethods({
  serverConsole,
  getApiKeyResolutionDeps: getAudioApiKeyResolutionDeps,
  getApiKeyResolutionErrorMessage,
});

const openRouterModelCatalogService = createOpenRouterModelCatalogService({
  serverConsole,
});

export const resolveExperimentTargetFamily = createExperimentTargetFamilyResolver({ Tdfs });

const prolificParticipation = createProlificParticipationService({
  resolveExperimentTargetFamily, Tdfs, states: GlobalExperimentStates, users: MeteorAny.users, createUser: createUserWithRetry,
  issueToken: issueExperimentLoginToken, withLock: withSignUpLock, encrypt: encryptData, decrypt: decryptData, baseUrl: () => Meteor.absoluteUrl(),
});
const prolificTestExperiment = createProlificTestExperiment({ Tdfs, Histories, states: GlobalExperimentStates,
  assignments: Assignments, studies: ProlificStudies, participants: ProlificParticipations,
  saveStudyBinding: saveProlificStudyBinding,
  saveContent: (ownerId, root, content) => saveTdfContent.call({ userId: ownerId }, root._id, content, {}, [],
    { expectedRevision: root.tdfRevision ?? 0, confirmed: true }),
});
const prolificManagement = createProlificManagementService({ resolveExperimentTargetFamily, progress: prolificParticipation.progress, Tdfs, encrypt: encryptData, decrypt: decryptData, audit: writeAuditLog,
  saveStudyBinding: saveProlificStudyBinding,
  testExperiment: { ...prolificTestExperiment, baseUrl: () => Meteor.absoluteUrl() },
});

const experimentRegistration = createExperimentMethodRegistration({
  validateProlificBinding: async (userId, studyId, rootTdfId) => {
    const participant = await ProlificParticipations.findOneAsync({ userId, studyId, rootTdfId }, { fields: { ownerId: 1 } });
    return Boolean(participant && await ProlificStudies.findOneAsync({ studyId, rootTdfId, ownerId: participant.ownerId }, { fields: { _id: 1 } }));
  },
  isProlificAccount: async userId => Boolean(await ProlificParticipations.findOneAsync({ userId }, { fields: { _id: 1 } })),
  serverConsole,
  Tdfs,
  GlobalExperimentStates,
  usersCollection: MeteorAny.users,
  experimentUsernameRegex,
  normalizeAccountUsername,
  escapeRegexLiteral,
  withSignUpLock,
  createUserWithRetry,
  writeAuditLog,
  resolveExperimentTargetFamily,
});
const {
  getTdfByExperimentTarget: getTdfByExperimentTargetRaw,
  ...publicExperimentMethods
} = experimentRegistration.methods;

// Published to all clients (even without subscription calls)
registerDefaultPublication(Meteor, 'publication:default:account-self', DEFAULT_PUBLICATION_VERIFICATIONS.account, function publishCurrentAccount() {
  // Only valid way to get the user ID for publications
  const userId = this.userId;

  // The default data published to every connected client: selected fields
  // from the current user's account document.
  const defaultData = [
    MeteorAny.users.find({_id: userId}, {
      fields: {
        username: 1,
        profile: 1,
        loginParams: 1,
        lockouts: 1,
        authState: 1,
        emails: 1,
        email_canonical: 1,
        email_original: 1,
        verificationEmailLastSentAt: 1
      }
    }),
  ];

  return defaultData;
});

function serverConsole(...args: unknown[]) {
  const pendingArgs = [...args];
  let messageLevel: LoggingVerbosityLevel = 1;
  const requestedLevel = pendingArgs[0];
  if (requestedLevel === 0 || requestedLevel === 1 || requestedLevel === 2) {
    messageLevel = requestedLevel;
    pendingArgs.shift();
  }
  if (!shouldEmitLogMessage(serverVerbosityLevel, messageLevel)) return;
  const disp: unknown[] = [(new Date()).toString()];
  for (let i = 0; i < pendingArgs.length; ++i) {
    disp.push(pendingArgs[i]);
  }
  console.log(...disp);
}

function normalizeCanonicalId(value: unknown): string | null {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return null;
}

const brandProfileRegistration = createDeploymentBrandProfileRegistration({ requireAdminUser });
const warningRegistration = createRecoverableWarningRegistration({ auditLog: AuditLog, requireAdminUser });
const prolificRegistration = createProlificMethodRegistration({
  participation: prolificParticipation, management: prolificManagement,
  authorization: getMethodAuthorizationDeps, rateLimit: applyMethodRateLimit,
});
const waitingPeriodPolicy = Object.freeze({
  kind: 'study-wait', operation: 'start-or-resume',
  async authorize(context: Parameters<typeof participantConnectionRoot>[0], userId: string, tdfId: string, unit: number) {
    const rootId = participantConnectionRoot(context);
    const current = await prolificParticipation.enrolledStudyProgress(userId, rootId);
    if (current) return configuredStudyWait(current, tdfId, unit);
    if (!rootId) {
      if (await privateParticipantActivity(context)) throw new Meteor.Error(403, 'A study session is required');
      return null;
    }
    const root = await Tdfs.findOneAsync({ _id: rootId });
    if (!root) throw new Meteor.Error(403, 'Current study is unavailable');
    return configuredStudyWait(await readStudyProgress({ Tdfs, states: GlobalExperimentStates }, userId, root), tdfId, unit);
  },
} as const);

const stimulusFilePolicy = Object.freeze({ kind: 'lesson-file', operation: 'owner-or-accessor', authorize: canAccessContentUploadTdf } as const);

export const methods: any = {
  ...prolificRegistration.methods,
  ...warningRegistration.methods,
  ...createSystemMethods({
    studyWaitMinutes: waitingPeriodPolicy.authorize,
    async savePersonalAudio(userId, patch) {
      const result = await MeteorAny.users.rawCollection().updateOne({ _id: userId }, [{
        $set: { audioSettings: { $mergeObjects: [
          { $ifNull: ['$audioSettings', { ...DEFAULT_AUDIO_SETTINGS, audioPromptMode: { $ifNull: ['$audioPromptMode', DEFAULT_AUDIO_SETTINGS.audioPromptMode] },
            audioInputMode: { $ifNull: ['$audioInputMode', DEFAULT_AUDIO_SETTINGS.audioInputMode] } }] },
          { $literal: patch },
        ] } },
      }]);
      if (result.matchedCount !== 1) throw new Meteor.Error('account-unavailable', 'Audio settings account unavailable');
    },
    serverConsole,
    usersCollection: MeteorAny.users,
    ErrorReports,
    DynamicSettings,
    requireAdminUser,
    buildDiskUsageStatus,
    getCurrentUser: () => MeteorAny.userAsync(),
    setVerbosityLevel: setServerVerbosityLevel,
  }),

  ...publicExperimentMethods,

  ...createAccessMethods({
    transferTdfOwnership,
    serverConsole,
    Tdfs,
    usersCollection: MeteorAny.users,
    getMethodAuthorizationDeps,
    getUserDisplayIdentifier,
    exactCaseInsensitiveRegex,
    isValidEmailAddress,
    normalizeCanonicalId,
  }),

  ...createAdminMethods({
    isValidEmailAddress,
    removeSparcFigureUserDecisions: async userId => { await removeSparcFigureUserDecisions(userId); await removeSparcMoveUserRecords(userId); },
    removeSimulationResearchUserRecords,
    serverConsole,
    usersCollection: MeteorAny.users,
    Tdfs,
    DynamicAssets,
    Courses,
    DynamicSettings,
    Histories,
    GlobalExperimentStates,
    SectionUserMap,
    UserTimesLog,
    UserMetrics,
    PasswordResetTokens,
    UserDashboardCache,
    HistoryCommitState,
    UserUploadQuota,
    requireAdminUser,
    normalizeCanonicalEmail,
    assertStrongPassword,
    withSignUpLock,
    findNormalAccountUserByCanonicalEmail,
    createUserWithRetry,
    enforceCanonicalEmailIdentity,
    writeAuditLog,
    syncUserAuthState,
    isEmailVerificationRequired,
    sendVerificationEmailForUser,
    getUserDisplayIdentifier,
    syncUsernameCaches,
    encryptData,
    decryptData,
    openRouterModelCatalogService,
  }),
  ...createAuthMethods({
    serverConsole,
    ownerEmail,
    emailFrom,
    usersCollection: MeteorAny.users,
    PasswordResetTokens,
    getMethodAuthorizationDeps,
    getUserRoleFlags,
    requireAllowPublicSignupSetting,
    getMemphisSamlClientConfig,
    minPasswordLength,
    normalizeCanonicalEmail,
    findNormalAccountUserByCanonicalEmail,
    applyMethodRateLimit,
    getAuthClientIp,
    sendEmail,
    writeAuditLog,
    assertStrongPassword,
    enforceCanonicalEmailIdentity,
    syncUserAuthState,
    createUserWithRetry,
    withSignUpLock,
    isEmailVerificationRequired,
    sendVerificationEmailForUser,
    normalizeAuthIdentifier,
    getUserDisplayIdentifier,
    isNormalAccountUser,
    isUserEmailVerified,
    buildSessionAuthState,
    syncUsernameCaches,
    encryptData,
    getApiKeyResolutionDeps: getAudioApiKeyResolutionDeps,
  }),

  ...createContentMethods({
    ManualContentDrafts,
    Tdfs,
    DynamicAssets,
    usersCollection: MeteorAny.users,
    UserUploadQuota,
    AuditLog,
    serverConsole,
    isPlainRecord,
    cloneJsonLike,
    normalizeCanonicalId,
    stimulusFilePolicy,
    getOrBuildCurrentPackageAsset,
    storageRoot: getLocalStoragePaths(Meteor.settings, process.env).dynamicAssetsPath,
    storageBoundary,
    parseLocalMediaReference,
    extractSrcFromHtml,
    getStimuliSetIdCandidates,
    findDynamicAssetsScopedBatch,
    deletePackage: packageDeletion.deletePackage,
    getMethodAuthorizationDeps,
  }),

  ...createThemeMethods({
    serverConsole,
    DynamicSettings,
    usersCollection: MeteorAny.users,
    requireAdminUser,
    getMethodAuthorizationDeps,
    updateActiveThemeDocument,
  }),

  ...brandProfileRegistration.methods,

  ...createProfileMethods({
    usersCollection: MeteorAny.users,
    Tdfs,
    encryptData,
    decryptData,
    openRouterModelCatalogService,
  }),
}

function getStimuliSetIdCandidatesForMethod(stimuliSetId: string | number) {
  const candidates = new Set<string | number>();
  if (typeof stimuliSetId === 'number' && Number.isFinite(stimuliSetId)) {
    candidates.add(stimuliSetId);
    candidates.add(String(stimuliSetId));
  } else if (typeof stimuliSetId === 'string') {
    const trimmed = stimuliSetId.trim();
    if (trimmed) {
      candidates.add(trimmed);
      const numeric = Number(trimmed);
      if (Number.isFinite(numeric)) {
        candidates.add(numeric);
      }
    }
  }
  return Array.from(candidates);
}

async function getTdfByIdPublic(this: MethodContext, TDFId: string, options?: unknown) {
  const userId = requireAuthenticatedUser(this.userId, 'Must be logged in to access TDF content', 401);
  const tdf = await getTdfById.call({ userId }, TDFId, options as any);
  return tdf ? removeRuntimeTdfSecrets(tdf) : tdf;
}

function buildPublicExperimentEntry(tdf: any) {
  const tutor = isPlainRecord(tdf?.content?.tdfs?.tutor)
    ? tdf.content.tdfs.tutor
    : {};
  const setspec = isPlainRecord(tutor.setspec)
    ? tutor.setspec
    : {};
  const publicSetSpec: UnknownRecord = {};
  for (const key of [
    'lessonname',
    'condition',
    'experimentTarget',
    'experimentPasswordRequired',
    'prolificCompletionUrl',
    'speechIgnoreOutOfGrammarResponses',
    'srfilterclose',
    'speechOutOfGrammarFeedback',
    'showPageNumbers',
    'audioPromptMode',
    'audioInputEnabled',
    'audioPromptFeedbackSpeakingRate',
    'audioPromptQuestionSpeakingRate',
    'audioPromptVoice',
    'audioPromptQuestionVolume',
    'audioPromptFeedbackVolume',
    'audioPromptFeedbackVoice',
  ]) {
    if (Object.prototype.hasOwnProperty.call(setspec, key)) {
      publicSetSpec[key] = cloneJsonLike((setspec as UnknownRecord)[key]);
    }
  }
  const tutorDeliverySettings = isPlainRecord((tutor as UnknownRecord).deliverySettings)
    ? (tutor as { deliverySettings?: UnknownRecord }).deliverySettings
    : null;
  const publicDeliverySettings =
    tutorDeliverySettings && typeof tutorDeliverySettings.experimentLoginText === 'string'
      ? { experimentLoginText: tutorDeliverySettings.experimentLoginText }
      : undefined;

  return {
    _id: tdf?._id || null,
    stimuliSetId: tdf?.stimuliSetId ?? null,
    content: {
      isMultiTdf: tdf?.content?.isMultiTdf ?? null,
      tdfs: {
        tutor: {
          setspec: publicSetSpec,
          ...(publicDeliverySettings ? { deliverySettings: publicDeliverySettings } : {}),
        },
      },
    },
  };
}

async function getTdfByExperimentTargetPublic(this: MethodContext, experimentTarget: string) {
  const normalizedTarget = typeof experimentTarget === 'string'
    ? experimentTarget.trim().toLowerCase()
    : '';
  if (!normalizedTarget) {
    return null;
  }

  const tdf = await getTdfByExperimentTargetRaw(normalizedTarget);
  if (!tdf) {
    return null;
  }

  const userId = typeof this.userId === 'string' && this.userId.trim()
    ? this.userId.trim()
    : null;
  if (userId && tdf?._id) {
    try {
      return await getTdfByIdPublic.call({ userId }, String(tdf._id));
    } catch (error: unknown) {
      if (!(error instanceof Meteor.Error) || (error.error !== 401 && error.error !== 403)) {
        throw error;
      }
    }
  }

  return buildPublicExperimentEntry(tdf);
}

async function getStimuliSetByIdPublic(
  this: MethodContext,
  stimuliSetId: string | number,
  options: { TDFId?: string; courseAssignment?: CourseAssignmentHistoryContext | null } = {},
) {
  const userId = requireAuthenticatedUser(this.userId, 'Must be logged in to access stimulus content', 401);
  const candidates = getStimuliSetIdCandidatesForMethod(stimuliSetId);
  if (candidates.length === 0) {
    throw new Meteor.Error(400, 'Invalid stimuli set id');
  }

  if (options.courseAssignment != null) {
    const tdfId = normalizeCanonicalId(options.TDFId);
    if (!tdfId) throw new Meteor.Error(400, 'Course stimuli require the delivered lesson ID');
    const lesson = await getTdfById.call({ userId }, tdfId, options);
    if (!lesson || !candidates.includes(lesson.stimuliSetId)) {
      throw new Meteor.Error(403, 'The requested stimulus set does not belong to this course lesson');
    }
    return prepareStimuliSetForRuntime(lesson);
  }

  const tdfs = await Tdfs.find(
    { stimuliSetId: { $in: candidates } },
    { fields: { _id: 1, stimuliSetId: 1 } }
  ).fetchAsync();
  if (tdfs.length === 0) {
    return [];
  }

  for (const tdf of tdfs) {
    const tdfId = normalizeCanonicalId(tdf?._id);
    if (!tdfId) {
      continue;
    }
    try {
      const authorized = await getTdfById.call({ userId }, tdfId);
      if (authorized) return prepareStimuliSetForRuntime(authorized);
    } catch (error: unknown) {
      if (error instanceof Meteor.Error && (error.error === 403 || error.error === 401)) {
        continue;
      }
      throw error;
    }
  }

  throw new Meteor.Error(403, 'Not authorized to access this stimulus set');
}

async function getResponseKCMapForTdfPublic(
  this: MethodContext,
  tdfId: string,
  options: { courseAssignment?: CourseAssignmentHistoryContext | null } = {},
) {
  const userId = requireAuthenticatedUser(this.userId, 'Must be logged in to access response mappings', 401);
  await getTdfById.call({ userId }, tdfId, options);
  return await getResponseKCMapForTdf(tdfId);
}

const sparcDemoAccess = createSparcDemoAccess({
  readUser: userId => MeteorAny.users.findOneAsync({ _id: userId }, { fields: { createdAt: 1, 'profile.createdBy': 1, 'profile.experimentTarget': 1, 'profile.demoExpiresAt': 1 } }),
  async readDemoTutor(target) {
    const tdf = await Tdfs.findOneAsync({ 'content.tdfs.tutor.setspec.experimentTarget': target }, { fields: { 'content.tdfs.tutor.setspec': 1 } });
    return tdf?.content?.tdfs?.tutor;
  },
  rateLimit: (userId, address) => applyMethodRateLimit('public-demo-openrouter', address, userId, { ipLimit: 60, identifierLimit: 60, windowMs: 60 * 60 * 1000 }),
});
async function assertSparcDemoExpiry(userId: string): Promise<void> { await sparcDemoAccess.assertExpiry(userId); }
async function assertPublicDemoAiQuota(userId: string, address: string): Promise<void> { await sparcDemoAccess.assertAiQuota(userId, address); }

const deploymentReadiness = createDeploymentReadinessRegistration({
  Roles,
  Tdfs,
  usersCollection: MeteorAny.users,
  redisBoundary,
});
const backupRegistration = createBackupMethodRegistration({
  settings: Meteor.settings || {},
  backupJobs: createBackupRegistry(BackupJobs),
  rawDatabase: () => Tdfs.rawDatabase(),
  usersCollection: MeteorAny.users,
  auditLog: AuditLog,
  requireAdminUser: authSupport.requireAdminUser,
});
const tdfIdentityMigration = createTdfIdentityMigrationRegistration({
  Tdfs,
  UserTimesLog,
  AuditLog,
  userIsInRoleAsync: (userId, roles) => Roles.userIsInRoleAsync(userId, roles),
  serverConsole,
});
const simulationTelemetry = createSimulationTelemetryRegistration({
  getMethodAuthorizationDeps,
  writeHistory: (userId, record) => analyticsRegistration.methods.insertHistory.call({ userId }, record),
  loadLesson: id => Tdfs.findOneAsync({ _id: id }, { fields: { 'rawStimuliFile.setspec.sparcPages': 1 } }),
});
const openRouterRegistration = createOpenRouterRegistration({
  serverConsole,
  getApiKeyResolutionDeps: getSparcApiKeyResolutionDeps,
  getMethodAuthorizationDeps,
  openRouterModelCatalogService,
  assertPublicDemoAiQuota,
});
const mockRegistration = createSparcMockRegistration({ requireAdminUser, users: MeteorAny.users, lessons: Tdfs,
  histories: Histories, loadSources: loadSparcHistorySources, append: analyticsRegistration.appendMockHistory });
const { requireMockLibraryUser } = mockRegistration;
const instructionalBrowse = createInstructionalBrowseStore(async ids => new Map((await DynamicAssets.collection.find({ _id: { $in: ids }, 'meta.ready': true,
      'meta.figureLibraryVersion': { $exists: true } }, { fields: { _id: 1, 'meta.description': 1 } }).fetchAsync()).map((asset: { _id: string; meta: { description: string } }) => [String(asset._id), asset.meta.description])));
const browseStore = createSparcFigureBrowseStore(SparcInstructionalLibrary);
let stopBrowseIndexer: (() => void) | undefined;
export const asyncMethods: Record<string, unknown> = {
  ...tdfIdentityMigration.methods,
  getTdfByExperimentTarget: getTdfByExperimentTargetPublic,

  ...analyticsRegistration.methods,
  ...mockRegistration.methods,
  ...publicCourseMethods,

  getStimuliSetById: getStimuliSetByIdPublic,

  saveAiGeneratedPackageContent,

  getResponseKCMapForTdf: getResponseKCMapForTdfPublic,
  processPackageUpload,
  confirmPackageUpload,
  cancelPackageUpload,

  saveTdfStimuli, saveTdfContent,
  copyTdf,

  getTdfById: getTdfByIdPublic,

  ...speechMethods,
  ...simulationTelemetry.methods,

  ...createSparcLibraryCurationMethods({ getMethodAuthorizationDeps,
    remove: id => withSparcFigureLibraryLock(() => sparcLibraryCuration.remove(id)), removed: readSparcAdministrativeRemovals }),
  ...createSparcVideoCatalogMethods({ getMethodAuthorizationDeps, getApiKeyResolutionDeps,
    loadTdf: async id => await Tdfs.findOneAsync({ _id: id }, { fields: { 'content.tdfs.tutor.setspec': 1,
      'content.tdfs.tutor.unit.sparcsession': 1, 'rawStimuliFile.setspec.sparcPages': 1 } }) ?? undefined }),
  ...createSparcMoveLibraryMethods({ requireMockLibraryUser, store: createSparcMoveStore(), getMethodAuthorizationDeps,
    loadLessonPages: async tdfId => (await Tdfs.findOneAsync({ _id: tdfId }, { fields: { 'rawStimuliFile.setspec.sparcPages.pageId': 1,
      'rawStimuliFile.setspec.sparcPages.display.autoTutorTargets': 1 } }))?.rawStimuliFile?.setspec?.sparcPages,
    videoReuseStatus: sparcVideoReuseStatus,
    async verifyFigure(assetId) {
      if (!await DynamicAssets.collection.findOneAsync({ _id: assetId, 'meta.ready': true, 'meta.figureLibraryVersion': { $exists: true } })) throw new SparcCandidateUnusableError('Reusable figure asset is unavailable');
    } }),
  ...createSparcInstructionalBrowseMethods({ getMethodAuthorizationDeps, inspect: instructionalBrowse.inspect, browse: { store: browseStore } }),
  ...createSparcPromptImageMethods({ requireMockLibraryUser, getApiKeyResolutionDeps: getSparcApiKeyResolutionDeps, getMethodAuthorizationDeps, assertPublicDemoAiQuota, DynamicAssets, storageBoundary,
    isRemoved: isSparcAdministrativeRemoval,
    reviseImageMetadata: (id, fields) => withInstructionalTransaction(async session => {
      const result = await DynamicAssets.collection.rawCollection().updateOne({ _id: id, 'meta.ready': true },
        { $set: fields }, { session });
      if (!result.matchedCount) throw new Error('Completed instructional image is missing');
      await recordBrowseChanges(session, [id], 'presentation');
    }),
    figureLibrary: createSparcFigureLibraryStore() }),

  ...openRouterRegistration.methods,

  ...createOpenRouterCatalogMethods(openRouterModelCatalogService),

  ...publicDashboardCacheMethods,
  ...learnerAnalyticsMethods,

  ...deploymentReadiness.methods,

  ...backupRegistration.methods,

  ...securityAuditRuntime.methods,
  ...securityAuditInventory.methods,
}

// Server-side startup logic
const installedMethods = { ...methods, ...asyncMethods };
const accountProgressPolicy = { kind: 'learner-progress', operation: 'account-session', authorize: requireAccountProgressSession } as const;
const studyProgressPolicy = { kind: 'learner-progress', operation: 'study-lesson', authorize: requireParticipantProgressLesson } as const;
registerMeteorMethods(Meteor, installedMethods, [
  ...securityAuditRuntime.methodBindings,
  securityAuditInventory.binding,
  ...courseReadBindings,
  ...PACKAGE_UPLOAD_VERIFICATIONS.map(verification => ({
    verification, handler: installedMethods[verification.method],
    policy: verification.method === 'processPackageUpload' ? packageUploadPolicy : packageUploadPlanPolicy,
    dataEgress: verification.method === 'cancelPackageUpload' ? 'package-cancel-status' as const : 'package-upload-result' as const,
  })),
  ...LESSON_EDIT_VERIFICATIONS.map(verification => ({
    verification, handler: installedMethods[verification.method],
    policy: { kind: 'content-maintenance' as const, operation: 'lesson-editor' as const, authorize: userCanManageTdf },
    dataEgress: 'lesson-edit-result' as const,
  })),
  { verification: GENERATED_PACKAGE_VERIFICATION, handler: installedMethods.saveAiGeneratedPackageContent,
    policy: generatedPackagePolicy, dataEgress: 'package-upload-result' },
  ...AUDIO_PROVIDER_VERIFICATIONS.map(verification => ({
    verification, handler: installedMethods[verification.method], policy: audioProviderPolicy,
    dataEgress: verification.method === 'makeGoogleSpeechAPICall' ? 'speech-transcription' as const : 'audio-synthesis' as const,
  })),
  ...openRouterRegistration.methodBindings,
  { verification: PACKAGE_DOWNLOAD_VERIFICATION, handler: installedMethods.getPackageDownloadLink,
    policy: packageDownloadPolicy, dataEgress: 'package-download-link' },
  { verification: LESSON_COPY_VERIFICATION, handler: installedMethods.copyTdf,
    policy: lessonCopyPolicy, dataEgress: 'lesson-copy-result' },
  { verification: PACKAGE_DELETION_VERIFICATION, handler: installedMethods.deletePackageFile,
    policy: packageDeletionPolicy, dataEgress: 'delete-result' },
  ...CONTENT_MAINTENANCE_VERIFICATIONS.map(verification => ({
    verification, handler: installedMethods[verification.method],
    policy: verification.method === 'setTdfUserSelect' ? lessonVisibilityPolicy : assetDeletionPolicy,
    dataEgress: ({ removeAssetById: 'none', removeMultipleAssets: 'delete-result', setTdfUserSelect: 'save-status' } as const)[verification.method],
  })),
  ...PUBLIC_READ_VERIFICATIONS.map(verification => ({
    verification, handler: installedMethods[verification.method],
    policy: { kind: 'public-read' as const, operation: verification.method, rateLimit: PUBLIC_READ_RATE_LIMIT },
    dataEgress: verification.method === 'getAuthClientConfig' ? 'public-sign-in-config' as const : 'published-help-markdown' as const,
  })),
  ...PUBLIC_ACCOUNT_VERIFICATIONS.map(verification => ({
    verification, handler: installedMethods[verification.method],
    policy: { kind: 'public-account' as const, operation: verification.method,
      rateLimit: PUBLIC_ACCOUNT_RATE_LIMITS[verification.method],
      authorize: applyMethodRateLimit },
    dataEgress: verification.method === 'signUpUser' ? 'account-creation-result' as const : 'save-status' as const,
  })),
  ...RUNTIME_LESSON_VERIFICATIONS.map(verification => ({
    verification, handler: installedMethods[verification.method],
    policy: { kind: 'runtime-lesson' as const, operation: verification.method === 'getTdfByExperimentTarget' ? 'public-entry-or-accessible-lesson' as const : 'accessible-lesson' as const, authorize: getTdfById },
    dataEgress: ({
      getTdfById: 'runtime-lesson',
      getTdfByExperimentTarget: 'experiment-entry-lesson',
      getStimuliSetById: 'runtime-stimuli',
      getResponseKCMapForTdf: 'response-kc-map',
    } as const)[verification.method],
  })),
  ...SPARC_LESSON_VERIFICATIONS.map(verification => ({
    verification, handler: installedMethods[verification.method],
    policy: { kind: 'sparc-lesson' as const, operation: 'accessible-lesson-or-admin' as const, authorize: requireSparcLessonAccess },
    dataEgress: ({
      getSparcAdministrativeRemovals: 'removed-component-ids',
      getSparcPromptImage: 'instructional-image',
      lookupSparcPrimitive: 'instructional-component',
      publishSparcPrimitive: 'instructional-component',
      generateSparcPromptImage: 'instructional-figure-response',
      resolveSparcVisualSupport: 'instructional-figure-response',
    } as const)[verification.method],
  })),
  ...LEARNER_PROGRESS_VERIFICATIONS.map(verification => ({
    verification, handler: installedMethods[verification.method],
    ...({
      getPracticeDashboardSnapshot: { policy: accountProgressPolicy, dataEgress: 'learner-dashboard' },
      ensureDashboardCacheCurrent: { policy: accountProgressPolicy, dataEgress: 'dashboard-cache-status' },
      resetOwnLessonProgress: { policy: accountProgressPolicy, dataEgress: 'progress-reset-result' },
      getLearnerAnalyticsOverview: { policy: accountProgressPolicy, dataEgress: 'learner-analytics-overview' },
      getLearnerLessonAnalyticsSource: { policy: accountProgressPolicy, dataEgress: 'learner-analytics-history-and-model' },
      getLearnerLessonAnalyticsHistoryPage: { policy: accountProgressPolicy, dataEgress: 'learner-history-page' },
      getLearnerTdfConfig: { policy: studyProgressPolicy, dataEgress: 'learner-lesson-config' },
      saveLearnerTdfConfig: { policy: studyProgressPolicy, dataEgress: 'learner-lesson-config' },
      getAdaptiveOutcomeRows: { policy: studyProgressPolicy, dataEgress: 'adaptive-outcomes' },
      getStimulusCrowdStatsForDeck: { policy: studyProgressPolicy, dataEgress: 'stimulus-crowd-stats' },
      createExperimentState: { policy: studyProgressPolicy, dataEgress: 'experiment-state' },
      updateExperimentState: { policy: studyProgressPolicy, dataEgress: 'experiment-state' },
      // Trial identity is scoped to the authenticated progress subject. Success
      // acknowledges both new and identical writes without exposing the stored row.
      insertHistory: { policy: studyProgressPolicy, dataEgress: 'history-save-result' },
    } as const)[verification.method],
  })),
  ...ACCOUNT_SELF_VERIFICATIONS.map(verification => ({
    verification, handler: installedMethods[verification.method], policy: accountSelfPolicy,
    dataEgress: ({
      setUserLoginData: 'save-status',
      recordSessionRevocation: 'save-status',
      getCurrentUserRoleFlags: 'role-flags',
      isUserSpeechAPIKeySetup: 'key-configured',
      hasUserPersonalKeys: 'provider-settings-metadata',
      saveUserSpeechAPIKey: 'none',
      deleteUserSpeechAPIKey: 'none',
    } as const)[verification.method],
  })),
  ...ACCOUNT_DIAGNOSTIC_VERIFICATIONS.map(verification => ({
    verification, handler: installedMethods[verification.method], policy: accountDiagnosticsPolicy,
    dataEgress: ({ sendUserErrorReport: 'error-report-id', logUserAgentAndLoginTime: 'save-status', setUserSessionId: 'none' } as const)[verification.method],
  })),
  ...PROFILE_OPERATION_VERIFICATIONS.map(verification => ({
    verification, handler: installedMethods[verification.method],
    ...({
      updateOwnProfile: { policy: profileEditPolicy, dataEgress: 'save-status' },
      updateOwnUiLocale: { policy: profileEditPolicy, dataEgress: 'save-status' },
      updateOwnSparcPersona: { policy: profileEditPolicy, dataEgress: 'save-status' },
      getOwnOpenRouterSettings: { policy: personalProviderPolicy, dataEgress: 'provider-settings-metadata' },
      updateOwnOpenRouterSettings: { policy: personalProviderPolicy, dataEgress: 'provider-settings-metadata' },
      deleteOwnOpenRouterKey: { policy: personalProviderPolicy, dataEgress: 'save-status' },
      testOwnOpenRouterSettings: { policy: personalProviderPolicy, dataEgress: 'provider-test-result' },
      getOpenRouterModelCatalog: { policy: modelCatalogPolicy, dataEgress: 'model-catalog' },
    } as const)[verification.method],
  })),
  ...ADMIN_OPERATION_VERIFICATIONS.map(verification => ({
    verification, handler: installedMethods[verification.method], policy: { kind: 'role' as const, role: 'admin' as const, authorize: requireAdminUser },
    dataEgress: ({
      createLessonMock: 'mock-user-id',
      listLessonMocks: 'mock-user-batch-list',
      readLessonMock: 'sparc-history',
      checkpointLessonMock: 'history-save-result',
      appendLessonMock: 'history-save-result',
      createSparcMockUser: 'mock-user-id',
      listSparcMockUsers: 'mock-user-batch-list',
      readSparcMockHistory: 'sparc-history',
      appendSparcMockHistory: 'history-save-result',
      initializeCustomTheme: 'theme-document',
      createThemeFromBase: 'theme-document',
      duplicateTheme: 'theme-document',
      importThemeFile: 'theme-document',
      exportThemeFile: 'theme-export',
      deleteTheme: 'theme-document',
      renameTheme: 'theme-document',
      setActiveTheme: 'theme-document',
      setCustomHelpPage: 'save-status',
      removeCustomHelpPage: 'save-status',
      getServerStatus: 'deployment-diagnostics',
      setVerbosity: 'verbosity-level',
      setClientVerbosity: 'verbosity-level',
      getAdminTestSparcCompoundInterestSource: 'evaluation-page',
      getAdminTestSparcCompoundInterestSources: 'evaluation-page-list',
      getAdminApiKeyAlternativeMetadata: 'provider-settings-metadata',
      saveAdminApiKeyAlternative: 'provider-settings-metadata',
      deleteAdminApiKeyAlternative: 'provider-settings-metadata',
      userAdminDeleteUser: 'account-deletion-result',
      insertNewUsers: 'roster-import-result',
      userAdminNewsEmailRecipients: 'news-recipient-list',
      getAdminTestOpenRouterCapability: 'provider-settings-metadata',
      callAdminTestResolvedOpenRouterJson: 'provider-test-result',
      callAdminTestOpenRouterRequest: 'provider-test-result',
      setCustomThemeProperty: 'theme-document',
      refreshUserAdminUsageCaches: 'usage-cache-results',
      getSparcVideoCatalogTargets: 'video-catalog-targets',
      prepareSparcVideoCatalogTarget: 'video-catalog-preparation',
      saveSparcVideoCatalogPassages: 'video-catalog-passages',
      deleteSparcInstructionalComponent: 'none',
      getSparcLibraryClusters: 'instructional-clusters',
      listSparcInstructionalComponents: 'instructional-component-page',
      replaceSparcLibraryImage: 'image-metadata',
      reviseSparcPrimitive: 'instructional-component',
    } as const)[verification.method],
  })),
  { verification: ADMIN_ROLE_CHANGE_VERIFICATION, handler: methods.userAdminRoleChange,
    policy: { kind: 'role', role: 'admin', authorize: requireAdminUser }, dataEgress: 'role-change-result' },
  ...UPLOAD_READ_VERIFICATIONS.map(verification => ({
    // Quota policy uses only the authenticated account and private deployment settings;
    // the response remains the caller's own allowance, never the override map.
    verification, handler: methods[verification.method], policy: uploadReadPolicy,
    dataEgress: verification.method === 'getUserAssetByName' ? 'owned-asset-filename' as const : 'own-upload-quota' as const,
  })),
  ...MANUAL_DRAFT_VERIFICATIONS.map(verification => ({
    verification, handler: methods[verification.method], policy: manualDraftPolicy,
    dataEgress: ({ getManualContentDraft: 'manual-draft', saveManualContentDraft: 'draft-save-receipt', deleteManualContentDraft: 'delete-result' } as const)[verification.method],
  })),
  { verification: STIMULUS_FILE_VERIFICATION, handler: methods.getStimuliFileForTdf, policy: stimulusFilePolicy, dataEgress: 'stimulus-file' },
  deploymentReadiness.methodBinding,
  ...backupRegistration.methodBindings,
  ...brandProfileRegistration.methodBindings,
  tdfIdentityMigration.methodBinding,
  ...analyticsRegistration.methodBindings,
  ...warningRegistration.methodBindings,
  ...simulationTelemetry.methodBindings,
  ...experimentRegistration.methodBindings,
  { verification: SSO_PROFILE_VERIFICATION, handler: methods.populateSSOProfile, policy: ssoProfilePolicy, dataEgress: 'account-email-or-status' },
  { verification: AUDIO_SAVE_VERIFICATION, handler: methods.saveAudioSettings, policy: audioSavePolicy, dataEgress: 'save-status' },
  ...PREFERENCE_VERIFICATIONS.map(verification => ({
    verification, handler: methods[verification.method], policy: preferencePolicy,
    dataEgress: verification.method === 'getUserPreference' ? 'statistics-expanded' as const : 'save-status' as const,
  })),
  { verification: STUDY_WAIT_VERIFICATION, handler: methods.setLockoutTimeStamp, policy: waitingPeriodPolicy, dataEgress: 'saved-wait' },
  { verification: LESSON_ACCESS_VERIFICATIONS.list, handler: methods.getAccessableTDFSForUser, policy: ownLessonListPolicy, dataEgress: 'owned-lesson-list' },
  { verification: LESSON_ACCESS_VERIFICATIONS.transfer, handler: methods.transferDataOwnership, policy: transferOwnerPolicy, dataEgress: 'transfer-status' },
  { verification: RECIPIENT_LOOKUP_VERIFICATION, handler: methods.resolveUsersForTdf, policy: accessorReadPolicy, dataEgress: 'recipient-lookup-result' },
  ...ACCESSOR_READ_VERIFICATIONS.map(verification => ({ verification, handler: methods[verification.method], policy: accessorReadPolicy, dataEgress: 'accessor-identities' as const })),
  { verification: LESSON_SHARING_VERIFICATION, handler: methods.assignAccessors, policy: lessonSharingPolicy, dataEgress: 'none' },
  ...prolificRegistration.methodBindings,
], () => MeteorAny.server?.method_handlers);
bindAssetUploadSurfaceOwner(DynamicAssets, () => MeteorAny.server?.method_handlers);

registerServerRuntime({
  DynamicAssets,
  storageBoundary,
  storageRoot: getLocalStoragePaths(Meteor.settings, process.env).dynamicAssetsPath,
  serverConsole,
});

Meteor.startup(async function() {
  const mongoConnection = await validateMongoConnection(Tdfs.rawDatabase(), process.env);
  serverConsole(1, `[MongoDB] ${formatMongoConnectionValidation(mongoConnection)}`);
  await consolidateSparcInstructionalLibrary((source, count) => serverConsole('[SPARC instructional library transfer]', { source, count }));
  await sparcLibraryCuration.migrateExclusions(count => serverConsole('[SPARC administrative deletion migration]', { deleted: count }));
  await ensureSparcFigureLibraryIndexes();
  await ensureSparcMoveLibraryIndexes();
  await ensureSparcVideoCatalogIndexes();
  await Histories.rawCollection().createIndex({ userId: 1, TDFId: 1, eventType: 1, _id: 1 });
  await Meteor.users.rawCollection().createIndex({ 'lessonMock.ownerId': 1, 'lessonMock.batch.root': 1, createdAt: -1 },
    { partialFilterExpression: { isMockUser: true } });
  await Meteor.users.rawCollection().createIndex({ 'sparcMock.ownerId': 1, 'sparcMock.TDFId': 1, 'sparcMock.levelUnit': 1,
    'sparcMock.pageKey': 1, 'sparcMock.policyId': 1, _id: 1 }, { partialFilterExpression: { isMockUser: true } });
  await ensureSparcFigureBrowseIndexes();
  // Keep the expired, unused record briefly for the one-hour expiry audit.
  await PasswordResetTokens.rawCollection().createIndex({ expiresAt: 1 }, { expireAfterSeconds: 120 });
  await ensureSimulationTelemetryIndexes();
  await ensureProlificIndexes();
  // Test provisioning checks exact lesson families without course/user scope.
  await GlobalExperimentStates.rawCollection().createIndex({ TDFId: 1 });
  await Assignments.rawCollection().createIndex({ TDFId: 1 });
  await Assignments.rawCollection().createIndex({ memberTdfIds: 1 });
  let prolificReminderRunning = false;
  prolificReminderInterval = setInterval(async () => {
    if (prolificReminderRunning) return;
    prolificReminderRunning = true;
    try { await prolificManagement.processReminders(); }
    catch { serverConsole(1, 'Prolific reminder processing failed; queued work retained'); }
    finally { prolificReminderRunning = false; }
  }, 60000);
  await securityAuditRuntime.initialize();
  const publicDemoCleanupDeps = {
    usersCollection: MeteorAny.users,
    Histories,
    GlobalExperimentStates,
    SectionUserMap,
    UserTimesLog,
    UserMetrics,
    PasswordResetTokens,
    UserDashboardCache,
    HistoryCommitState,
    UserUploadQuota,
    AuditLog,
    syncUsernameCaches,
    writeAuditLog,
    serverConsole,
  };
  await ensurePublicDemoCleanupIndex(publicDemoCleanupDeps);
  await purgeExpiredPublicDemoUsers(publicDemoCleanupDeps);
  publicDemoCleanupInterval = setInterval(() => {
    void purgeExpiredPublicDemoUsers(publicDemoCleanupDeps).catch((error: unknown) => {
      serverConsole('[PUBLIC-DEMO] expiration cleanup failed', error instanceof Error ? error.message : String(error));
    });
  }, 60 * 60 * 1000);
  const interruptedBackupCount = await reconcileInterruptedBackupJobs({
    backupJobs: createBackupRegistry(BackupJobs),
  });
  if (interruptedBackupCount > 0) {
    serverConsole(0, `[Backups] Marked ${interruptedBackupCount} interrupted backup job(s) as failed after server startup.`);
  }
  await runServerStartup({
    initializePackageDeletion: packageDeletion.initialize,
    AuditLog,
    serverConsole,
    DynamicSettings,
    Courses,
    Assignments,
    CourseLearnerSnapshotCache,
    usersCollection: MeteorAny.users,
    ManualContentDrafts,
    TdfMutationJobs,
    DynamicAssets,
    AuthThrottleState: AuthThrottleStateAny,
    Tdfs,
    Histories,
    StimulusCrowdStats,
    AssetsAny,
    updateActiveThemeDocument,
    upsertStimFile,
    importPrivateRepoTdfBatch,
    sendErrorReportSummaries,
    sendEmail,
    getDiskUsageInfo,
    ownerEmail,
    emailFrom,
    emailReplyTo,
    isProd,
    thisServerUrl,
    enforceCanonicalEmailIdentity,
    syncUserAuthState,
    writeAuditLog,
    getAuthClientIp,
    buildSessionAuthState,
    extractLoginAttemptIdentifier,
    assertSoftLock,
    assertAuthThrottle,
    recordAuthThrottle,
    recordSoftLockFailure,
    clearAuthThrottle,
    normalizeCanonicalEmail,
    isValidEmailAddress,
    buildAccountAuthState,
    syncUsernameCaches,
    isArgon2Enabled,
    getPasswordHashRuntimeInfo,
    setServerVerbosityLevel,
    setRuntimeCounters: ({ nextStimuliSetId: nextStimuliSetIdValue, nextEventId: nextEventIdValue }) => {
      nextStimuliSetId = nextStimuliSetIdValue;
      nextEventId = nextEventIdValue;
    }
  });

  serverVerbosityObserverHandle?.stop();
  serverVerbosityObserverHandle = await DynamicSettings.find(
    { _id: SERVER_VERBOSITY_SETTING.id },
    { fields: { value: 1 } },
  ).observeChanges(createServerVerbosityObserverCallbacks(setServerVerbosityLevel));
  if (!serverVerbosityObserverHandle || typeof serverVerbosityObserverHandle.stop !== 'function') {
    throw new Error('Server verbosity Change Streams observer did not provide a stop handle');
  }
  completeStartupSurfaceRegistration('application-startup');
  // Isolated tests drive the worker explicitly with synthetic labels.
  if (!Meteor.isTest && !Meteor.isAppTest) stopBrowseIndexer = startSparcFigureBrowseIndexer({
    store: browseStore,
    descriptions: async ids => new Map((await instructionalBrowse.inspect(ids)).map(entry => [entry.id, entry.image?.description ?? entry.content!.text])),
    labels: createSparcFigureClusterLabeler(getApiKeyResolutionDeps, openRouterModelCatalogService),
    progress: (stage, count) => serverConsole('[SPARC instructional grouping]', stage, count),
  });
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    serverVerbosityObserverHandle?.stop();
    serverVerbosityObserverHandle = undefined;
    stopBrowseIndexer?.();
    if (prolificReminderInterval) { clearInterval(prolificReminderInterval); prolificReminderInterval = undefined; }
    if (publicDemoCleanupInterval) {
      clearInterval(publicDemoCleanupInterval);
      publicDemoCleanupInterval = undefined;
    }
  });
}

// DDP-only metadata; clients own summary construction and persistent snapshots.
registerNamedPublication(Meteor, 'contentUploadMetadata', {
  policy: { kind: 'authenticated', delivery: 'async', denial: 'not-authorized' },
  dataEgress: 'owned-or-shared-upload-metadata',
  verification: NAMED_PUBLICATION_VERIFICATIONS.contentUploadMetadata,
}, async function() {
  await publishContentUploadMetadata(this, this.userId!, { Tdfs, DynamicAssets, serverConsole });
});
