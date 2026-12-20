import { normalizeSparcFigureEmbedding } from './sparcFigureLibrary';

export const SPARC_FIGURE_CLUSTERING = Object.freeze({ version: 'single-linkage-v1', topic: 0.79, subgroup: 0.93 });
export type IndexedPoint = { id: string; space: string; vector: number[] };
export type PriorAssignment = { assetId: string; topicId: string; clusterId: string };
export type PointPages = (ids?: string[]) => AsyncIterable<IndexedPoint[]>;

export function figureSimilarity(left: readonly number[], right: readonly number[]): number {
  if (left.length !== right.length) throw new Error('Figure clustering requires one compatible embedding space');
  let value = 0;
  for (let i = 0; i < left.length; i++) value += left[i]! * right[i]!;
  return Math.max(-1, Math.min(1, value));
}

// The smallest item ID identifies a component independently of traversal order.
function components() {
  const parent = new Map<string, string>();
  const root = (id: string) => {
    let x = id;
    while (parent.has(x)) x = parent.get(x)!;
    if (id !== x) parent.set(id, x);
    return x;
  };
  const join = (a: string, b: string) => {
    const x = root(a), y = root(b);
    if (x !== y) parent.set(x > y ? x : y, x > y ? y : x);
  };
  return { root, join };
}

export type HierarchySource<T extends PriorAssignment> = {
  pages: PointPages;
  assignments: (ids: string[]) => Promise<T[]>;
  topicMembers: (topicIds: string[]) => Promise<T[]>;
};

/** Retain only two vector pages. Restore untouched connections from membership.
 * A removed or moved point can break connections only inside its old topic. */
export async function updateFigureHierarchy<T extends PriorAssignment>(source: HierarchySource<T>, changed: string[], initial: boolean,
  yieldWork: () => Promise<void>) {
  const topics = components(), leaves = components();
  const changedSet = new Set(changed), present = new Set<string>(), touched = new Set<string>();
  const broken = new Set<string>();
  let comparisons = 0;
  const connect = (a: IndexedPoint, b: IndexedPoint) => {
    comparisons++;
    const score = figureSimilarity(a.vector, b.vector);
    if (score >= SPARC_FIGURE_CLUSTERING.topic) topics.join(a.id, b.id);
    if (score >= SPARC_FIGURE_CLUSTERING.subgroup) leaves.join(a.id, b.id);
    return score >= SPARC_FIGURE_CLUSTERING.topic;
  };
  if (!initial) for (const old of await source.assignments(changed)) {
    touched.add(old.topicId);
    broken.add(old.topicId);
  }
  // Include every compatible live point. A changed pair is compared exactly once.
  for await (const batch of source.pages(changed)) {
    for (const a of batch) present.add(a.id);
    for await (const page of source.pages()) {
      const matches = new Set<string>();
      for (const a of batch) for (const b of page) {
        if (a.space !== b.space || (changedSet.has(b.id) && a.id <= b.id)) continue;
        if (connect(a, b) && !changedSet.has(b.id)) matches.add(b.id);
        if (comparisons % 512 === 0) await yieldWork();
      }
      if (matches.size) {
        const existing = await source.assignments([...matches]);
        if (existing.length !== matches.size) throw new Error('Missing instructional membership');
        for (const old of existing) touched.add(old.topicId);
      }
    }
  }
  const previous = await source.topicMembers([...touched]);
  const anchors = new Map<string, string>(), repair = new Map<string, string[]>();
  for (const old of previous) {
    if (changedSet.has(old.assetId)) continue;
    present.add(old.assetId);
    if (broken.has(old.topicId)) {
      if (!repair.has(old.topicId)) repair.set(old.topicId, []);
      repair.get(old.topicId)!.push(old.assetId);
      continue;
    }
    for (const [id, level] of [[old.topicId, topics], [old.clusterId, leaves]] as const) {
      const anchor = anchors.get(id);
      if (anchor) level.join(anchor, old.assetId);
      else anchors.set(id, old.assetId);
    }
  }
  for (const ids of repair.values()) {
    for await (const batch of source.pages(ids)) for await (const page of source.pages(ids)) {
      for (const a of batch) for (const b of page) {
        if (a.id <= b.id) continue;
        if (a.space !== b.space) throw new Error('Incompatible indexed topic');
        connect(a, b);
        if (comparisons % 512 === 0) await yieldWork();
      }
    }
  }
  return { topic: topics.root, subgroup: leaves.root, comparisons, present, previous, touched };
}

/** Stream the center and then the ordering without retaining member vectors. */
export async function rankFigureGroup(ids: string[], pages: PointPages) {
  const ordered = [...ids].sort();
  let sum: number[] | undefined;
  for await (const page of pages(ordered)) for (const point of page) {
    sum ??= new Array<number>(point.vector.length).fill(0);
    for (let i = 0; i < sum.length; i++) sum[i]! += point.vector[i]!;
  }
  const center = normalizeSparcFigureEmbedding(sum);
  const ranking: Array<{ id: string; similarity: number }> = [];
  for await (const page of pages(ordered)) for (const point of page) {
    ranking.push({ id: point.id, similarity: figureSimilarity(point.vector, center) });
  }
  if (ranking.length !== ids.length) throw new Error('Missing instructional group member');
  return ranking.sort((a, b) => b.similarity - a.similarity || a.id.localeCompare(b.id));
}
