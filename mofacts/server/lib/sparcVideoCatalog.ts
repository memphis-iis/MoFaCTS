import { stableMoveJson } from '../../../learning-components/runtime/sparcMoveLibraryContract';
import { Mongo } from 'meteor/mongo';
import { collectionMongoName } from '../../common/collectionOwnership';
import { SparcInstructionalLibrary } from './sparcInstructionalLibraryStorage';
import { recordBrowseChanges, withInstructionalTransaction } from './sparcFigureBrowseStorage';
import { withSparcFigureLibraryLock } from './sparcFigureLibraryStorage';
import { parseSparcVideoSegment, type SparcVideoSegment } from '../../../learning-components/runtime/sparcVideo';
import { searchSparcVideo, fetchSparcVideoCaptions } from './sparcVideoProviders';
import { createSparcVideoCatalog, type VideoSource, type VideoTargetState, type VideoCatalogStore } from './sparcVideoCatalogService';
import { isSparcAdministrativeRemoval, readSparcAdministrativeRemovals } from './sparcLibraryCurationStorage';
import { sparcContentUseKeys } from './sparcContentUse';
export { sparcVideoCatalogTargets } from './sparcVideoCatalogService';
const Sources = new Mongo.Collection<VideoSource>(collectionMongoName('SparcVideoTranscripts'));
const Targets = new Mongo.Collection<VideoTargetState>(collectionMongoName('SparcVideoCatalogTargets'));

/** Preparation artifacts are separate from the single shared instructional content collection. */
export async function ensureSparcVideoCatalogIndexes() {
  await Targets.rawCollection().createIndex({ tdfId: 1, pageId: 1, targetId: 1 });
  await SparcInstructionalLibrary.rawCollection().createIndex({ kind: 1, embeddingVersion: 1, embeddingModel: 1, 'content.video.language': 1, _id: 1 });
}
export function createMongoSparcVideoCatalog(deps: Pick<Parameters<typeof createSparcVideoCatalog>[0], 'credentials' | 'embed'>) {
  const store: VideoCatalogStore = {
    target: async id => await Targets.findOneAsync(id) ?? undefined,
    source: async id => await Sources.findOneAsync(id) ?? undefined,
    async insertTarget(value) { await Targets.rawCollection().updateOne({ _id: value._id }, { $setOnInsert: value }, { upsert: true }); },
    async insertSource(value) { await Sources.rawCollection().updateOne({ _id: value._id }, { $setOnInsert: value }, { upsert: true }); },
    async updateSource(id, value) { await Sources.updateAsync(id, { $set: value }); },
    async segmentIds(ids) { return ids.length ? [...(await SparcInstructionalLibrary.find({ _id: { $in: ids } }, { fields: { _id: 1 } }).fetchAsync()).map(row => row._id), ...await readSparcAdministrativeRemovals(ids)] : []; },
    async insertSegments(entries) {
      if (!entries.length) return;
      await withInstructionalTransaction(async session => {
        const saved = await SparcInstructionalLibrary.rawCollection().bulkWrite(entries.map(entry => ({
          updateOne: { filter: { _id: entry._id }, update: { $setOnInsert: {
            ...entry, contentUseKeys: sparcContentUseKeys(entry.content, entry._id),
          } }, upsert: true },
        })), { session });
        await recordBrowseChanges(session, Object.keys(saved.upsertedIds).map(i => entries[Number(i)]!._id), 'addition');
      });
    },
    async associate(ids, target) {
      if (ids.length) await SparcInstructionalLibrary.rawCollection().updateMany({ _id: { $in: ids } },
        { $addToSet: { origins: { tdfId: target.tdfId, pageId: target.pageId, targetId: target.targetId, targetKind: target.targetKind, text: target.text } } });
    },
    withLock: withSparcFigureLibraryLock,
  };
  return createSparcVideoCatalog({ ...deps, store, search: searchSparcVideo, captions: fetchSparcVideoCaptions,
    wait: ms => new Promise(resolve => setTimeout(resolve, ms)) });
}

/** One indexed batch per candidate page; deliberately removed sources cannot be selected. */
export async function sparcVideoReuseStatus(videos: readonly SparcVideoSegment[]): Promise<Map<string, boolean>> {
  for (const video of videos) parseSparcVideoSegment(video);
  const rows = videos.length ? await SparcInstructionalLibrary.find({ kind: 'video', _id: { $in: videos.map(video => video.segmentId) } },
    { fields: { _id: 1, 'content.video': 1 } }).fetchAsync() : [];
  const byId = new Map(rows.map(row => [row._id, row]));
  const result = new Map<string, boolean>();
  for (const video of videos) {
    const entry = byId.get(video.segmentId);
    if (!entry && await isSparcAdministrativeRemoval(video.segmentId)) { result.set(video.segmentId, false); continue; }
    if (!entry || !('content' in entry) || stableMoveJson(entry.content.video) !== stableMoveJson(video)) throw new Error('Saved video catalog passage is missing or changed');
    result.set(video.segmentId, true);
  }
  return result;
}
