import { createHash, randomBytes } from 'node:crypto';
import { SPARC_VIDEO_EMBEDDING_VERSION } from '../../../learning-components/runtime/sparcVideo';
import { SPARC_INSTRUCTIONAL_NEED_VERSION } from '../../../learning-components/runtime/sparcInstructionalNeed';
import { normalizeSparcFigureEmbedding, SPARC_FIGURE_LIBRARY_SETTINGS } from '../../common/lib/sparcFigureLibrary';
import { updateFigureHierarchy, rankFigureGroup, type PointPages, type PriorAssignment,
  SPARC_FIGURE_CLUSTERING } from '../../common/lib/sparcFigureClustering';

export type BrowseSource = { _id: string; kind: string; embeddingVersion: string; embeddingModel: string; embedding: number[] };
export type BrowseMember = PriorAssignment & { similarity: number };
export type BrowseMemberCursor = Pick<BrowseSource, 'kind'> & Pick<BrowseMember, 'similarity' | 'assetId'>;
export type BrowseGroup = {
  id: string; topicId: string; level: 'topic' | 'subgroup'; count: number; subgroupCount: number;
  label: string; labelKey: string; representatives: string[];
};
export type BrowseLabelInput = Pick<BrowseGroup, 'id' | 'level'> & { examples: Array<{ description: string; targetTexts: string[] }> };
export type BrowseState = {
  revision: number; current?: string; published?: number; algorithm?: string; total?: number; blocked?: boolean; failed?: number;
};
export type BrowsePatch = {
  initial: boolean; total: number; groups: BrowseGroup[]; members: BrowseMember[];
  removeGroups: string[]; removeMembers: string[];
};
export type SparcFigureBrowseStore = {
  state(): Promise<BrowseState>;
  claim(owner: string): Promise<boolean>;
  renew(owner: string): Promise<boolean>;
  release(owner: string): Promise<void>;
  markFailed(owner: string, revision: number): Promise<void>;
  changes(initial: boolean): Promise<{ changed: string[]; presentation: string[] }>;
  seedLabels(state: BrowseState): Promise<Map<string, string>>;
  sourcePage(after: string, ids?: string[]): Promise<BrowseSource[]>;
  assignments(ids: string[]): Promise<BrowseMember[]>;
  topicMembers(topicIds: string[]): Promise<BrowseMember[]>;
  groups(topicIds: string[]): Promise<BrowseGroup[]>;
  level(topicId?: string): Promise<BrowseGroup[]>;
  isLeaf(id: string): Promise<boolean>;
  targets(ids: string[]): Promise<Map<string, string[]>>;
  publish(owner: string, state: BrowseState, patch: BrowsePatch): Promise<boolean>;
  members(clusterId: string, cursor?: BrowseMemberCursor): Promise<BrowseMemberCursor[]>;
};
export type SparcFigureBrowseDeps = {
  store: SparcFigureBrowseStore;
  descriptions: (assetIds: string[]) => Promise<Map<string, string>>;
  labels: (clusters: BrowseLabelInput[]) => Promise<Array<{ id: string; label: string }>>;
  progress: (stage: string, count: number) => void;
  yieldWork?: () => Promise<void>;
};
const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export const SPARC_FIGURE_BROWSE_VERSION = `${SPARC_FIGURE_CLUSTERING.version}:${SPARC_FIGURE_CLUSTERING.topic}:${SPARC_FIGURE_CLUSTERING.subgroup}`;
export const BROWSE_LEASE_MS = 30000;
const pageSize = SPARC_FIGURE_LIBRARY_SETTINGS.batchSize;

export function parseSparcClusterLabels(value: unknown, expected: string[]) {
  const labels = (value as { labels?: unknown })?.labels;
  if (!Array.isArray(labels) || labels.length !== expected.length) throw new Error('Incomplete figure cluster labels');
  const seen = new Set<string>();
  return labels.map(row => {
    if (!row || typeof row !== 'object' || Object.keys(row).length !== 2 || !expected.includes(row.id)
      || seen.has(row.id) || typeof row.label !== 'string' || !row.label.trim() || row.label.length > 80
      || /[\r\n<>]/.test(row.label)) throw new Error('Invalid figure cluster label');
    seen.add(row.id);
    return { id: row.id as string, label: row.label.trim() as string };
  });
}

export function browseStatus(state: BrowseState, snapshotId?: string) {
  if (state.failed === state.revision) return 'failed';
  if (state.blocked || !state.current || state.algorithm !== SPARC_FIGURE_BROWSE_VERSION ||
      (state.published !== state.revision && !state.total)) return snapshotId ? 'changed' : 'indexing';
  return snapshotId && state.current !== snapshotId ? 'changed' : 'ready';
}

function pointPages(store: SparcFigureBrowseStore): PointPages {
  return async function* (ids) {
    let after = '', offset = 0;
    while (!ids || offset < ids.length) {
      const page = await store.sourcePage(after, ids?.slice(offset, offset + pageSize));
      if (!ids && page.some((r, i) => r._id <= (i ? page[i - 1]!._id : after))) throw new Error('Invalid figure browsing source page');
      if (page.length) yield page.map(row => {
        if (row.embeddingVersion !== SPARC_INSTRUCTIONAL_NEED_VERSION &&
          !(['video', 'richContent'].includes(row.kind) && row.embeddingVersion === SPARC_VIDEO_EMBEDDING_VERSION)) throw new Error('Instructional library embeddings require reindexing');
        const vector = normalizeSparcFigureEmbedding(row.embedding);
        return { id: row._id, vector, space: JSON.stringify([row.embeddingVersion, row.embeddingModel, vector.length]) };
      });
      if (!ids && page.length < pageSize) break;
      if (!ids) after = page.at(-1)!._id;
      offset += pageSize;
    }
  };
}

type Draft = { id: string; topicId: string; level: BrowseGroup['level']; ids: string[]; subgroupCount: number };
type Hierarchy = Awaited<ReturnType<typeof updateFigureHierarchy>>;
function collectGroups(hierarchy: Hierarchy) {
  const drafts = new Map<string, Draft>(), membership = new Map<string, PriorAssignment>();
  for (const assetId of hierarchy.present) {
    const topicId = digest('topic:' + hierarchy.topic(assetId)).slice(0, 24);
    const clusterId = digest('subgroup:' + hierarchy.subgroup(assetId)).slice(0, 24);
    if (!drafts.has(topicId)) drafts.set(topicId, { id: topicId, topicId, level: 'topic', ids: [], subgroupCount: 0 });
    const topic = drafts.get(topicId)!;
    if (!drafts.has(clusterId)) {
      topic.subgroupCount++;
      drafts.set(clusterId, { id: clusterId, topicId, level: 'subgroup', ids: [], subgroupCount: 0 });
    }
    topic.ids.push(assetId);
    drafts.get(clusterId)!.ids.push(assetId);
    membership.set(assetId, { assetId, topicId, clusterId });
  }
  return { drafts, membership };
}

async function preparePatch(deps: SparcFigureBrowseDeps, state: BrowseState, initial: boolean, changed: string[], presentation: string[]) {
  const { store } = deps, pages = pointPages(store);
  const yieldWork = deps.yieldWork ?? (() => new Promise<void>(resolve => setImmediate(resolve)));
  const hierarchy = await updateFigureHierarchy({ pages, assignments: store.assignments, topicMembers: store.topicMembers },
    changed, initial, yieldWork);
  deps.progress('comparisons', hierarchy.comparisons);
  const { drafts, membership } = collectGroups(hierarchy);
  const touched = new Set(hierarchy.touched);
  if (presentation.length) {
    const edited = await store.assignments(presentation);
    if (edited.length !== presentation.length) throw new Error('Missing edited instructional component');
    for (const row of edited) touched.add(row.topicId);
  }
  const prior = new Map((await store.groups([...touched])).map(g => [g.id, g]));
  const previous = new Map(hierarchy.previous.map(m => [m.assetId, m]));
  const edits = new Set(changed);
  const patch: BrowsePatch = {
    initial, total: (initial ? 0 : state.total!) + membership.size - previous.size,
    groups: [], members: [], removeGroups: [...prior.keys()].filter(id => !drafts.has(id)),
    removeMembers: [...previous.keys()].filter(id => !membership.has(id)),
  };
  const scores = new Map<string, number>();
  for (const draft of drafts.values()) {
    const { id, topicId, level, ids, subgroupCount } = draft;
    const old = prior.get(id);
    const same = old?.count === ids.length && ids.every(key => !edits.has(key) &&
      (level === 'topic' ? previous.get(key)?.topicId : previous.get(key)?.clusterId) === id);
    if (same && old.topicId === topicId) continue;
    if (same) {
      patch.groups.push({ ...old, topicId });
      continue;
    }
    const representatives: string[] = [], seen = new Set<string>();
    for (const member of await rankFigureGroup(ids, pages)) {
      if (level === 'subgroup') scores.set(member.id, member.similarity);
      const key = level === 'topic' ? hierarchy.subgroup(member.id) : member.id;
      if (seen.size < 3 && !seen.has(key)) {
        representatives.push(member.id);
        seen.add(key);
      }
    }
    patch.groups.push({ id, topicId, level, subgroupCount, count: ids.length, representatives, label: '', labelKey: '' });
    await yieldWork();
  }
  for (const [id, assignment] of membership) {
    const old = previous.get(id), similarity = scores.get(id) ?? old?.similarity;
    if (similarity === undefined) throw new Error('Missing instructional member score');
    if (old?.topicId !== assignment.topicId || old.clusterId !== assignment.clusterId || old.similarity !== similarity) {
      patch.members.push({ ...assignment, similarity });
    }
  }
  if (presentation.length) {
    const edited = new Set(presentation);
    const pending = new Map(patch.groups.map(group => [group.id, group]));
    for (const group of prior.values()) {
      if (hierarchy.touched.has(group.topicId) && !drafts.has(group.id)) continue;
      const candidate = pending.get(group.id) ?? group;
      if (!candidate.representatives.some(id => edited.has(id))) continue;
      if (pending.has(group.id)) candidate.label = '';
      else patch.groups.push({ ...candidate, label: '' });
    }
  }
  return { patch, prior };
}

async function labelChanges(deps: SparcFigureBrowseDeps, groups: BrowseGroup[], cache: Map<string, string>, verify: () => Promise<void>) {
  const needed: BrowseLabelInput[] = [];
  const byId = new Map(groups.map(g => [g.id, g]));
  const candidates = groups.filter(g => !g.label);
  for (let offset = 0; offset < candidates.length; offset += 4) {
    const batch = candidates.slice(offset, offset + 4);
    const ids = [...new Set(batch.flatMap(g => g.representatives))];
    const descriptions = await deps.descriptions(ids), targets = await deps.store.targets(ids);
    for (const group of batch) {
      const { id, level, representatives } = group;
      const examples = representatives.map(assetId => {
        const description = descriptions.get(assetId), texts = targets.get(assetId);
        if (!description) throw new Error('Missing instructional representative');
        if (!Array.isArray(texts) || texts.some(text => typeof text !== 'string')) throw new Error('Invalid instructional targets');
        return { description: description.slice(0, 2048), targetTexts: texts.slice(0, 20).map(text => text.slice(0, 2048)) };
      });
      group.labelKey = digest(JSON.stringify([level, representatives, examples]));
      const label = cache.get(group.labelKey);
      if (label) group.label = label;
      else needed.push({ id, level, examples });
    }
  }
  const keys = new Set(groups.map(g => g.labelKey));
  for (const key of cache.keys()) if (!keys.has(key)) cache.delete(key);
  for (let offset = 0; offset < needed.length; offset += 4) {
    await verify();
    const batch = needed.slice(offset, offset + 4);
    const labels = await deps.labels(batch);
    for (const { id, label } of parseSparcClusterLabels({ labels }, batch.map(input => input.id))) {
      const group = byId.get(id)!;
      group.label = label;
      cache.set(group.labelKey, label);
    }
    deps.progress('labeling', offset + batch.length);
  }
}

export class BrowseLeaseLost extends Error {}
export class BrowseRevisionChanged extends Error {}
const currentIndex = (state: BrowseState) => state.algorithm === SPARC_FIGURE_BROWSE_VERSION && state.published === state.revision;

export async function indexSparcFigureBrowse(deps: SparcFigureBrowseDeps, cache = new Map<string, string>()) {
  const { store } = deps;
  const state = await store.state();
  if (currentIndex(state)) return;
  const owner = randomBytes(16).toString('hex');
  if (!await store.claim(owner)) return;
  let lost = false;
  const renew = async () => {
    if (lost) return;
    try { if (!await store.renew(owner)) lost = true; }
    catch { lost = true; }
  };
  const heartbeat = setInterval(() => { void renew(); }, BROWSE_LEASE_MS / 3);
  const verify = async () => {
    await renew();
    if (lost) throw new BrowseLeaseLost('Instructional index lease lost');
    if ((await store.state()).revision !== state.revision) throw new BrowseRevisionChanged('Catalog changed during indexing');
  };
  try {
    const active = await store.state();
    if (active.current !== state.current || active.revision !== state.revision) return;
    const initial = state.algorithm !== SPARC_FIGURE_BROWSE_VERSION;
    const { changed, presentation } = await store.changes(initial);
    if (initial) for (const [key, label] of await store.seedLabels(state)) cache.set(key, label);
    const { patch, prior } = await preparePatch(deps, state, initial, changed, presentation);
    await verify();
    for (const g of prior.values()) cache.set(g.labelKey, g.label);
    await labelChanges(deps, patch.groups, cache, verify);
    patch.groups = patch.groups.filter(g => {
      const old = prior.get(g.id);
      return !old || old.topicId !== g.topicId || old.count !== g.count || old.subgroupCount !== g.subgroupCount || old.labelKey !== g.labelKey;
    });
    await verify();
    clearInterval(heartbeat);
    if (!await store.publish(owner, state, patch)) throw new BrowseLeaseLost('Instructional index publication rejected');
    cache.clear();
    deps.progress('indexed', patch.total);
  } catch (error) {
    if (!lost && !(error instanceof BrowseLeaseLost) && !(error instanceof BrowseRevisionChanged)) {
      await store.markFailed(owner, state.revision);
    }
    throw error;
  } finally {
    clearInterval(heartbeat);
    await store.release(owner);
  }
}

export function startSparcFigureBrowseIndexer(deps: SparcFigureBrowseDeps) {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cache = new Map<string, string>();
  const run = async () => {
    let delay = 5000;
    try { await indexSparcFigureBrowse(deps, cache); }
    catch (error) {
      if (error instanceof BrowseLeaseLost) deps.progress('lease lost, retrying', 0);
      else if (!(error instanceof BrowseRevisionChanged)) {
        const code = (error as { error?: unknown })?.error;
        const reason = typeof code === 'string' && /^sparc-cluster-label-(settings|model|failed)$/.test(code) ? code : 'index failed';
        deps.progress(reason + ', retrying', 0);
        delay = 60000;
      }
    } finally {
      if (!stopped) timer = setTimeout(run, delay);
    }
  };
  void run();
  return () => { stopped = true; clearTimeout(timer); };
}
