import type { SparcPrimitiveReference } from './sparcMoveLibraryContract';

type Source = Pick<SparcPrimitiveReference, 'entryId' | 'source' | 'similarity'>;
export type SparcHistorySources = {
  clusterKC?: string;
  instruction?: Source;
  question?: Source;
  figure?: { entryId: string; source?: Source['source']; similarity: number | null };
};

/** Project recorded dialogue content into the existing tabular history fields.
 * This does not infer correctness from instructional decisions or coverage.
 */
export function sparcHistoryFields(transition: unknown): {
  feedbackText?: string;
} {
  if (!transition || typeof transition !== 'object') return {};
  const record = transition as { transitionId?: string; writes?: unknown[] };
  const texts: string[] = [];
  for (const raw of record.writes ?? []) {
    const write = raw as { value?: { node?: Record<string, unknown> } };
    const value = write?.value;
    const node = value?.node;
    if (node?.speaker !== 'tutor' || typeof node.value !== 'string') continue;
    if (node.targetType !== 'feedback' && !record.transitionId?.endsWith(':dialogue-turn')) continue;
    texts.push(node.value);
  }
  return {
    ...(texts.length ? { feedbackText: texts.join('\n') } : {}),
  };
}
