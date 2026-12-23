// Isolated source regressions for the recorded staging failures. No live server calls.
require('./registerHistoryTypescript.cjs');
const tests = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
for (const name of ['describe', 'it', 'beforeEach', 'afterEach']) global[name] = tests[name];
require('../client/lib/interfaceI18n.test.ts');
require('../client/views/experiment/svelte/services/contentRuntimeMachineRuntime.test.ts');
require('../client/views/home/learningAnalytics/learnerAnalyticsAggregation.test.ts');
require('../client/views/experimentReporting/instructorReportingState.test.ts');
require('../server/lib/sparcHistoryFields.test.ts');
require('../client/views/experiment/svelte/services/sparcActiveLearningClock.test.ts');
require('../client/views/experiment/svelte/services/sparcAutoTutorProgress.test.ts');
require('../../learning-components/units/sparcsession/sparcAssessmentReport.test.ts');
// These dependency-injected server tests need Meteor's error shape, not a
// running transport or Accounts service. Unexpected live calls still fail.
const Module = require('node:module');
const originalLoad = Module._load;
Module._load = function(request, parent, isMain) {
  if (request === 'meteor/meteor') return { Meteor: { Error: class MeteorError extends Error {
    constructor(code, reason) { super(reason); this.error = code; this.reason = reason; }
  } } };
  if (request === 'meteor/accounts-base') return { Accounts: {} };
  return originalLoad.call(this, request, parent, isMain);
};
try {
  require('../server/methods/dashboardCacheMethods.test.ts');
  require('../server/lib/classPerformance.test.ts');
  require('../server/lib/dashboardHistoryRefresh.test.ts');
  require('../server/lib/sparcReporting.test.ts');
} finally { Module._load = originalLoad; }

// Run the actual template/player functions, isolating only browser/Meteor effects.
function functionsFrom(relativePath, names) {
  const source = fs.readFileSync(path.resolve(__dirname, relativePath), 'utf8');
  const script = source.endsWith('</script>') || source.includes('<script>')
    ? source.split('<script>')[1].split('</script>')[0] : source;
  const ast = ts.createSourceFile(relativePath, script, ts.ScriptTarget.Latest, true);
  const functions = ast.statements.filter(node => ts.isFunctionDeclaration(node) && names.includes(node.name?.text));
  assert.equal(functions.length, names.length);
  return ts.transpileModule(functions.map(node => node.getText(ast).replace(/^export /, '')).join('\n'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText;
}

tests.test('single-click response duration excludes reading time and exports the recorded timing fields', () => {
  const context = vm.createContext({});
  vm.runInContext(functionsFrom('../client/views/experiment/svelte/services/historyLogging.ts', ['calculateTrialTimings']), context);
  const timing = context.calculateTrialTimings(6500, 1000, 6500, 6600, 7600, 'd');
  assert.equal(timing.responseDuration, 0);
  assert.equal(timing.startLatency, 5500);
  assert.equal(timing.endLatency, 5500);
  const { getHistory } = require('../server/orm.ts');
  const exported = getHistory({ time: 6500, problemStartTime: 1000, responseDuration: timing.responseDuration,
    CFStartLatency: timing.startLatency, CFEndLatency: timing.endLatency });
  assert.equal(exported['CF (Response Duration)'], 0);
  assert.equal(exported['CF (Start Latency)'], 5500);
  assert.equal(exported['CF (End Latency)'], 5500);
});

tests.test('retention Continue stops the outgoing lockout watcher before changing units', async () => {
  const units = [{ unitname: 'Retention' }, { unitname: 'Assessment' }];
  const values = new Map(Object.entries({ currentTdfFile: { tdfs: { tutor: { unit: units } } },
    currentTdfUnit: units[0], currentUnitNumber: 0, currentTdfId: 'synthetic' }));
  const calls = [];
  const context = vm.createContext({
    Session: { get: key => values.get(key), set: (key, value) => values.set(key, value) },
    INSTRUCTIONS_LEAVING_KEY: 'instructionsLeaving',
    lockoutDataWatcher: { stop: () => calls.push('stop-watcher') },
    clearLockoutInterval: () => calls.push('stop-timer'),
    participationSaveFailed: () => false, isLaunchLoadingActive: () => true,
    markLaunchLoadingTiming() {}, assertIdInvariants() {}, setEnterKeyLock() {}, clientConsole() {},
    $: () => ({ prop() {}, hide() {} }),
    resolveUnitEngineTypeForUnit: () => 'instructions',
    resolveInstructionContinuePolicy: () => ({ navigationTarget: '/content',
      experimentStatePatch: { currentUnit: 1 },
      sessionPatch: { currentUnitNumber: 1, currentTdfUnitIndex: 1, curUnitInstructionsSeen: false } }),
    createExperimentState: async () => calls.push('persist'),
    CARD_ENTRY_INTENT: { INSTRUCTION_CONTINUE: 'continue' }, setCardEntryIntent() {},
    leavePage: async () => { await context.lockoutKick(); calls.push('navigate'); },
    // Reaching this while leaving would initiate an unintended lockout.
    getCurrentLockoutScopeKey: () => { throw new Error('Outgoing instructions touched the new unit lockout'); },
  });
  vm.runInContext(functionsFrom('../client/views/experiment/instructions.ts', ['instructContinue', 'lockoutKick']), context);
  await context.instructContinue();
  assert.deepEqual(calls, ['stop-timer', 'stop-watcher', 'persist', 'navigate']);
  assert.equal(values.get('currentUnitNumber'), 1);
});

for (const resumed of [false, true]) tests.test(`video checkpoint counter survives live resume-anchor updates (${resumed ? 'resumed' : 'fresh'})`, () => {
  const checkpoints = [];
  const player = { currentTime: 0, duration: 20, fullscreen: { active: false } };
  const context = vm.createContext({
    player, playerReady: true, resumeStartTime: resumed ? 5.1 : null,
    resumeCheckpointIndex: resumed ? 1 : null, appliedResumeAnchorKey: '',
    nextCheckpointIndex: 0, atCheckpoint: false, currentTime: 0,
    questionTimes: [5, 10], questionIndices: [0, 1], canAcceptCheckpoint: true,
    clientConsole() {}, participantControls: { checkPosition: () => false, pauseSystem() {} },
    setCurrentTime: time => { player.currentTime = time; },
    dispatch: (name, detail) => {
      if (name !== 'checkpoint') return;
      checkpoints.push(detail.index);
      context.resumeStartTime = detail.time;
      context.resumeCheckpointIndex = detail.index;
    },
  });
  vm.runInContext(functionsFrom('../client/views/experiment/svelte/components/VideoSessionMode.svelte',
    ['applyResumeAnchor', 'handleTimeUpdate']), context);
  context.applyResumeAnchor();
  for (const position of resumed ? [10.13] : [5.13, 10.13]) {
    player.currentTime = position;
    context.handleTimeUpdate();
    context.applyResumeAnchor(); // Svelte receives the parent's new checkpoint anchor.
    context.atCheckpoint = false; // Feedback completes.
    player.currentTime = position + 0.1;
    context.handleTimeUpdate();
  }
  assert.deepEqual(checkpoints, resumed ? [1] : [0, 1]);
  assert.equal(context.nextCheckpointIndex, 2);
});
