import { strict as assert } from 'node:assert';
import { createSparcMoveLibraryMethods } from './sparcMoveLibraryMethods';
import { SPARC_MOVE_LIBRARY_VERSION, type SparcPrimitiveQuery } from '../../../learning-components/runtime/sparcMoveLibraryContract';
import { sparcInstructionalNeedText } from '../../../learning-components/runtime/sparcInstructionalNeed';
import type { MoveEntry, MoveRequest, MoveStore } from '../lib/sparcMoveLibraryService';

describe('Shared move-library authorization', () => {
  it('shares generated instruction and questions in both directions with separate mock and learner decisions', async () => {
    const entries = new Map<string, MoveEntry>(), decisions = new Map<string, MoveRequest>();
    const mockRun = { TDFId: 'lesson', sessionID: 'simulation', levelUnit: 0, pageKey: 'unit', policyId: 'dynamic-instruction-student-v2' };
    const methods = createSparcMoveLibraryMethods({
      getMethodAuthorizationDeps: () => ({ userIsInRoleAsync: async id => id === 'admin', requireSparcLessonAccess: async () => {} }),
      requireMockLibraryUser: async (context, run, query) => {
        assert.equal(context.userId, 'admin');
        assert.deepEqual(run, mockRun);
        assert.equal(query.sessionId, run.sessionID);
        return 'mock-' + run.sessionID;
      },
      store: {
        request: async id => decisions.get(id), saveRequest: async row => { decisions.set(row._id, row); return row; },
        entry: async id => entries.get(id), saveEntry: async row => { entries.set(row._id, row); },
        list: async () => [...entries.values()], removed: async () => false, revise: async () => {},
      },
      verifyFigure: async () => {},
    });
    const simulated = { actor: { userId: 'admin' }, scope: mockRun, sessionId: mockRun.sessionID };
    const learner = { actor: { userId: 'student' }, scope: undefined, sessionId: 'real' };
    for (const kind of ['instruction', 'question'] as const) {
      for (const [first, second] of [[simulated, learner], [learner, simulated]] as const) {
        const query: SparcPrimitiveQuery = { tdfId: 'lesson', sessionId: first.sessionId, eventId: 'from-' + first.sessionId,
          context: { version: SPARC_MOVE_LIBRARY_VERSION, kind, target: 'kc', move: 'example', assistance: 1, responseFormat: 'text',
            requirements: 'Meaning', components: ['explanation', 'question'], focus: '[]', dependencies: '{}', specification: 'example' },
          queryText: sparcInstructionalNeedText({ target: { texts: ['Meaning'] }, assistance: 1, evidence: [] }), previousQuestions: [] };
        const miss = await methods.lookupSparcPrimitive.call(first.actor, query, null, [1, 0], first.scope);
        assert.equal(miss.status, 'generate');
        if (miss.status !== 'generate') throw Error('Expected a generation ticket');
        const content = kind === 'question' ? { text: 'Synthetic question', referenceAnswer: 'Synthetic answer' }
          : { text: 'Synthetic instruction' };
        const saved = await methods.publishSparcPrimitive.call(first.actor, miss.ticket, content, first.scope);
        const next = { ...query, sessionId: second.sessionId };
        const hit = await methods.lookupSparcPrimitive.call(second.actor, next, { entryId: saved.reference.entryId, similarity: .95 }, [1, 0], second.scope);
        assert.equal(hit.status, 'hit');
        if (hit.status !== 'hit') throw Error('Expected reusable content');
        assert.equal(hit.reference.source, 'retrieved');
        assert.equal(hit.reference.entryId, saved.reference.entryId);
        assert.deepEqual(hit.content, content);
        assert.deepEqual(await methods.lookupSparcPrimitive.call(second.actor, next, null, [1, 0], second.scope), hit);
      }
    }
    assert.equal(entries.size, 4);
    assert.equal(decisions.size, 8);
    for (const decision of decisions.values()) {
      assert.equal(decision.userId, decision.query.sessionId === 'simulation' ? 'mock-simulation' : 'student');
    }
  });
  it('denies unauthenticated and ordinary learner access before storage or provider resolution', async () => {
    const methods = createSparcMoveLibraryMethods({ store: {} as MoveStore,
      getMethodAuthorizationDeps: () => ({ userIsInRoleAsync: async () => false }),
      requireMockLibraryUser: async () => { throw Error('Unexpected mock access'); },
      verifyFigure: async () => {},
    });
    for (const method of Object.values(methods)) for (const userId of [null, 'learner']) {
      await assert.rejects((method as (...args: unknown[]) => Promise<unknown>).call({ userId }), /Must be logged in|Permission denied|Reopen this lesson/);
    }
  });
});
