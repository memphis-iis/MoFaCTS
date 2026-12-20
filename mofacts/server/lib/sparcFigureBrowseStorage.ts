import { Mongo, MongoInternals } from 'meteor/mongo';
import type { ClientSession } from 'mongodb';
import { randomBytes } from 'node:crypto';
import { collectionMongoName } from '../../common/collectionOwnership';
import { SPARC_FIGURE_LIBRARY_SETTINGS } from '../../common/lib/sparcFigureLibrary';
import { SPARC_INSTRUCTIONAL_COMPONENT_KINDS, isSparcInstructionalComponentKind } from '../../common/lib/sparcInstructionalLibrary';
import type { InstructionalLibraryEntry } from './sparcInstructionalLibraryStorage';
import { BrowseLeaseLost, BROWSE_LEASE_MS, SPARC_FIGURE_BROWSE_VERSION, type BrowseMember, type BrowseGroup, type BrowseState,
  type BrowseSource, type BrowseMemberCursor, type SparcFigureBrowseStore } from './sparcFigureBrowseService';

type BrowseDoc = Partial<BrowseState> & {
  _id: string; kind: 'state' | 'change' | 'assignment' | 'group' | 'snapshot' | 'member';
  owner?: string; leaseUntil?: Date; assetId?: string; presentationOnly?: boolean; member?: BrowseMember; group?: BrowseGroup;
  snapshotId?: string; expiresAt?: Date;
};
export const SparcFigureBrowse = new Mongo.Collection<BrowseDoc>(collectionMongoName('SparcFigureBrowse'));
export const visibleInstructionalComponents = { $or: [
  { kind: 'image' as const, ready: true },
  { kind: { $in: SPARC_INSTRUCTIONAL_COMPONENT_KINDS.filter(kind => kind !== 'image') } },
] };
const size = SPARC_FIGURE_LIBRARY_SETTINGS.batchSize;
export async function ensureSparcFigureBrowseIndexes() {
  const raw = SparcFigureBrowse.rawCollection();
  await raw.createIndex({ kind: 1, assetId: 1 });
  await raw.createIndex({ kind: 1, 'member.topicId': 1 });
  await raw.createIndex({ kind: 1, 'member.clusterId': 1 });
  await raw.createIndex({ kind: 1, 'group.topicId': 1, 'group.level': 1 });
  await raw.createIndex({ kind: 1, 'group.level': 1 });
  await raw.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await raw.updateOne({ _id: 'state' }, { $setOnInsert: { kind: 'state', revision: 0 } }, { upsert: true });
}

export async function withInstructionalTransaction(work: (session: ClientSession) => Promise<void>) {
  const session = MongoInternals.defaultRemoteCollectionDriver().mongo.client.startSession();
  try { await session.withTransaction(() => work(session), { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } }); }
  finally { await session.endSession(); }
}

/** Coalesced by ID. Each writer queues its changes in its own catalog transaction. */
export async function recordBrowseChanges(session: ClientSession, ids: string[], change: 'addition' | 'mutation' | 'presentation') {
  if (!ids.length) return;
  const raw = SparcFigureBrowse.rawCollection();
  await raw.updateOne({ _id: 'state' }, {
    $inc: { revision: 1 }, ...(change !== 'addition' ? { $set: { blocked: true } } : {}), $setOnInsert: { kind: 'state' },
  }, { upsert: true, session });
  // A text edit must never downgrade an outstanding insertion or removal.
  await raw.bulkWrite(ids.map(assetId => ({ updateOne: { filter: { _id: 'change:' + assetId },
    update: change === 'presentation'
      ? { $setOnInsert: { kind: 'change' as const, assetId, presentationOnly: true } }
      : { $set: { kind: 'change' as const, assetId, presentationOnly: false } },
    upsert: true } })), { session });
}

async function batches<T>(items: T[], work: (batch: T[]) => Promise<void>) {
  for (let i = 0; i < items.length; i += size) await work(items.slice(i, i + size));
}

export function createSparcFigureBrowseStore(library: Mongo.Collection<InstructionalLibraryEntry>): SparcFigureBrowseStore {
  const raw = SparcFigureBrowse.rawCollection();
  const source = library.rawCollection();
  const held = (owner: string) => ({ _id: 'state', owner, leaseUntil: { $gt: new Date() } });
  const until = () => new Date(Date.now() + BROWSE_LEASE_MS);
  const memberRows = async (ids: string[], topics: boolean) => {
    const result: BrowseMember[] = [];
    await batches(ids, async batch => {
      const filter = topics ? { 'member.topicId': { $in: batch } } : { _id: { $in: batch.map(id => 'item:' + id) } };
      for await (const doc of raw.find({ kind: 'assignment', ...filter }).batchSize(size)) result.push(doc.member!);
    });
    return result;
  };
  return {
    async state() {
      const doc = await raw.findOne({ _id: 'state' });
      if (!doc || !Number.isSafeInteger(doc.revision) || doc.revision! < 0) throw new Error('Invalid instructional browse state');
      return { ...doc, revision: doc.revision! };
    },
    async claim(owner) {
      const result = await raw.updateOne({ _id: 'state', $or: [{ owner: { $exists: false } }, { leaseUntil: { $lte: new Date() } }] },
        { $set: { owner, leaseUntil: until() } });
      return result.matchedCount === 1;
    },
    async renew(owner) { return (await raw.updateOne(held(owner), { $set: { leaseUntil: until() } })).matchedCount === 1; },
    async release(owner) { await raw.updateOne({ _id: 'state', owner }, { $unset: { owner: '', leaseUntil: '' } }); },
    async markFailed(owner, revision) {
      await raw.updateOne({ ...held(owner), revision }, { $set: { failed: revision } });
    },
    async changes(initial) {
      const changed: string[] = [], presentation: string[] = [];
      if (initial) {
        for await (const row of source.find(visibleInstructionalComponents, { projection: { _id: 1 } }).batchSize(size)) changed.push(row._id);
      } else {
        for await (const doc of raw.find({ kind: 'change' }).batchSize(size)) {
          (doc.presentationOnly ? presentation : changed).push(doc.assetId!);
        }
      }
      return { changed: changed.sort(), presentation };
    },
    async seedLabels(state) {
      // One-time conversion of the former snapshot. Only exact matching inputs can reuse a label.
      const cache = new Map<string, string>();
      if (!state.current || state.algorithm) return cache;
      type Label = { id: string; label: string };
      type Old = { snapshot: { clusters: (Label & { subclusters: Label[] })[]; labelInputs: Record<string, { key: string }> } };
      const old = await raw.findOne<Old>({ _id: state.current, kind: 'snapshot', 'snapshot.algorithm': SPARC_FIGURE_BROWSE_VERSION });
      if (old) for (const t of old.snapshot.clusters) for (const g of [t, ...t.subclusters]) {
        cache.set(old.snapshot.labelInputs[g.id]!.key, g.label);
      }
      return cache;
    },
    async sourcePage(after, ids) {
      if (ids && ids.length > size) throw new Error('Oversized browse vector page');
      return source.find<BrowseSource>({ ...visibleInstructionalComponents, _id: ids ? { $in: ids } : { $gt: after } },
        { projection: { _id: 1, kind: 1, embeddingVersion: 1, embeddingModel: 1, embedding: 1 } }).sort({ _id: 1 }).limit(size).toArray();
    },
    async targets(ids) {
      const rows = await source.find({ ...visibleInstructionalComponents, _id: { $in: ids } },
        { projection: { _id: 1, kind: 1, situation: 1, requirements: 1 } }).toArray();
      return new Map(rows.map(row => {
        const target = 'situation' in row ? JSON.parse(row.situation).target : JSON.parse(row.requirements);
        const authored = target.selectedMisconception ?? target;
        return [row._id, row.kind === 'image' ? target.texts : Array.isArray(authored) ? authored : [authored.text]];
      }));
    },
    assignments: ids => memberRows(ids, false),
    topicMembers: ids => memberRows(ids, true),
    async groups(topicIds) {
      const result: BrowseGroup[] = [];
      await batches(topicIds, async batch => {
        for await (const doc of raw.find({ kind: 'group', 'group.topicId': { $in: batch } }).batchSize(size)) result.push(doc.group!);
      });
      return result;
    },
    async level(topicId) {
      const filter = topicId ? { 'group.level': 'subgroup', 'group.topicId': topicId } : { 'group.level': 'topic' };
      const docs = await raw.find({ kind: 'group', ...filter }).toArray();
      return docs.map(d => d.group!).sort((a, b) => a.label.localeCompare(b.label) || a.id.localeCompare(b.id));
    },
    async isLeaf(id) { return !!await raw.findOne({ _id: 'group:' + id, 'group.level': 'subgroup' }, { projection: { _id: 1 } }); },
    async publish(owner, state, patch) {
      const current = randomBytes(12).toString('hex');
      await withInstructionalTransaction(async session => {
        // Nothing is exposed unless the final owner and revision check commits.
        if (patch.initial) {
          await raw.deleteMany({ kind: { $in: ['assignment', 'group'] } }, { session });
          if (state.current && !state.algorithm) await raw.updateMany({ snapshotId: state.current },
            { $set: { expiresAt: new Date(Date.now() + 1800000) } }, { session });
        }
        const remove = [...patch.removeMembers.map(id => 'item:' + id), ...patch.removeGroups.map(id => 'group:' + id)];
        await batches(remove, async batch => { await raw.deleteMany({ _id: { $in: batch } }, { session }); });
        const write = async (docs: BrowseDoc[]) => {
          await raw.bulkWrite(docs.map(doc => ({ replaceOne: { filter: { _id: doc._id }, replacement: doc, upsert: true } })), { session });
        };
        await batches(patch.members, batch => write(batch.map(member => ({ _id: 'item:' + member.assetId, kind: 'assignment', member }))));
        await batches(patch.groups, batch => write(batch.map(group => ({ _id: 'group:' + group.id, kind: 'group', group }))));
        await raw.deleteMany({ kind: 'change' }, { session });
        const result = await raw.updateOne({ ...held(owner), revision: state.revision }, {
          $set: { current, published: state.revision, algorithm: SPARC_FIGURE_BROWSE_VERSION, total: patch.total },
          $unset: { blocked: '', failed: '' },
        }, { session });
        if (result.matchedCount !== 1) throw new BrowseLeaseLost('Instructional index publication superseded');
      });
      return true;
    },
    async members(clusterId, cursor) {
      // Read the existing component type from its owner. Cached membership keeps
      // only semantic assignment; changing display order needs no re-clustering.
      const rows = await raw.aggregate<BrowseMemberCursor>([
        { $match: { kind: 'assignment', 'member.clusterId': clusterId } },
        { $lookup: { from: collectionMongoName('SparcInstructionalLibrary'), localField: 'member.assetId', foreignField: '_id',
          pipeline: [{ $project: { _id: 0, kind: 1 } }], as: 'component' } },
        { $unwind: { path: '$component', preserveNullAndEmptyArrays: true } },
        { $project: { _id: 0, assetId: '$member.assetId', similarity: '$member.similarity', kind: '$component.kind' } },
        ...(cursor ? [{ $match: { $or: [
          { kind: { $gt: cursor.kind } },
          { kind: cursor.kind, similarity: { $lt: cursor.similarity } },
          { kind: cursor.kind, similarity: cursor.similarity, assetId: { $gt: cursor.assetId } },
        ] } }] : []),
        { $sort: { kind: 1, similarity: -1, assetId: 1 } },
        { $limit: SPARC_FIGURE_LIBRARY_SETTINGS.inspectionPageSize + 1 },
      ]).toArray();
      if (rows.some(row => !isSparcInstructionalComponentKind(row.kind))) {
        throw new Error('Grouped instructional component is missing or has an invalid type');
      }
      return rows;
    },
  };
}
