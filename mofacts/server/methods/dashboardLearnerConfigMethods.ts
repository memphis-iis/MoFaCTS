import {
  buildLearnerTdfConfig,
  type LearnerTdfConfig,
  type LearnerTdfOverrides
} from '../../common/lib/learnerTdfConfig';
import { normalizeTdfIdentity } from '../../common/lib/tdfIdentityContract';
import {
  DASHBOARD_CACHE_VERSION,
  computeSummaryStats,
  computeUsageSummary,
} from './dashboardCacheShared';

type DashboardLearnerConfigDeps = {
  requireSessionLesson: (context: { userId?: string }, tdfId: string) => Promise<unknown>;
  Meteor: any;
  UserDashboardCache: any;
  getAccessibleTdf: (userId: string, tdfId: string, options: any) => Promise<any>;
};

function hasConfigurablePatchValue(value: unknown): boolean {
  if (value === null || value === undefined) {
    return false;
  }
  if (Array.isArray(value)) {
    return value.some(hasConfigurablePatchValue);
  }
  if (typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).some(hasConfigurablePatchValue);
  }
  return true;
}

function getTdfConfigSource(tdf: any) {
  return {
    ...(tdf?.content || {}),
    updatedAt: tdf?.updatedAt,
    lastUpdated: tdf?.lastUpdated
  };
}

function requireConfigTdfId(deps: DashboardLearnerConfigDeps, value: unknown) {
  const id = normalizeTdfIdentity(typeof value === 'string' ? value.trim() : value);
  if (!id) throw new deps.Meteor.Error('invalid-args', 'A valid TDF ID is required');
  return id;
}

async function getConfigurableTdfForUser(
  deps: DashboardLearnerConfigDeps,
  userId: string,
  tdfId: string,
  options: any
) {
  const tdf = await deps.getAccessibleTdf(userId, tdfId, options);

  if (!tdf) {
    throw new deps.Meteor.Error('not-found', 'TDF not found');
  }

  return tdf;
}

async function writeLearnerTdfConfig(
  deps: DashboardLearnerConfigDeps,
  userId: string,
  tdfId: string,
  config: LearnerTdfConfig | null
) {
  // Only history refresh owns the stats version and timestamp on an existing cache.
  const path = `learnerTdfConfigs.${requireConfigTdfId(deps, tdfId)}`;
  if (!config?.overrides || !Object.keys(config.overrides).length) {
    await deps.UserDashboardCache.updateAsync({ userId }, { $unset: { [path]: 1 } });
    return;
  }

  await deps.UserDashboardCache.upsertAsync(
    { userId },
    {
      $set: { [path]: config },
      $setOnInsert: {
        version: DASHBOARD_CACHE_VERSION,
        createdAt: new Date(),
        tdfStats: {},
        summary: computeSummaryStats({}),
        usageSummary: computeUsageSummary({})
      }
    }
  );
}

export function createDashboardLearnerConfigMethods(deps: DashboardLearnerConfigDeps) {
  return {
    getLearnerTdfConfig: async function(this: any, tdfId: string) {
      if (!this.userId) throw new deps.Meteor.Error('not-authorized', 'Must be logged in');
      const id = requireConfigTdfId(deps, tdfId);
      await deps.requireSessionLesson(this, id);
      // Only the caller's settings are read; neither histories nor other users'
      // preferences are published. Lesson access is enforced on load/save.
      const cache = await deps.UserDashboardCache.findOneAsync(
        { userId: this.userId }, { fields: { [`learnerTdfConfigs.${id}`]: 1 } },
      );
      const configs = cache?.learnerTdfConfigs;
      return configs && Object.prototype.hasOwnProperty.call(configs, id) ? configs[id] : null;
    },
    saveLearnerTdfConfig: async function(this: any, tdfId: string, configPatch: LearnerTdfOverrides, options: any = {}) {
      if (!this.userId) {
        throw new deps.Meteor.Error('not-authorized', 'Must be logged in');
      }
      if (!hasConfigurablePatchValue(configPatch)) {
        throw new deps.Meteor.Error('invalid-args', 'Select at least one setting to save');
      }

      const id = requireConfigTdfId(deps, tdfId);
      await deps.requireSessionLesson(this, id);
      const tdf = await getConfigurableTdfForUser(deps, this.userId, id, options);
      const tdfSource = getTdfConfigSource(tdf);
      const config = buildLearnerTdfConfig(tdfSource, tdf._id, configPatch);

      await writeLearnerTdfConfig(deps, this.userId, tdf._id, config);

      return {
        success: true,
        config
      };
    },

  };
}
