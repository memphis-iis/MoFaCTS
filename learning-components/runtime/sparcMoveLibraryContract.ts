import type { SparcVideoSegment } from './sparcVideo';
import type { SparcPromptFigure } from '../../mofacts/common/lib/sparcPromptImage';
import type { SparcQuestionChoice } from './sparcQuestionChoiceContract';
import type { SparcReadingLevel } from './sparcReadingLevel';
import type { SparcPersonas } from './sparcPersonas';

export const SPARC_MOVE_LIBRARY_VERSION = 'sparc-moves-v1';
export type SparcPrimitiveKind = 'feedback' | 'richContent' | 'explanation' | 'question' | 'instruction';
// Feedback remains a stored historical kind, but new answer-specific output never enters the library.
export const SPARC_REUSABLE_PRIMITIVE_KINDS = ['richContent', 'explanation', 'question', 'instruction'] as const;
export function assertSparcReusablePrimitiveKind(kind: unknown): asserts kind is typeof SPARC_REUSABLE_PRIMITIVE_KINDS[number] {
  if (!(SPARC_REUSABLE_PRIMITIVE_KINDS as readonly unknown[]).includes(kind)) {
    throw new Error('Only reusable instruction may enter the library; feedback and evaluation must run fresh');
  }
}
/** A passage that an authored piece cites. */
export type SparcContentSource = { readonly label: string; readonly text: string };
export type SparcPrimitiveContent = {
  sources?: readonly SparcContentSource[];
  /** Model response for text or cloze. Choice questions use the keyed option instead. */
  referenceAnswer?: string;
  text: string; video?: SparcVideoSegment; figure?: SparcPromptFigure; choices?: readonly SparcQuestionChoice[]; supportHeading?: string;
  administrativeRemoval?: true;
  /** For instruction entries, text is the explanation and support is its jointly composed companion. */
  support?: Omit<SparcPrimitiveContent, 'support' | 'choices' | 'referenceAnswer'>;
};
export type SparcPrimitiveReference = {
  entryId: string; version: string; source: 'generated' | 'retrieved' | 'authored'; similarity: number | null;
  priorNodeId?: string;
};
export type SparcPrimitiveContext = {
  /** Requested generation context, not measured content properties or retrieval filters. */
  personas?: SparcPersonas;
  language?: string;
  readingLevel?: SparcReadingLevel;
  /** Text generated with separate turn orientation owning introductions and milestones. */
  orientationOwned?: true;
  version: typeof SPARC_MOVE_LIBRARY_VERSION; kind: SparcPrimitiveKind; target: string;
  move: string; assistance: number; responseFormat: string; requirements: string;
  focus: string; dependencies: string; components: SparcPrimitiveKind[]; specification: string;
  supportKind?: 'written' | 'visual';
};
export type SparcPrimitiveQuery = {
  /** Page that may supply authored content. Older saved requests have none. */
  pageId?: string;
  tdfId: string; sessionId: string; eventId: string; context: SparcPrimitiveContext;
  queryText: string; previousQuestions: { text: string }[];
};
export type SparcPrimitiveTicket = { query: SparcPrimitiveQuery; embedding: number[] };
export type SparcPrimitiveLookup =
  | { status: 'hit'; content: SparcPrimitiveContent; reference: SparcPrimitiveReference }
  | { status: 'generate'; ticket: SparcPrimitiveTicket; previousQuestions: { text: string }[] };
export type SparcMoveLibraryClient = {
  lookup(query: SparcPrimitiveQuery): Promise<SparcPrimitiveLookup>;
  publish(ticket: Pick<SparcPrimitiveTicket, 'query'>, content: SparcPrimitiveContent): Promise<{ accepted: true; content: SparcPrimitiveContent; reference: SparcPrimitiveReference } | { accepted: false; reason: string }>;
};

export function stableMoveJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableMoveJson).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${JSON.stringify(k)}:${stableMoveJson(v)}`).join(',')}}`;
  return JSON.stringify(value) ?? 'null';
}

/** Durable progress for one matched instruction, never a provider-side job or lock. */
export type SparcInstructionCheckpoint = {
  stage: 'composed' | 'resolved' | 'accepted';
  content: SparcPrimitiveContent;
  visualBrief?: { imagePrompt: string; displayWidth: number };
  /** The browser derives the embedding and earlier questions from the query and saved dialogue. */
  ticket?: { query: Omit<SparcPrimitiveQuery, 'previousQuestions'> };
  reference?: SparcPrimitiveReference;
};
