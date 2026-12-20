import { strict as assert } from 'node:assert';
import { updateFigureHierarchy, rankFigureGroup } from './sparcFigureClustering';
const yieldWork = async () => {};
function point(id: string, angle: number, space = 'one') {
  return { id, space, vector: [Math.cos(angle), Math.sin(angle)], fingerprint: JSON.stringify([space, angle]) };
}
type Assignment = { assetId: string; topicId: string; clusterId: string; fingerprint: string };
async function build(points: ReturnType<typeof point>[], previous: Assignment[] = []) {
  const old = new Map(previous.map(m => [m.assetId,m]));
  const changed = [...points.filter(p => p.fingerprint !== old.get(p.id)?.fingerprint).map(p => p.id),
    ...previous.filter(m => !points.some(p => p.id === m.assetId)).map(m => m.assetId)];
  const hierarchy = await updateFigureHierarchy({
    async *pages(ids) { yield points.filter(p => !ids || ids.includes(p.id)); },
    async assignments(ids) { return previous.filter(m => ids.includes(m.assetId)); },
    async topicMembers(ids) { return previous.filter(m => ids.includes(m.topicId)); },
  }, changed, !previous.length, yieldWork);
  const members = points.map(p => hierarchy.present.has(p.id) ? { assetId: p.id, fingerprint: p.fingerprint,
    topicId: 't' + hierarchy.topic(p.id), clusterId: 's' + hierarchy.subgroup(p.id) } : old.get(p.id)!);
  return { ...hierarchy, members };
}
describe('SPARC incremental single-linkage hierarchy', () => {
  it('joins topics at 0.79 and leaves at 0.93, inclusively, with isolated spaces', async () => {
    for (const score of [.78999, .79, .92999, .93]) {
      const b = point('b', Math.acos(score));
      b.vector[0] = score;
      const h = await build([point('a', 0), b, point('c', 0, 'other')]);
      assert.equal(h.topic('a') === h.topic('b'), score >= .79);
      assert.equal(h.subgroup('a') === h.subgroup('b'), score >= .93);
      assert.notEqual(h.topic('a'), h.topic('c'));
      assert.equal(h.comparisons, 1);
    }
  });
  it('merges bridged topics and repairs only the affected topic after deletion or revision', async () => {
    const base = [point('a', 0), point('b', .9), point('c', 2), point('d', 2.1)];
    const first = await build(base);
    const joined = await build([...base, point('e', .45)], first.members);
    assert.equal(joined.comparisons, 4);
    assert.equal(joined.topic('a'), joined.topic('b'));
    assert.notEqual(joined.subgroup('a'), joined.subgroup('e'));
    const removed = await build(base, joined.members);
    assert.equal(removed.comparisons, 1);
    assert.deepEqual(removed.members, first.members);
    const revised = [...base, point('e', 2.05)];
    const edited = await build(revised, joined.members);
    assert.equal(edited.comparisons, 5);
    assert.deepEqual(edited.members, (await build(revised)).members);
    assert.equal((await build(revised, edited.members)).comparisons, 0);
  });
  it('handles subgroup bridges independently of insertion order and ranks the center first', async () => {
    const points = [point('a', 0), point('b', .6), point('c', .3)];
    const h = await build(points);
    assert.equal(h.subgroup('b'), h.subgroup('a'));
    assert.deepEqual((await build([...points].reverse())).members.reverse(), h.members);
    const removed = await build(points.slice(0, 2), h.members);
    assert.equal(removed.topic('a'), removed.topic('b'));
    assert.notEqual(removed.subgroup('a'), removed.subgroup('b'));
    assert.equal((await rankFigureGroup(points.map(p => p.id), async function* () { yield points; }))[0]!.id, 'c');
  });
});
