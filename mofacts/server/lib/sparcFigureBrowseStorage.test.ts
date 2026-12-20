import { SPARC_INSTRUCTIONAL_NEED_VERSION } from '../../../learning-components/runtime/sparcInstructionalNeed';
import { strict as assert } from 'node:assert';
import { createSparcFigureBrowseStore, SparcFigureBrowse, ensureSparcFigureBrowseIndexes, recordBrowseChanges, withInstructionalTransaction } from './sparcFigureBrowseStorage';
import { SparcFigureLibrary } from './sparcFigureLibraryStorage';
import { SparcInstructionalLibrary } from './sparcInstructionalLibraryStorage';
import { type BrowsePatch } from './sparcFigureBrowseService';
import { SPARC_VIDEO_EMBEDDING_VERSION } from '../../../learning-components/runtime/sparcVideo';

// Supported isolated Meteor/Mongo environment only; never run against the localhost learner database.
describe('SPARC persistent browse Mongo index', function() {
  const store = createSparcFigureBrowseStore(SparcInstructionalLibrary);
  const owner = 'test-browse-owner';
  beforeEach(async () => { await ensureSparcFigureBrowseIndexes(); });
  afterEach(async () => {
    await store.release(owner);
    await SparcFigureLibrary.removeAsync({ _id: /^test-browse-source-/ });
    await SparcFigureBrowse.removeAsync({ _id: /^(item|change):test-browse-source-/ });
  });
  it('rolls back the source and notification together', async () => {
    const before = await store.state();
    const id = 'test-browse-source-rollback';
    await assert.rejects(withInstructionalTransaction(async session => {
      await SparcFigureLibrary.rawCollection().insertOne({ _id: id, kind: 'image', embeddingVersion: SPARC_INSTRUCTIONAL_NEED_VERSION,
        version: 'test', imageModel: 'test', embeddingModel: 'test', dimensions: 2, embedding: [1, 0],
        situation: '{}', ready: true, createdAt: new Date() }, { session });
      await recordBrowseChanges(session, [id], 'addition');
      throw new Error('abort test');
    }), /abort test/);
    assert.equal(await SparcFigureLibrary.findOneAsync(id), undefined);
    assert.ok(!(await store.changes(false)).changed.includes(id));
    assert.equal((await store.state()).revision, before.revision);
  });
  it('checks ownership, rolls back stale publication, and pages current members by kind and score', async function() {
    const entry = { _id: 'test-browse-source-a', kind: 'image' as const, embeddingVersion: SPARC_INSTRUCTIONAL_NEED_VERSION, version: 'synthetic-version', imageModel: 'synthetic-model', embeddingModel: 'synthetic-embedding',
      dimensions: 2, embedding: [1, 0], situation: JSON.stringify({ target: { texts: ['Concept'] }, assistance: 1, evidence: [] }), ready: true, createdAt: new Date() };
    await SparcFigureLibrary.insertAsync(entry);
    await SparcFigureLibrary.insertAsync({ ...entry, _id: 'test-browse-source-b' });
    const videoId = 'test-browse-source-video';
    await SparcInstructionalLibrary.insertAsync({ _id: videoId, kind: 'video', version: SPARC_VIDEO_EMBEDDING_VERSION,
      embeddingVersion: SPARC_VIDEO_EMBEDDING_VERSION, embeddingModel: 'synthetic-embedding', embedding: [1, 0],
      content: { text: 'A coherent instructional passage.', video: { segmentId: 'a'.repeat(64), videoId: 'abcdefghijk',
        startSeconds: 5, endSeconds: 25, transcript: 'A coherent instructional passage.', language: 'en', title: 'Speciation', channel: 'Teaching' } },
      createdAt: new Date(), requirements: JSON.stringify({ text: 'A coherent instructional passage.' }), move: 'catalog-video', target: 'Species diverge.' });
    const source = await store.sourcePage('test-browse-source-');
    assert.ok(source.some(row => row._id === entry._id));
    assert.ok(source.some(row => row._id === videoId && row.kind === 'video'));
    const state = await store.state();
    assert.equal(await store.claim(owner), true);
    assert.equal(await store.claim('other'), false);
    assert.equal(await store.renew('other'), false);
    const members = [entry._id, 'test-browse-source-b', videoId].map((assetId,i) => ({
      topicId: 'test-topic', clusterId: 'test-cluster', assetId, similarity: [.9, .8, .99][i]!,
    }));
    const patch: BrowsePatch = { initial: false, total: 3, members, groups: [], removeMembers: [], removeGroups: [] };
    await assert.rejects(store.publish('other', state, patch), /superseded/);
    assert.equal((await store.assignments([entry._id])).length, 0);
    await assert.rejects(store.publish(owner, { ...state, revision: state.revision + 1 }, patch), /superseded/);
    assert.equal((await store.assignments([entry._id])).length, 0);
    // Isolate fixture memberships from any other catalog state in this test environment.
    await SparcFigureBrowse.rawCollection().insertMany(members.map(member => ({
      _id: 'item:' + member.assetId, kind: 'assignment' as const, member,
    })));
    const page = await store.members('test-cluster');
    assert.deepEqual(page.map(m => m.similarity), [.9, .8, .99]);
    assert.deepEqual(page.map(m => m.kind), ['image', 'image', 'video']);
    assert.deepEqual((await store.members('test-cluster', page[1])).map(m => m.assetId), [videoId]);
    assert.deepEqual(await store.members('test-cluster', page[2]), []);
  });
});
