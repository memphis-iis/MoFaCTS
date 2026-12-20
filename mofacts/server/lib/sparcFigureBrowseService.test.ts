import { SPARC_VIDEO_EMBEDDING_VERSION } from '../../../learning-components/runtime/sparcVideo';
import { SPARC_INSTRUCTIONAL_NEED_VERSION } from '../../../learning-components/runtime/sparcInstructionalNeed';
import { strict as assert } from 'node:assert';
import { indexSparcFigureBrowse, browseStatus, SPARC_FIGURE_BROWSE_VERSION, parseSparcClusterLabels,
  type BrowseGroup, type BrowseMember, type BrowsePatch, type BrowseLabelInput, type BrowseState,
  type BrowseSource, type SparcFigureBrowseStore } from './sparcFigureBrowseService';
import { SPARC_FIGURE_LIBRARY_SETTINGS } from '../../common/lib/sparcFigureLibrary';

type FixtureRow = BrowseSource & { targetTexts: string[] };
export function figureBrowseFixture(input: FixtureRow[]) {
  const rows = [...input], members: BrowseMember[] = [], groups = new Map<string, BrowseGroup>();
  const state: BrowseState = { revision: 0 };
  const changes = new Set<string>(), writes: BrowsePatch[] = [];
  let owner: string | undefined, labels = 0;
  const store: SparcFigureBrowseStore = {
    async state() { return { ...state }; },
    async claim(id) { if (owner) return false; owner = id; return true; },
    async renew(id) { return owner === id; },
    async release(id) { if (owner === id) owner = undefined; },
    async markFailed(id, revision) { if (id === owner && state.revision === revision) state.failed = revision; },
    async changes(initial) { return { changed: initial ? rows.map(r => r._id) : [...changes], presentation: [] }; },
    async seedLabels() { return new Map(); },
    async assignments(ids) { return members.filter(m => ids.includes(m.assetId)); },
    async topicMembers(ids) { return members.filter(m => ids.includes(m.topicId)); },
    async groups(ids) { return [...groups.values()].filter(g => ids.includes(g.topicId)); },
    async level(id) { return [...groups.values()].filter(g => id ? g.level === 'subgroup' && g.topicId === id : g.level === 'topic'); },
    async isLeaf(id) { return groups.get(id)?.level === 'subgroup'; },
    async targets(ids) { return new Map(rows.filter(r => ids.includes(r._id)).map(r => [r._id, r.targetTexts])); },
    async sourcePage(afterId, ids) {
      assert.ok(!ids || ids.length <= 100);
      return rows.filter(row => ids ? ids.includes(row._id) : row._id > afterId)
        .sort((a, b) => a._id.localeCompare(b._id)).slice(0, 100);
    },
    async publish(id, before, patch) {
      if (owner !== id || before.revision !== state.revision) return false;
      writes.push(patch);
      if (patch.initial) { groups.clear(); members.length = 0; }
      for (const key of patch.removeGroups) groups.delete(key);
      for (const group of patch.groups) groups.set(group.id, group);
      const remove = new Set([...patch.removeMembers, ...patch.members.map(m => m.assetId)]);
      members.splice(0, members.length, ...members.filter(m => !remove.has(m.assetId)), ...patch.members);
      state.current = writes.length.toString(16).padStart(24, '0');
      state.published = state.revision; state.algorithm = SPARC_FIGURE_BROWSE_VERSION;
      state.total = patch.total; delete state.failed; delete state.blocked; changes.clear();
      return true;
    },
    async members(clusterId, cursor) {
      return members.filter(member => member.clusterId === clusterId)
        .map(member => ({ ...member, kind: rows.find(row => row._id === member.assetId)!.kind }))
        .filter(member => !cursor || member.kind > cursor.kind || member.kind === cursor.kind
          && (member.similarity < cursor.similarity || member.similarity === cursor.similarity && member.assetId > cursor.assetId))
        .sort((a, b) => a.kind.localeCompare(b.kind) || b.similarity - a.similarity || a.assetId.localeCompare(b.assetId))
        .slice(0, SPARC_FIGURE_LIBRARY_SETTINGS.inspectionPageSize + 1);
    },
  };
  const deps = { store, descriptions: async (ids: string[]) => new Map(ids.map(id => [id, `Teaching figure ${id}`])),
    labels: async (batch: BrowseLabelInput[]) => { labels++; return batch.map((row, index) => ({ id: row.id, label: `Broad teaching topic ${index + 1}` })); },
    progress: () => {}, yieldWork: async () => {} };
  const build = async () => {
    await indexSparcFigureBrowse(deps);
    return { snapshotId: state.current!, total: state.total!, clusters: await Promise.all((await store.level()).map(async t =>
      ({ ...t, subclusters: await store.level(t.id) }))) };
  };
  return { store, deps, rows, members, groups, state, writes, build, labels: () => labels, lose: () => { owner = undefined; },
    invalidate: (mutation = true, ids = rows.map(r => r._id)) => {
      state.revision++; state.blocked ||= mutation;
      for (const id of ids) changes.add(id);
    } };
}
export function figureBrowseRows(n: number): FixtureRow[] {
  return Array.from({ length: n }, (_, i) => ({ _id: String(i).padStart(20, '0'), kind: 'image', embeddingVersion: SPARC_INSTRUCTIONAL_NEED_VERSION, embeddingModel: 'synthetic-embedding',
    embedding: i % 2 ? [.005 * (i % 7), 1] : [1, .005 * (i % 7)], targetTexts: ['Generalized conceptual understanding.'] }));
}
describe('SPARC cached semantic figure browsing', () => {
  it('browses visual component records with the selected video transcript vector', async () => {
    const f = figureBrowseFixture([{ ...figureBrowseRows(1)[0]!, kind: 'richContent', embeddingVersion: SPARC_VIDEO_EMBEDDING_VERSION }]);
    const snapshot = await f.build();
    assert.equal(snapshot.total, 1);
    assert.equal(f.members.length, 1);
  });
  it('rebuilds outdated grouping and preserves a singleton topic in a five-figure library', async () => {
    const vectors = [[1, 0, 0], [1, .01, 0], [0, 1, 0], [.01, 1, 0], [0, 0, 1]];
    const rows = figureBrowseRows(5).map((row, i) => ({ ...row, embedding: vectors[i]! }));
    const f = figureBrowseFixture(rows);
    const original = await f.build();
    assert.deepEqual(original.clusters.map(cluster => cluster.count).sort(), [1, 2, 2]);
    f.state.algorithm = 'spherical-kmeans-silhouette-v1';
    const rebuilt = await f.build();
    assert.notEqual(rebuilt.snapshotId, original.snapshotId);
    assert.deepEqual(rebuilt.clusters.map(cluster => cluster.count).sort(), [1, 2, 2]);
    const singleton = rebuilt.clusters.find(cluster => cluster.count === 1)!;
    const members = await f.store.members(singleton.subclusters[0]!.id);
    assert.equal(members.length, 1);
    assert.equal(members[0]!.assetId, rows[4]!._id);
    assert.equal(singleton.representatives[0], rows[4]!._id);
    assert.deepEqual(await f.build(), rebuilt);
    assert.equal(f.labels(), 4);
  });
  it('streams all records, caches labels, isolates embedding spaces and orders paged members by their center', async () => {
    const f = figureBrowseFixture(figureBrowseRows(130).map((row, i) => ({ ...row, embedding: i % 2 ? [0, 1] : [1, 0] })));
    f.rows.push({ ...figureBrowseRows(1)[0]!, _id: 'different-space', embeddingModel: 'other-embedding', embedding: [1, 0, 0] });
    const snapshot = await f.build();
    assert.equal(snapshot.total, 131); assert.equal(snapshot.clusters.length, 3);
    assert.equal(f.members.length, 131);
    assert.equal(snapshot.clusters.reduce((sum, cluster) => sum + cluster.count, 0), 131);
    assert.deepEqual(await f.build(), snapshot); assert.equal(f.labels(), 2);
    const cluster = snapshot.clusters.find(group => group.count > 24)!.subclusters[0]!;
    const first = await f.store.members(cluster.id);
    assert.equal(first.length, 25);
    assert.ok(first.every((member, i) => !i || first[i - 1]!.similarity >= member.similarity));
    const last = first[23]!;
    const next = await f.store.members(cluster.id, { kind: last.kind, similarity: last.similarity, assetId: last.assetId });
    assert.ok(next.every(member => !first.slice(0, 24).some(prior => prior.assetId === member.assetId)));
    f.invalidate(); const updated = await f.build();
    assert.notEqual(updated.snapshotId, snapshot.snapshotId); assert.equal(f.labels(), 2);
  });
  it('serializes simultaneous builds and discards incomplete labels and obsolete source revisions', async () => {
    const f = figureBrowseFixture(figureBrowseRows(6));
    await Promise.all([indexSparcFigureBrowse(f.deps), indexSparcFigureBrowse(f.deps)]);
    assert.equal(f.writes.length, 1); assert.equal(f.labels(), 1);
    const malformed = figureBrowseFixture(figureBrowseRows(2));
    await assert.rejects(indexSparcFigureBrowse({ ...malformed.deps, labels: async () => [] }), /Incomplete/);
    assert.equal(malformed.members.length, 0); assert.equal(malformed.writes.length, 0);
    const changing = figureBrowseFixture(figureBrowseRows(2));
    await assert.rejects(indexSparcFigureBrowse({ ...changing.deps, labels: async batch => { changing.invalidate(); return batch.map(row => ({ id: row.id, label: 'Teaching concepts' })); } }), /changed during indexing/);
    assert.equal(changing.members.length, 0);
  });
  it('fits subgroups inside each topic and stores every component in exactly one leaf', async () => {
    const rows = figureBrowseRows(16).map((row, i) => {
      const subgroup = Math.floor(i / 4), detail = .32 + .05 * (i % 4 - 1.5);
      return { ...row, kind: i % 2 ? 'explanation' : 'image', dimensions: 4,
        embedding: subgroup < 2 ? [1, 0, subgroup ? -detail : detail, 0] : [0, 1, 0, subgroup === 2 ? detail : -detail] };
    });
    const f = figureBrowseFixture(rows), snapshot = await f.build();
    assert.equal(snapshot.clusters.length, 2);
    assert.deepEqual(snapshot.clusters.map(topic => topic.subclusters.length), [2, 2]);
    const leafIds = snapshot.clusters.flatMap(topic => topic.subclusters.map(leaf => leaf.id));
    assert.equal(new Set(leafIds).size, 4);
    assert.equal(f.members.length, 16);
    assert.equal(new Set(f.members.map(member => member.assetId)).size, 16);
    assert.ok(f.members.every(member => leafIds.includes(member.clusterId)));
    for (const topic of snapshot.clusters) {
      assert.equal(topic.count, topic.subclusters.reduce((sum, leaf) => sum + leaf.count, 0));
      assert.equal(f.members.filter(member => member.clusterId === topic.id).length, 0);
      for (const leaf of topic.subclusters) {
        const members = await f.store.members(leaf.id);
        assert.equal(members.length, leaf.count);
        assert.ok(members.some(member => member.assetId === leaf.representatives[0]));
        assert.deepEqual(new Set(members.map(member => member.kind)), new Set(['image', 'explanation']));
      }
    }
  });
  it('keeps small topics navigable and rejects changes before labeling', async () => {
    for (const count of [1, 2]) {
      const f = figureBrowseFixture(figureBrowseRows(count).map(row => ({ ...row, embedding: [1, 0] })));
      const snapshot = await f.build();
      assert.equal(snapshot.clusters.length, 1);
      assert.equal(snapshot.clusters[0]!.subclusters.length, 1);
      assert.equal(snapshot.clusters[0]!.subclusters[0]!.count, count);
    }
    const f = figureBrowseFixture(figureBrowseRows(8));
    await assert.rejects(indexSparcFigureBrowse({ ...f.deps, progress: stage => {
      if (stage === 'comparisons') f.invalidate();
    } }), /changed during indexing/);
    assert.equal(f.labels(), 0); assert.equal(f.members.length, 0);
  });
  it('distinguishes failed additions from pending changes and recovers on retry', async () => {
    const f = figureBrowseFixture(figureBrowseRows(1));
    assert.equal(browseStatus(f.state), 'indexing');
    const first = await f.build();
    f.rows.push(figureBrowseRows(2)[1]!);
    f.invalidate(false, [f.rows[1]!._id]);
    assert.equal(browseStatus(f.state), 'ready');
    await assert.rejects(indexSparcFigureBrowse({ ...f.deps, labels: async () => { throw new Error('offline'); } }), /offline/);
    assert.equal(browseStatus(f.state), 'failed');
    assert.equal(f.members.length, 1);
    await f.build();
    assert.equal(browseStatus(f.state), 'ready');
    assert.equal(browseStatus(f.state, first.snapshotId), 'changed');
    f.invalidate();
    assert.equal(browseStatus(f.state), 'indexing');
  });
  it('loses ownership before a second label batch and before publication', async () => {
    const f = figureBrowseFixture(figureBrowseRows(4).map((r, i) => ({ ...r, embeddingModel: String(i) })));
    const pending = new Map<string, string>();
    await assert.rejects(indexSparcFigureBrowse({ ...f.deps, labels: async batch => {
      f.lose(); return f.deps.labels(batch);
    } }, pending), /lease lost/);
    assert.equal(f.labels(), 1);
    assert.equal(f.writes.length, 0);
    assert.equal(f.state.failed, undefined);
    const publish = f.store.publish;
    f.store.publish = async (...args) => { f.lose(); return publish(...args); };
    await assert.rejects(indexSparcFigureBrowse(f.deps, pending), /publication rejected/);
    assert.equal(f.writes.length, 0);
    f.store.publish = publish;
    await indexSparcFigureBrowse(f.deps, pending);
    assert.equal(f.labels(), 2);
    assert.equal(f.members.length, 4);
  });
  it('updates only changed records and removes obsolete groups after a bridge and split', async () => {
    const f = figureBrowseFixture(figureBrowseRows(188).map((row,i) => ({ ...row, embedding: i % 2 ? [0,1] : [1,0] })));
    await f.build();
    const added = { ...f.rows[0]!, _id: 'new' };
    f.rows.push(added); f.invalidate(false, ['new']);
    await f.build();
    assert.deepEqual(f.writes.at(-1)!.members.map(m => m.assetId), ['new']);
    assert.equal(f.writes.at(-1)!.groups.length, 2);
    assert.equal(f.labels(), 1);
    const bridge = figureBrowseFixture(figureBrowseRows(2).map((r,i) => ({ ...r, embedding: [Math.cos(i),Math.sin(i)] })));
    assert.equal((await bridge.build()).clusters.length, 2);
    bridge.rows.push({ ...added, embedding: [Math.cos(.5),Math.sin(.5)] });
    bridge.invalidate(false, ['new']);
    assert.equal((await bridge.build()).clusters.length, 1);
    bridge.rows.pop(); bridge.invalidate(true, ['new']);
    assert.equal((await bridge.build()).clusters.length, 2);
    assert.equal(bridge.members.length, 2);
    assert.equal(bridge.groups.size, 4);
  });
  it('uses distinct leaf examples for a topic and re-labels only changed inputs', async () => {
    const rows = figureBrowseRows(8).map((row, i) => ({ ...row, embedding: i < 5 ? [1, 0] : [.85, .53] }));
    const f = figureBrowseFixture(rows);
    const seen: string[][] = [];
    const deps = { ...f.deps, labels: async (batch: BrowseLabelInput[]) => {
      for (const input of batch) seen.push(input.examples.map(e => e.description));
      return f.deps.labels(batch);
    } };
    await indexSparcFigureBrowse(deps);
    assert.equal((await f.store.level()).length, 1);
    assert.equal(seen.length, 3);
    assert.deepEqual(seen[0], [0, 5].map(i => 'Teaching figure ' + rows[i]!._id));
    f.rows.push({ ...rows[0]!, _id: 'later' });
    f.invalidate(false);
    await indexSparcFigureBrowse(deps);
    assert.equal(f.state.total, 9);
    assert.equal(seen.length, 3);
    f.rows[1] = { ...rows[1]!, targetTexts: ['Changed teaching target'] };
    f.invalidate();
    f.store.changes = async () => ({ changed: [], presentation: [rows[1]!._id] });
    f.store.sourcePage = async () => { throw new Error('Unexpected vector scan for text revision'); };
    await indexSparcFigureBrowse(deps);
    assert.equal(f.writes.at(-1)!.members.length, 0);
    assert.equal(f.writes.at(-1)!.groups.length, 1);
    assert.equal(seen.length, 4);
    assert.deepEqual(seen[3], seen[1]);
  });
  it('supports an empty collection without provider calls and rejects missing or duplicate labels', async () => {
    const f = figureBrowseFixture([]);
    const snapshot = await f.build();
    assert.equal(snapshot.total, 0); assert.equal(f.labels(), 0);
    assert.throws(() => parseSparcClusterLabels({ labels: [{ id: 'a', label: 'Concept' }, { id: 'a', label: 'Other' }] }, ['a', 'b']), /Invalid/);
    assert.throws(() => parseSparcClusterLabels({ labels: [{ id: 'a', label: '<script>' }] }, ['a']), /Invalid/);
  });
});
