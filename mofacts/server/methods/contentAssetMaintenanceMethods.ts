import { Meteor } from 'meteor/meteor';
import { check } from 'meteor/check';
import { PackageDeletionError } from '../lib/packageDeletionPlan';
import type { DeletePackage } from '../lib/packageDeletion';
import {
  hasUserRole,
  requireAuthenticatedUser,
  requireUserMatchesOrHasRole,
  type MethodAuthorizationDeps,
} from '../lib/methodAuthorization';

type UnknownRecord = Record<string, unknown>;
type MethodContext = {
  userId?: string | null;
};

export const packageDeletionPolicy = Object.freeze({
  kind: 'content-maintenance', operation: 'archive-and-family-owner-or-admin', authorize: hasUserRole,
} as const);

export const assetDeletionPolicy = Object.freeze({
  kind: 'content-maintenance', operation: 'asset-owner-or-admin',
  authorize: (deps: MethodAuthorizationDeps, actingUserId: string, ownerId: string | undefined) =>
    requireUserMatchesOrHasRole(deps, {
      actingUserId,
      subjectUserId: ownerId,
      roles: ['admin'],
      notLoggedInMessage: 'Must be logged in',
      notLoggedInCode: 401,
      forbiddenMessage: 'Can only delete your own assets',
      forbiddenCode: 403,
    }),
} as const);

type ContentAssetMaintenanceDeps = {
  DynamicAssets: {
    find: (selector: UnknownRecord, options?: UnknownRecord) => { fetchAsync: () => Promise<any[]>; countAsync: () => Promise<number> };
    findOneAsync: (selector: UnknownRecord, options?: UnknownRecord) => Promise<any>;
    removeAsync: (selector: UnknownRecord) => Promise<unknown>;
  };
  serverConsole: (...args: unknown[]) => void;
  normalizeCanonicalId: (value: unknown) => string | null;
  deletePackage: DeletePackage;
  getMethodAuthorizationDeps: () => MethodAuthorizationDeps;
};

export function createContentAssetMaintenanceMethods(deps: ContentAssetMaintenanceDeps) {
  return {
    deletePackageFile: async function(
      this: MethodContext,
      selectedIdInput: string,
      confirmation: { wholeFamily?: boolean; unpackagedLesson?: boolean } = {},
    ) {
      const userId = this.userId;
      if (!userId) {
        throw new Meteor.Error(401, 'Must be logged in');
      }
      if (!selectedIdInput || typeof selectedIdInput !== 'string') {
        throw new Meteor.Error(400, 'Package id missing');
      }
      if (confirmation?.wholeFamily !== true) {
        throw new Meteor.Error('whole-family-confirmation-required', 'Confirm deletion of the complete lesson family.');
      }

      try {
        const selectedId = deps.normalizeCanonicalId(selectedIdInput);
        if (!selectedId) {
          throw new Meteor.Error(404, 'Package asset id missing');
        }

        const isAdmin = await packageDeletionPolicy.authorize(deps.getMethodAuthorizationDeps(), userId, ['admin']);
        return await deps.deletePackage({
          actorUserId: userId, selectedId, isAdmin, unpackaged: confirmation.unpackagedLesson === true,
        });
      } catch (error: unknown) {
        if (error instanceof Meteor.Error) throw error;
        if (error instanceof PackageDeletionError) throw new Meteor.Error(error.code, error.message);
        deps.serverConsole('[Package deletion] Unable to confirm the deletion transaction.');
        throw new Meteor.Error(500, 'Unable to confirm package deletion. Reload and check the lesson family.');
      }
    },

    removeAssetById: async function(this: MethodContext, assetId: string) {
      const actingUserId = requireAuthenticatedUser(this.userId, 'Must be logged in', 401);
      check(assetId, String);
      const asset = await deps.DynamicAssets.findOneAsync({ _id: assetId });
      if (!asset) {
        throw new Meteor.Error(404, 'Asset not found');
      }
      await assetDeletionPolicy.authorize(deps.getMethodAuthorizationDeps(), actingUserId, asset.userId);

      const removed = await deps.DynamicAssets.removeAsync({ _id: assetId, userId: asset.userId ?? null });
      if (removed === 0) throw new Meteor.Error(409, 'Asset changed before deletion');
      if (removed !== 1) throw new Meteor.Error(500, 'Storage did not confirm asset deletion');
    },

    removeMultipleAssets: async function(this: MethodContext, assetIds: string[]) {
      const actingUserId = requireAuthenticatedUser(this.userId, 'Must be logged in', 401);
      check(assetIds, [String]);

      if (assetIds.length === 0) {
        return { deleted: 0 };
      }

      if (assetIds.length > 50) {
        throw new Meteor.Error(400, 'Maximum 50 files per batch delete');
      }

      const ids = [...new Set(assetIds)];
      const assets = await deps.DynamicAssets.find(
        { _id: { $in: ids } }, { fields: { _id: 1, userId: 1 } },
      ).fetchAsync();
      for (const asset of assets) {
        await assetDeletionPolicy.authorize(deps.getMethodAuthorizationDeps(), actingUserId, asset.userId);
      }

      if (assets.length !== ids.length) return { deleted: 0, selectionChanged: true };

      let deleted = 0;
      for (const asset of assets) {
        try {
          const removed = await deps.DynamicAssets.removeAsync({ _id: asset._id, userId: asset.userId ?? null });
          if (removed === 0) return { deleted, selectionChanged: true };
          if (removed !== 1) throw new Error('Unexpected asset removal count');
          deleted += removed;
        } catch {
          deps.serverConsole('[removeMultipleAssets] Storage did not confirm removal');
          return { deleted, storageFailed: true };
        }
      }
      return { deleted };
    },
  };
}
