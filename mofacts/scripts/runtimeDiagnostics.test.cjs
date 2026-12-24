// Run the application logging contracts without starting Meteor or changing any saved settings.
require('./registerHistoryTypescript.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const values = new Map();
const Session = { get: key => values.get(key), set: (key, value) => values.set(key, value) };
const Meteor = {
  userId: () => 'private-learner',
  subscribe: () => ({ ready: () => true, stop() {} }),
  Error: class extends Error {
    constructor(code, message) { super(message); this.error = code; }
  },
};
let refresh;
const Tracker = { autorun(fn) { refresh = fn; fn(); return { stop() {} }; } };
for (const name of ['describe', 'it', 'beforeEach', 'afterEach']) global[name] = test[name];
const originalLoad = Module._load;
let logger, identity;
try {
  Module._load = function(request, parent, isMain) {
    if (request === 'meteor/meteor') return { Meteor };
    if (request === 'meteor/session') return { Session };
    if (request === 'meteor/tracker') return { Tracker };
    if (request === 'meteor/accounts-base') return { Accounts: {} };
    return originalLoad.call(this, request, parent, isMain);
  };
  logger = require('../client/lib/clientLogger.ts');
  identity = require('../client/lib/idContext.ts');
  require('../common/loggingSettings.test.ts');
  require('../server/methods/systemMethods.logging.test.ts');
  require('../client/views/experiment/svelte/services/contentLaunchOrchestration.test.ts');
} finally {
  Module._load = originalLoad;
}

// Examine the actual calls, including multiline arguments and nested object expressions.
function consoleCalls(relative) {
  const source = fs.readFileSync(path.join(__dirname, '..', relative), 'utf8');
  const script = relative.endsWith('.svelte') ? source.split('<script>')[1].split('</script>')[0] : source;
  const file = ts.createSourceFile(relative, script, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const calls = [];
  function visit(node) {
    if (ts.isCallExpression(node) && /(^|\.)(clientConsole|serverConsole|console\.[a-zA-Z]+)$/.test(node.expression.getText(file))) {
      calls.push(node);
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  assert.ok(calls.length, relative);
  return calls;
}

test('identity stays in the session while detailed feedback follows live verbosity changes', t => {
  const calls = consoleCalls('client/views/experiment/svelte/components/FeedbackDisplay.svelte');
  const feedback = calls.find(call => call.arguments.some(arg => arg.getText() === 'userAnswer'));
  assert.ok(feedback);
  const logs = [];
  t.mock.method(console, 'log', (...args) => logs.push(args));
  let level = 0;
  global.Meteor = Meteor;
  global.DynamicSettings = { findOne: () => ({ value: level }) };
  const stop = logger.loadClientSettings();
  t.after(() => {
    stop();
    delete global.Meteor;
    delete global.DynamicSettings;
    values.clear();
  });
  for (level of [0, 1, 2, 0]) {
    logs.length = 0;
    refresh();
    identity.setExperimentParticipantContext({ experimentTarget: 'private-study' });
    identity.setActiveTdfContext({ currentRootTdfId: 'private-root', currentTdfId: 'private-child', currentStimuliSetId: 'private-set' });
    identity.setConditionResolutionContext({ conditionTdfId: 'private-child' });
    identity.logIdInvariantBreachOnce('diagnostic-check-' + level);
    assert.equal(Session.get('sessionUserId'), 'private-learner');
    assert.equal(Session.get('currentTdfId'), 'private-child');
    assert.equal(Session.get('conditionTdfId'), 'private-child');
    assert.equal(Session.get('experimentTarget'), 'private-study');
    vm.runInNewContext(feedback.getText(), {
      clientConsole: logger.clientConsole, userAnswer: 'synthetic-answer',
      isCorrect: false, showUserAnswer: true, displayUserAnswerInFeedback: true,
    });
    const output = JSON.stringify(logs);
    assert.equal(output.includes('private-'), false);
    assert.equal(output.includes('synthetic-answer'), level === 2);
    assert.equal(output.includes('invariant-breach'), level > 0);
    assert.equal(output.includes('setActiveTdfContext'), level === 2);
    if (!level) assert.equal(logs.length, 0);
  }
});

test('lesson, account and course objects stay out of logging calls at every level', () => {
  const checks = {
    'client/views/experiment/svelte/services/resumeService.ts': ['rootTDFBoxed', 'rootTDF', 'curTdf', 'curTdfUnit', 'conditionTdf', 'resolvedTdfFile'],
    'client/views/experiment/svelte/services/unitEngineService.ts': ['userId', 'TDFId', 'hydratedScopes', 'nodeValues'],
    'client/views/login/signIn.ts': ['loginParams', 'experimentTarget', 'foundExpTarget'],
    'client/lib/lessonLaunchRunner.ts': ['currentTdfId', '_lessonName', 'lessonName', 'currentStimuliSetId', 'setspec'],
    'server/lib/packageUploadPostProcess.ts': ['tdf', 'tdfFileName', 'fileName'],
    'server/methods/courseMethods.ts': ['courseDoc', 'userId', 'teacherUserId', 'instructorId', 'ownerId'],
  };
  for (const [relative, forbidden] of Object.entries(checks)) {
    function check(node) {
      // A count such as Object.keys(snapshot.nodeValues).length contains no record values.
      if (ts.isPropertyAccessExpression(node) && node.name.text === 'length'
        && ts.isCallExpression(node.expression) && node.expression.expression.getText() === 'Object.keys') return;
      if (ts.isIdentifier(node)) assert.ok(!forbidden.includes(node.text), relative + ' logged ' + node.text);
      ts.forEachChild(node, check);
    }
    for (const call of consoleCalls(relative)) call.arguments.forEach(check);
  }
});
