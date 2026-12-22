import { getJsonUtf8ByteLength } from './historyEnvelope';
import { normalizeClusterKC } from './sharedModelPracticeIdentity';
import type { SparcPrimitiveContent, SparcPrimitiveQuery } from './sparcMoveLibraryContract';
import { validatePrimitiveContent } from './sparcPrimitiveContent';
import { parseSparcQuestionChoices } from './sparcQuestionChoiceContract';
import { isSparcChoiceFormat, requireSparcReferenceAnswer } from './sparcTargetCategories';

type Row = Record<string, any>;
/** Library content plus the fields that select it. */
type AuthoredPiece = { kind: 'instruction' | 'question'; responseFormat?: string; content: SparcPrimitiveContent };

/** One 16 KiB history field stores an accepted instruction twice, beside its event and the learner's answer. */
export const SPARC_AUTHORED_PIECE_MAX_BYTES = 3 * 1024;

const isRow = (value: unknown): value is Row => !!value && typeof value === 'object' && !Array.isArray(value);
const rows = (value: unknown): Row[] => Array.isArray(value) ? value.filter(isRow) : [];

/** History omits empty optional fields. A piece that carried one would not match its own saved copy. */
function checkFields(value: Row, types: Record<string, 'string' | 'array' | 'object'>): void {
  for (const [key, field] of Object.entries(value)) {
    const type = types[key];
    if (!type) throw new Error(`Unexpected field ${key}`);
    const valid = type === 'string' ? typeof field === 'string' && field.trim()
      : type === 'array' ? Array.isArray(field) : isRow(field);
    if (!valid) throw new Error(`${key} must be a nonempty ${type}`);
  }
}

function parseQuestion({ responseFormat, ...fields }: Row): AuthoredPiece {
  checkFields(fields, { text: 'string', referenceAnswer: 'string', choices: 'array', sources: 'array' });
  const content = fields as SparcPrimitiveContent;
  validatePrimitiveContent(content, { kind: 'question', responseFormat, components: ['question'] });
  const answer = isSparcChoiceFormat(responseFormat)
    ? { choices: parseSparcQuestionChoices(content.choices, responseFormat) }
    : { referenceAnswer: requireSparcReferenceAnswer(content.referenceAnswer, responseFormat) };
  return { kind: 'question', responseFormat, content: { ...content, text: content.text.trim(), ...answer } };
}

function parseInstruction(fields: Row): AuthoredPiece {
  checkFields(fields, { text: 'string', support: 'object', sources: 'array' });
  const content = fields as SparcPrimitiveContent;
  const { support } = content;
  if (support) {
    checkFields(support, { text: 'string', supportHeading: 'string', sources: 'array' });
    if (/[<>\r\n]/.test(support.supportHeading ?? '')) throw new Error('Invalid support heading');
  }
  validatePrimitiveContent(content, { kind: 'instruction', responseFormat: 'text',
    components: support ? ['explanation', 'richContent'] : ['explanation'] });
  return { kind: 'instruction', content: { ...content, text: content.text.trim(),
    ...(support ? { support: { ...support, text: support.text.trim() } } : {}) } };
}

function parsePiece(value: unknown): AuthoredPiece {
  if (!isRow(value)) throw new Error('must be an object');
  const { kind, ...fields } = value;
  if (kind === 'instruction') return parseInstruction(fields);
  if (kind === 'question') return parseQuestion(fields);
  throw new Error('kind must be instruction or question');
}

/** Upload errors for one target. Each names the target and the piece. */
export function sparcAuthoredContentErrors(content: unknown, targetLabel: string, categorized: boolean): string[] {
  if (content === undefined) return [];
  if (!categorized) return [`${targetLabel}.content requires a category-aware instructional policy`];
  if (!Array.isArray(content)) return [`${targetLabel}.content must be an array`];
  return content.flatMap((piece, index) => {
    try {
      const bytes = getJsonUtf8ByteLength(parsePiece(piece).content);
      if (bytes > SPARC_AUTHORED_PIECE_MAX_BYTES) throw new Error(`${bytes} bytes exceeds the limit of ${SPARC_AUTHORED_PIECE_MAX_BYTES}`);
      return [];
    } catch (error) {
      return [`${targetLabel}.content[${index}]: ${(error as Error).message}`];
    }
  });
}

function fitsMove({ kind, responseFormat, content }: AuthoredPiece, context: SparcPrimitiveQuery['context']): boolean {
  if (kind !== context.kind) return false;
  if (kind === 'question') return responseFormat === context.responseFormat;
  // Authored support is written, so it cannot serve a visual move.
  return context.supportKind !== 'visual' && !!content.support === context.components.includes('richContent');
}

/** Pieces of the selected target that fit the selected move, in authored order. */
export function sparcAuthoredCandidates(lessonPages: unknown, { pageId, context, queryText }: SparcPrimitiveQuery): SparcPrimitiveContent[] {
  const page = pageId ? rows(lessonPages).find(row => row.pageId?.trim() === pageId) : undefined;
  const { expectations, misconceptions } = page?.display?.autoTutorTargets ?? {};
  // An expectation and a misconception may share an ID, so the target's text must match too.
  const [targetText] = JSON.parse(queryText).target.texts as string[];
  return [
    ...rows(expectations).filter(target => target.content && normalizeClusterKC(target.clusterKC) === context.target),
    ...rows(misconceptions).filter(target => target.content && target.id.trim() === context.target),
  ].filter(target => target.text.trim() === targetText)
    .flatMap(target => (target.content as unknown[]).map(parsePiece))
    .filter(piece => fitsMove(piece, context))
    .map(piece => piece.content);
}

/** Learners' copies of a lesson omit authored pieces, because they hold the answers. */
export const SPARC_AUTHORED_CONTENT_EXCLUSION_FIELDS = {
  'rawStimuliFile.setspec.sparcPages.display.autoTutorTargets.expectations.content': 0,
  'rawStimuliFile.setspec.sparcPages.display.autoTutorTargets.misconceptions.content': 0,
};

export function omitSparcAuthoredContent(rawStimuliFile: any): void {
  for (const page of rows(rawStimuliFile?.setspec?.sparcPages)) {
    const { expectations, misconceptions } = page.display?.autoTutorTargets ?? {};
    for (const target of [...rows(expectations), ...rows(misconceptions)]) delete target.content;
  }
}
