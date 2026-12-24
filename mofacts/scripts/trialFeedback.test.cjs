// Pure learner feedback, presentation and assessment tests. DDP integration belongs to CI.
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const nodeTest = require('node:test');
const Module = require('node:module');

// Only logging and unrelated global state are isolated; the tested feedback,
// XState transitions, assessment engine, and player bridge are the real modules.
const navigationEffects = [];
const originalLoad = Module._load;
Module._load = function(request, parent, isMain) {
  if (parent?.filename?.endsWith('navigationCleanup.ts')) {
    if (request.endsWith('/prolificParticipation')) return {
      finalizeProlificSession: async () => { navigationEffects.push('finalized'); return true; },
    };
    if (request.endsWith('/experimentStateStore')) return { ExperimentStateStore: { clear: () => navigationEffects.push('cleared') } };
    if (request.endsWith('/sessionUtils')) return { sessionCleanUp: () => navigationEffects.push('cleared') };
    if (request.endsWith('/ttsService')) return { stopTtsPlayback: () => navigationEffects.push('stopped') };
    if (request === 'meteor/ostrio:flow-router-extra') return { FlowRouter: { go: () => navigationEffects.push('navigated') } };
    if (['/prolific', '/activeLessonRoute', '/lessonRoute', '/speechRecognitionService', '/lifecycleCleanup']
      .some(suffix => request.endsWith(suffix))) return {};
  }
  if (request === 'meteor/session') {
    return { Session: { get: () => undefined } };
  }
  if (request.endsWith('/clientLogger') || request === './clientLogger') {
    return { clientConsole: () => undefined };
  }
  if (request === './contentRuntimeMachineActions' && parent.filename.endsWith('contentRuntimeMachinePresentingState.ts')) {
    return { errorActions: [] }; // Only the validating substate is mounted below.
  }
  if (request === './guards' && parent.filename.endsWith('contentRuntimeMachineTransitionGuards.ts')) {
    return {}; // Question/audio guards are not exercised by the video transition tests below.
  }
  if (request === '../services/cardRuntimeState' && parent.filename.endsWith('contentRuntimeMachineServiceInputs.ts')) {
    return { getOverallOutcomeHistory: () => [] };
  }
  return originalLoad.call(this, request, parent, isMain);
};

for (const name of ['describe', 'it', 'beforeEach', 'afterEach']) global[name] = nodeTest[name];
require.extensions['.ts'] = (module, filename) => {
  module.paths.push(path.resolve(__dirname, '../node_modules'));
  module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
  } }).outputText, filename);
};
for (const filename of [
  '../client/views/experiment/svelte/services/trialFeedbackHistory.test.ts',
  '../client/views/experiment/svelte/services/pendingTrial.test.ts',
  '../common/learningSessionCrowdStats.test.ts',
  '../client/views/experiment/svelte/services/contentRuntimeMachineRuntime.test.ts',
  '../client/views/experiment/svelte/services/activeTrialDisplayState.test.ts',
  '../client/views/experiment/svelte/services/incomingTrialSlotDisplay.test.ts',
  '../client/views/experiment/svelte/services/incomingTrialSlotController.test.ts',
  '../client/views/experiment/svelte/services/trialFadeTransitionController.test.ts',
  '../client/views/experiment/svelte/machine/contentRuntimeMachineTransitionState.test.ts',
  '../client/views/experiment/svelte/services/flashcardControllerProps.test.ts',
  '../client/views/experiment/svelte/services/flashcardReviewEventController.test.ts',
  '../common/fieldRegistrySections.test.ts',
  '../common/lib/deliverySettings.test.ts',
  '../client/lib/deliverySettingsValidator.test.ts',
  '../client/lib/deliverySettingsResolver.test.ts',
  '../client/lib/instructionLaunchMapping.test.ts',
  '../client/views/experiment/assessmentPreparedInput.test.ts',
  '../client/views/experiment/assessmentSettings.contracts.test.ts',
  '../../learning-components/runtime/blocksGameEngine.test.ts',
]) require(path.resolve(__dirname, filename));

const assert = require('node:assert/strict');
const { createMachine, createActor, fromPromise, waitFor, SimulatedClock } = require('xstate');
const { contentRuntimeMachineTransitionState } = require('../client/views/experiment/svelte/machine/contentRuntimeMachineTransitionState.ts');
const { trialSaveFailed } = require('../client/views/experiment/svelte/machine/trialRecovery.ts');
const { contentRuntimeMachinePresentingState } = require('../client/views/experiment/svelte/machine/contentRuntimeMachinePresentingState.ts');
const { buildTrialFeedbackHistory } = require('../client/views/experiment/svelte/services/trialFeedbackHistory.ts');
const { createVideoMachineBridge } = require('../client/views/experiment/svelte/services/videoMachineBridge.ts');
const { createTrialFadeTransitionController } = require('../client/views/experiment/svelte/services/trialFadeTransitionController.ts');
const { contentRuntimeMachineReviewStates } = require('../client/views/experiment/svelte/machine/contentRuntimeMachineReviewStates.ts');
const { practiceNavigationTransitions } = require('../client/views/experiment/svelte/machine/feedbackContextMachine.ts');
const { createContentRuntimeMachineRuntimeController, registerActiveContentRuntimeForNavigation } =
  require('../client/views/experiment/svelte/services/contentRuntimeMachineRuntime.ts');
const { leavePage } = require('../client/views/experiment/svelte/services/navigationCleanup.ts');
const { createHistoryCommitFixture } = require('../server/lib/historyCommitStorage.test.ts');
const { recordStimulusCrowdOutcome } = require('../server/lib/stimulusCrowdStats.ts');

function navigationHarness({ forceCorrection = false, failAt, lastTrial = false, initial = 'feedback', fading = false, saveTrial } = {}) {
  let finishFeedback, finishHistory;
  const feedback = new Promise(resolve => { finishFeedback = resolve; });
  const history = new Promise(resolve => { finishHistory = resolve; });
  const operations = [];
  const records = [];
  const trialIds = [];
  const machine = createMachine({
    id: 'contentRuntimeMachine', initial,
    context: { navigationRequested: false, userAnswer: 'synthetic original answer', isCorrect: !forceCorrection,
      incomingPreparationComplete: false, preparedTrial: null, preparedAdvanceMode: 'none',
      timestamps: { trialStart: 1, trialEnd: 2 }, questionIndex: 1 },
    on: { LEAVE_REQUESTED: practiceNavigationTransitions },
    states: {
      feedback: { ...contentRuntimeMachineReviewStates.feedback, initial: forceCorrection ? 'forceCorrecting' : 'waiting' },
      transition: fading ? { ...contentRuntimeMachineTransitionState, initial: 'fadingOut' } : contentRuntimeMachineTransitionState,
      navigationReady: {}, error: {}, videoWaiting: {}, trialSaveFailed,
      presenting: { initial: failAt === 'evaluation' ? 'validating' : 'displaying', states: {
        displaying: {}, blocksBoard: {}, validating: contentRuntimeMachinePresentingState.states.validating,
      } },
    },
  }).provide({
    actors: {
      evaluateAnswerService: fromPromise(async () => {
        if (failAt === 'evaluation') throw new Error('Synthetic evaluation failure');
      }),
      prepareIncomingTrialService: fromPromise(async () => ({ preparedAdvanceMode: 'none' })),
      feedbackTimeout: fromPromise(() => feedback),
      historyLoggingService: fromPromise(async ({ input }) => {
        trialIds.push(input.context.pendingTrial.trialId);
        operations.push('history:start');
        await history;
        if (failAt === 'history') throw new Error('Synthetic history rejection');
        if (saveTrial) await saveTrial(input.context);
        records.push({ answer: input.context.userAnswer, correct: input.context.isCorrect });
        operations.push('history:committed');
      }),
      experimentStateService: fromPromise(async () => {
        if (failAt === 'state') throw new Error('Synthetic state rejection');
        operations.push('state');
      }),
      updateEngineService: fromPromise(async () => {
        operations.push('engine');
        return { status: failAt === 'engine' ? 'error' : 'updated', unitFinished: lastTrial };
      }),
      waitForTrialFadeOut: fromPromise(async ({ signal }) => {
        if (!fading) { operations.push('next-card'); return; }
        await new Promise(resolve => { signal.addEventListener('abort', () => { operations.push('fade:aborted'); resolve(); }); });
      }),
    },
    guards: { needsFeedbackAndVideoSession: () => false, noFeedbackAndVideoSession: () => false,
      needsFeedback: () => false, noFeedback: () => true,
      needsForceCorrectPrompt: () => forceCorrection, isTimedPromptTrial: () => false,
      isCorrectForceCorrection: () => false, isVideoSession: () => false, hasPreparedTrial: () => false },
    delays: { FORCE_CORRECT_TIMEOUT: 2000 },
    actions: Object.fromEntries(['markFeedbackEnd', 'markTrialEnd', 'logStateTransition', 'logError',
      'setErrorMessage', 'incrementQuestionIndex'].map(name => [name, () => undefined])),
  });
  const controller = createContentRuntimeMachineRuntimeController({ machine, createActor,
    setState: () => undefined, sendStartEvent: () => undefined, getStartEvent: () => ({ type: 'START' }), log: () => undefined });
  controller.start();
  return { controller, actor: controller.getActor(), finishFeedback, finishHistory, operations, records, trialIds,
    recover() { failAt = undefined; } };
}

for (const forceCorrection of [false, true]) {
  for (const lastTrial of [false, true]) {
    nodeTest.test(`save during ${forceCorrection ? 'force correction' : 'feedback'} commits once and parks before another card (last=${lastTrial})`, async () => {
      const h = navigationHarness({ forceCorrection, lastTrial });
      try {
        const pending = h.controller.prepareToLeave();
        assert.equal(h.controller.prepareToLeave(), pending);
        h.finishFeedback();
        await waitFor(h.actor, s => s.matches('transition.logging'), { timeout: 1000 });
        assert.deepEqual(h.records, []);
        h.finishHistory();
        await pending;
        assert.deepEqual(h.records, [{ answer: 'synthetic original answer', correct: !forceCorrection }]);
        assert.deepEqual(h.operations, ['history:start', 'history:committed', 'state', 'engine']);
        assert.ok(h.actor.getSnapshot().matches('navigationReady'));
        assert.equal(h.actor.getSnapshot().context.unitFinished, lastTrial);
        await h.controller.prepareToLeave();
        assert.equal(h.records.length, 1);
      } finally { h.controller.stop(); }
    });
  }
}

for (const failAt of ['history', 'state', 'engine']) {
  nodeTest.test(`save remains blocked on ${failAt} failure without advancing or duplicating history`, async () => {
    const h = navigationHarness({ failAt });
    try {
      const pending = h.controller.prepareToLeave();
      h.finishFeedback(); h.finishHistory();
      await assert.rejects(pending, /could not be saved/);
      await assert.rejects(h.controller.prepareToLeave(), /could not be saved/);
      assert.ok(h.actor.getSnapshot().matches('trialSaveFailed.' + failAt));
      assert.ok(!h.operations.includes('next-card'));
      assert.equal(h.records.length, failAt === 'history' ? 0 : 1);
    } finally { h.controller.stop(); }
  });
}

for (const failAt of ['evaluation', 'history', 'state', 'engine']) {
  for (const leaveFirst of [false, true]) {
    nodeTest.test(`retry ${failAt} with leave requested ${leaveFirst ? 'before' : 'after'} failure`, async () => {
      const h = navigationHarness({ failAt, initial: failAt === 'evaluation' ? 'presenting' : 'feedback' });
      try {
        const pending = leaveFirst ? assert.rejects(h.controller.prepareToLeave(), /could not be saved/) : undefined;
        h.finishFeedback();
        h.finishHistory();
        await waitFor(h.actor, s => s.matches('trialSaveFailed.' + failAt), { timeout: 1000 });
        await pending;
        const failed = h.actor.getSnapshot().context;
        assert.equal(failed.navigationRequested, false);
        await assert.rejects(h.controller.prepareToLeave(), /could not be saved/);
        h.actor.send({ type: 'LEAVE_REQUESTED' });
        assert.ok(h.actor.getSnapshot().matches('trialSaveFailed'));
        h.recover();
        h.actor.send({ type: 'RETRY_TRIAL' });
        h.actor.send({ type: 'RETRY_TRIAL' });
        const leave = h.controller.prepareToLeave();
        await leave;
        assert.ok(h.actor.getSnapshot().matches('navigationReady'));
        assert.equal(h.actor.getSnapshot().context.pendingTrial, undefined);
        assert.deepEqual([...new Set(h.trialIds)], [failed.pendingTrial.trialId]);
        assert.equal(h.trialIds.length, failAt === 'history' ? 2 : 1);
        assert.deepEqual(h.records, [{ answer: 'synthetic original answer', correct: true }]);
        assert.equal(h.operations.filter(op => op === 'state').length, 1);
        assert.equal(h.operations.filter(op => op === 'engine').length, failAt === 'engine' ? 2 : 1);
        assert.equal(h.operations.includes('next-card'), false);
      } finally { h.controller.stop(); }
    });
  }
}

for (const interrupt of ['before write', 'crowd update', 'after commit', 'engine update']) {
  nodeTest.test(`trial interrupted at ${interrupt} blocks Prolific until one observation is complete`, async () => {
    navigationEffects.length = 0;
    let interrupted = true;
    const outcomes = [];
    const db = createHistoryCommitFixture({}, {
      async acceptInsert(_user, rows, session) {
        for (const row of rows) {
          await recordStimulusCrowdOutcome({
            async upsertAsync({ stimulusKey }, { $inc }) {
              const counters = session.database.crowd;
              counters.set(stimulusKey, (counters.get(stimulusKey) || 0) + $inc.totalCount);
              if (interrupted && interrupt === 'crowd update') throw Error('interrupted increment');
            },
          }, row);
        }
      },
    });
    const h = navigationHarness({
      failAt: interrupt === 'engine update' ? 'engine' : undefined,
      saveTrial: ({ pendingTrial, userAnswer }) => pendingTrial.save(
        trialId => ({
          record: {
            trialId, userId: 'learner', input: userAnswer, recordedServerTime: 100,
            levelUnitType: 'model', eventType: '', outcome: 'correct', stimuliSetId: 'set',
            stimulusKC: 'k', KCId: 'k', KCDefault: 'k', clusterKC: 'c', KCCluster: 'c',
          },
          applyOutcome: () => { outcomes.push(1); },
        }),
        async record => {
          if (interrupted && interrupt === 'before write') throw Error('offline');
          await db.storage.insert('learner', [{ ...record, _id: record.trialId }]);
          if (interrupted && interrupt === 'after commit') throw Error('interrupted acknowledgement');
        },
        async () => {},
      ),
    });
    const unregister = registerActiveContentRuntimeForNavigation(h.controller);
    function checkCounts(count) {
      assert.equal(db.database().histories.size, count);
      assert.equal(db.database().states.get('learner')?.sequence || 0, count);
      assert.equal(db.database().crowd.get('set:k') || 0, count);
    }
    try {
      const pending = assert.rejects(leavePage('/home'), /could not be saved/);
      h.finishFeedback();
      h.finishHistory();
      await pending;
      checkCounts(['after commit', 'engine update'].includes(interrupt) ? 1 : 0);
      assert.deepEqual(outcomes, interrupt === 'engine update' ? [1] : []);
      await assert.rejects(leavePage('/home'), /could not be saved/);
      assert.deepEqual(navigationEffects, []);
      interrupted = false;
      h.recover();
      h.actor.send({ type: 'RETRY_TRIAL' });
      h.actor.send({ type: 'RETRY_TRIAL' });
      await leavePage('/home');
      assert.ok(h.actor.getSnapshot().matches('navigationReady'));
      checkCounts(1);
      assert.deepEqual(outcomes, [1]);
      assert.equal(h.operations.filter(op => op === 'state').length, 1);
      assert.equal(h.operations.filter(op => op === 'engine').length, interrupt === 'engine update' ? 2 : 1);
      assert.deepEqual(navigationEffects, ['finalized']);
    } finally { unregister(); h.controller.stop(); }
  });
}

nodeTest.test('leaving an unanswered prompt parks immediately without writing a trial', async () => {
  const h = navigationHarness({ initial: 'presenting' });
  try {
    await h.controller.prepareToLeave();
    assert.ok(h.actor.getSnapshot().matches('navigationReady'));
    assert.deepEqual(h.operations, []);
    assert.deepEqual(h.records, []);
  } finally { h.controller.stop(); }
});

nodeTest.test('leaving after commit aborts the outgoing fade without starting or recording another trial', async () => {
  const h = navigationHarness({ initial: 'transition', fading: true });
  try {
    await h.controller.prepareToLeave();
    assert.ok(h.actor.getSnapshot().matches('navigationReady'));
    assert.deepEqual(h.operations, ['fade:aborted']);
    assert.deepEqual(h.records, []);
  } finally { h.controller.stop(); }
});

function fadeMachineHarness() {
  let finish, fail, signal, actor;
  let opacity = '1';
  let commits = 0;
  let handoffs = 0;
  let failure;
  const finished = new Promise((resolve, reject) => { finish = resolve; fail = reject; });
  const element = { isConnected: true, getAnimations: () => [{ transitionProperty: 'opacity',
    effect: { target: element, pseudoElement: null }, finished }] };
  const controller = createTrialFadeTransitionController({
    getFadeElement: () => element, getComputedOpacity: () => opacity,
    getFadeContext: () => ({ key: 'synthetic', subsetKind: 'feedback', configuredDurationMs: 200, visibleSetAt: 1 }),
    getRuntimeState: () => ({ isFadingOut: actor.getSnapshot().matches('transition.fadingOut'),
      isPreparedFadingOut: true, isTestMode: false, trialContentVisible: true,
      feedbackReadyForPreparedHandoff: true, stimulusReadyForPreparedHandoff: true }),
    log: () => undefined, now: () => 0, waitForDomUpdate: async () => undefined,
    markPreparedHandoffOnNextReveal: () => { handoffs++; },
  });
  const machine = createMachine({ id: 'contentRuntimeMachine', initial: 'transition',
    context: { questionIndex: 1, preparedTrial: { currentDisplay: { text: 'Next card' }, questionIndex: 2 } },
    on: { QUIT: '.exited' },
    states: {
      transition: { initial: 'fadingOut', states: {
        fadingOut: contentRuntimeMachineTransitionState.states.fadingOut, clearing: {} } },
      presenting: { initial: 'displaying', states: { displaying: {}, blocksBoard: {} } }, error: {}, exited: {}, navigationReady: {},
    },
  }, {
    actors: { waitForTrialFadeOut: fromPromise(({ signal: invocationSignal }) => {
      signal = invocationSignal; return controller.waitForFadeOut(signal);
    }) },
    guards: { shouldEnterBlocksBoardFromPreparedAdvance: () => false, hasPreparedTrial: () => true },
    actions: { commitPreparedTrialRuntime: () => { commits++; }, setErrorMessage: ({ event }) => { failure = event.error; } },
  });
  const clock = new SimulatedClock();
  actor = createActor(machine, { clock });
  actor.start();
  return { actor, clock, finish: () => { opacity = '0'; finish(); }, fail,
    signal: () => signal, commits: () => commits, handoffs: () => handoffs, failure: () => failure };
}

nodeTest.test('fade actor waits through throttled rendering beyond the old deadline and commits exactly once', async () => {
  const h = fadeMachineHarness();
  try {
    await Promise.resolve();
    h.clock.increment(5000);
    assert.ok(h.actor.getSnapshot().matches('transition.fadingOut'));
    assert.equal(h.commits(), 0);
    h.finish();
    await waitFor(h.actor, state => state.matches('presenting.displaying'));
    assert.equal(h.commits(), 1);
    assert.equal(h.handoffs(), 1);
    assert.equal(h.actor.getSnapshot().context.questionIndex, 2);
    h.finish();
    await Promise.resolve();
    assert.equal(h.commits(), 1);
  } finally { h.actor.stop(); }
});

nodeTest.test('leaving fadingOut aborts its actor and prevents a late commit or handoff', async () => {
  const h = fadeMachineHarness();
  try {
    await Promise.resolve();
    h.actor.send({ type: 'QUIT' });
    assert.equal(h.signal().aborted, true);
    h.finish();
    await Promise.resolve();
    await Promise.resolve();
    assert.ok(h.actor.getSnapshot().matches('exited'));
    assert.equal(h.commits(), 0);
    assert.equal(h.handoffs(), 0);
  } finally { h.actor.stop(); }
});

nodeTest.test('an unexpectedly cancelled animation takes the machine error path without committing', async () => {
  const h = fadeMachineHarness();
  try {
    await Promise.resolve();
    h.fail(new Error('Outgoing animation cancelled'));
    await waitFor(h.actor, state => state.matches('error'));
    assert.match(h.failure().message, /Outgoing animation cancelled/);
    assert.equal(h.commits(), 0);
    assert.equal(h.handoffs(), 0);
  } finally { h.actor.stop(); }
});

for (const isCorrect of [true, false]) {
  for (const duration of [0, 2000]) {
    nodeTest.test(`video resumes after durable ${isCorrect ? 'correct' : 'incorrect'} answer logging with ${duration}ms feedback`, async () => {
      const operations = [];
      let record;
      let actor;
      const bridge = createVideoMachineBridge({
        getCurrentState: () => actor.getSnapshot().value,
        getRewindOnIncorrectEnabled: () => false,
        getVideoCheckpoints: () => ({ times: [63, 88] }),
        getVideoPlayer: () => ({ resumeAfterQuestion: () => { operations.push('resume'); } }),
        log: () => undefined,
        scheduleRetry: () => { throw new Error('Expected resume in videoWaiting'); },
        stateMatches: (state) => actor.getSnapshot().matches(state),
        waitForDomUpdate: async () => undefined,
      });
      const machine = createMachine({
        id: 'contentRuntimeMachine', initial: 'transition',
        context: {
          testType: 'd', isCorrect,
          deliverySettings: { isVideoSession: true, correctprompt: duration, reviewstudy: duration },
          feedbackText: duration > 0 ? 'Feedback.' : '',
          incomingPreparationComplete: true,
          videoSession: { isActive: false, currentCheckpointIndex: 0, pendingQuestionIndex: 0, ended: false },
          timestamps: { trialStart: 1, trialEnd: 2 },
        },
        states: {
          transition: contentRuntimeMachineTransitionState,
          videoWaiting: {}, error: {}, navigationReady: {}, trialSaveFailed,
          presenting: { initial: 'displaying', states: { displaying: {}, blocksBoard: {}, validating: {} } },
        },
      }).provide({
        actors: {
          historyLoggingService: fromPromise(async ({ input }) => {
            record = buildTrialFeedbackHistory(input.context);
            operations.push('history');
          }),
          experimentStateService: fromPromise(async () => { operations.push('state'); }),
          updateEngineService: fromPromise(async () => { operations.push('engine'); return { unitFinished: false }; }),
        },
        guards: { isVideoSession: () => true, hasPreparedTrial: () => false },
        actions: Object.fromEntries([
          'markFeedbackEnd', 'markTrialEnd', 'logStateTransition', 'incrementQuestionIndex', 'clearFeedback', 'resetTimers', 'logError',
        ].map(name => [name, () => undefined]).concat([['resumeVideoPlayback', () => bridge.requestResume('test')]])),
      });
      actor = createActor(machine).start();
      try {
        await waitFor(actor, state => state.matches('videoWaiting'), { timeout: 1000 });
        await bridge.flushPendingResume('test-completion');
        assert.deepEqual(operations, ['history', 'state', 'engine', 'resume']);
        assert.deepEqual(record, duration > 0
          ? { feedbackText: 'Feedback.', feedbackType: isCorrect ? 'correct' : 'incorrect' }
          : { feedbackText: '', feedbackType: '' });
        assert.equal(actor.getSnapshot().context.videoSession.pendingQuestionIndex, null);
      } finally { actor.stop(); }
    });
  }
}
