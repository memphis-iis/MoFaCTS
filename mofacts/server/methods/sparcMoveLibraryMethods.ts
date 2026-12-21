import type { RequireMockLibraryUser, Run } from './sparcMockMethods';
import type { SparcVideoSegment } from '../../../learning-components/runtime/sparcVideo';
import { requireSparcLessonAccess } from '../lib/sparcLessonAccess';
import { Meteor } from 'meteor/meteor';
import { requireUserWithRoles, type MethodAuthorizationDeps } from '../lib/methodAuthorization';
import { SPARC_FIGURE_LIBRARY_SETTINGS } from '../../common/lib/sparcFigureLibrary';
import { createMoveLibraryService, SparcCandidateUnusableError, SparcAcceptedContentChangedError, type MoveStore } from '../lib/sparcMoveLibraryService';
import type { SparcPrimitiveQuery, SparcPrimitiveContent, SparcPrimitiveTicket } from '../../../learning-components/units/sparcsession/sparcMoveLibrary';
import type { SparcRetrievalSelection } from '../../common/lib/sparcRetrieval';
import { SparcContentAlreadyUsedError, SparcPresentationConflictError } from '../lib/sparcContentUse';

type Context = { userId?: string | null; connection?: { id?: string } | null; unblock?: () => void };
export function createSparcMoveLibraryMethods(deps: { store: MoveStore;
  requireMockLibraryUser: RequireMockLibraryUser;
  getMethodAuthorizationDeps(): MethodAuthorizationDeps;
  loadLessonPages?(tdfId: string): Promise<unknown>;
  videoReuseStatus?(videos: readonly SparcVideoSegment[]): Promise<Map<string, boolean>>;
  verifyFigure(assetId: string): Promise<void> }) {
  const auth = (ctx: Context) => requireUserWithRoles(deps.getMethodAuthorizationDeps(), { userId: ctx.userId, roles: ['admin'] });
  async function libraryUser(context: Context, query: SparcPrimitiveQuery, mockRun?: Run) {
    const actor = await requireSparcLessonAccess(deps.getMethodAuthorizationDeps(), context.userId, query?.tdfId);
    const userId = mockRun === undefined ? actor : await deps.requireMockLibraryUser(context, mockRun, query);
    context.unblock?.();
    return userId;
  }
  const service = () => createMoveLibraryService({ store: deps.store, embeddingModel: SPARC_FIGURE_LIBRARY_SETTINGS.embeddingModel,
    ...(deps.loadLessonPages ? { loadLessonPages: deps.loadLessonPages } : {}),
    ...(deps.videoReuseStatus ? { videoReuseStatus: deps.videoReuseStatus } : {}),
    verifyFigure: deps.verifyFigure });
  const checked = async <T>(work: Promise<T>): Promise<T> => {
    try { return await work; }
    catch (error) {
      if (error instanceof SparcContentAlreadyUsedError) throw new Meteor.Error('sparc-candidate-unusable', error.message);
      if (error instanceof SparcPresentationConflictError) throw new Meteor.Error('sparc-presentation-conflict',
        'This turn conflicts with its saved instructional content.');
      if (error instanceof SparcAcceptedContentChangedError) throw new Meteor.Error('sparc-accepted-content-changed',
        'Saved instructional content changed after acceptance. The saved decision was not replaced.');
      throw error;
    }
  };
  return {
    async lookupSparcPrimitive(this: Context, query: SparcPrimitiveQuery, selection: SparcRetrievalSelection, embedding: number[], mockRun?: Run) {
      const userId = await libraryUser(this, query, mockRun);
      try { return await checked(service().lookup(userId, query, selection, embedding)); }
      catch (error) {
        if (error instanceof SparcCandidateUnusableError) throw new Meteor.Error('sparc-candidate-unusable', error.message);
        throw error;
      }
    },
    async publishSparcPrimitive(this: Context, ticket: SparcPrimitiveTicket, content: SparcPrimitiveContent, mockRun?: Run) {
      const userId = await libraryUser(this, ticket?.query, mockRun);
      return checked(service().publish(userId, ticket, content));
    },
    async reviseSparcPrimitive(this: Context, id: string, content: SparcPrimitiveContent) {
      const userId = await auth(this); this.unblock?.();
      if (typeof id !== 'string' || !/^[a-f0-9]{64}$/.test(id)) throw new Meteor.Error(400, 'Invalid library entry');
      return service().revise(userId, id, content);
    },
  };
}
