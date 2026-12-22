import { parseSparcPersonas } from '../../../learning-components/runtime/sparcPersonas';
import { validatePrimitiveContent } from '../../../learning-components/runtime/sparcPrimitiveContent';
export { validatePrimitiveContent } from '../../../learning-components/runtime/sparcPrimitiveContent';
import { SPARC_VIDEO_EMBEDDING_VERSION, type SparcVideoSegment } from '../../../learning-components/runtime/sparcVideo';
import { resolveSparcReadingLevel } from '../../../learning-components/runtime/sparcReadingLevel';
import { SPARC_ADMINISTRATIVE_REMOVAL_TEXT } from '../../../learning-components/runtime/sparcAdministrativeRemoval';
import { createHash } from 'crypto';
import type { SparcRetrievalSelection } from '../../common/lib/sparcRetrieval';
import { parseSparcQuestionChoices } from '../../../learning-components/runtime/sparcQuestionChoiceContract';
import { isSparcChoiceFormat, requireSparcReferenceAnswer } from '../../../learning-components/runtime/sparcTargetCategories';
import { SPARC_MOVE_LIBRARY_VERSION, stableMoveJson, assertSparcReusablePrimitiveKind, type SparcPrimitiveContent,
  type SparcPrimitiveTicket, type SparcPrimitiveContext, type SparcPrimitiveLookup, type SparcPrimitiveQuery, type SparcPrimitiveReference } from '../../../learning-components/runtime/sparcMoveLibraryContract';
import { SPARC_INSTRUCTIONAL_NEED_VERSION, sparcLibraryMinimumSimilarity, sparcInstructionalNeedText } from '../../../learning-components/runtime/sparcInstructionalNeed';
import { sparcAuthoredCandidates } from '../../../learning-components/runtime/sparcAuthoredContent';
import { sparcContentUseKeys, SparcContentAlreadyUsedError } from './sparcContentUse';

export const moveDigest = (value: unknown) => createHash('sha256').update(stableMoveJson(value)).digest('hex');
export type MoveEntry = {
  _id: string; version: string; context: SparcPrimitiveContext; kind: string; embeddingModel: string;
  embedding: number[]; content: SparcPrimitiveContent;
  /** Authored entries are selected only through this lesson's current target list. */
  authoredTdfId?: string;
  embeddingVersion?: string;
  contentUseKeys?: string[];
  createdAt: Date; requirements: string; move: string; target: string;
};
export type MoveRequest = { _id: string; userId: string; query: SparcPrimitiveQuery; embedding: number[];
  embeddingVersion?: string;
  contentUseKeys?: string[];
  entryId?: string; source?: SparcPrimitiveReference['source']; similarity?: number | null };
export interface MoveStore {
  request(id: string): Promise<MoveRequest | undefined>;
  saveRequest(value: MoveRequest): Promise<MoveRequest>;
  entry(id: string): Promise<MoveEntry | undefined>;
  saveEntry(entry: MoveEntry): Promise<void>;
  list(kind?: string, after?: string): Promise<MoveEntry[]>;
  removed(id: string): Promise<boolean>;
  revise(entry: MoveEntry): Promise<void>;
}

function bounded(value: unknown, label: string, max: number): asserts value is string {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new Error(`Invalid ${label}`);
}

export class SparcCandidateUnusableError extends Error {}

export class SparcAcceptedContentChangedError extends Error {
  constructor() { super('Saved instructional content changed after acceptance.'); this.name = 'SparcAcceptedContentChangedError'; }
}

export function createMoveLibraryService(deps: { store: MoveStore; embeddingModel: string;
  /** SPARC pages of the lesson, whose targets may carry authored content. */
  loadLessonPages?(tdfId: string): Promise<unknown>;
  verifyFigure?(assetId: string): Promise<void>;
  videoReuseStatus?(videos: readonly SparcVideoSegment[]): Promise<Map<string, boolean>>;
}) {
  const { store } = deps;
  const reference = (request: MoveRequest): SparcPrimitiveReference => ({ entryId: request.entryId!, version: SPARC_MOVE_LIBRARY_VERSION,
    source: request.source!, similarity: request.similarity ?? null });
  const assignedContent = (request: MoveRequest, content: SparcPrimitiveContent): SparcPrimitiveContent => {
    const currentKeys = sparcContentUseKeys(content, request.entryId);
    if (!Array.isArray(request.contentUseKeys) || currentKeys.some(key => !request.contentUseKeys!.includes(key))) {
      throw new SparcAcceptedContentChangedError();
    }
    if (!content.choices) return content;
    if (request.query.context.responseFormat === 'true-false') return { ...content, choices: parseSparcQuestionChoices(content.choices, 'true-false') };
    return { ...content, choices: parseSparcQuestionChoices(content.choices).map(choice => ({ choice, rank: moveDigest([request._id, choice.id]) }))
      .sort((a, b) => a.rank.localeCompare(b.rank) || a.choice.id.localeCompare(b.choice.id)).map(({ choice }) => choice) };
  };
  const acceptedContent = async (request: MoveRequest): Promise<SparcPrimitiveContent> => {
    const entry = await store.entry(request.entryId!);
    if (!entry) {
      if (await store.removed(request.entryId!)) return { text: SPARC_ADMINISTRATIVE_REMOVAL_TEXT, administrativeRemoval: true, ...(request.query.context.kind === 'instruction' && request.query.context.components.includes('richContent') ? { support: { text: SPARC_ADMINISTRATIVE_REMOVAL_TEXT, administrativeRemoval: true as const } } : {}) };
      throw new Error('Saved primitive is missing');
    }
    return assignedContent(request, entry.content);
  };
  const existing = async (request: MoveRequest, selected?: MoveEntry): Promise<SparcPrimitiveLookup> => request.entryId
    ? { status: 'hit', content: selected?._id === request.entryId ? assignedContent(request, selected.content) : await acceptedContent(request), reference: reference(request) }
    : { status: 'generate', ticket: { query: request.query, embedding: request.embedding }, previousQuestions: request.query.previousQuestions };
  const verifyContent = async (content: SparcPrimitiveContent, context: SparcPrimitiveContext, lookup = false) => {
    try { validatePrimitiveContent(content, context); }
    catch (error) {
      if (lookup && error instanceof Error) throw new SparcCandidateUnusableError(error.message);
      throw error;
    }
    if (!lookup && context.kind === 'question' && !isSparcChoiceFormat(context.responseFormat)) {
      requireSparcReferenceAnswer(content.referenceAnswer, context.responseFormat);
    }
    const media = context.kind === 'instruction' ? content.support : content;
    if (media?.video) {
      if (!deps.videoReuseStatus) throw new Error('Video verification unavailable');
      if ((await deps.videoReuseStatus([media.video])).get(media.video.segmentId) !== true) throw new SparcCandidateUnusableError('The selected video is unavailable');
    }
    if (media?.figure) {
      if (!deps.verifyFigure) throw new Error('Figure verification unavailable');
      await deps.verifyFigure(media.figure.assetId);
    }
  };
  const validateQuery = (query: SparcPrimitiveQuery, embedding: number[]) => {
      assertSparcReusablePrimitiveKind(query?.context?.kind);
      bounded(query?.tdfId, 'lesson identity', 200); bounded(query.sessionId, 'session identity', 200); bounded(query.eventId, 'event identity', 500);
      if (query.pageId !== undefined) bounded(query.pageId, 'page identity', 500);
      bounded(query.queryText, 'instructional context', 30000);
      if (query.context?.version !== SPARC_MOVE_LIBRARY_VERSION
        || (query.context.orientationOwned !== undefined && query.context.orientationOwned !== true)
        || (query.context.supportKind !== undefined && (!['richContent', 'instruction'].includes(query.context.kind) || !['written', 'visual'].includes(query.context.supportKind)))
        || !Number.isFinite(query.context.assistance) || stableMoveJson(query.context).length > 60000
        || !Array.isArray(query.context.components) || query.context.components.length > 3 || !(query.context.kind === 'instruction' ? query.context.components.includes('explanation') : query.context.components.includes(query.context.kind))
        || new Set(query.context.components).size !== query.context.components.length
        || query.context.components.some(kind => !['explanation', 'richContent', 'question'].includes(kind))
        || !Array.isArray(query.previousQuestions) || query.previousQuestions.length > 1000) throw new Error('Invalid primitive request');
      for (const question of query.previousQuestions) if (typeof question?.text !== 'string' || !question.text.trim()) throw new Error('Invalid previous question');
      for (const key of ['target', 'move', 'responseFormat', 'requirements', 'focus', 'dependencies', 'specification'] as const) bounded(query.context[key], 'context ' + key, 30000);
      resolveSparcReadingLevel(query.context.readingLevel);
      if (query.context.personas !== undefined) parseSparcPersonas(query.context.personas);
      if (query.context.language !== undefined) bounded(query.context.language, 'content language', 100);
      if (!Array.isArray(embedding) || (!embedding.length && (query.context.kind === 'instruction' || query.context.supportKind !== 'visual')) || embedding.length > 8192 || embedding.some(n => typeof n !== 'number' || !Number.isFinite(n))) throw new Error('Invalid query embedding');
      if (query.context.kind !== 'instruction' && query.context.supportKind === 'visual' && embedding.length) throw new Error('Visual primitives do not use retrieval embeddings');
      if (sparcInstructionalNeedText(JSON.parse(query.queryText)) !== query.queryText) throw new Error('Noncanonical instructional need');
  };
  return {
    async lookup(userId: string, query: SparcPrimitiveQuery, selection: SparcRetrievalSelection, embedding: number[]): Promise<SparcPrimitiveLookup> {
      validateQuery(query, embedding);
      if (selection !== null && (!selection || typeof selection.entryId !== 'string' || !selection.entryId || selection.entryId.length > 200 || !Number.isFinite(selection.similarity)
        || selection.similarity < sparcLibraryMinimumSimilarity(query.context.kind) || selection.similarity > 1)) throw new Error('Invalid local retrieval selection');
      const id = moveDigest([userId, query.tdfId, query.sessionId, query.eventId, query.context.kind]);
      const saved = await store.request(id);
      if (saved) {
        if (saved.userId !== userId || saved.query.tdfId !== query.tdfId || saved.query.sessionId !== query.sessionId
          || saved.query.eventId !== query.eventId || saved.query.context.kind !== query.context.kind) throw new Error('Primitive request ownership mismatch');
        return existing(saved);
      }
      const accept = async (entry: MoveEntry, source: 'authored' | 'retrieved', similarity: number | null) => {
        const request: MoveRequest = { _id: id, userId, query, embedding, embeddingVersion: SPARC_INSTRUCTIONAL_NEED_VERSION,
          entryId: entry._id, source, similarity, contentUseKeys: sparcContentUseKeys(entry.content, entry._id) };
        return existing(await store.saveRequest(request), entry);
      };
      // Authored content comes first. All learners share one catalog entry per piece, so a revision or removal applies to later learners.
      for (const content of sparcAuthoredCandidates(await deps.loadLessonPages?.(query.tdfId), query)) {
        const { kind, target, responseFormat, requirements, move } = query.context;
        const entryId = moveDigest([SPARC_MOVE_LIBRARY_VERSION, 'authored', query.tdfId, kind, target, kind === 'question' ? responseFormat : null, content]);
        if (await store.removed(entryId)) continue;
        try {
          let entry = await store.entry(entryId);
          if (entry && entry.authoredTdfId !== query.tdfId) throw new Error('Invalid authored lesson identity');
          await verifyContent(entry?.content ?? content, query.context, !!entry);
          if (!entry) {
            entry = { _id: entryId, authoredTdfId: query.tdfId, version: SPARC_MOVE_LIBRARY_VERSION, context: query.context, kind, content, requirements, target, move,
              embeddingModel: deps.embeddingModel, embeddingVersion: SPARC_INSTRUCTIONAL_NEED_VERSION, embedding, createdAt: new Date() };
            await store.saveEntry(entry);
          }
          return await accept(entry, 'authored', null);
        } catch (error) {
          // Already shown in this run, or no longer usable: try the next piece.
          if (!(error instanceof SparcContentAlreadyUsedError || error instanceof SparcCandidateUnusableError)) throw error;
        }
      }
      if (!selection) return { status: 'generate', ticket: { query, embedding }, previousQuestions: query.previousQuestions };
      const entry = await store.entry(selection.entryId);
      if (!entry || entry.authoredTdfId !== undefined) throw new SparcCandidateUnusableError('The selected component is unavailable for shared retrieval');
      if (entry.kind !== query.context.kind || entry.version !== SPARC_MOVE_LIBRARY_VERSION
        || entry.embeddingModel !== deps.embeddingModel || entry.embeddingVersion !== SPARC_INSTRUCTIONAL_NEED_VERSION
        || (entry.kind === 'question' && entry.context.responseFormat !== query.context.responseFormat)
      ) throw new Error('Local selection is outside the requested category');
      await verifyContent(entry.content, query.context, true);
      return accept(entry, 'retrieved', selection.similarity);
    },
    async publish(userId: string, ticket: SparcPrimitiveTicket, content: SparcPrimitiveContent) {
      const { query, embedding } = ticket;
      validateQuery(query, embedding);
      const requestId = moveDigest([userId, query.tdfId, query.sessionId, query.eventId, query.context.kind]);
      const request = await store.request(requestId) ?? { _id: requestId, userId, query, embedding, embeddingVersion: SPARC_INSTRUCTIONAL_NEED_VERSION };
      if (request.userId !== userId || request.query.tdfId !== query.tdfId || request.query.sessionId !== query.sessionId
        || request.query.eventId !== query.eventId || request.query.context.kind !== query.context.kind) throw new Error('Primitive request ownership mismatch');
      if (request.entryId) return { accepted: true as const, content: await acceptedContent(request), reference: reference(request) };
      if (request.query.context.supportKind !== 'visual' && request.embeddingVersion !== SPARC_INSTRUCTIONAL_NEED_VERSION) throw new Error('Pending primitive embedding requires reindexing');
      await verifyContent(content, request.query.context);
      if (request.query.context.kind !== 'instruction' && request.query.context.supportKind === 'visual') {
        // The selected media already owns its vector. No second provider request is needed.
        const resource = await store.entry(content.video?.segmentId ?? content.figure!.assetId);
        if (!resource?.embedding?.length || resource.embeddingVersion !== (content.video ? SPARC_VIDEO_EMBEDDING_VERSION : SPARC_INSTRUCTIONAL_NEED_VERSION) || resource.embeddingModel !== deps.embeddingModel) throw new Error('Visual resource has no valid embedding');
        request.embedding = resource.embedding;
        request.embeddingVersion = resource.embeddingVersion;
      }
      const id = moveDigest([SPARC_MOVE_LIBRARY_VERSION, request._id, content]);
      await store.saveEntry({ _id: id, version: SPARC_MOVE_LIBRARY_VERSION, context: request.query.context, kind: request.query.context.kind,
        embeddingModel: deps.embeddingModel, embeddingVersion: request.embeddingVersion!, embedding: request.embedding, content,
        requirements: request.query.context.requirements, target: request.query.context.target, move: request.query.context.move, createdAt: new Date() });
      Object.assign(request, { entryId: id, source: 'generated', similarity: null, contentUseKeys: sparcContentUseKeys(content, id) });
      const accepted = await store.saveRequest(request);
      return { accepted: true as const, content: accepted.entryId === id ? assignedContent(accepted, content) : await acceptedContent(accepted), reference: reference(accepted) };
    },
    async revise(userId: string, id: string, content: SparcPrimitiveContent) {
      const previous = await store.entry(id);
      if (!previous) throw new Error('Move-library entry not found');
      await verifyContent(content, previous.context);
      if (stableMoveJson(content) !== stableMoveJson(previous.content)) await store.revise({ ...previous, content });
      return id;
    },
  };
}
