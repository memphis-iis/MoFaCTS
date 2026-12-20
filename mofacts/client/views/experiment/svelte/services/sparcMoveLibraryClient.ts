import { Meteor } from 'meteor/meteor';
import { clientConsole } from '../../../../lib/clientLogger';
import { reportRecoverableWarning } from '../../../../lib/recoverableWarnings';
import { redactSparcDialogueDiagnosticText } from '../../../../../common/lib/sparcDiagnosticText';
import type { SparcContentRemovalCheckWarning } from '../../../../../common/recoverableWarnings';
import type { SparcMoveLibraryClient } from '../../../../../../learning-components/units/sparcsession/sparcMoveLibrary';
import type { SparcMockRunScope } from './sparcMockHistory';
import { embedSparcTexts } from './sparcLocalEmbeddings';
import { sparcLibraryMinimumSimilarity } from '../../../../../../learning-components/runtime/sparcInstructionalNeed';
import { assertSparcReusablePrimitiveKind } from '../../../../../../learning-components/runtime/sparcMoveLibraryContract';

export async function readSparcAdministrativeRemovals(ids: string[], tdfId: string | null): Promise<string[]> {
  try {
    return await Meteor.callAsync('getSparcAdministrativeRemovals', ids, tdfId);
  } catch (error) {
    const value = error && typeof error === 'object' ? error as Record<string, unknown> : {};
    const safe = (text: unknown, limit: number) => redactSparcDialogueDiagnosticText(String(text ?? '')).replace(/\s+/g, ' ').slice(0, limit);
    const warning: SparcContentRemovalCheckWarning = {
      code: 'sparc.contentRemovalCheckFailed', tdfId: tdfId || null, referenceCount: ids.length,
      error: { name: safe(value.name || 'Error', 80), code: safe(value.error ?? value.code, 80),
        message: safe(value.reason || value.message || error || 'Unknown error', 800) },
    };
    clientConsole(1, '[SPARC] Content-removal check failed', warning);
    try { await reportRecoverableWarning(warning); }
    catch (reportError) {
      clientConsole(1, '[SPARC] Could not persist content-removal failure', { original: warning.error,
        reportingError: safe(reportError instanceof Error ? reportError.message : reportError, 800) });
    }
    throw error;
  }
}

export function createSparcMoveLibraryClient(
  prepare: typeof import('./sparcLocalRetrieval').prepareSparcLocalRetrieval = async category => {
    const { prepareSparcLocalRetrieval } = await import('./sparcLocalRetrieval');
    return prepareSparcLocalRetrieval(category);
  },
  mockRun?: SparcMockRunScope,
): SparcMoveLibraryClient {
  // Keep run authorization out of the embedded text and shared catalog metadata.
  const scope = mockRun ? [mockRun] : [];
  return {
    async lookup(query) {
      assertSparcReusablePrimitiveKind(query.context.kind);
      const { kind, responseFormat, supportKind } = query.context;
      if (kind !== 'instruction' && supportKind === 'visual') return Meteor.callAsync('lookupSparcPrimitive', query, null, [], ...scope);
      const [embedding] = await embedSparcTexts(query.tdfId, [query.queryText]);
      // Visual resources have one combined image/video index, searched once after the brief exists.
      const index = await prepare({ kind, responseFormat });
      for (const selection of index.ranked(embedding!, sparcLibraryMinimumSimilarity(kind))) {
        try {
          return await Meteor.callAsync('lookupSparcPrimitive', query, selection, embedding, ...scope);
        } catch (error) {
          if ((error as { error?: string } | null)?.error !== 'sparc-candidate-unusable') throw error;
        }
      }
      return Meteor.callAsync('lookupSparcPrimitive', query, null, embedding, ...scope);
    },
    async publish({ query }, content) {
      assertSparcReusablePrimitiveKind(query.context.kind);
      const embedding = query.context.kind !== 'instruction' && query.context.supportKind === 'visual'
        ? [] : (await embedSparcTexts(query.tdfId, [query.queryText]))[0]!;
      return Meteor.callAsync('publishSparcPrimitive', { query, embedding }, content, ...scope);
    },
  };
}

export const sparcMoveLibraryClient = createSparcMoveLibraryClient();
