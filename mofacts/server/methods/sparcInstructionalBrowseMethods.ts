import { Meteor } from 'meteor/meteor';
import { requireUserWithRoles, type MethodAuthorizationDeps } from '../lib/methodAuthorization';
import { browseStatus, type SparcFigureBrowseDeps, type BrowseMemberCursor } from '../lib/sparcFigureBrowseService';
import type { InstructionalComponentSummary } from '../lib/sparcInstructionalBrowseStorage';
import { isSparcInstructionalComponentKind } from '../../common/lib/sparcInstructionalLibrary';

export function createSparcInstructionalBrowseMethods(deps: {
  getMethodAuthorizationDeps(): MethodAuthorizationDeps;
  browse: Pick<SparcFigureBrowseDeps, 'store'>;
  inspect(ids: string[]): Promise<InstructionalComponentSummary[]>;
}) {
  const authorize = (userId?: string | null) => requireUserWithRoles(deps.getMethodAuthorizationDeps(), { userId, roles: ['admin'] });
  const ordered = async (ids: string[]) => {
    const byId = new Map<string, InstructionalComponentSummary>();
    for (let offset = 0; offset < ids.length; offset += 24) {
      for (const entry of await deps.inspect(ids.slice(offset, offset + 24))) byId.set(entry.id, entry);
    }
    return ids.map(id => { const entry = byId.get(id); if (!entry) throw new Error('Grouped instructional component is missing'); return entry; });
  };
  const readable = async (snapshotId?: string) => {
    const state = await deps.browse.store.state();
    switch (browseStatus(state, snapshotId)) {
      case 'failed': throw new Meteor.Error('sparc-library-index-failed', 'Instructional library indexing failed. Check the administrator model settings and server logs. Indexing will retry automatically.');
      case 'changed': throw new Meteor.Error('sparc-library-changed', 'The instructional library changed. Reopen Topics to refresh it.');
      case 'indexing': throw new Meteor.Error('sparc-library-indexing', 'The instructional library index is updating.');
    }
    return state;
  };
  const validGroupId = (id: unknown): id is string => typeof id === 'string' && /^[a-f0-9]{24}$/.test(id);
  return {
    async getSparcLibraryClusters(this: { userId?: string | null; unblock?: () => void }, params?: { snapshotId: string; topicId: string }) {
      await authorize(this.userId); this.unblock?.();
      if (params !== undefined && (!params || typeof params !== 'object' || Array.isArray(params)
        || Object.keys(params).some(key => !['topicId', 'snapshotId'].includes(key))
        || !validGroupId(params.snapshotId) || !validGroupId(params.topicId))) throw new Meteor.Error(400, 'Invalid instructional topic request');
      const state = await readable(params?.snapshotId);
      const groups = await deps.browse.store.level(params?.topicId);
      if (params && !groups.length) throw new Meteor.Error(404, 'Instructional topic not found');
      const entries = await ordered(groups.map(group => group.representatives[0]!));
      await readable(state.current);
      return { snapshotId: state.current!, total: state.total!, clusters: groups.map(({ id, label, count, subgroupCount }, i) => ({
        id, label, count, subgroupCount, representative: entries[i]!,
      })) };
    },
    async listSparcInstructionalComponents(this: { userId?: string | null }, params: { snapshotId?: string; clusterId?: string; cursor?: string } = {}) {
      await authorize(this.userId);
      if (!params || typeof params !== 'object' || Array.isArray(params) || Object.keys(params).some(key => !['snapshotId', 'clusterId', 'cursor'].includes(key))) throw new Meteor.Error(400, 'Invalid instructional library request');
      const validId = (id: unknown) => typeof id === 'string' && /^[a-zA-Z0-9]{1,64}$/.test(id);
      if (typeof params.snapshotId !== 'string' || !/^[a-f0-9]{24}$/.test(params.snapshotId)) throw new Meteor.Error(400, 'Invalid instructional browsing snapshot');
      await readable(params.snapshotId);
      if (typeof params.clusterId !== 'string' || !/^[a-f0-9]{24}$/.test(params.clusterId)) throw new Meteor.Error(400, 'Invalid instructional group');
      if (!await deps.browse.store.isLeaf(params.clusterId)) throw new Meteor.Error(404, 'Instructional subgroup not found');
      let cursor: BrowseMemberCursor | undefined;
      if (params.cursor !== undefined) {
        if (typeof params.cursor !== 'string' || params.cursor.length > 100) throw new Meteor.Error(400, 'Invalid group cursor');
        const [kind, score, id, extra] = params.cursor.split(','); const similarity = Number(score);
        if (!isSparcInstructionalComponentKind(kind)
          || !score || !Number.isFinite(similarity) || similarity < -1 || similarity > 1 || !validId(id) || extra !== undefined) throw new Meteor.Error(400, 'Invalid group cursor');
        cursor = { kind, similarity, assetId: id! };
      }
      const members = await deps.browse.store.members(params.clusterId, cursor), page = members.slice(0, 24), last = page.at(-1);
      const entries = await ordered(page.map(member => member.assetId));
      await readable(params.snapshotId);
      return { entries: entries.map(entry => ({ ...entry, clusterId: params.clusterId! })), nextCursor: members.length > 24 && last ? `${last.kind},${last.similarity},${last.assetId}` : null };
    },
  };
}
