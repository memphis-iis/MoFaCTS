import { strict as assert } from 'node:assert';
import { createSparcInstructionalBrowseMethods } from './sparcInstructionalBrowseMethods';
import { figureBrowseFixture, figureBrowseRows } from '../lib/sparcFigureBrowseService.test';
import type { InstructionalComponentSummary } from '../lib/sparcInstructionalBrowseStorage';
import { SPARC_FIGURE_BROWSE_VERSION, indexSparcFigureBrowse } from '../lib/sparcFigureBrowseService';
import { SPARC_VIDEO_EMBEDDING_VERSION } from '../../../learning-components/runtime/sparcVideo';

describe('Unified instructional component browsing', () => {
  it('returns saved videos in subgroups and accepts their continuation cursors', async () => {
    const rows = figureBrowseRows(2).map(row => ({ ...row, kind: 'video', embeddingVersion: SPARC_VIDEO_EMBEDDING_VERSION, embedding: [1, 0] }));
    const f = figureBrowseFixture(rows);
    const entries = rows.map(row => ({ id: row._id, kind: 'video', content: { text: 'Species diverge.' },
      target: 'Species diverge.', move: 'catalog-video', createdAt: new Date(0) }));
    const methods = createSparcInstructionalBrowseMethods({ getMethodAuthorizationDeps: () => ({ userIsInRoleAsync: async id => id === 'admin' }),
      browse: f.deps, inspect: async ids => entries.filter(entry => ids.includes(entry.id)) });
    await assert.rejects(methods.getSparcLibraryClusters.call({ userId: 'admin' }), /index is updating/);
    assert.equal(f.labels(), 0);
    await indexSparcFigureBrowse(f.deps);
    const overview = await methods.getSparcLibraryClusters.call({ userId: 'admin' });
    const children = await methods.getSparcLibraryClusters.call({ userId: 'admin' }, {
      snapshotId: overview.snapshotId, topicId: overview.clusters[0]!.id,
    });
    assert.ok(children.clusters.every(leaf => leaf.representative));
    const params = { snapshotId: overview.snapshotId, clusterId: children.clusters[0]!.id };
    const first = await methods.listSparcInstructionalComponents.call({ userId: 'admin' }, params);
    assert.deepEqual(first.entries.map(entry => entry.id), rows.map(row => row._id));
    const next = await methods.listSparcInstructionalComponents.call({ userId: 'admin' }, { ...params, cursor: `video,1,${rows[0]!._id}` });
    assert.deepEqual(next.entries.map(entry => entry.id), [rows[1]!._id]);
    assert.equal(JSON.stringify(first).includes('embedding'), false);
  });
  it('groups text and images together, pages by type then center distance, restores current images and rejects unsafe reads', async () => {
    const rows = figureBrowseRows(60).map((row, i) => ({ ...row, kind: i % 3 ? 'explanation' : 'image', version: i % 2 ? 'primitive-v1' : 'image-v1', embedding: i % 2 ? [0, 1] : [1, 0] }));
    const f = figureBrowseFixture(rows);
    const publicEntries = new Map(rows.map((row, i) => [row._id, { id: row._id, kind: i % 3 ? 'explanation' : 'image',
      ...(i % 3 ? { content: { text: 'Complete instructional explanation.' } } : { image: { assetId: row._id, description: 'Saved instructional image.', createdAt: new Date(0).toISOString(), model: 'synthetic' } }),
      target: 'kc', move: 'move', createdAt: new Date(0) } as InstructionalComponentSummary]));
    const methods = createSparcInstructionalBrowseMethods({ getMethodAuthorizationDeps: () => ({ userIsInRoleAsync: async id => id === 'admin' }),
      browse: f.deps, inspect: async ids => ids.map(id => publicEntries.get(id)!).filter(Boolean) });
    await assert.rejects(methods.getSparcLibraryClusters.call({ userId: 'admin' }), /index is updating/);
    assert.equal(f.labels(), 0);
    await indexSparcFigureBrowse(f.deps);
    const overview = await methods.getSparcLibraryClusters.call({ userId: 'admin' });
    assert.equal(overview.total, 60); assert.equal(overview.clusters.length, 2);
    assert.ok(overview.clusters.every(topic => topic.subgroupCount === 1 && !('subclusters' in topic)));
    await assert.rejects(methods.listSparcInstructionalComponents.call({ userId: 'admin' }, { snapshotId: overview.snapshotId }), /Invalid instructional group/);
    await assert.rejects(methods.listSparcInstructionalComponents.call({ userId: 'admin' }), /snapshot/);
    await assert.rejects(methods.listSparcInstructionalComponents.call({ userId: 'admin' }, { snapshotId: overview.snapshotId, clusterId: overview.clusters[0]!.id }), /subgroup not found/);
    const children = await methods.getSparcLibraryClusters.call({ userId: 'admin' }, {
      snapshotId: overview.snapshotId, topicId: overview.clusters[0]!.id,
    });
    assert.ok(children.clusters.every(leaf => leaf.representative));
    const params = { snapshotId: overview.snapshotId, clusterId: children.clusters[0]!.id };
    const first = await methods.listSparcInstructionalComponents.call({ userId: 'admin' }, params);
    assert.equal(first.entries.length, 24); assert.ok(first.nextCursor);
    assert.ok(first.entries.some(entry => entry.kind === 'image')); assert.ok(first.entries.some(entry => entry.kind === 'explanation'));
    assert.ok(first.entries.every(entry => entry.clusterId === params.clusterId));
    assert.equal(JSON.stringify(first).includes('embedding'), false);
    const next = await methods.listSparcInstructionalComponents.call({ userId: 'admin' }, { ...params, cursor: first.nextCursor! });
    assert.equal(next.entries.length, 6); assert.equal(next.nextCursor, null);
    assert.ok(next.entries.every(entry => !first.entries.some(prior => prior.id === entry.id)));
    const combined = [...first.entries, ...next.entries];
    assert.deepEqual(combined.map(entry => entry.kind), [...combined].sort((a, b) => a.kind.localeCompare(b.kind)).map(entry => entry.kind));
    assert.ok(next.entries.every(entry => entry.kind === 'image'), 'Later types must remain after earlier types across page boundaries');
    const representative = overview.clusters.find(cluster => cluster.representative.kind === 'image');
    assert.ok(representative, 'Fixture must exercise a real image representative');
    if (representative) {
      const entry = publicEntries.get(representative.representative.id)!;
      entry.image = { ...entry.image!, description: 'Corrected figure description.' };
      const updated = await methods.getSparcLibraryClusters.call({ userId: 'admin' });
      assert.equal(updated.snapshotId, overview.snapshotId); assert.equal(updated.clusters.find(cluster => cluster.id === representative.id)!.representative.image!.description, 'Corrected figure description.');
    }
    for (const userId of [null, 'student']) {
      await assert.rejects(methods.getSparcLibraryClusters.call({ userId }), /Must be logged in|Permission denied/);
      await assert.rejects(methods.listSparcInstructionalComponents.call({ userId }, params), /Must be logged in|Permission denied/);
    }
    await assert.rejects(methods.listSparcInstructionalComponents.call({ userId: 'admin' }, { ...params, cursor: '$invalid' }), /cursor/);
    for (const cursor of [`0.9,${rows[0]!._id}`, `unknown,0.9,${rows[0]!._id}`, `image,NaN,${rows[0]!._id}`]) {
      await assert.rejects(methods.listSparcInstructionalComponents.call({ userId: 'admin' }, { ...params, cursor }), /cursor/);
    }
    await assert.rejects(methods.listSparcInstructionalComponents.call({ userId: 'admin' }, { ...params, clusterId: 'f'.repeat(24) }), /not found/);
    await assert.rejects(methods.listSparcInstructionalComponents.call({ userId: 'admin' }, { ...params, after: 'unused' } as any), /Invalid instructional library request/);
    f.invalidate(); await assert.rejects(methods.listSparcInstructionalComponents.call({ userId: 'admin' }, params), /library changed/);
  });
  it('hydrates larger hierarchies in bounded inspection batches and rejects flat snapshots', async () => {
    const rows = figureBrowseRows(27), f = figureBrowseFixture(rows);
    const entries = rows.map(row => ({ id: row._id, kind: 'explanation', content: { text: 'Instructional explanation.' },
      target: 'kc', move: 'move', createdAt: new Date(0) } as InstructionalComponentSummary));
    const snapshotId = 'a'.repeat(24);
    Object.assign(f.state, { current: snapshotId, published: 0, algorithm: SPARC_FIGURE_BROWSE_VERSION, total: 27 });
    for (const [i, entry] of entries.entries()) {
      const topicId = (100 + Math.floor(i / 9)).toString(16).padStart(24, '0'), id = i.toString(16).padStart(24, '0');
      const leaf = { id, topicId, level: 'subgroup' as const, count: 1, subgroupCount: 0, label: 'Detail', labelKey: id, representatives: [entry.id] };
      f.groups.set(id, leaf);
      if (!(i % 9)) f.groups.set(topicId, { ...leaf, id: topicId, level: 'topic', count: 9, subgroupCount: 9 });
    }
    const batchSizes: number[] = [];
    const methods = createSparcInstructionalBrowseMethods({ getMethodAuthorizationDeps: () => ({ userIsInRoleAsync: async id => id === 'admin' }),
      browse: f.deps, inspect: async ids => { assert.ok(ids.length <= 24); batchSizes.push(ids.length); return ids.map(id => entries.find(entry => entry.id === id)!); } });
    const result = await methods.getSparcLibraryClusters.call({ userId: 'admin' });
    assert.deepEqual(batchSizes, [3]);
    assert.equal(result.clusters.length, 3);
    const params = { snapshotId, topicId: result.clusters[0]!.id };
    const children = await methods.getSparcLibraryClusters.call({ userId: 'admin' }, params);
    assert.equal(children.clusters.length, 9);
    assert.deepEqual(batchSizes, [3, 9]);
    assert.equal(f.labels(), 0);
    await assert.rejects(methods.getSparcLibraryClusters.call({ userId: 'student' }, params), /Permission denied/);
    await assert.rejects(methods.getSparcLibraryClusters.call({ userId: 'admin' }, { ...params, topicId: 'bad' }), /Invalid/);
    f.invalidate(false);
    f.state.failed = f.state.revision;
    await assert.rejects(methods.getSparcLibraryClusters.call({ userId: 'admin' }), /indexing failed/);
    delete f.state.failed;
    f.state.algorithm = 'spherical-kmeans-silhouette-v3';
    await assert.rejects(methods.listSparcInstructionalComponents.call({ userId: 'admin' }, { snapshotId, clusterId: children.clusters[0]!.id }), /library changed/);
  });
});
