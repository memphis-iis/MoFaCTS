import { modelPracticeHistorySelector, operationalHistorySelector } from '../../common/historyEnvelope';
import { expect } from 'chai';
import { canViewDashboardTdf } from '../lib/contentAccessPolicy';
import { strict as assert } from 'node:assert';
import { createSparcMockRegistration } from './sparcMockMethods';
import { getClassPerformanceByTdfWorkflow } from '../lib/classPerformance';
import { progressiveRevisionId } from '../lib/progressiveAssignmentRevision';
import { HistoryCommitConflictError } from '../lib/historyCommitStorage';
import { sameHistoryWrite } from '../lib/historyWriteIdentity';
import { recordStimulusCrowdOutcome } from '../lib/stimulusCrowdStats';
import { SparcPresentationConflictError } from '../lib/sparcContentUse';
import { createAnalyticsMethodRegistration } from './analyticsMethods';

const createAnalyticsMethods = (deps: Parameters<typeof createAnalyticsMethodRegistration>[0]) =>
  createAnalyticsMethodRegistration(deps).methods;

function createHistoryRecord(overrides: Record<string, unknown> = {}) {
  return {
    historySchemaVersion: 1,
    userId: 'learner-1',
    TDFId: 'tdf-1',
    sessionID: 'session-1',
    ...(!overrides.eventType ? { trialId: '01234567-89ab-4cde-8123-456789abcdef' } : {}),
    levelUnit: 0,
    levelUnitType: 'model',
    time: 1710000000000,
    problemStartTime: 1710000000000,
    selection: '',
    action: '',
    outcome: 'correct',
    typeOfResponse: 'text',
    responseValue: 'answer',
    input: 'answer',
    displayedStimulus: {},
    eventType: '',
    stimuliSetId: 'stim-set-1',
    stimulusKC: '101',
    clusterKC: '5',
    KCId: '101',
    KCDefault: '101',
    KCCluster: '5',
    ...overrides,
  };
}

function scoreChangeBatch() {
  const pageKey = 'species-and-speciation';
  const event = { eventId: 'response-1', type: 'response-submitted', source: { pageKey, nodeId: 'learner-response-submit' },
    time: 1710000000000, payload: { input: 'A synthetic answer.', policyId: 'dynamic-instruction-agent-v2' } };
  return [
    { suffix: 'assessment:evidence:expectation:s15', factType: 'instructional.evidence', slots: { id: 's15', demonstrated: ['Explains isolation'], incorrect: [], unresolved: ['Distinguish gene flow'], citations: [] } },
    { suffix: 'assessment:score:expectation:s15', factType: 'learningTarget.score', slots: { clusterKC: 's15', coverage: .3 } },
    { suffix: 'assessment:score:misconception:M02', factType: 'diagnostic.misconceptionScore', slots: { id: 'M02', supportStrength: 0 } },
    { suffix: 'assessment', factType: 'session.turnState', slots: { turnCount: 1 } },
  ].map(({ suffix, factType, slots }) => createHistoryRecord({ eventType: 'sparc', levelUnitType: 'sparc',
    sparc: { pageKey, sourceAddress: event.source, stateTransition: { transitionId: `response-1:${suffix}`, event,
      writes: [{ target: { pageKey, nodeId: 'root' }, key: `workingMemoryFactStable:${factType}`, value: { factType, slots } }] } } }));
}

describe('SPARC assessment batch authorization and loading', () => {
  it('binds mock history to the owning admin and preview unit without opening learner impersonation', async () => {
    const saved: Record<string, unknown>[] = [];
    const { deps } = createAnalyticsDeps({
      getMethodAuthorizationDeps: () => ({ userIsInRoleAsync: async () => true }),
      insertSparcHistoryBatch: async (rows: Record<string, unknown>[]) => { saved.push(...rows); return rows; },
    });
    const registration = createAnalyticsMethodRegistration(deps as unknown as Parameters<typeof createAnalyticsMethodRegistration>[0]);
    const model = { proficiencyOffset: -.4, learningRateMultiplier: 1.25, assistanceDiscount: .5 };
    const run = { sessionID: '01234567-89ab-4def-8123-0123456789ab', TDFId: 'tdf-1', levelUnit: 0, model,
      pageKey: 'species-and-speciation', policyId: 'dynamic-instruction-agent-v2' };
    const owner = { userId: 'admin' };
    const users = new Map<string, Record<string, any>>();
    let learningPreview = true;
    let sourceReads = 0;
    const sources = { question: { source: 'retrieved' as const, entryId: 'question-entry', similarity: .93 } };
    const { methods: mock, requireMockLibraryUser } = createSparcMockRegistration({
      requireAdminUser: async id => { assert.ok(id.startsWith('admin')); },
      lessons: { findOneAsync: async () => ({
        content: { tdfs: { tutor: { unit: [{ sparcsession: { learningPreview, pageId: run.pageKey } }] } } },
        rawStimuliFile: { setspec: { sparcPages: [{ pageId: run.pageKey, display: {
          unitType: 'sparc-autotutor-dialogue', instructionalController: { policyId: run.policyId },
          autoTutorTargets: { expectations: [{ clusterKC: 'dotted.id' }] },
        } }] } },
      }) },
      users: {
        insertAsync: async row => {
          if (users.has(String(row._id))) throw Object.assign(new Error('Duplicate'), { code: 11000 });
          users.set(String(row._id), row);
        },
        findOneAsync: async selector => {
          const user = users.get(String(selector._id));
          return user && Object.entries(selector).every(([key, value]) =>
            key.split('.').reduce((result, part) => result[part], user as any) === value) ? user : null;
        },
        find: () => ({ fetchAsync: async () => [...users.values()] }),
      },
      histories: { find: (selector, options) => ({ fetchAsync: async () => {
        if (options?.limit !== 100) return saved;
        assert.equal(selector.isMockUser, true);
        assert.equal(selector.eventType, 'sparc');
        assert.equal(selector['sparc.pageKey'], run.pageKey);
        return saved.slice().reverse();
      } }) },
      loadSources: async records => {
        sourceReads++;
        assert.equal(records, saved);
        return new Map([[records.at(-1)!, sources]]);
      },
      append: registration.appendMockHistory,
    });
    const initial = { 'dotted.id': .35 };
    for (const invalid of [undefined, {}, { ...model, proficiencyOffset: NaN }, { ...model, learningRateMultiplier: -1 },
      { ...model, assistanceDiscount: -1 }, { ...model, assistanceDiscount: Infinity }]) {
      await assert.rejects(mock.createSparcMockUser.call(owner, { ...run, model: invalid }, initial, {}), /parameters/);
    }
    await assert.rejects(mock.createSparcMockUser.call(owner, run, { 'dotted.id': 1.1 }, {}));
    await assert.rejects(mock.createSparcMockUser.call(owner, run, initial, { student: { teachingStyle: ['Explain'] } }));
    await assert.rejects(mock.createSparcMockUser.call(owner, run, initial, { teacher: { traits: ['x'.repeat(241)] } }));
    const personas = { student: { traits: [], abilities: [], experiences: [], personalInterests: ['Baseball'] },
      teacher: { traits: [], abilities: [], experiences: [], teachingStyle: ['Compare examples'] } };
    const id = await mock.createSparcMockUser.call(owner, run, initial, personas);
    const user = users.get(id);
    assert.equal(await mock.createSparcMockUser.call(owner, run, initial, personas), id);
    await assert.rejects(mock.createSparcMockUser.call(owner, run, initial, {}), /Conflicting simulation personas/);
    assert.deepEqual((await mock.readSparcMockHistory.call(owner, run)).personas, personas);
    assert.deepEqual((await mock.readSparcMockHistory.call(owner, run)).model, model);
    const changed = { ...model, proficiencyOffset: .1 };
    await assert.rejects(mock.createSparcMockUser.call(owner, { ...run, model: changed }, initial, personas), /Conflicting student model/);
    delete user!.sparcMock.model;
    assert.equal((await mock.readSparcMockHistory.call(owner, run)).model, null);
    user!.sparcMock.model = model;
    assert.equal(user?.isMockUser, true);
    assert.equal(user?.services, undefined);
    const query = { tdfId: run.TDFId, sessionId: run.sessionID };
    assert.equal(await requireMockLibraryUser(owner, run, query), id);
    await assert.rejects(requireMockLibraryUser({ userId: 'admin-2' }, run, query));
    await assert.rejects(requireMockLibraryUser({ userId: 'learner' }, run, query));
    await assert.rejects(requireMockLibraryUser(owner, run, { ...query, sessionId: 'other' }));
    await assert.rejects(requireMockLibraryUser(owner, run, { ...query, tdfId: 'another' }));
    const rows: Record<string, unknown>[] = scoreChangeBatch().map(row => ({ ...row, sessionID: run.sessionID, userId: id }));
    await assert.rejects(registration.methods.insertHistory.call(owner, rows));
    await assert.rejects(registration.methods.insertHistory.call(owner, { ...createHistoryRecord(), userId: 'admin', isMockUser: true }));
    await assert.rejects(mock.appendSparcMockHistory.call({ userId: 'admin-2' }, run, 0, rows));
    await assert.rejects(mock.appendSparcMockHistory.call(owner, run, 0, rows.map(row => ({ ...row, levelUnit: 3 }))));
    await assert.rejects(mock.appendSparcMockHistory.call(owner, run, 0, rows), /simulated outcome/);
    const completion = rows.at(-1)!.sparc as Record<string, unknown>;
    const mockOutcome = { gain: 1.05, modeledSeconds: 30 };
    Object.assign(completion, { reportingVersion: 1, assessment: { answerCorrect: true, targets: [], practicedTargetIds: [] },
      mockOutcome: { ...mockOutcome, modeledSeconds: -10 } });
    await assert.rejects(mock.appendSparcMockHistory.call(owner, run, 0, rows));
    completion.mockOutcome = mockOutcome;
    assert.equal(saved.length, 0);
    await mock.appendSparcMockHistory.call(owner, run, 0, rows);
    assert.equal(saved.length, rows.length);
    assert.ok(saved.every(row => row.userId === id && row.isMockUser === true));
    assert.deepEqual((saved.at(-1)!.sparc as Record<string, unknown>).mockOutcome, mockOutcome);
    assert.deepEqual((await mock.readSparcMockHistory.call(owner, run)).initial, { 'dotted.id': .35 });
    await assert.rejects(mock.readSparcMockHistory.call({ userId: 'admin-2' }, run, 0, true));
    assert.equal(sourceReads, 0);
    saved.push({ sparc: { stateTransition: { event: { payload: { questionId: 'turn:question' } } } } });
    const page = await mock.readSparcMockHistory.call(owner, run, 0, true);
    assert.equal(sourceReads, 1);
    assert.ok('sourcesByQuestion' in page);
    assert.deepEqual(page.sourcesByQuestion, [['turn:question', sources]]);
    delete user!.sparcMock.personas;
    assert.equal((await mock.readSparcMockHistory.call(owner, run)).personas, null);
    await assert.rejects(mock.createSparcMockUser.call(owner, { ...run, menuStrategy: 'maximum-success' }, initial, personas), /student control/);
    run.policyId = 'dynamic-instruction-student-v2';
    const first = { ...run, menuStrategy: 'maximum-success', sessionID: '01234567-89ab-4def-8123-0123456789ac' };
    await assert.rejects(mock.createSparcMockUser.call(owner, { ...first, menuStrategy: 'unknown' }, initial, personas), /menu strategy/);
    for (const total of [0, -1, 1.5, Infinity]) {
      await assert.rejects(mock.createSparcMockUser.call(owner, first, initial, personas, total), /count/);
    }
    await mock.createSparcMockUser.call(owner, first, initial, personas, 2);
    const batch = (await mock.readSparcMockHistory.call(owner, first)).batch!;
    assert.equal(batch.position, 1);
    assert.equal(batch.total, 2);
    const next = { ...first, sessionID: batch.nextSessionID! };
    await assert.rejects(mock.createSparcMockUser.call(owner, { ...next, menuStrategy: 'random' }, initial, personas, 2, first.sessionID), /saved batch/);
    const advance = () => mock.createSparcMockUser.call(owner, next, initial, personas, 2, first.sessionID);
    await assert.rejects(mock.createSparcMockUser.call(owner, { ...next, model: changed }, initial, personas, 2, first.sessionID), /saved batch/);
    await assert.rejects(advance(), /Finish the current simulation/);
    await assert.rejects(mock.createSparcMockUser.call({ userId: 'admin-2' }, next, initial, personas, 2, first.sessionID));
    await assert.rejects(mock.createSparcMockUser.call(owner, next, initial, {}, 2, first.sessionID), /saved batch/);
    await assert.rejects(mock.createSparcMockUser.call(owner, next, initial, personas, 3, first.sessionID), /saved batch/);
    await assert.rejects(mock.createSparcMockUser.call(owner, next, { 'dotted.id': .8 }, personas, 2, first.sessionID), /saved batch/);
    saved.splice(0, saved.length,
      { historySequence: 2, isMockUser: true, levelUnitType: 'sparc',
        sparc: { stateTransition: { event: { eventId: 'end' }, transitionId: 'end:cycle' } } },
      { historySequence: 1, isMockUser: true, levelUnitType: 'sparc',
        sparc: { stateTransition: { event: { eventId: 'end' }, transitionId: 'end:assessment', writes: [
          { value: { factType: 'instructional.modelObservation', slots: {
            kind: 'gain', targetKind: 'expectation', targetId: 'dotted.id', correct: false,
          } } },
          { value: { factType: 'controller.completionState', slots: { completed: true } } },
        ] } } });
    const nextId = await advance();
    assert.deepEqual((await mock.readSparcMockHistory.call(owner, next)).crowdPrior,
      [['dotted.id', { correctCount: 0, incorrectCount: 1 }]]);
    assert.equal((await mock.readSparcMockHistory.call(owner, next)).menuStrategy, 'maximum-success');
    assert.deepEqual((await mock.readSparcMockHistory.call(owner, next)).model, model);
    assert.equal(await advance(), nextId);
    assert.equal(users.size, 3);
    assert.deepEqual((await mock.listSparcMockUsers.call(owner, run)).at(-1),
      { sessionID: next.sessionID, batch: { id: first.sessionID, position: 2, total: 2 } });
    await assert.rejects(mock.createSparcMockUser.call(owner, first, initial, personas, 2, next.sessionID), /saved batch/);
    learningPreview = false;
    await assert.rejects(requireMockLibraryUser(owner, run, query));
    await assert.rejects(mock.appendSparcMockHistory.call(owner, run, rows.length, rows));
  });

  it('authorizes one response scope, sends separate score rows to atomic storage, and loads the complete history in order', async () => {
    let saved: Record<string, unknown>[] = [];
    const { deps } = createAnalyticsDeps({
      getMethodAuthorizationDeps: () => ({ userIsInRoleAsync: async () => true }),
      insertSparcHistoryBatch: async (records: Record<string, unknown>[]) => { saved = records; return records; },
      Histories: { find: (_selector: unknown, options: unknown) => {
        expect(options).to.have.property('sort'); return { fetchAsync: async () => saved };
      } },
    });
    const methods = createAnalyticsMethods(deps as unknown as Parameters<typeof createAnalyticsMethods>[0]);
    await methods.insertHistory.call({ userId: 'learner-1' }, scoreChangeBatch());
    expect(saved).to.have.length(4);
    expect(new Set(saved.map(row => row._id)).size).to.equal(4);
    const loaded = await methods.getSparcHistoryForUnit.call({ userId: 'learner-1' }, 'learner-1', 'tdf-1', 0);
    expect(loaded).to.deep.equal(saved);
  });
  it('rejects cross-user, mixed-response, invalid terminal, non-admin, and oversized batches before storage', async () => {
    let writes = 0;
    const { deps } = createAnalyticsDeps({ getMethodAuthorizationDeps: () => ({ userIsInRoleAsync: async () => true }),
      insertSparcHistoryBatch: async () => { writes++; return []; } });
    const methods = createAnalyticsMethods(deps as unknown as Parameters<typeof createAnalyticsMethods>[0]);
    const denied = async (rows: Record<string, unknown>[], userId = 'learner-1') => {
      let caught; try { await methods.insertHistory.call({ userId }, rows); } catch (error) { caught = error; }
      expect(caught).to.be.instanceOf(Error);
    };
    await denied(scoreChangeBatch(), 'another-user');
    const mixed = scoreChangeBatch(); mixed[1]!.TDFId = 'other-lesson'; await denied(mixed);
    await denied(scoreChangeBatch().slice(0, 2));
    await denied([]);
    await denied(Array.from({ length: 257 }, () => scoreChangeBatch()[0]!));
    const nonAdmin = createAnalyticsMethods({ ...deps, getMethodAuthorizationDeps: () => ({ userIsInRoleAsync: async () => false }) });
    let caught; try { await nonAdmin.insertHistory.call({ userId: 'learner-1' }, scoreChangeBatch()); } catch (error) { caught = error; }
    expect(caught).to.be.instanceOf(Error);
    expect(writes).to.equal(0);
  });
});

function createAnalyticsDeps(overrides: Record<string, unknown> = {}) {
  let nextEventId = 100;
  const insertedHistory: Record<string, unknown>[] = [];
  const logEntries: unknown[][] = [];
  const deps = {
    writeConditionState: async () => null,
    commitHistory: async (_userId: string, document: Record<string, unknown>): Promise<boolean> => {
      await deps.Histories.insertAsync(document);
      await recordStimulusCrowdOutcome(deps.StimulusCrowdStats, document);
      return true;
    },
    serverConsole: (...args: unknown[]) => {
      logEntries.push(args);
    },
    Histories: {
      find: () => ({ fetchAsync: async () => [], countAsync: async () => 0 }),
      findOneAsync: async () => null,
      insertAsync: async (document: Record<string, unknown>) => {
        insertedHistory.push(document);
        return 'history-id';
      },
      rawCollection: () => ({
        aggregate: () => ({ toArray: async () => [] }),
        find: () => { throw new Error('Unexpected class performance history query'); },
      }),
    },
    StimulusCrowdStats: {
      upsertAsync: async () => true,
      find: () => ({ fetchAsync: async () => [] }),
    },
    GlobalExperimentStates: {
      find: () => ({ fetchAsync: async () => [] }),
      findOneAsync: async () => null,
      updateAsync: async () => true,
      insertAsync: async () => 'state-id',
    },
    Tdfs: {
      find: () => ({ fetchAsync: async () => [] }),
      findOneAsync: async (selector: Record<string, unknown>) => ({
        _id: selector._id || 'tdf-1',
        content: {
          fileName: selector._id === 'child-tdf' ? 'child.json' : 'root.json',
          tdfs: {
            tutor: {
              setspec: {
                userselect: 'true',
              },
            },
          },
        },
        ownerId: 'teacher-1',
        accessors: [],
      }),
      updateAsync: async () => true,
    },
    Assignments: {
      find: () => ({ fetchAsync: async () => [] }),
      findOneAsync: async () => null,
    },
    Courses: {
      find: () => ({ fetchAsync: async () => [] }),
    },
    Sections: {
      find: () => ({ fetchAsync: async () => [] }),
    },
    SectionUserMap: {
      find: () => ({ fetchAsync: async () => [] }),
    },
    usersCollection: {
      find: () => ({ fetchAsync: async () => [] }),
      findOneAsync: async () => ({ _id: 'learner-1', profile: {}, loginParams: {} }),
    },
    getMethodAuthorizationDeps: () => ({
      userIsInRoleAsync: async () => false,
    }),
    normalizeCanonicalId: (value: unknown) => {
      if (value === null || value === undefined) return null;
      const normalized = String(value).trim();
      return normalized ? normalized : null;
    },
    normalizeOptionalString: (value: unknown) => {
      if (value === null || value === undefined) return null;
      const normalized = String(value).trim();
      return normalized ? normalized : null;
    },
    canViewDashboardTdf,
    resolveAssignedRootTdfIdsForUser: async () => [],
    allocateNextEventId: () => {
      nextEventId += 1;
      return nextEventId;
    },
    syncUsernameCaches: () => {},
    getClassPerformanceByTdfWorkflow: async (): Promise<[[], []]> => [[], []],
    ...overrides,
  };

  return {
    deps,
    insertedHistory,
    logEntries,
  };
}

describe('analyticsMethods', function() {
  it('refuses to merge a deleted or differently scoped state into an active system', async () => {
    for (const previous of [
      { userId: 'learner-1', TDFId: 'tdf-1', tdfDeletedAt: new Date() },
      { userId: 'learner-1', TDFId: 'old-tdf' },
      { userId: 'other-learner', TDFId: 'tdf-1' },
    ]) {
      let writes = 0;
      const { deps } = createAnalyticsDeps({ GlobalExperimentStates: {
        findOneAsync: async (_selector: unknown, options?: { fields?: unknown }) => options?.fields
          ? { userId: 'learner-1', TDFId: 'tdf-1' }
          : { _id: 'old-state', ...previous, experimentState: { progress: 99 } },
        updateAsync: async () => { writes++; return 1; },
      } });
      let error: any;
      try { await createAnalyticsMethods(deps as any).updateExperimentState.call({ userId: 'learner-1' }, {}, 'old-state'); }
      catch (caught) { error = caught; }
      expect(error?.error).to.equal(403);
      expect(writes).to.equal(0);
    }
  });

  it('rejects writes after system deletion even after a successful write', async () => {
    const { deps, insertedHistory } = createAnalyticsDeps();
    const methods = createAnalyticsMethods(deps as any);
    await methods.insertHistory.call({ userId: 'learner-1' }, createHistoryRecord());
    deps.Tdfs.findOneAsync = async () => null as any;
    let error: any;
    try { await methods.insertHistory.call({ userId: 'learner-1' }, createHistoryRecord()); }
    catch (caught) { error = caught; }
    expect(error?.error).to.equal(404);
    expect(insertedHistory.length).to.equal(1);
  });

  it('does not return retained deleted-system resume state', async () => {
    const { deps } = createAnalyticsDeps({ GlobalExperimentStates: { find: (selector: any) => {
      expect(selector).to.deep.equal({ userId: 'learner-1', TDFId: 'deleted', tdfDeletedAt: { $exists: false } });
      return { fetchAsync: async () => [] };
    } } });
    expect(await createAnalyticsMethods(deps as any).getExperimentState.call({ userId: 'learner-1' }, 'learner-1', 'deleted')).to.deep.equal({ id: null });
  });

  it('requires lesson authority for dynamic policy and OET writes even with a forged policy label', async function() {
    for (const authority of ['denied', 'member', 'admin']) {
      const allowed = authority !== 'denied';
      const { deps, insertedHistory } = createAnalyticsDeps({ getMethodAuthorizationDeps: () => ({
        userIsInRoleAsync: async () => authority === 'admin',
        requireSparcLessonAccess: async (userId: string, tdfId: string) => {
          if (!allowed || userId !== 'learner-1' || tdfId !== 'tdf-1') throw Object.assign(new Error('Lesson access denied'), { error: 403 });
        },
      }) });
      const methods = createAnalyticsMethods(deps as any);
      for (const policyId of ['dynamic-instruction-agent-v2', 'progressive-scaffolding-v1', 'dynamic-instruction-student-v2']) {
        const record = createHistoryRecord({ eventType: 'sparc', levelUnitType: 'sparcsession', sparc: { pageKey: 'p', stateTransition: {
          transitionId: `e:${policyId}`, event: {eventId: 'e', type: 'response-submitted', source: {pageKey: 'p', nodeId: 'root'}, time: 1, payload: {policyId}},
          writes: policyId === 'dynamic-instruction-student-v2' ? [] : [{target: {pageKey: 'p', nodeId: 'root'}, key: 'workingMemoryFact', value: {factType: 'instructional.oet', slots: {logit: 0}}}],
        } } });
        let error: any;
        try { await methods.insertHistory.call({userId: 'learner-1'}, record); } catch (caught) { error = caught; }
        if (allowed) expect(error).to.equal(undefined); else expect(error?.error).to.equal(403);
      }
      expect(insertedHistory.length).to.equal(allowed ? 3 : 0);
    }
  });

  it('delegates SPARC retry outcomes and maps commit conflicts after checking authorization', async function() {
    const calls: Array<{ userId: string; record: Record<string, unknown> }> = [];
    let outcome: 'inserted' | 'duplicate' | 'conflict' | 'used' = 'inserted';
    const { deps } = createAnalyticsDeps({
      commitHistory: async (userId: string, record: Record<string, unknown>) => {
        calls.push({ userId, record });
        if (outcome === 'conflict') throw new HistoryCommitConflictError();
        if (outcome === 'used') throw new SparcPresentationConflictError();
        return outcome === 'inserted';
      },
    });
    const methods = createAnalyticsMethods(deps as any);
    const choice = (optionId: string) => createHistoryRecord({ eventType: 'sparc', levelUnitType: 'sparc', outcome: 'unknown',
      input: '', responseValue: '', sparc: { pageKey: 'page', sourceAddress: { pageKey: 'page', nodeId: `menu:${optionId}` },
        stateTransition: { transitionId: 'menu:choice:decision', event: { eventId: 'menu:choice', type: 'choice-selected', time: 1710000000000,
          source: { pageKey: 'page', nodeId: `menu:${optionId}` }, payload: { optionId } }, writes: [] } } });
    await methods.insertHistory.call({ userId: 'learner-1' }, choice('question'));
    outcome = 'duplicate';
    await methods.insertHistory.call({ userId: 'learner-1' }, choice('question'));
    expect(calls).to.have.length(2);
    expect(calls.every((call) => call.userId === 'learner-1')).to.equal(true);
    expect(calls[0]?.record._id).to.equal(calls[1]?.record._id);
    expect(String(calls[0]?.record._id)).to.match(/^sparc:/);
    outcome = 'conflict';
    let conflict: any;
    try { await methods.insertHistory.call({ userId: 'learner-1' }, choice('next-target')); } catch (error) { conflict = error; }
    expect(conflict?.error).to.equal('sparc-history-conflict');
    outcome = 'used';
    let used: any;
    try { await methods.insertHistory.call({ userId: 'learner-1' }, choice('question')); } catch (error) { used = error; }
    expect(used?.error).to.equal('sparc-presentation-conflict');
    expect(used?.reason).to.match(/conflicts with its saved/);
    let denied: any;
    try { await methods.insertHistory.call({ userId: 'learner-2' }, choice('question')); } catch (error) { denied = error; }
    expect(denied?.error).to.equal(403);
    expect(calls).to.have.length(4);
  });
  it('delegates worksheet retries with stable IDs and preserves the worksheet conflict error', async function() {
    const calls: Record<string, unknown>[] = [];
    let outcome: 'inserted' | 'duplicate' | 'conflict' = 'inserted';
    const { deps } = createAnalyticsDeps({
      commitHistory: async (_userId: string, record: Record<string, unknown>) => {
        calls.push(record);
        if (outcome === 'conflict') throw new HistoryCommitConflictError();
        return outcome === 'inserted';
      },
    });
    const methods = createAnalyticsMethods(deps as any);
    const record = createHistoryRecord({ eventType: 'sparc', levelUnitType: 'sparc', outcome: 'unknown',
      input: '', responseValue: '', sparc: { pageKey: 'worksheet', sourceAddress: {pageKey:'worksheet',nodeId:'root'},
        worksheet: { attemptId:'attempt', checkpointIndex:0, sequence:1, writeId:'write', kind:'start', order:['q'], deadline:2000 } } });
    await methods.insertHistory.call({ userId: 'learner-1' }, record);
    outcome = 'duplicate';
    await methods.insertHistory.call({ userId: 'learner-1' }, record);
    expect(calls).to.have.length(2);
    expect(calls[0]?._id).to.equal(calls[1]?._id);
    expect(String(calls[0]?._id)).to.match(/^worksheet:/);
    outcome = 'conflict';
    let conflict: any;
    try { await methods.insertHistory.call({userId:'learner-1'},{...record,time:1710000001000}); } catch(error) { conflict = error; }
    expect(conflict?.error).to.equal('worksheet-history-conflict');
    expect(calls).to.have.length(3);
  });

  it('uses one learner-scoped row per ordinary trial and never increments statistics outside the transaction', async () => {
    const saved = new Map<string, Record<string, unknown>>();
    let crowdUpdates = 0;
    const { deps } = createAnalyticsDeps({
      commitHistory: async (_userId: string, row: Record<string, unknown>) => {
        const key = String(row._id);
        assert.match(key, /^trial:/);
        const previous = saved.get(key);
        if (previous && !sameHistoryWrite(previous, row)) throw new HistoryCommitConflictError();
        if (previous) return false;
        saved.set(key, row);
        return true;
      },
      StimulusCrowdStats: { upsertAsync: async () => { crowdUpdates++; } },
    });
    const methods = createAnalyticsMethods(deps as any);
    const write = (record: ReturnType<typeof createHistoryRecord>) =>
      methods.insertHistory.call({ userId: record.userId }, record);
    const first = createHistoryRecord();
    await write(first);
    await write({ ...first });
    assert.equal(saved.size, 1);
    for (const change of [{ input: 'different' }, { sessionID: 'another attempt' }, { time: 27 }]) {
      await assert.rejects(write({ ...first, ...change }), { error: 'trial-history-conflict' });
    }
    for (const trialId of [undefined, '', 'arbitrary', 42]) {
      await assert.rejects(write(createHistoryRecord({ trialId })), { error: 'invalid-trial-id' });
    }
    await assert.rejects(write(createHistoryRecord({ _id: 'forged' })), { error: 400 });
    await assert.rejects(write(createHistoryRecord({ historySequence: 1 })), { error: 400 });
    await write(createHistoryRecord({ trialId: '11234567-89ab-4cde-8123-456789abcdef' }));
    await write(createHistoryRecord({ userId: 'learner-2' }));
    assert.equal(saved.size, 3);
    assert.equal(crowdUpdates, 0);
  });

  it('bounds worksheet history and retains learner, lesson, unit and checkpoint scope', async function() {
    let query: any; let readOptions: any; let rowCount = 0;
    const { deps } = createAnalyticsDeps({Histories: {
      find: (selector: unknown, options: unknown) => { query=selector; readOptions=options; return {fetchAsync: async()=>Array(rowCount).fill({})}; },
    }});
    const methods=createAnalyticsMethods(deps as any);
    await methods.getSparcHistoryForUnit.call({userId:'learner-1'},'learner-1','tdf-1',2,{worksheetPageKey:'page',worksheetCheckpointIndex:3});
    expect(query).to.include({userId:'learner-1',TDFId:'tdf-1',levelUnit:2,'sparc.pageKey':'page','sparc.worksheet.checkpointIndex':3});
    expect(query.courseAssignment).to.deep.equal({$exists:false}); expect(readOptions.limit).to.equal(10001);
    expect(readOptions.fields.sparc).to.equal(1); rowCount=10001;
    let limit: any;
    try { await methods.getSparcHistoryForUnit.call({userId:'learner-1'},'learner-1','tdf-1',2,{worksheetPageKey:'page',worksheetCheckpointIndex:3}); } catch(error) { limit=error; }
    expect(limit?.error).to.equal('worksheet-history-limit');
    let denied: any;
    try { await methods.getSparcHistoryForUnit.call({userId:'learner-2'},'learner-1','tdf-1',2,{worksheetPageKey:'page',worksheetCheckpointIndex:3}); } catch(error) { denied=error; }
    expect(denied?.error).to.equal(403);
  });

  it('saves an original assessment once and rejects obsolete client copies before persistence or aggregate updates', async function() {
    let crowdUpdates = 0;
    const { deps, insertedHistory } = createAnalyticsDeps({ StimulusCrowdStats: {
      upsertAsync: async () => { crowdUpdates++; }, find: () => ({ fetchAsync: async () => [] }),
    } });
    const methods = createAnalyticsMethods(deps as any);
    await methods.insertHistory.call({ userId: 'learner-1' }, createHistoryRecord({
      levelUnitType: 'schedule', modelEvidenceSource: 'assessment',
    }));
    let rejected: any;
    try {
      await methods.insertHistory.call({ userId: 'learner-1' }, createHistoryRecord({ modelEvidenceSource: 'assessment' }));
    } catch (error) { rejected = error; }
    expect(rejected?.error).to.equal('obsolete-assessment-history-write');
    expect(insertedHistory).to.have.length(1);
    expect(insertedHistory[0]?.levelUnitType).to.equal('schedule');
    expect(crowdUpdates).to.equal(1);
  });

  it('requests completed answers and study trials for assessment resume', async function() {
    const selectors: Record<string, unknown>[] = [];
    const { deps } = createAnalyticsDeps({ Histories: {
      find: (selector: Record<string, unknown>) => {
        selectors.push(selector);
        return { countAsync: async () => 3 };
      },
    } });
    const methods = createAnalyticsMethods(deps as any);
    expect(await methods.getAssessmentCompletedTrialCountFromHistory.call(
      { userId: 'learner-1' }, 'learner-1', 'tdf-1', 2,
    )).to.equal(3);
    expect(selectors).to.deep.equal([{
      userId: 'learner-1', TDFId: 'tdf-1', levelUnitType: 'schedule', levelUnit: 2,
      $or: [
        { studentResponseType: 'ATTEMPT', outcome: { $in: ['correct', 'incorrect'] } },
        { studentResponseType: 'HINT_REQUEST', outcome: 'study' },
      ],
      ...operationalHistorySelector(),
    }]);
  });

  it('counts both answered video outcomes and excludes unrelated histories on resume', async function() {
    const selectors: Record<string, unknown>[] = [];
    const { deps } = createAnalyticsDeps({ Histories: {
      find: (selector: Record<string, unknown>) => {
        selectors.push(selector);
        return { countAsync: async () => 2 };
      },
    } });
    const methods = createAnalyticsMethods(deps as any);
    expect(await methods.getVideoCompletedCheckpointQuestionCountFromHistory.call(
      { userId: 'learner-1' }, 'learner-1', 'tdf-1', 2,
    )).to.equal(2);
    expect(selectors).to.deep.equal([{
      userId: 'learner-1', TDFId: 'tdf-1', levelUnitType: 'video', levelUnit: 2,
      studentResponseType: 'ATTEMPT', outcome: { $in: ['correct', 'incorrect'] }, ...operationalHistorySelector(),
    }]);
  });

  it('rejects an unauthorized video resume query before reading any history', async function() {
    let reads = 0;
    const { deps } = createAnalyticsDeps({ Histories: {
      find: () => { reads++; return { countAsync: async () => 0 }; },
    } });
    const methods = createAnalyticsMethods(deps as any);
    for (const caller of [null, 'other-learner']) {
      let caught: unknown;
      try {
        await methods.getVideoCompletedCheckpointQuestionCountFromHistory.call(
          { userId: caller }, 'learner-1', 'tdf-1', 2,
        );
      } catch (error) { caught = error; }
      expect(caught).to.be.instanceOf(Error);
    }
    expect(reads).to.equal(0);
  });
  const enrollment = {
    Sections: { find: () => ({ fetchAsync: async () => [{ _id: 'section', courseId: 'course-1' }] }) },
    SectionUserMap: { find: () => ({ fetchAsync: async () => [{ sectionId: 'section' }] }) },
  };

  function createAssignedRootDeps(overrides: Record<string, unknown> = {}) {
    return createAnalyticsDeps({
      ...enrollment,
      resolveAssignedRootTdfIdsForUser: async () => ['root-tdf'],
      Tdfs: {
        find: (selector: Record<string, any>) => ({
          fetchAsync: async () => {
            if (selector._id?.$in?.includes('root-tdf') && selector.$or) {
              return [{ _id: 'root-tdf', content: { tdfs: { tutor: { setspec: {
                condition: ['child.json'], conditionTdfIds: ['child-tdf'],
              } } } } }];
            }
            const refs = [
              ...(selector._id?.$in || []),
              ...(selector.$or
              ?.flatMap((term: Record<string, any>) => [
                ...(term._id?.$in || []),
                ...(term['content.fileName']?.$in || []),
              ]) || []),
            ];
            return refs.includes('child.json') || refs.includes('child-tdf')
              ? [{ _id: 'child-tdf', content: { fileName: 'child.json' } }]
              : [];
          },
        }),
        findOneAsync: async (selector: Record<string, unknown>) => {
          if (selector._id === 'root-tdf') {
            return {
              _id: 'root-tdf',
              stimuliSetId: 'stim-set-1',
              content: {
                fileName: 'root.json',
                tdfs: {
                  tutor: {
                    setspec: {
                      condition: ['child.json'],
                      conditionTdfIds: ['child-tdf'],
                    },
                  },
                },
              },
            };
          }
          if (selector._id === 'child-tdf') {
            return {
              _id: 'child-tdf',
              stimuliSetId: 'stim-set-1',
              content: { fileName: 'child.json' },
            };
          }
          return null;
        },
        updateAsync: async () => true,
      },
      ...overrides,
    });
  }

  it('uses learner and condition identities for state writes without handing them to diagnostics', async function() {
    const actor = { userId: 'learner-1' };
    const state = {
      currentRootTdfId: 'root-tdf', currentTdfId: 'child-tdf', conditionTdfId: 'child-tdf',
      currentStimuliSetId: 'stim-set-1', experimentTarget: 'private-study-marker',
    };
    const { deps, logEntries } = createAssignedRootDeps({
      canViewDashboardTdf: () => true,
      GlobalExperimentStates: {
        findOneAsync: async () => ({ _id: 'state-1', userId: actor.userId, TDFId: 'root-tdf', experimentState: {} }),
        updateAsync: async () => true,
      },
    });
    const methods = createAnalyticsMethods(deps as any);
    expect(await methods.createExperimentState.call(actor, state)).to.deep.include(state);
    expect(await methods.updateExperimentState.call(actor, state, 'state-1')).to.deep.include(state);
    await assert.rejects(methods.createExperimentState.call(actor, { ...state, conditionTdfId: 'unrelated-tdf' }), { error: 403 });
    // Inspect arguments before the server verbosity gate, including the denied path.
    expect(logEntries.map(entry => entry[0])).to.include.members([
      'createExperimentState', 'updateExperimentState', 'validateExperimentStateMutation DENY condition',
    ]);
    const serialized = JSON.stringify(logEntries);
    for (const value of [actor.userId, ...Object.values(state), 'state-1', 'unrelated-tdf', 'child.json']) {
      expect(serialized).not.to.contain(value);
    }
  });

  it('reports the assigned root and its canonical conditions even with a saved deadline', async function() {
    const dueAt = new Date('2026-12-01T17:00:00Z');
    const histories = [
      { TDFId: 'root-tdf', levelUnitType: 'schedule', outcome: 'study', recordedServerTime: dueAt.getTime() - 2 },
      { TDFId: 'child-tdf', levelUnitType: 'model', outcome: 'correct', recordedServerTime: dueAt.getTime() - 1 },
      { TDFId: 'child-tdf', levelUnitType: 'model', outcome: 'incorrect', recordedServerTime: dueAt.getTime() },
      { TDFId: 'unrelated', levelUnitType: 'model', outcome: 'incorrect', recordedServerTime: dueAt.getTime() },
    ];
    const { deps } = createAssignedRootDeps({
      Courses: { find: () => ({ fetchAsync: async () => [{ teacherUserId: 'teacher' }] }) },
      Assignments: { findOneAsync: async () => ({ _id: 'assignment', assignmentType: 'lesson', dueAt }) },
      Sections: { find: () => ({ fetchAsync: async () => [{ _id: 'section' }] }) },
      SectionUserMap: { find: () => ({ fetchAsync: async () => [{ userId: 'learner' }] }) },
      usersCollection: { find: () => ({ fetchAsync: async () => [{ _id: 'learner', username: 'Ada' }] }) },
      Histories: { rawCollection: () => ({
        async *find(selector: { TDFId: { $in: string[] } }) {
          expect(selector.TDFId.$in).to.deep.equal(['root-tdf', 'child-tdf']);
          for (const row of histories) {
            if (selector.TDFId.$in.includes(row.TDFId)) yield { ...row, userId: 'learner', CFEndLatency: 1000 };
          }
        },
      }) },
      getClassPerformanceByTdfWorkflow,
    });
    const methods = createAnalyticsMethods(deps as any);
    const [before, after, timing] = await methods.getClassPerformanceByTDF.call({ userId: 'teacher' }, 'course', 'root-tdf');
    expect(timing.cutoffAt).to.equal(dueAt.getTime());
    expect(before[0]).to.include({ username: 'Ada', count: 2, percentCorrect: '100.00%', totalTime: 2000 });
    expect(after[0]).to.include({ username: 'Ada', count: 1, percentCorrect: '0.00%', totalTime: 1000 });
  });

  it('rejects a condition root without canonical IDs before reading learner history', async function() {
    const { deps } = createAssignedRootDeps({
      Courses: { find: () => ({ fetchAsync: async () => [{ teacherUserId: 'teacher' }] }) },
      Assignments: { findOneAsync: async () => ({ _id: 'assignment', assignmentType: 'lesson' }) },
      Tdfs: { findOneAsync: async () => ({ content: { tdfs: { tutor: { setspec: { condition: ['child.json'] } } } } }) },
      getClassPerformanceByTdfWorkflow: () => { throw new Error('Unexpected history query'); },
    });
    const methods = createAnalyticsMethods(deps as any);
    await assert.rejects(methods.getClassPerformanceByTDF.call({ userId: 'teacher' }, 'course', 'root-tdf'),
      { error: 'tdf-identity-repair-required' });
  });

  it('keeps a selected progressive member separate from other lessons', async function() {
    const { deps } = createAssignedRootDeps({
      Courses: { find: () => ({ fetchAsync: async () => [{ teacherUserId: 'teacher' }] }) },
      Assignments: { findOneAsync: async () => ({ _id: 'progressive', assignmentType: 'progressive', memberTdfIds: ['child-tdf', 'other'] }) },
      getClassPerformanceByTdfWorkflow: async (_course: string, ids: string[], cutoff: number | null) => {
        expect(ids).to.deep.equal(['child-tdf']);
        expect(cutoff).to.equal(null);
        return [[], []];
      },
    });
    const methods = createAnalyticsMethods(deps as any);
    await methods.getClassPerformanceByTDF.call({ userId: 'teacher' }, 'course', 'child-tdf');
  });

  for (const userId of [undefined, null, '', '   ']) {
    for (const allocateCondition of [false, true]) {
      it(`rejects missing caller identity ${JSON.stringify(userId)} before state access (allocation=${allocateCondition})`, async function() {
        let accessedState = false;
        const failOnStateAccess = () => { accessedState = true; throw new Error('Unexpected state access'); };
        const { deps } = createAnalyticsDeps({
          writeConditionState: failOnStateAccess,
          Tdfs: { findOneAsync: failOnStateAccess },
          GlobalExperimentStates: { findOneAsync: failOnStateAccess, insertAsync: failOnStateAccess },
        });
        const methods = createAnalyticsMethods(deps as any);
        let failure: any;
        try {
          await methods.createExperimentState.call(
            userId === undefined ? {} : { userId }, { currentRootTdfId: 'root-tdf' }, { allocateCondition },
          );
        } catch (error) { failure = error; }
        expect(failure?.error).to.equal(401);
        expect(accessedState).to.equal(false);
      });
    }
  }

  it('replaces stale condition-scoped control state for an explicit fresh condition launch', async function() {
    let updateModifier: Record<string, any> | null = null;
    const { deps } = createAssignedRootDeps({
      canViewDashboardTdf: () => true,
      GlobalExperimentStates: {
        find: () => ({ fetchAsync: async () => [] }),
        findOneAsync: async () => ({
          _id: 'state-1',
          userId: 'learner-1',
          TDFId: 'root-tdf',
          experimentState: {
            currentRootTdfId: 'root-tdf',
            currentTdfId: 'old-child-tdf',
            conditionTdfId: 'old-child-tdf',
            clusterMapping: [0, 1],
            mappingSignature: 'old-signature',
            schedule: { q: [0, 1] },
            scheduleUnitNumber: 0,
          },
        }),
        updateAsync: async (_selector: Record<string, unknown>, modifier: Record<string, any>) => {
          updateModifier = modifier;
          return true;
        },
        insertAsync: async () => 'state-id',
      },
    });
    const methods = createAnalyticsMethods(deps as any) as Record<string, any>;

    const result = await methods.createExperimentState.call(
      { userId: 'learner-1' },
      {
        currentRootTdfId: 'root-tdf',
        currentTdfId: 'child-tdf',
        conditionTdfId: 'child-tdf',
      },
      { replaceExistingState: true },
    );

    const persistedExperimentState = (updateModifier as Record<string, any> | null)?.$set?.experimentState;
    expect(persistedExperimentState).to.deep.equal({
      currentRootTdfId: 'root-tdf',
      currentTdfId: 'child-tdf',
      conditionTdfId: 'child-tdf',
    });
    expect(result).to.include({
      id: 'state-1',
      currentTdfId: 'child-tdf',
      conditionTdfId: 'child-tdf',
    });
  });

  it('saves history without invoking dashboard maintenance', async function() {
    let dashboardCalls = 0;
    const { deps, insertedHistory } = createAnalyticsDeps({ onHistoryInserted: async () => { dashboardCalls++; } });
    const methods = createAnalyticsMethods(deps as any) as Record<string, any>;
    await methods.insertHistory.call({ userId: 'learner-1' }, createHistoryRecord());
    expect(insertedHistory).to.have.length(1);
    expect(dashboardCalls).to.equal(0);
  });

  it('downloadOwnHistoryAcrossTdfs returns a streaming download URL without building the TSV payload', async function() {
    const { deps } = createAnalyticsDeps({
      Histories: {
        find: () => { throw new Error('Token issuance must not read complete histories'); },
        findOneAsync: async () => ({ _id: 'history-1' }),
        insertAsync: async () => 'history-id',
        rawCollection: () => ({ aggregate: () => ({ toArray: async () => [] }) }),
      },
      usersCollection: {
        find: () => ({ fetchAsync: async () => [] }),
        findOneAsync: async () => ({ _id: 'learner-1', username: 'learner@example.edu' }),
      },
    });
    const methods = createAnalyticsMethods(deps as any) as Record<string, any>;

    const result = await methods.downloadOwnHistoryAcrossTdfs.call({ userId: 'learner-1' });

    expect(result).to.include({
      fileName: 'learning-data_learner@example.edu_own-history_all-lessons.tsv',
      contentType: 'text/tab-separated-values',
    });
    expect(result.downloadUrl).to.match(/^\/data-download\/own-history\/[^/]+\/learning-data_learner%40example.edu_own-history_all-lessons.tsv$/);
    expect(result.content).to.equal(undefined);
  });

  it('insertHistory rejects assigned-root history without course context', async function() {
    const { deps, insertedHistory } = createAssignedRootDeps();
    const methods = createAnalyticsMethods(deps as any) as Record<string, any>;

    try {
      await methods.insertHistory.call({ userId: 'learner-1' }, createHistoryRecord({
        TDFId: 'root-tdf',
      }));
      expect.fail('Expected assigned-root history without course context to fail');
    } catch (error: any) {
      expect(error.error).to.equal(403);
      expect(error.reason).to.equal('Course-assigned history requires courseAssignment context');
    }
    expect(insertedHistory).to.have.length(0);
  });

  it('insertHistory rejects assigned child history without course context', async function() {
    const { deps, insertedHistory } = createAssignedRootDeps();
    const methods = createAnalyticsMethods(deps as any) as Record<string, any>;

    try {
      await methods.insertHistory.call({ userId: 'learner-1' }, createHistoryRecord({
        TDFId: 'child-tdf',
      }));
      expect.fail('Expected assigned child history without course context to fail');
    } catch (error: any) {
      expect(error.error).to.equal(403);
      expect(error.reason).to.equal('Course-assigned history requires courseAssignment context');
    }
    expect(insertedHistory).to.have.length(0);
  });

  it('getLearningHistoryForUnit rejects assigned TDF reads without course context', async function() {
    const { deps } = createAssignedRootDeps();
    const methods = createAnalyticsMethods(deps as any) as Record<string, any>;

    try {
      await methods.getLearningHistoryForUnit.call({ userId: 'learner-1' }, 'learner-1', 'root-tdf', 1);
      expect.fail('Expected assigned learning history read without course context to fail');
    } catch (error: any) {
      expect(error.error).to.equal(403);
      expect(error.reason).to.equal('Course-assigned learning history requires courseAssignment context');
    }
  });

  it('allows direct history writes and reads for a released progressive member while keeping TDF scope', async function() {
    let capturedSelector: Record<string, unknown> | null = null;
    const { deps, insertedHistory } = createAssignedRootDeps({
      Assignments: {
        find: () => ({ fetchAsync: async () => [{ courseId: 'course-1' }] }),
        findOneAsync: async () => null,
      },
      Courses: {
        find: () => ({ fetchAsync: async () => [{ _id: 'course-1', visibility: 'public' }] }),
      },
      Histories: {
        find: (selector: Record<string, unknown>) => {
          capturedSelector = selector;
          return { fetchAsync: async () => [], countAsync: async () => 0 };
        },
        findOneAsync: async () => null,
        insertAsync: async (document: Record<string, unknown>) => {
          insertedHistory.push(document);
          return 'history-id';
        },
        rawCollection: () => ({ aggregate: () => ({ toArray: async () => [] }) }),
      },
    });
    const methods = createAnalyticsMethods(deps as any) as Record<string, any>;

    await methods.insertHistory.call({ userId: 'learner-1' }, createHistoryRecord({ TDFId: 'root-tdf' }));
    await methods.getLearningHistoryForUnit.call(
      { userId: 'learner-1' },
      'learner-1',
      'root-tdf',
      1,
    );

    expect(insertedHistory).to.have.length(1);
    expect(capturedSelector).to.deep.equal({
      userId: 'learner-1',
      TDFId: 'root-tdf',
      ...modelPracticeHistorySelector(),
      levelUnit: { $lte: 1 },
    });
  });

  it('getLearningHistoryForUnit always includes exact source-TDF history for an individual course launch', async function() {
    const courseRows = [
      createHistoryRecord({
        _id: 'history-1',
        TDFId: 'sparc-tdf',
        clusterKC: 'fractions.lcd',
      }),
      createHistoryRecord({
        _id: 'history-2',
        TDFId: 'definitions-tdf',
        clusterKC: 'fractions.add-numerators',
      }),
    ];
    let capturedSelector: Record<string, unknown> | null = null;
    let capturedFindOptions: Record<string, unknown> | null = null;
    const { deps } = createAssignedRootDeps({
      Histories: {
        find: (selector: Record<string, unknown>, options?: Record<string, unknown>) => {
          capturedSelector = selector;
          capturedFindOptions = options || null;
          return {
            fetchAsync: async () => courseRows,
            countAsync: async () => courseRows.length,
          };
        },
        findOneAsync: async () => null,
        insertAsync: async () => 'history-id',
        rawCollection: () => ({ aggregate: () => ({ toArray: async () => [] }) }),
      },
      Assignments: {
        findOneAsync: async (selector: Record<string, unknown>) => (
          selector._id === 'assignment-1' &&
          selector.courseId === 'course-1'
            ? { _id: 'assignment-1', assignmentType: 'lesson', TDFId: 'root-tdf' }
            : null
        ),
      },
      Courses: {
        find: () => ({ fetchAsync: async () => [{ _id: 'course-1', visibility: 'public' }] }),
      },
    });
    const methods = createAnalyticsMethods(deps as any) as Record<string, any>;

    const rows = await methods.getLearningHistoryForUnit.call(
      { userId: 'learner-1' },
      'learner-1',
      'root-tdf',
      1,
      false,
      {
        courseAssignment: {
          assignmentId: 'assignment-1',
          courseId: 'course-1',
          TDFId: 'root-tdf',
          launchSource: 'courses',
          launchMode: 'individual',
        },
      },
    );

    expect(rows).to.deep.equal(courseRows);
    expect(capturedSelector).to.deep.equal({
      userId: 'learner-1',
      ...modelPracticeHistorySelector(),
      $or: [{ TDFId: { $in: ['root-tdf'] } }],
    });
    expect(capturedFindOptions).to.deep.include({
      sort: { time: 1 },
    });
  });

  it('getSparcHistoryForUnit rejects assigned child reads without course context', async function() {
    const { deps } = createAssignedRootDeps();
    const methods = createAnalyticsMethods(deps as any) as Record<string, any>;

    try {
      await methods.getSparcHistoryForUnit.call({ userId: 'learner-1' }, 'learner-1', 'child-tdf', 1);
      expect.fail('Expected assigned SPARC history read without course context to fail');
    } catch (error: any) {
      expect(error.error).to.equal(403);
      expect(error.reason).to.equal('Course-assigned SPARC history requires courseAssignment context');
    }
  });

  it('getStimulusCrowdStatsForDeck rejects a course-only TDF without course context', async function() {
    const { deps } = createAssignedRootDeps();
    const methods = createAnalyticsMethods(deps as any) as Record<string, any>;

    try {
      await methods.getStimulusCrowdStatsForDeck.call(
        { userId: 'learner-1' },
        'root-tdf',
        [{ stimuliSetId: 'stim-set-1', stimulusKC: '101' }],
      );
      expect.fail('Expected ordinary assigned crowd stats read without course context to fail');
    } catch (error: any) {
      expect(error.error).to.equal(403);
      expect(error.reason).to.equal('Course-assigned crowd stats require courseAssignment context');
    }
  });

  it('scopes progressive history to exact prefix TDFs and excludes future same-cluster lessons', async function() {
    let capturedSelector: Record<string, unknown> | null = null;
    const { deps, insertedHistory } = createAnalyticsDeps({
      ...enrollment,
      Histories: {
        find: (selector: Record<string, unknown>) => {
          capturedSelector = selector;
          return { fetchAsync: async () => [], countAsync: async () => 0 };
        },
        findOneAsync: async () => null,
        insertAsync: async (document: Record<string, unknown>) => {
          insertedHistory.push(document);
          return 'history-id';
        },
        rawCollection: () => ({ aggregate: () => ({ toArray: async () => [] }) }),
      },
      Assignments: {
        find: () => ({ fetchAsync: async () => [] }),
        findOneAsync: async () => ({
          _id: 'progressive-1',
          courseId: 'course-1',
          assignmentType: 'progressive',
          memberTdfIds: ['lesson-1', 'lesson-3', 'lesson-2'],
          progressiveRevisions: {
            [progressiveRevisionId(['lesson-1', 'lesson-2', 'lesson-3'])]: ['lesson-1', 'lesson-2', 'lesson-3'],
          },
          releaseAt: null,
        }),
      },
      Courses: {
        find: () => ({ fetchAsync: async () => [{ _id: 'course-1', visibility: 'public' }] }),
      },
      Tdfs: {
        find: () => ({
          fetchAsync: async () => [
            {
              _id: 'lesson-1',
              content: { tdfs: { tutor: { unit: [{}, { learningsession: { clusterlist: '0' } }] } } },
              rawStimuliFile: { setspec: { clusters: [{ clusterKC: ' Cluster-A ' }] } },
            },
            {
              _id: 'lesson-2',
              content: { tdfs: { tutor: { unit: [{}, { learningsession: { clusterlist: '0' } }] } } },
              rawStimuliFile: { setspec: { clusters: [{ clusterKC: 'cluster-b' }] } },
            },
          ],
        }),
        findOneAsync: async () => null,
        updateAsync: async () => true,
      },
    });
    const methods = createAnalyticsMethods(deps as any) as Record<string, any>;

    await methods.getLearningHistoryForUnit.call(
      { userId: 'learner-1' },
      'learner-1',
      'lesson-2',
      1,
      false,
      {
        courseAssignment: {
          assignmentId: 'progressive-1',
          courseId: 'course-1',
          TDFId: 'lesson-2',
          launchSource: 'courses',
          launchMode: 'progressive',
          progressiveEndpointTdfId: 'lesson-2',
          progressiveRevisionId: progressiveRevisionId(['lesson-1', 'lesson-2', 'lesson-3']),
        },
      },
    );

    expect(capturedSelector).to.deep.equal({
      userId: 'learner-1',
      ...modelPracticeHistorySelector(),
      $or: [
        { TDFId: { $in: ['lesson-1', 'lesson-2'] } },
      ],
    });
    const context = { assignmentId: 'progressive-1', courseId: 'course-1', TDFId: 'lesson-1',
      launchSource: 'courses', launchMode: 'progressive', progressiveEndpointTdfId: 'lesson-2',
      progressiveRevisionId: progressiveRevisionId(['lesson-1', 'lesson-2', 'lesson-3']) };
    await methods.insertHistory.call({ userId: 'learner-1' }, createHistoryRecord({
      TDFId: 'lesson-1', levelUnit: 1, courseAssignment: context,
    }));
    expect(insertedHistory).to.have.length(1);
    expect(insertedHistory[0]).to.include({ TDFId: 'lesson-1', levelUnit: 1 });
    expect(insertedHistory[0]!.courseAssignment).to.deep.equal(context);
    for (const invalidContext of [
      { ...context, TDFId: 'lesson-3' },
      { ...context, progressiveRevisionId: '0'.repeat(64) },
      { ...context, progressiveRevisionId: undefined },
    ]) {
      let rejected = false;
      try {
        await methods.insertHistory.call({ userId: 'learner-1' }, createHistoryRecord({
          TDFId: invalidContext.TDFId, levelUnit: 1, courseAssignment: invalidContext,
        }));
      } catch (error: any) {
        expect(error.error).to.equal(400);
        rejected = true;
      }
      expect(rejected).to.equal(true);
    }
    expect(insertedHistory).to.have.length(1);
  });

  it('rechecks course membership, dates and release for state, adaptive outcomes, reads and writes', async function() {
    const course = { _id: 'course-1', visibility: 'public', teacherUserId: 'teacher', endDate: null as Date | null };
    const assignment = { _id: 'assignment-1', assignmentType: 'lesson', TDFId: 'root-tdf', releaseAt: null as Date | null };
    const courseAssignment = {
      assignmentId: assignment._id, courseId: course._id, TDFId: assignment.TDFId, launchSource: 'courses', launchMode: 'individual',
    } as const;
    let enrolled = true;
    const { deps, insertedHistory } = createAssignedRootDeps({
      SectionUserMap: { find: () => ({ fetchAsync: async () => enrolled ? [{ sectionId: 'section' }] : [] }) },
      Courses: { find: () => ({ fetchAsync: async () => [course] }) },
      Assignments: { find: () => ({ fetchAsync: async () => [] }), findOneAsync: async () => assignment },
    });
    const methods = createAnalyticsMethods(deps as any);
    const userId = 'learner-1';
    const actor = { userId };
    const state = { currentRootTdfId: 'root-tdf', currentTdfId: 'child-tdf', conditionTdfId: 'child-tdf', courseAssignmentLaunchContext: courseAssignment };
    const requests = [
      () => methods.createExperimentState.call(actor, state),
      () => methods.getAdaptiveOutcomeRows.call(actor, userId, 'child-tdf', courseAssignment),
      () => methods.getLearningHistoryForUnit.call(actor, userId, 'child-tdf', 0, false, { courseAssignment }),
      () => methods.insertHistory.call(actor, createHistoryRecord({ TDFId: 'child-tdf', courseAssignment })),
    ];
    for (const request of requests) await request();
    expect(insertedHistory).to.have.length(1);
    enrolled = false;
    for (const request of requests) await assert.rejects(request(), { error: 403, reason: 'User is not enrolled in this course' });
    enrolled = true;
    course.endDate = new Date(1);
    for (const request of requests) await assert.rejects(request(), { error: 403, reason: 'Course is not currently available' });
    course.endDate = null;
    assignment.releaseAt = new Date(Date.now() + 60000);
    for (const request of requests) await assert.rejects(request(), { error: 403, reason: 'Course assignment has not been released' });
    await assert.rejects(methods.createExperimentState.call(actor, { ...state, courseAssignmentLaunchContext: null }), { error: 403 });
    await methods.createExperimentState.call({ userId: 'teacher' }, state);
    expect(insertedHistory).to.have.length(1);
  });

  it('skips enrollment discovery only while the live Practice grant is present', async function() {
    let publicLesson = true;
    let discoveries = 0;
    const { deps, insertedHistory } = createAssignedRootDeps({
      canViewDashboardTdf: () => publicLesson,
      resolveAssignedRootTdfIdsForUser: async () => { discoveries++; return ['root-tdf']; },
    });
    const methods = createAnalyticsMethods(deps as any);
    const write = () => methods.insertHistory.call({ userId: 'learner-1' }, createHistoryRecord({ TDFId: 'root-tdf' }));
    await write();
    expect(discoveries).to.equal(0);
    publicLesson = false;
    await assert.rejects(write(), { error: 403, reason: 'Course-assigned history requires courseAssignment context' });
    expect(discoveries).to.equal(1);
    expect(insertedHistory).to.have.length(1);
  });

  it('reads current condition identity without retaining a stale learner state', async function() {
    let root = 'root-tdf';
    let reads = 0;
    const { deps, insertedHistory } = createAssignedRootDeps({
      canViewDashboardTdf: () => true,
      GlobalExperimentStates: { findOneAsync: async (selector: any, options: any) => {
        expect(selector.tdfDeletedAt).to.deep.equal({ $exists: false });
        expect(options.fields).to.deep.equal({ TDFId: 1, 'experimentState.experimentTarget': 1 });
        reads++;
        return { TDFId: root };
      } },
    });
    const methods = createAnalyticsMethods(deps as any);
    const write = () => methods.insertHistory.call({ userId: 'learner-1' }, createHistoryRecord({ TDFId: 'child-tdf' }));
    await write();
    root = 'deleted-root';
    await assert.rejects(write(), { error: 404 });
    expect(reads).to.equal(2);
    expect(insertedHistory).to.have.length(1);
  });

  it('selects the last SPARC attempt inside the requested page without limiting its transitions', async function() {
    const { deps } = createAnalyticsDeps({ Histories: {
      findOneAsync: async (selector: any, options: any) => {
        expect(selector).to.include({ userId: 'learner-1', TDFId: 'tdf-1', 'sparc.pageKey': 'second', levelUnit: 2 });
        expect(selector['sparc.activeLearning']).to.deep.equal({ $in: [null, false] });
        expect(options.sort).to.deep.equal({ time: -1, recordedServerTime: -1, eventId: -1 });
        return { sessionID: 'latest' };
      },
      find: (selector: any, options: any) => {
        expect(selector).to.include({ 'sparc.pageKey': 'second', sessionID: 'latest', userId: 'learner-1', TDFId: 'tdf-1' });
        expect(options).not.to.have.property('limit');
        expect(options.sort).to.deep.equal({ time: 1, recordedServerTime: 1, eventId: 1 });
        return { fetchAsync: async () => [{ sessionID: 'latest' }] };
      },
    } });
    const methods = createAnalyticsMethods(deps as any);
    const read = (options: any) => methods.getSparcHistoryForUnit.call({ userId: 'learner-1' }, 'learner-1', 'tdf-1', 2, options);
    expect(await read({ replayPageKey: 'second' })).to.deep.equal([{ sessionID: 'latest' }]);
    await assert.rejects(read({ replayPageKey: 'second', worksheetPageKey: 'first', worksheetCheckpointIndex: 1 }), { error: 400 });
  });

  it('streams all active observations in order, including aliases, within the authorized model scope', async function() {
    const { deps } = createAnalyticsDeps({ Histories: { rawCollection: () => ({
      async *find(selector: any, options: any) {
        expect(selector).to.include({ userId: 'learner-1', TDFId: 'tdf-1', levelUnit: 2 });
        expect(options.sort).to.deep.equal({ time: 1 });
        expect(options.projection).not.to.have.property('responseValue');
        expect(options.projection).not.to.have.property('sparc');
        expect(options.projection['sparc.practiceObservation.practiceDurationMs']).to.equal(1);
        yield { clusterKC: ' Übung ', time: 1 };
        yield { clusterKC: 'inactive', time: 2 };
        yield { KCCluster: 3, time: 3 };
        yield { clusterKC: 'übung', time: 4 };
      },
    }) } });
    const methods = createAnalyticsMethods(deps as any);
    const read = (activeClusterKCs: any) => methods.getLearningHistoryForUnit.call(
      { userId: 'learner-1' }, 'learner-1', 'tdf-1', 2, true, { activeClusterKCs });
    expect((await read(['übung', '3'])).map(row => row.time)).to.deep.equal([1, 3, 4]);
    expect(await read([])).to.deep.equal([]);
    await assert.rejects(read([{ $ne: 'inactive' }]), { error: 400 });
  });

  it('allows Practice history for an independently accessible lesson that is also assigned', async function() {
    const { deps, insertedHistory } = createAssignedRootDeps({ canViewDashboardTdf: () => true });
    const methods = createAnalyticsMethods(deps as any);
    const actor = { userId: 'learner-1' };
    await methods.getLearningHistoryForUnit.call(actor, actor.userId, 'root-tdf', 0);
    await methods.insertHistory.call(actor, createHistoryRecord({ TDFId: 'root-tdf' }));
    expect(insertedHistory).to.have.length(1);
    expect(insertedHistory[0]).not.to.have.property('courseAssignment');
  });

  it('reads the same condition child that was saved under a course assignment root', async function() {
    const { deps, insertedHistory } = createAssignedRootDeps({
      Assignments: {
        findOneAsync: async (selector: Record<string, unknown>) => (
          selector._id === 'assignment-1' &&
          selector.courseId === 'course-1'
            ? { _id: 'assignment-1', assignmentType: 'lesson', TDFId: 'root-tdf' }
            : null
        ),
      },
      Courses: {
        find: () => ({ fetchAsync: async () => [{ _id: 'course-1', visibility: 'public' }] }),
      },
    });
    const selectors: Record<string, unknown>[] = [];
    const methods = createAnalyticsMethods({
      ...deps,
      Histories: {
        ...deps.Histories,
        find: (selector: Record<string, unknown>) => {
          selectors.push(selector);
          return deps.Histories.find();
        },
      },
    } as any);
    const actor = { userId: 'learner-1' };
    const courseAssignment = {
      assignmentId: 'assignment-1',
      courseId: 'course-1',
      TDFId: 'root-tdf',
      launchSource: 'courses',
      launchMode: 'individual',
    } as const;
    await methods.insertHistory.call(actor, createHistoryRecord({ TDFId: 'child-tdf', courseAssignment }));
    expect(insertedHistory).to.have.length(1);
    expect(insertedHistory[0]?.TDFId).to.equal('child-tdf');
    expect(insertedHistory[0]?.courseAssignment).to.deep.equal(courseAssignment);

    await methods.getLearningHistoryForUnit.call(actor, actor.userId, 'child-tdf', 0, false, { courseAssignment });
    assert.deepEqual(selectors, [{
      userId: actor.userId,
      ...modelPracticeHistorySelector(),
      $or: [{ TDFId: { $in: [insertedHistory[0]?.TDFId] } }],
    }]);

    await assert.rejects(
      methods.getLearningHistoryForUnit.call(actor, actor.userId, 'unrelated-tdf', 0, false, { courseAssignment }),
      /does not match requested TDF/,
    );
    expect(selectors).to.have.length(1);
  });

  it('scopes shared clusters to the delivered learning unit or the lesson for runtime-selected targets', async function() {
    const actor = { userId: 'learner-1' };
    const courseAssignment = {
      assignmentId: 'assignment-1', courseId: 'course-1', TDFId: 'root-tdf',
      launchSource: 'courses', launchMode: 'individual',
    } as const;
    const units: Record<string, unknown>[] = [
      { learningsession: { clusterlist: '0-1' } },
      { learningsession: { clusterlist: '2' } },
    ];
    const child = {
      _id: 'child-tdf',
      content: { fileName: 'child.json', tdfs: { tutor: { unit: units } } },
      rawStimuliFile: { setspec: { clusters: [
        { clusterKC: ' Fractions.Add ' }, { clusterKC: 'fractions.lcd' }, { clusterKC: 'decimals' }, { clusterKC: 'unused' },
      ] } },
    };
    const selectors: Record<string, unknown>[] = [];
    const { deps } = createAssignedRootDeps({
      Assignments: { findOneAsync: async () => ({ assignmentType: 'lesson', TDFId: courseAssignment.TDFId }) },
      Courses: { find: () => ({ fetchAsync: async () => [{ _id: courseAssignment.courseId, visibility: 'public' }] }) },
      Histories: { find: (selector: Record<string, unknown>) => {
        selectors.push(selector);
        return { fetchAsync: async () => [] };
      } },
    });
    const methods = createAnalyticsMethods({
      ...deps,
      Tdfs: {
        ...deps.Tdfs,
        findOneAsync: async (selector: Record<string, unknown>) => selector._id === child._id
          ? child : deps.Tdfs.findOneAsync(selector),
      },
    } as any);
    for (const index of [0, 1]) {
      await methods.getLearningHistoryForUnit.call(actor, actor.userId, child._id, index, false, { courseAssignment });
    }
    units.unshift({ sparcsession: { pageId: 'page-a' } });
    await methods.getLearningHistoryForUnit.call(actor, actor.userId, child._id, 0, false, { courseAssignment });
    units[0] = { adaptive: ['2,t'] };
    // An inserted unit moved the last learning session past the end of the authored array.
    await methods.getLearningHistoryForUnit.call(actor, actor.userId, child._id, 3, false, { courseAssignment });
    const lessonKeys = ['fractions.add', 'fractions.lcd', 'decimals'];
    assert.deepEqual(selectors, [
      ['fractions.add', 'fractions.lcd'], ['decimals'], lessonKeys, lessonKeys,
    ].map(keys => ({
      userId: actor.userId,
      ...modelPracticeHistorySelector(),
      $or: [
        { TDFId: { $in: [child._id] } },
        { 'courseAssignment.courseId': courseAssignment.courseId, $or: [
          { clusterKC: { $in: keys } },
          { levelUnitType: 'sparc', 'sparc.stateTransition.writes.value.slots.targetId': { $in: keys } },
        ] },
      ],
    })));
  });
});
