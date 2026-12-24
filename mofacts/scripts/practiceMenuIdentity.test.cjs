// Execute the production action handlers with a captured launch boundary.
// Rendered client coverage remains in learningDashboard.test.ts and Meteor CI.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { test } = require('node:test');
const assert = require('node:assert/strict');

function handlers() {
  const file = path.resolve(__dirname, '../client/views/home/learningDashboard.ts');
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const printer = ts.createPrinter();
  const selected = source.statements.filter(statement =>
    ts.isFunctionDeclaration(statement) && ['parseBooleanLike', 'safeSelectTdf'].includes(statement.name?.text)
    || ts.isExpressionStatement(statement)
      && statement.expression.expression?.getText(source) === 'Template.learningDashboard.events');
  assert.equal(selected.length, 3, 'Production parser, launch adapter and event registration must be present');
  const launches = [];
  const steps = [];
  let events;
  const context = vm.createContext({
    learnerSettingsEvents: {},
    Template: { instance: () => ({}), learningDashboard: { events: value => { events = value; } } },
    unlockAppleMobileAudioForUserGesture() { steps.push('gesture'); },
    async flushLearnerSettings() { steps.push('flush'); },
    clearLessonCommandFeedback() {},
    startLaunchLoading() { steps.push('loading'); },
    markLaunchLoadingTiming() {},
    setLaunchLoadingMessage() {},
    finishLaunchLoading() {},
    dashboardText: key => key,
    checkAndWarmupAudioIfNeeded() {},
    handleLaunchAudioStartupFailure() {},
    selectTdf: async options => { steps.push('launch'); launches.push(options); },
    $: element => element,
  });
  const code = selected.map(statement => printer.printNode(ts.EmitHint.Unspecified, statement, source)).join('\n');
  vm.runInContext(ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, context);
  return { events, launches, steps };
}

for (const action of ['continue-lesson', 'start-lesson', 'start-blocks']) {
  for (const multi of ['true', 'false', '1', '0']) {
    test(`${action} uses live lesson attributes and parses multi-lesson=${multi}`, async () => {
      const { events, launches, steps } = handlers();
      const old = { 'data-tdfid': 'control', 'data-lessonname': 'Control',
        'data-currentstimulisetid': 'old-stimuli', 'data-ismultitdf': 'true' };
      const live = { ...old, 'data-tdfid': 'adaptive', 'data-lessonname': 'Adaptive',
        'data-currentstimulisetid': 'new-stimuli', 'data-ismultitdf': multi };
      const button = {
        getAttribute: name => live[name],
        data: name => old[`data-${name}`],
      };
      await events[`click .${action}`]({ preventDefault() {}, currentTarget: button });
      assert.equal(launches.length, 1);
      assert.deepEqual(steps, ['gesture', 'flush', 'loading', 'launch']);
      const launch = launches[0];
      assert.equal(launch.currentTdfId, 'adaptive');
      assert.equal(launch.currentStimuliSetId, 'new-stimuli');
      assert.equal(launch.isMultiTdf, multi === 'true' || multi === '1');
      assert.equal(launch.practice.ownerPreview, null);
      assert.equal(launch.practiceLaunchMode, action === 'start-blocks' ? 'blocks' : 'normal');
    });
  }
}

for (const selected of ['new-root', 'adaptive']) {
  test(`condition entry uses the live root ID with selection ${selected}`, async () => {
    const { events, launches } = handlers();
    const selector = { val: () => selected, attr: () => 'new-root', data: () => 'old-root' };
    const button = { closest: () => ({ find: () => selector }) };
    await events['click .start-condition-root'].call({ displayName: 'Condition pool', isMultiTdf: true },
      { preventDefault() {}, currentTarget: button });
    assert.equal(launches[0].currentTdfId, 'new-root');
    assert.ok(launches[0].practice.ownerPreview, 'Owner launch must be preserved');
    assert.equal(launches[0].practice.ownerPreview.conditionTdfId, selected === 'new-root' ? null : 'adaptive');
  });
}
