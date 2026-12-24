import { expect } from 'chai';
import { Meteor } from 'meteor/meteor';
import { Random } from 'meteor/random';
import { WebApp } from 'meteor/webapp';
import { GlobalExperimentStates, Histories, StimulusCrowdStats, Tdfs } from '../../common/Collections';
import { randomUUID } from 'node:crypto';
import { strict as assert } from 'node:assert';
import { HistoryCommitState } from '../lib/historyCommitMongo';
import { compressHistoryRecord } from '../../common/historyCompression';
import { LESSON_PROVIDER_KEY_FIELDS } from '../../common/lessonProviderKeys';
import { issueExperimentLoginToken } from '../methods/experimentMethods';

import { LEARNER_PROGRESS_VERIFICATIONS, PROGRESS_READ_VERIFICATIONS } from '../../common/securityAudit/verificationCatalog';
import { registeredMeteorMethodSurfaces } from '../securitySurfaces/registerMeteorMethods';

describe('approved progress-privacy selection on the registered Meteor publication', function() {
  const suffix = Random.id(12), lesson = `synthetic-progress-lesson-${suffix}`;
  const actors = ['learnerA', 'learnerB', 'teacherA', 'teacherB'] as const;
  const users = Object.fromEntries(actors.map(actor => [actor, `synthetic-progress-${actor}-${suffix}`]));
  const ids = actors.map(actor => `synthetic-progress-row-${actor}-${suffix}`);
  const extraId = `synthetic-progress-other-lesson-${suffix}`;
  before(async function() {
    for (const [index, actor] of actors.entries()) {
      await GlobalExperimentStates.insertAsync({ _id: ids[index], userId: users[actor], TDFId: lesson });
    }
    await GlobalExperimentStates.insertAsync({ _id: extraId, userId: users.learnerA, TDFId: lesson + '-other' });
  });
  after(async function() { await GlobalExperimentStates.removeAsync({ _id: { $in: [...ids, extraId] } }); });

  it('observes the installed dashboard and study-specific progress handlers', function() {
    const observed = registeredMeteorMethodSurfaces();
    if (observed.state !== 'observed') throw new Error('Expected installed learner progress methods');
    for (const verification of LEARNER_PROGRESS_VERIFICATIONS) {
      const rows = observed.surfaces.filter(row => row.name === verification.method);
      expect(rows).to.have.length(1);
      expect(rows[0]?.verification).to.equal(verification);
      expect(rows[0]?.policy.kind).to.equal('learner-progress');
    }
  });

  it('commits each accepted practice trial once with its authenticated owner, sequence and crowd outcome', async function() {
    const handler = (Meteor as any).server.method_handlers.insertHistory;
    const userId = Random.id(), TDFId = Random.id(), stimuliSetId = Random.id();
    const stimulusKey = `${stimuliSetId}:kc-1`;
    const trial = {
      historySchemaVersion: 1, trialId: randomUUID(), userId, TDFId, stimuliSetId,
      stimulusKC: 'kc-1', clusterKC: 'cluster-1', KCId: 'kc-1', KCDefault: 'kc-1', KCCluster: 'cluster-1',
      sessionID: 'synthetic-attempt', levelUnit: 0, levelUnitType: 'model', time: 2000, problemStartTime: 1000,
      selection: 'answer', action: 'respond', outcome: 'correct', typeOfResponse: 'text',
      responseValue: 'synthetic', input: 'synthetic', displayedStimulus: { text: 'Prompt' }, eventType: '',
    };
    const submit = (changes: Record<string, unknown> = {}) =>
      handler.call({ userId }, compressHistoryRecord({ ...trial, ...changes }));
    try {
      await Meteor.users.insertAsync({ _id: userId, username: 'practice-' + userId, createdAt: new Date(), profile: {} });
      await Tdfs.insertAsync({ _id: TDFId, ownerId: userId, stimuliSetId, tdfAvailability: 'available',
        content: { fileName: TDFId + '.json', tdfs: { tutor: { setspec: { userselect: 'true' } } } } });
      await assert.rejects(submit({ userId: users.learnerB }), { error: 403 });
      // A nonnumeric synthetic count forces Mongo's $inc to fail inside the transaction.
      await StimulusCrowdStats.insertAsync({ stimulusKey, totalCount: 'invalid' });
      await assert.rejects(submit(), (error: any) => error.code === 14);
      expect(await Histories.find({ userId }).countAsync()).to.equal(0);
      expect(await HistoryCommitState.findOneAsync(userId)).to.equal(undefined);
      await StimulusCrowdStats.removeAsync({ stimulusKey });
      // Two independently serialized requests and then a lost-acknowledgement retry.
      await Promise.all([submit(), submit()]);
      await submit();
      await assert.rejects(submit({ input: 'changed' }), { error: 'trial-history-conflict' });
      expect(await Histories.find({ userId }).countAsync()).to.equal(1);
      expect(await HistoryCommitState.findOneAsync(userId)).to.include({ sequence: 1 });
      expect(await StimulusCrowdStats.findOneAsync({ stimulusKey })).to.include({ correctCount: 1, totalCount: 1 });
      await submit({ trialId: randomUUID() });
      const rows = await Histories.find({ userId }, { sort: { historySequence: 1 } }).fetchAsync();
      expect(rows.map(row => row.historySequence)).to.deep.equal([1, 2]);
      expect(await StimulusCrowdStats.findOneAsync({ stimulusKey })).to.include({ correctCount: 2, totalCount: 2 });
    } finally {
      await Histories.removeAsync({ userId });
      await HistoryCommitState.removeAsync(userId);
      await StimulusCrowdStats.removeAsync({ stimulusKey });
      await Tdfs.removeAsync(TDFId);
      await Meteor.users.removeAsync(userId);
    }
  });

  it('limits root and practiced condition analytics to model and practice metrics across pages', async function() {
    const handlers = (Meteor as any).server.method_handlers;
    const userId = Random.id(), root = Random.id(), family = Random.id(), child = Random.id();
    const marker = 'synthetic-analytics-private';
    const setspec = {
      lessonname: 'Synthetic analytics', userselect: 'false',
      ...Object.fromEntries(LESSON_PROVIDER_KEY_FIELDS.map(key => [key, marker])),
    };
    const shared = { ownerId: users.teacherA, tdfAvailability: 'available', accessors: [{ userId }] };
    try {
      await Meteor.users.insertAsync({ _id: userId, username: 'analytics-' + userId, createdAt: new Date(), profile: {} });
      for (const id of [root, child]) {
        const stimulus = { stimuliSetId: id, clusterKC: 'c', stimulusKC: 'item', responseKC: 'r', correctResponse: 'Alpha', params: '0.2' };
        await Tdfs.insertAsync({
          ...shared, _id: id, accessors: id === root ? [{ userId }] : [], stimuliSetId: id,
          content: { fileName: id + '.tdf', tdfs: { tutor: {
            setspec, unit: [{ unitinstructions: marker }, { learningsession: { clusterlist: '0' } }],
            deliverySettings: [{ optimalThreshold: 0.8, branchingEnabled: false, fontsize: 22 }],
          } } },
          stimuli: [{ ...stimulus, textStimulus: marker }],
          rawStimuliFile: { setspec: {
            sparcPages: [{ display: { autoTutorTargets: { expectations: [{ content: [{ text: marker }] }] } } }],
            clusters: [{ clusterKC: 'c', stims: [{
              stimulusKC: 'item', response: { correctResponse: 'Alpha' }, parameter: '0.2', display: { text: marker },
            }] }],
          } },
        });
      }
      await Tdfs.insertAsync({
        ...shared, _id: family, content: { fileName: family + '.tdf', tdfs: { tutor: {
          setspec: { ...setspec, condition: [child + '.tdf'], conditionTdfIds: [child] },
        } } },
      });
      // Cross the server page boundary with records isolated to this synthetic user.
      await Histories.rawCollection().insertMany(Array.from({ length: 1001 }, (_, index) => ({
        _id: userId + '-' + String(index).padStart(4, '0'), userId, TDFId: child,
        recordedServerTime: new Date(index * 1000).toISOString(), levelUnitType: 'sparc',
        responseValue: marker, sparc: { activeLearning: { durationMs: 1000, text: marker } },
      })));
      for (const [rootTdfId, modelId] of [[root, root], [family, child]] as const) {
        const source = await handlers.getLearnerLessonAnalyticsSource.call({ userId }, { rootTdfId });
        const serialized = JSON.stringify(source);
        for (const field of [...LESSON_PROVIDER_KEY_FIELDS, marker, 'conditionTdfIds', 'sparcPages']) {
          expect(serialized).not.to.contain(field);
        }
        expect(source.modelInput.tdfDoc).to.deep.equal({
          _id: modelId, stimuliSetId: modelId,
          content: { tdfs: { tutor: {
            unit: [{}, { learningsession: { clusterlist: '0' } }],
            deliverySettings: [{ optimalThreshold: 0.8, branchingEnabled: false }],
          } } },
          rawStimuliFile: { setspec: { clusters: [{ clusterKC: 'c', stims: [{
            stimulusKC: 'item', response: { correctResponse: 'Alpha' }, parameter: '0.2',
          }] }] } },
        });
        expect(source.modelInput.flatStimuli).to.deep.equal([{
          stimuliSetId: modelId, clusterKC: 'c', stimulusKC: 'item', responseKC: 'r', correctResponse: 'Alpha', params: '0.2',
        }]);
        if (rootTdfId === family) {
          expect(source.historyPage.rows).to.have.length(1000);
          const next = await handlers.getLearnerLessonAnalyticsHistoryPage.call(
            { userId }, { rootTdfId, cursor: source.historyPage.nextCursor },
          );
          expect(next.rows).to.have.length(1);
          expect(next.rows[0].sparc).to.deep.equal({ activeLearning: { durationMs: 1000 } });
          expect(JSON.stringify(next)).not.to.contain(marker);
        }
      }
    } finally {
      await Histories.removeAsync({ userId, TDFId: child });
      await Tdfs.removeAsync({ _id: { $in: [root, family, child] } });
      await Meteor.users.removeAsync(userId);
    }
  });

  it('limits adaptive outcomes, active clusters and SPARC replay to the authorized learner and lesson', async function() {
    const handlers = (Meteor as any).server.method_handlers;
    const userId = Random.id(), TDFId = Random.id(), other = Random.id();
    const actor = { userId };
    const base = { userId, TDFId, levelUnit: 0, levelUnitType: 'model', eventType: 'trial', stimulusKC: 'item' };
    const replay = (time: number, sessionID: string, pageKey = 'page') => ({
      _id: Random.id(), userId, TDFId, levelUnit: 0, levelUnitType: 'sparc', eventType: 'sparc',
      time, sessionID, sparc: { pageKey },
    });
    try {
      await Meteor.users.insertAsync({ _id: userId, username: 'history-' + userId, createdAt: new Date(), profile: {} });
      await Tdfs.insertAsync({ _id: TDFId, ownerId: userId, tdfAvailability: 'available',
        content: { fileName: TDFId + '.json', tdfs: { tutor: { setspec: { userselect: 'true' } } } } });
      await Histories.rawCollection().insertMany([
        { ...base, _id: Random.id(), time: 1, clusterKC: ' Focus ', outcome: 'incorrect', responseValue: 'private' },
        { ...base, _id: Random.id(), time: 2, KCCluster: 'focus', outcome: 'correct', responseValue: 'private' },
        { ...base, _id: Random.id(), time: 3, clusterKC: 'other', stimulusKC: 'different', outcome: 'incorrect' },
        { ...base, _id: Random.id(), time: 4, clusterKC: 'focus', userId: other, outcome: 'excluded' },
        replay(1, 'old'), replay(2, 'current'), replay(3, 'current'), replay(4, 'other', 'other-page'),
        { ...replay(5, 'excluded'), userId: other },
        { ...replay(6, 'timing'), sparc: { pageKey: 'page', activeLearning: { durationMs: 20 } } },
      ]);
      const outcomes = await handlers.getAdaptiveOutcomeRows.call(actor, userId, TDFId);
      expect(outcomes.map((row: any) => [row.stimulusKC, row.outcome])).to.deep.equal([
        ['item', 'correct'], ['different', 'incorrect'],
      ]);
      const active = { activeClusterKCs: ['focus'] };
      const rows = await handlers.getLearningHistoryForUnit.call(actor, userId, TDFId, 0, false, active);
      expect(rows.map((row: any) => row.time)).to.deep.equal([1, 2]);
      expect(JSON.stringify(rows)).not.to.contain('private');
      const page = { replayPageKey: 'page' };
      const attempt = await handlers.getSparcHistoryForUnit.call(actor, userId, TDFId, 0, page);
      expect(attempt.map((row: any) => row.time)).to.deep.equal([2, 3]);
      await assert.rejects(handlers.getLearningHistoryForUnit.call(actor, other, TDFId, 0, false, active), { error: 403 });
      await assert.rejects(handlers.getSparcHistoryForUnit.call(actor, other, TDFId, 0, page), { error: 403 });
      await assert.rejects(handlers.getAdaptiveOutcomeRows.call(actor, other, TDFId), { error: 403 });
    } finally {
      await Histories.removeAsync({ TDFId, userId: { $in: [userId, other] } });
      await Tdfs.removeAsync(TDFId);
      await Meteor.users.removeAsync(userId);
    }
  });

  it('binds each progress read to the signed-in learner', async function() {
    const observed = registeredMeteorMethodSurfaces();
    if (observed.state !== 'observed') throw new Error('Expected installed progress reads');
    for (const verification of PROGRESS_READ_VERIFICATIONS) {
      const rows: typeof observed.surfaces = observed.surfaces.filter(row => row.name === verification.method);
      expect(rows).to.have.length(1);
      expect(rows[0]?.verification).to.equal(verification);
      expect(rows[0]?.policy).to.deep.equal({ kind: 'progress-read', operation: 'own-study-lessons' });
      const handler = (Meteor as any).server.method_handlers[verification.method];
      for (const [caller, code] of [[null, 401], [users.learnerB, 403]] as const) {
        let denied;
        try { await handler.call({ userId: caller }, users.learnerA, lesson, 0); } catch (err) { denied = err; }
        expect(denied, verification.method).to.include({ error: code });
      }
    }
  });

  it('finishes logged-out subscriptions without a progress cursor', function() {
    const handler = (Meteor as any).server.publish_handlers.userExperimentState;
    for (const request of [lesson, [lesson, lesson + '-other']]) {
      let readyCalls = 0;
      const result = handler.call({ userId: null, ready() { readyCalls++; } }, request);
      expect(result).to.equal(undefined);
      expect(readyCalls).to.equal(1);
    }
  });

  for (const actor of actors) {
    it(`returns only the bound own canary and no other actor's progress for ${actor}`, async function() {
      const handler = (Meteor as any).server.publish_handlers.userExperimentState;
      expect(handler, 'actual application publication registration').to.be.a('function');
      const cursor = await handler.call({ userId: users[actor], ready() {} }, lesson);
      const rows = await cursor.fetchAsync();
      const expected = [ids[actors.indexOf(actor)]];
      expect(rows.map((row: { _id: string }) => row._id)).to.deep.equal(expected);
      for (const row of rows) { expect(row.userId).to.equal(users[actor]); expect(row.TDFId).to.equal(lesson); }
    });
  }
  it('preserves own-user scope when a publication request contains multiple lessons', async function() {
    const handler = (Meteor as any).server.publish_handlers.userExperimentState;
    const cursor = await handler.call({ userId: users.learnerA, ready() {} }, [lesson, lesson + '-other']);
    const rows = await cursor.fetchAsync();
    expect(rows.map((row: { _id: string }) => row._id).sort()).to.deep.equal([ids[0], extraId].sort());
    expect(rows.every((row: { userId: string }) => row.userId === users.learnerA)).to.equal(true);
  });

  it('resumes a passwordless study session and scopes progress on its real DDP connection', async function() {
    this.timeout(15000);
    const address = WebApp.httpServer.address();
    if (!address || typeof address === 'string') throw new Error('Application TCP listener is unavailable');
    const ids = { root: Random.id(), condition: Random.id(), shared: Random.id(), other: Random.id() };
    const target = `progress-ddp-${suffix}`.toLowerCase();
    const username = `PROGRESS-DDP-${suffix}`.toUpperCase();
    const userId = Random.id();
    const otherUserId = Random.id();
    const otherActorRowId = Random.id();
    const rootRowId = Random.id();
    const conditionRowId = Random.id();
    const sharedRowId = Random.id();
    const otherRowId = Random.id();
    const rows = [[ids.root, rootRowId], [ids.condition, conditionRowId], [ids.shared, sharedRowId], [ids.other, otherRowId]] as const;
    const sockets: WebSocket[] = [];

    function openConnection() {
      const ws = new WebSocket(`ws://127.0.0.1:${(address as { port: number }).port}/websocket`);
      sockets.push(ws);
      ws.addEventListener('message', event => {
        const message = JSON.parse(String(event.data));
        if (message.msg === 'ping') ws.send(JSON.stringify({ msg: 'pong', id: message.id }));
      });
      return ws;
    }
    function waitFor(ws: WebSocket, accept: (message: any) => boolean) {
      return new Promise<any>((resolve, reject) => {
        const timeout = setTimeout(() => finish(new Error('Timed out waiting for an expected DDP response')), 5000);
        function finish(error?: Error, message?: any) {
          clearTimeout(timeout);
          ws.removeEventListener('message', onMessage);
          ws.removeEventListener('close', onClose);
          ws.removeEventListener('error', onClose);
          if (error) reject(error);
          else resolve(message);
        }
        function onClose() { finish(new Error('The test DDP connection closed')); }
        function onMessage(event: MessageEvent) {
          const message = JSON.parse(String(event.data));
          if (accept(message)) finish(undefined, message);
        }
        ws.addEventListener('message', onMessage);
        ws.addEventListener('close', onClose);
        ws.addEventListener('error', onClose);
      });
    }
    async function connect() {
      const ws = openConnection();
      const connected = waitFor(ws, message => message.msg === 'connected');
      ws.addEventListener('open', () => ws.send(JSON.stringify({ msg: 'connect', version: '1', support: ['1'] })), { once: true });
      await connected;
      return ws;
    }
    function method(ws: WebSocket, name: string, ...params: unknown[]) {
      const id = Random.id();
      const result = waitFor(ws, message => message.msg === 'result' && message.id === id);
      ws.send(JSON.stringify({ msg: 'method', method: name, id, params }));
      return result;
    }
    function insertLesson(id: string, tutor: Record<string, unknown>) {
      return Tdfs.insertAsync({ _id: id, ownerId: 'synthetic-progress-study-owner', tdfAvailability: 'available',
        content: { fileName: `${id}.tdf`, tdfs: { tutor } } });
    }
    try {
      await insertLesson(ids.condition, { deliverySettings: [{ lockoutminutes: 3 }, { lockoutminutes: 7 }], unit: [{}] });
      await insertLesson(ids.shared, { unit: [{}] });
      await insertLesson(ids.root, { setspec: { experimentTarget: target,
        condition: [`${ids.condition}.tdf`, `${ids.shared}.tdf`], conditionTdfIds: [ids.condition, ids.shared] } });
      await insertLesson(ids.other, { setspec: { condition: [`${ids.shared}.tdf`], conditionTdfIds: [ids.shared] } });
      await Meteor.users.insertAsync({ _id: userId, username, createdAt: new Date(), profile: {} });
      for (const [index, [TDFId, _id]] of rows.entries()) {
        await GlobalExperimentStates.insertAsync({ _id, userId, TDFId,
          experimentState: { ...(TDFId === ids.root ? { conditionTdfId: ids.condition, currentUnitNumber: 0, experimentXCond: 1 } : {}), lastUnitCompleted: -1, lastActionTimeStamp: 100 + index } });
        await Histories.insertAsync({ _id, userId, TDFId, time: 100 + index });
      }
      await GlobalExperimentStates.insertAsync({ _id: otherActorRowId, userId: otherUserId, TDFId: ids.root });

      const entry = await connect();
      const resumed = await method(entry, 'provisionExperimentUser', target, username);
      expect(resumed.error).to.equal(undefined);
      expect(resumed.result.userId).to.equal(userId);
      expect(resumed.result.status).to.equal('resumed');
      entry.close();
      const ws = await connect();
      const ordinaryToken = await issueExperimentLoginToken(userId);
      const ordinary = await method(ws, 'login', { resume: ordinaryToken });
      expect(ordinary.error).to.equal(undefined);
      expect(ordinary.result.id).to.equal(userId);
      const adminDenied = await method(ws, 'admin.securityAudits.list');
      expect(adminDenied.error).to.include({ error: 'not-authorized' });

      const subId = Random.id();
      const publishedIds: string[] = [];
      const ready = waitFor(ws, message => {
        if (message.msg === 'added' && [...rows.map(([, id]) => id), otherActorRowId].includes(message.id)) publishedIds.push(message.id);
        return (message.msg === 'ready' && message.subs.includes(subId)) || (message.msg === 'nosub' && message.id === subId);
      });
      ws.send(JSON.stringify({ msg: 'sub', id: subId, name: 'userExperimentState', params: [Object.values(ids)] }));
      expect((await ready).msg).to.equal('ready');
      expect(publishedIds.sort()).to.deep.equal(rows.map(([, id]) => id).sort());

      const removedIds: string[] = [];
      const reduced = waitFor(ws, message => {
        if (message.msg === 'removed' && [otherRowId, sharedRowId].includes(message.id)) removedIds.push(message.id);
        return removedIds.length === 2;
      });
      const [login] = await Promise.all([method(ws, 'reconnectExperimentParticipant', resumed.result.loginToken), reduced]);
      expect(login.error).to.equal(undefined);
      expect(login.result.id).to.equal(userId);
      expect(removedIds.sort()).to.deep.equal([otherRowId, sharedRowId].sort());

      const wait = await method(ws, 'setLockoutTimeStamp', 1, 999, 0, ids.condition);
      expect(wait.error).to.equal(undefined);
      expect(wait.result.lockoutMinutes).to.equal(7);
      expect(wait.result.lockoutTimeStamp).to.be.greaterThan(1);
      const resumedWait = await method(ws, 'setLockoutTimeStamp', 0, 0, 0, ids.condition);
      expect(resumedWait.result).to.deep.equal(wait.result);
      expect((await method(ws, 'setLockoutTimeStamp', 0, 0, 1, ids.condition)).error.error).to.equal(403);
      expect((await method(ws, 'setLockoutTimeStamp', 0, 0, 0, ids.other)).error.error).to.equal(403);

      for (const [lessonId, rowId] of [[ids.root, rootRowId], [ids.condition, conditionRowId]]) {
        expect((await method(ws, 'getExperimentState', userId, lessonId)).result.id).to.equal(rowId);
      }
      for (const lessonId of [ids.other, ids.shared]) {
        expect((await method(ws, 'getExperimentState', userId, lessonId)).error.error).to.equal(403);
      }
      expect((await method(ws, 'getAssessmentCompletedTrialCountFromHistory', userId, ids.condition, 0)).result).to.equal(0);
      for (const verification of PROGRESS_READ_VERIFICATIONS) {
        const denied = await method(ws, verification.method, userId, ids.other, 0);
        expect(denied.error, verification.method).to.include({ error: 403 });
      }
      const progressRequests = {
        getPracticeDashboardSnapshot: [], ensureDashboardCacheCurrent: [], resetOwnLessonProgress: [ids.root],
        getLearnerAnalyticsOverview: [], getLearnerLessonAnalyticsSource: [{ rootTdfId: ids.root }],
        getLearnerLessonAnalyticsHistoryPage: [{ rootTdfId: ids.root }],
        getLearnerTdfConfig: [ids.other], saveLearnerTdfConfig: [ids.other, { setspec: { drill: 1000 } }],
        getAdaptiveOutcomeRows: [userId, ids.other], getStimulusCrowdStatsForDeck: [ids.other, []],
        createExperimentState: [{ currentRootTdfId: ids.other }], updateExperimentState: [{ currentRootTdfId: ids.other }],
        insertHistory: [{ TDFId: ids.other, userId }],
      };
      for (const verification of LEARNER_PROGRESS_VERIFICATIONS) {
        const reply = await method(ws, verification.method, ...progressRequests[verification.method]);
        expect(reply.error, verification.method).to.include({ error: 403 });
      }
      expect((await method(ws, 'getLearnerTdfConfig', ids.condition)).error).to.equal(undefined);
      expect((await method(ws, 'getLearnerCoursesSnapshot')).error.error).to.equal(403);
      for (const args of [[ids.root, ids.condition], [ids.root, ids.condition, 'saved-revision']]) {
        const reply = await method(ws, 'getProgressiveAssignmentLaunch', ...args);
        expect(reply.error).to.include({ error: 403, reason: 'Account-wide progress is unavailable in a study session' });
      }
      expect((await method(ws, 'downloadOwnHistoryAcrossTdfs')).error.error).to.equal(403);
      expect((await method(ws, 'downloadDataById', ids.other)).error.error).to.equal(403);
      expect((await method(ws, 'createExperimentState', { currentRootTdfId: ids.other })).error.error).to.equal(403);
      expect((await method(ws, 'updateExperimentState', {}, otherRowId)).error.error).to.equal(403);
      expect((await GlobalExperimentStates.findOneAsync(otherRowId))?.experimentState.lastActionTimeStamp).to.equal(103);
    } finally {
      for (const socket of sockets) socket.close();
      await GlobalExperimentStates.removeAsync({ _id: { $in: [...rows.map(([, id]) => id), otherActorRowId] } });
      await Histories.removeAsync({ _id: { $in: rows.map(([, id]) => id) } });
      await Tdfs.removeAsync({ _id: { $in: Object.values(ids) } });
      await Meteor.users.removeAsync(userId);
    }
  });
});
