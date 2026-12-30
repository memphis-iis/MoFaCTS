const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { buildFixture } = require('./sparcReadingOrderFixture.cjs');

it('runs preview in Chromium and reopens the mock user independently of the learner', { timeout: 120000 }, async () => {
  const fixture = await buildFixture({ realStartup: true, routeTools: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.route('http://localhost:3200/**', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><main id="fixture" style="height:100vh"></main>' }));
    await page.goto('http://localhost:3200/mock');
    for (const file of ['vendor/bootstrap/5.2.3/css/bootstrap.min.css', 'styles/classic.css', 'styles/instructional-content.css']) {
      await page.addStyleTag({ path: path.join(__dirname, '../public', file) });
    }
    require('./registerHistoryTypescript.cjs');
    const { decompressHistoryRecord } = require('../common/historyCompression.ts');
    await page.exposeFunction('unpackMock', decompressHistoryRecord);
    await page.addScriptTag({ content: fixture.source });
    for (const policy of ['agent', 'student']) {
      await page.evaluate(async policy => {
        const f = window.fixture;
        f.rows = [];
        f.user = { profile: { sparcPersona: { personalInterests: ['Administrator interest'] } } };
        const runs = new Map();
        f.runs = runs;
        f.callAsync = async (method, scope, param, wire, total, previousSessionID) => {
          const run = runs.get(scope.sessionID);
          if (method === 'createSparcMockUser') {
            const previous = runs.get(previousSessionID);
            if (previous) {
              const [cycle, assessment] = previous.records.map(r => r.sparc.stateTransition)
                .filter(t => /:(cycle|assessment)$/.test(t.transitionId)).reverse();
              if (previous.batch.nextSessionID !== scope.sessionID || cycle.transitionId !== assessment.event.eventId + ':cycle'
                || !assessment.writes.some(w => w.value?.factType === 'controller.completionState' && w.value.slots.completed)) {
                throw new Error('Advanced before the final cycle');
              }
            }
            const position = previous ? previous.batch.position + 1 : 1;
            const batch = total > 1 ? { id: previous?.batch.id ?? scope.sessionID, position, total,
              ...(position < total ? { nextSessionID: crypto.randomUUID() } : {}) } : undefined;
            if (!run) runs.set(scope.sessionID, { ...scope, batch, initial: param, personas: structuredClone(wire), records: [] });
            return 'mock-' + scope.sessionID;
          }
          if (method === 'listSparcMockUsers') return [...runs.values()].map(({ sessionID, batch }) => ({ sessionID, batch }));
          if (method === 'readSparcMockHistory') {
            const records = run.records.slice(param, param + 50);
            const sourcesByQuestion = records.map(row => row.sparc.stateTransition)
              .filter(t => t.transitionId.endsWith(':submission'))
              .map(t => [t.event.payload.questionId, { question: { source: 'retrieved', entryId: 'q1', similarity: .95 } }]);
            return structuredClone({ ...run, records, ...(wire ? { sourcesByQuestion } : {}) });
          }
          if (method !== 'appendSparcMockHistory' || run.records.length !== param) throw new Error('Unexpected mock history call');
          for (const record of Array.isArray(wire) ? wire : [wire]) {
            run.records.push({ ...await window.unpackMock(record), isMockUser: true, historySequence: run.records.length + 1 });
          }
        };
        f.writeHistory = async row => f.rows.push(row);
        f.generate = async (request, options) => {
          const run = runs.get(request.historySessionId);
          if (run) {
            const scope = options.mockRun;
            if (scope?.sessionID !== run.sessionID || scope.TDFId !== run.TDFId || scope.policyId !== run.policyId
              || scope.pageKey !== run.pageKey || scope.levelUnit !== run.levelUnit || 'model' in scope || 'initial' in scope || 'records' in scope) {
              throw new Error('Wrong library scope for simulation');
            }
            if (JSON.stringify(run.personas) !== JSON.stringify(options.personas)) throw new Error('Mock persona mismatch');
            f.mockLibraryRun = scope.sessionID;
          } else if (options.mockRun) throw new Error('Simulation scope leaked to learner');
          const { components, responseFormat } = request.moveDefinition;
          const explanation = components.includes('explanation') ? 'Explain A.' : null;
          const richContent = components.includes('richContent') ? '| x | y |\n|---|---|\n| 1 | 2 |' : null;
          const question = (run ? 'Mock ' : 'Learner ') + (responseFormat === 'cloze' ? 'Complete _____.' : 'Does this case fit?');
          const choices = responseFormat === 'true-false' ? [{ id: 'true', label: 'True', correct: true }, { id: 'false', label: 'False', correct: false }]
            : responseFormat === 'multiple-choice' ? ['A', 'B', 'C'].map(id => ({ id, label: id, correct: id === 'B' })) : undefined;
          if (explanation) await request.onInstructionCheckpoint({ stage: 'accepted', content: { text: explanation, ...(richContent ? { support: { text: richContent } } : {}) } });
          const key = choices ? { choices } : { referenceAnswer: responseFormat === 'cloze' ? 'this' : 'Yes, this case fits.' };
          await request.onInstructionComponent('question', question, undefined, key);
          return { explanation, richContent, question, ...key };
        };
        f.props = { engine: { curUnit: { sparcsession: { teacherPersona: { traits: ['Lesson teacher'] } } }, commitSparcTrialDisplayAutoTutorRules: f.commitSparcTrialDisplayAutoTutorRules },
          toolsPresentation: 'learner-route', adminDiagnosticMode: true, userId: 'synthetic', tdfId: 'synthetic', attemptId: 'attempt', levelUnit: 0, subsetKind: 'question',
          display: { pageKey: 'preview-' + policy, schema: 'tutorscript-sparc/2.0', unitType: 'sparc-autotutor-dialogue',
            instructionalController: { adapterId: 'sparc-autotutor-v1', policyId: 'dynamic-instruction-' + policy + '-v2', policyVersion: 1, learningPreview: true },
            autoTutorTargets: { expectations: [{ clusterKC: 'a', text: 'Explain A', category: 'model-rule' }], misconceptions: [] },
            clusterTargets: [{ clusterIndex: 0, clusterKC: 'a' }],
            workingMemoryFacts: [{ factType: 'dialogue.source', slots: { topic: 'Synthetic lesson.' } },
              { factType: 'kcGraph.node', slots: { clusterKC: 'a', centrality: 1 } }],
            nodes: [{ id: 'learner-response-input', nodeType: 'atomic', atomType: 'text-input', readOnly: true },
              { id: 'learner-response-submit', nodeType: 'atomic', atomType: 'button', label: 'Submit', readOnly: true }] } };
        await f.mount(f.props);
      }, policy);
      const button = name => page.getByRole('button', { name, exact: true });
      await page.locator('.sparc-learning-preview').waitFor();
      if (policy === 'agent') {
        assert.equal(await page.locator('.sparc-agent-prediction .sparc-learning-preview-track').count(), 2);
        assert.equal(await page.locator('.sparc-learning-preview button').count(), 0);
      } else {
        assert.equal(await button('Confirm').count(), 1);
        assert.equal(await page.locator('.sparc-agent-prediction').count(), 0);
      }
      const count = await page.evaluate(() => window.fixture.rows.length);
      const chat = page.locator('.sparc-auto-tutor-chat');
      const learner = await chat.elementHandle();
      const readable = await page.evaluate(() => window.fixture.learnerReadable);
      const tools = page.locator('.sparc-tools-popout > summary');
      const open = button('Student simulator');
      assert.equal(await open.isVisible(), false);
      await tools.click();
      assert.equal(await page.getByRole('tab').count(), 0);
      const close = button('Close');
      const setup = page.getByRole('region', { name: /^Student simulator/ });
      assert.equal(await open.getAttribute('aria-controls'), 'sparc-simulator-setup');
      await open.press('Enter');
      await setup.waitFor();
      assert.equal(await page.locator('.sparc-tools-popout').evaluate(node => node.open), false);
      assert.equal(await page.locator('dialog, [aria-modal="true"]').count(), 0);
      assert.equal(await close.evaluate(node => document.activeElement === node), true);
      assert.equal(await chat.isVisible(), false);
      assert.equal(await learner.evaluate(node => node.inert), true);
      assert.equal(await page.evaluate(() => window.fixture.learnerReadable), false);
      // Progress stays reachable and owns its own keys.
      const progress = page.locator('.sparc-auto-tutor-progress-popout > summary');
      await progress.press('Escape');
      assert.equal(await progress.evaluate(node => document.activeElement === node), true);
      assert.equal(await setup.isVisible(), true);
      const number = page.getByLabel('Number of simulated students');
      assert.equal(await number.inputValue(), '1');
      await number.fill('2');
      await number.press('Escape');
      assert.equal(await tools.evaluate(node => document.activeElement === node), true);
      assert.equal(await learner.evaluate(node => node.isConnected && !node.inert && !!node.clientHeight), true);
      assert.equal(await page.evaluate(() => window.fixture.learnerReadable), readable);
      await tools.click();
      await open.click();
      assert.equal(await number.inputValue(), '2');
      await number.fill('1');
      const viewport = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 640 });
      await setup.getByText('Student and teacher personas (optional)').click();
      await button('Start simulation').focus();
      assert.equal(await setup.evaluate(node => {
        const panel = node.getBoundingClientRect();
        const start = document.activeElement.getBoundingClientRect();
        return panel.top >= 0 && panel.bottom <= innerHeight && node.scrollWidth <= node.clientWidth
          && node.scrollTop > 0 && start.top >= panel.top && start.bottom <= panel.bottom;
      }), true);
      await setup.getByText('Student and teacher personas (optional)').click();
      await close.click();
      assert.equal(await chat.isVisible(), true);
      assert.equal(await page.evaluate(() => window.fixture.runs.size), 0);
      assert.equal(await page.evaluate(() => window.fixture.rows.length), count);
      await page.setViewportSize(viewport);
      await tools.click();
      await open.click();
      const offset = page.getByLabel('Student proficiency (logits)');
      const rate = page.getByLabel('Learning-rate multiplier');
      const discount = page.getByLabel('Assistance discount');
      assert.deepEqual(await Promise.all([offset, rate, discount].map(field => field.inputValue())), ['0', '1', '0']);
      await offset.fill('-0.5');
      await rate.fill('0.75');
      await discount.fill('0.25');
      await page.getByLabel('a · Explain A').fill('0.73');
      const expected = policy === 'agent' ? {} : {
        student: { traits: ['Curious'], abilities: ['Algebra'], experiences: ['Gardening'], personalInterests: ['Baseball', 'Reading'] },
        teacher: { traits: ['Patient'], abilities: ['Drawing'], experiences: ['Teaching biology'], teachingStyle: ['Compare examples'] },
      };
      if (policy === 'student') {
        await page.getByText('Student and teacher personas (optional)').click();
        const group = name => page.getByRole('group', { name: name + ' persona' });
        await group('Student').getByLabel('Traits').fill('x'.repeat(241));
        await button('Start simulation').click();
        await page.getByRole('alert').filter({ hasText: '240' }).waitFor();
        assert.equal(await setup.getByRole('alert').evaluate(node => document.activeElement === node), true);
        for (const [role, values] of Object.entries(expected)) {
          const fields = group(role === 'teacher' ? 'Teacher' : 'Student').locator('textarea');
          for (const [i, lines] of Object.values(values).entries()) await fields.nth(i).fill(lines.join('\n'));
        }
      }
      await button('Start simulation').click();
      await button('Pause').waitFor();
      const panel = page.getByRole('region', { name: 'Student simulation' });
      assert.equal(await setup.count(), 0);
      assert.equal(await panel.evaluate(node => document.activeElement === node), true);
      assert.equal(await chat.isVisible(), true);
      await page.keyboard.press('Escape');
      if (policy === 'student') {
        await chat.locator('.sparc-student-move-menu').first().waitFor();
        assert.equal(await chat.locator('.sparc-student-move-menu button:enabled').count(), 0);
      }
      await chat.getByText(/^Mock /).first().waitFor();
      if (policy === 'agent') {
        // The question can render before the cycle that publishes its prediction commits.
        await chat.locator('.sparc-agent-prediction').waitFor();
        assert.equal(await chat.locator('.sparc-agent-prediction .sparc-learning-preview-track').count(), 2);
        assert.equal(await chat.locator('.sparc-learning-preview button').count(), 0);
      }
      assert.doesNotMatch(await chat.innerText(), /Learner (Does|Complete)/);
      assert.equal(await chat.locator('.sparc-auto-tutor-input-bar, button.sparc-button:enabled').count(), 0);
      assert.equal(await page.evaluate(() => window.fixture.learnerReadable), false);
      await panel.getByText(/1 answered · [1-9]\d* history records/).waitFor();
      await page.locator('.sparc-auto-tutor-turns').filter({ hasText: /^1 turn$/ }).waitFor();
      assert.doesNotMatch(await chat.innerText(), /\[Simulated (in)?correct\]/);
      await page.getByText('Processing turn…', { exact: true }).waitFor({ state: 'hidden' });
      // One correct free-text answer can master this single-KC lesson.
      const mastered = await page.getByText('All KCs reached mastery.').isVisible();
      if (!mastered) {
        await button('Pause').click();
        await button('Run automatically').waitFor();
      }
      assert.equal(await page.evaluate(() => window.fixture.rows.length), count);
      await button('Exit simulation').click();
      await tools.waitFor();
      assert.equal(await tools.evaluate(node => document.activeElement === node), true);
      assert.doesNotMatch(await chat.innerText(), /Mock (Does|Complete)|Simulated/);
      if (policy === 'agent') assert.equal(await page.evaluate(() => window.fixture.learnerReadable), true);
      await page.evaluate(() => window.fixture.mount(window.fixture.props));
      await progress.waitFor();
      await tools.click();
      await open.click();
      // Closing while a saved run loads must not replace the learner when the read finishes.
      await page.evaluate(() => {
        const f = window.fixture;
        const call = f.callAsync;
        f.callAsync = async (...args) => {
          if (args[0] === 'readSparcMockHistory') {
            f.callAsync = call;
            await new Promise(resolve => { f.finishRead = resolve; });
          }
          return call(...args);
        };
      });
      await page.getByLabel('Mock user').selectOption({ index: 1 });
      await close.click();
      assert.equal(await chat.isVisible(), true);
      await tools.click();
      assert.equal(await open.isDisabled(), true);
      await page.evaluate(() => window.fixture.finishRead());
      await open.click();
      assert.equal(await page.getByLabel('Mock user').inputValue(), '');
      await page.getByLabel('Mock user').selectOption({ index: 1 });
      await panel.getByText('Run details and history').click();
      await panel.locator('summary').filter({ hasText: '#1' }).first().waitFor();
      assert.equal(await page.locator('.sparc-auto-tutor-turns').innerText(), '1 turn');
      for (const size of [{width: 390, height: 640}, {width: 1180, height: 610}]) {
        await page.setViewportSize(size);
        const conversation = await chat.boundingBox();
        const controls = await panel.boundingBox();
        const layout = JSON.stringify({size, conversation, controls});
        assert.ok(conversation.height > size.height * .4 && conversation.y + conversation.height <= controls.y, layout);
        assert.ok(controls.y + controls.height <= size.height + 1, layout);
      }
      if (!mastered) await button('Run automatically').waitFor();
      const download = page.waitForEvent('download');
      await button('Download JSON').click();
      const data = JSON.parse(fs.readFileSync(await (await download).path(), 'utf8'));
      assert.equal(await page.evaluate(() => window.fixture.mockLibraryRun), data.sessionID);
      const submission = data.records.find(row => row.action === 'sparc-submission');
      assert.ok(submission.problemStartTime > 0 && submission.problemStartTime < submission.time);
      assert.equal(submission.sparc.stateTransition.event.payload.problemStartTime, submission.problemStartTime);
      const start = data.records.find(row => row.action === 'sparc-feedback-start');
      const end = data.records.find(row => row.action === 'sparc-review-end');
      assert.ok(submission.sparc.stateTransition.event.payload.turnStartTime <= submission.problemStartTime);
      assert.equal(submission.CFStartLatency, submission.time - submission.problemStartTime);
      assert.equal(submission.responseDuration, 0);
      assert.ok(start && start.time >= submission.time);
      assert.ok(end && end.time >= start.time);
      assert.equal(end.CFFeedbackLatency, end.time - start.time);
      assert.deepEqual(data.personas, expected);
      assert.equal(data.initial.a, .73);
      assert.deepEqual(data.model, { proficiencyOffset: -.5, learningRateMultiplier: .75, assistanceDiscount: .25 });
      const first = data.trials[0];
      const support = first.action.includes('explanation-question') ? 1 : first.action.includes('explanation-') ? 2 : 0;
      const base = { text: 2.8, cloze: 2.1, 'multiple-choice': 1.4, 'true-false': .7 }[first.action.split('.').at(-1)];
      assert.equal(first.estimatedGain, base * (first.correct ? 1 : .5) / (1 + .25 * support));
      assert.equal(first.gain, first.estimatedGain * .75);
      assert.equal(first.modeledSeconds, 10 + 10 * support + (first.correct ? 0 : 10));
      assert.equal(data.totalSeconds, first.modeledSeconds);
      await panel.getByText('Modeled time · ' + data.totalSeconds + ' s', { exact: true }).waitFor();
      await page.getByText('Student persona · ' + (policy === 'agent' ? 'Blank' : 'Custom'), { exact: false }).click();
      if (policy === 'student') {
        await page.getByText('Baseball', { exact: true }).waitFor();
        await page.getByText('Compare examples', { exact: true }).waitFor();
      }
      assert.equal(data.trials.length, 1);
      const response = submission.sparc.stateTransition.event.payload;
      assert.equal(submission.input, data.trials[0].response);
      assert.equal(response.questionId, data.trials[0].questionId);
      assert.deepEqual(data.trials[0].sources.question, { source: 'retrieved', entryId: 'q1', similarity: .95 });
      assert.ok(!('sourcesByQuestion' in data));
      if (response.choiceId) {
        const chosen = chat.locator('button.sparc-button[aria-pressed="true"]');
        assert.equal(await chosen.count(), 1);
        assert.ok((await chosen.innerText()).startsWith(submission.input));
      } else {
        assert.equal(submission.input, response.correct ? (response.responseFormat === 'cloze' ? 'this' : 'Yes, this case fits.') : '');
      }
      assert.equal(await panel.getByText('1 answered · ' + data.records.length + ' history records').count(), 1);
      assert.equal(data.complete, mastered);
      assert.ok(data.records.every(row => row.isMockUser === true && row.userId === 'mock-' + data.sessionID));
      if (!data.complete) {
        await button('Run automatically').click();
        await page.getByText('All KCs reached mastery.').waitFor({ timeout: 40000 });
        assert.equal(await button('Answer question').count(), 0);
      }
      const answered = Number((await panel.getByRole('status').innerText()).split(' ')[0]);
      await page.waitForFunction(([id, count]) => window.fixture.runs.get(id).records
        .filter(r => r.action === 'sparc-review-end').length === count, [data.sessionID, answered], { timeout: 5000 });
      const completed = await page.evaluate(id => window.fixture.runs.get(id).records, data.sessionID);
      const attempts = completed.filter(r => r.action === 'sparc-submission');
      assert.equal(attempts.length, answered);
      for (const row of attempts) {
        const { eventId, payload } = row.sparc.stateTransition.event;
        const saved = suffix => completed.find(r => r.sparc.stateTransition.transitionId === eventId + ':' + suffix);
        const feedback = saved('feedback-start'), review = saved('review-end');
        assert.ok(payload.turnStartTime <= row.problemStartTime && row.problemStartTime <= row.time);
        assert.ok(row.time <= feedback.time && feedback.time <= review.time);
        assert.equal(review.CFFeedbackLatency, review.time - feedback.time);
      }
      assert.equal(await page.locator('.sparc-auto-tutor-turns').innerText(), answered === 1 ? '1 turn' : answered + ' turns');
      await button('Exit simulation').click();
      await tools.click();
      await open.click();
      assert.deepEqual(await setup.locator('fieldset textarea').evaluateAll(fields => fields.map(field => field.value)), Array(8).fill(''));
      await number.fill('3');
      const strategy = page.getByLabel('Menu strategy');
      if (policy === 'student') {
        assert.equal(await strategy.inputValue(), 'random');
        await strategy.selectOption('unassisted-text');
      } else assert.equal(await strategy.count(), 0);
      await rate.fill('0');
      await discount.fill('1.5');
      await page.getByLabel('a · Explain A').fill('1');
      await page.getByText('Student and teacher personas (optional)').click();
      await page.getByRole('group', { name: 'Teacher persona' }).getByLabel('Traits').fill('Patient');
      await button('Start simulation').click();
      await panel.getByText(/Student 2 of 3/).waitFor({ timeout: 30000 });
      await button('Pause').click();
      await button('Resume batch').waitFor();
      await button('Stop batch').click();
      await page.evaluate(() => window.fixture.mount(window.fixture.props));
      await progress.waitFor();
      await tools.click();
      await open.click();
      const current = setup.locator('option').filter({ hasText: 'Student 2 of 3' });
      await current.waitFor({ state: 'attached' });
      await page.getByLabel('Mock user').selectOption(await current.getAttribute('value'));
      await button('Resume batch').click();
      await panel.getByText(/Batch complete/).waitFor({ timeout: 45000 });
      assert.match(await panel.getByRole('status').innerText(), /Student 3 of 3/);
      assert.equal(await button('Resume batch').count(), 0);
      const students = await page.evaluate(() => [...window.fixture.runs.values()].filter(r => r.batch).map(r =>
        [r.batch.position, r.initial.a, r.personas.teacher.traits[0], r.model.learningRateMultiplier, r.model.assistanceDiscount, r.menuStrategy,
          r.records.some(row => row.sparc.mockOutcome?.gain === 0),
          r.records.filter(row => !['sparc-feedback-start', 'sparc-review-end'].includes(row.action)).at(-1).sparc.stateTransition.transitionId.endsWith(':cycle')]));
      assert.deepEqual(students, [1, 2, 3].map(n => [n, 1, 'Patient', 0, 1.5, policy === 'student' ? 'unassisted-text' : undefined, true, true]));
      await button('Exit simulation').click();
    }
    await page.setViewportSize({ width: 340, height: 600 });
    for (const [lang, title, count, strategy] of [
      ['es', 'Simulador de estudiantes', 'Número de estudiantes simulados', 'Estrategia del menú'],
      ['ar', 'محاكي الطالب', 'عدد الطلاب الافتراضيين', 'استراتيجية القائمة'],
    ]) {
      await page.evaluate(async lang => {
        document.documentElement.lang = lang;
        document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
        await window.fixture.mount(window.fixture.props);
      }, lang);
      const open = page.getByRole('button', { name: title, exact: true });
      const tools = page.locator('.sparc-tools-popout > summary');
      await tools.click();
      const launch = await open.boundingBox();
      const progress = await page.locator('.sparc-auto-tutor-progress-popout').boundingBox();
      assert.ok(launch.y >= progress.y + progress.height);
      await open.press('Enter');
      const setup = page.getByRole('region', { name: new RegExp(title) });
      // A saved batch label includes a full session ID, even on a narrow screen.
      await setup.locator('option').filter({ hasText: 'mock-' }).first().waitFor({ state: 'attached' });
      assert.equal(await setup.evaluate(node => node.scrollWidth <= node.clientWidth), true);
      assert.equal(await setup.getByLabel(count).inputValue(), '1');
      assert.equal(await setup.getByLabel(strategy).inputValue(), 'random');
      assert.equal(await setup.getByLabel('a · Explain A').count(), 1);
      await page.keyboard.press('Escape');
      await setup.waitFor({ state: 'hidden' });
      assert.equal(await tools.evaluate(node => document.activeElement === node), true);
    }
    assert.deepEqual(errors, []);
  } catch (error) {
    throw new Error(error.stack + ' ' + JSON.stringify(errors) + ' ' + await page.locator('body').innerText());
  } finally {
    await browser.close();
    fs.rmSync(fixture.directory, { recursive: true, force: true });
  }
});
