require('./registerHistoryTypescript.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const { chromium } = require('playwright');
const { compileFixture } = require('./sparcReadingOrderFixture.cjs');
const { writeHistoryExport } = require('../server/lib/historyExport.ts');
const { previewObservation } = require('../../learning-components/runtime/practiceEvidence.ts');
const { decompressHistoryRecord } = require('../common/historyCompression.ts');
const { stubs, addMixedUnits, current } = require('./lessonSimulationFixture.cjs');
const original = Module._load;
Module._load = function(name, parent, main) {
  if (name === 'meteor/meteor') return { Meteor: { Error: class extends Error {
    constructor(code, message) { super(message); this.error = code; }
  } } };
  if (name === '../lib/participantProgressScope') return { requireAccountProgressSession() {} };
  return original.call(this, name, parent, main);
};
const { createSparcMockRegistration } = require('../server/methods/sparcMockMethods.ts');
Module._load = original;

function server() {
  const users = [], records = [];
  const matches = selector => row => Object.entries(selector).every(([key, expected]) => {
    const actual = key.split('.').reduce((obj, name) => obj?.[name], row);
    if (expected instanceof RegExp) return expected.test(actual);
    if (expected?.$exists === false) return actual === undefined;
    if (expected?.$gt !== undefined) return actual > expected.$gt;
    return actual === expected;
  });
  const { methods } = createSparcMockRegistration({
    requireAdminUser: async id => { if (id === 'student') throw Error('unauthorized'); },
    lessons: { findOneAsync: async () => ({ ...current.currentTdfDoc, content: current.currentTdfFile }) },
    users: {
      insertAsync: async doc => users.push(doc),
      findOneAsync: async query => users.find(matches(query)),
      find: query => ({ fetchAsync: async () => users.filter(matches(query)) }),
      updateAsync: async (query, { $set }) => {
        const user = users.find(matches(query));
        if (!user) return 0;
        for (const [key, value] of Object.entries($set)) user.lessonMock[key.split('.')[1]] = value;
        return 1;
      },
    },
    histories: { find: (query, opt) => ({ fetchAsync: async () => records.filter(matches(query))
      .sort((a,b) => (a.historySequence-b.historySequence)*opt.sort?.historySequence).slice(0,opt.limit) }) },
    append: async (_, rows, scope) => {
      let seq = records.filter(r => r.userId === scope.userId).length;
      assert.equal(seq, scope.expectedSequence);
      for (const row of [rows].flat()) records.push({ ...decompressHistoryRecord(row),
        isMockUser: true, userId: scope.userId, historySequence: ++seq });
      if (records.length === 1) throw Error('lost acknowledgement');
    },
  });
  return { users, records, methods };
}

for (const mixed of [false, true]) test((mixed ? 'mixed' : 'flashcard') +
  ' browser batch recovers an accepted trial and validates ownership', { timeout: 90000 }, async () => {
  if (mixed) addMixedUnits();
  const { users, records, methods } = server();
  const app = path.resolve(__dirname, '..');
  const directory = fs.mkdtempSync(path.join(app, '../tmp/lesson-browser-'));
  const write = (name, code) => {
    const file = path.join(directory, name);
    fs.writeFileSync(file, code);
    return file;
  };
  const fixture = JSON.stringify(require.resolve('./lessonSimulationFixture.cjs'));
  const replacements = {};
  for (const [key, value] of Object.entries(stubs)) {
    const name = key === 'meteor/session' ? 'meteorSession' : key.split('/').at(-1);
    replacements[name] = write(name+'.js', 'import data from '+fixture+'; export const {'+Object.keys(value).join(',')+'} = data.stubs['+JSON.stringify(key)+'];');
  }
  delete replacements.Definitions;
  replacements.meteorAsync = write('rpc.js', 'export const meteorCallAsync = window.rpc;');
  replacements.interfaceLocaleState = write('locale.js', 'export const getActiveUiLocale = () => "en";');
  replacements.interfaceI18n = write('text.js', 'export const translatePlatformString = (_,key) => key;');
  write('style.css','body { color: black; }');
  const component = JSON.stringify(path.join(app, 'client/views/experiment/svelte/components/LessonSimulator.svelte'));
  const entry = write('entry.js', 'import "./style.css"; import { mount } from "svelte"; import Panel from '+component+
    '; import data from '+fixture+'; '+(mixed ? 'data.addMixedUnits();' : '')+' mount(Panel, { target: document.body, props: { tdfId: "lesson" } });');
  const browser = await chromium.launch();
  try {
    const { source } = await compileFixture({ app, directory, entry, replacements });
    const page = await browser.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', error => console.error(error.stack));
    await page.exposeFunction('rpc', (name,...args) => methods[name].apply({ userId: 'owner' },args));
    await page.route('http://localhost:3200/**', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }));
    await page.goto('http://localhost:3200/test');
    await page.addScriptTag({ content: source });
    await page.click('summary');
    await page.locator('input').last().fill('2');
    await page.click('[type=submit]');
    assert.match(await page.locator('[role=alert]').innerText(), /lost acknowledgement/);
    const { TDFId, sessionID, batch, times } = users[0].lessonMock;
    await assert.rejects(methods.readLessonMock.call({userId:'student'}, { TDFId, sessionID }, 0), /unauthorized/);
    await assert.rejects(methods.readLessonMock.call({userId:'other'}, { TDFId, sessionID }, 0), /unavailable/);
    await assert.rejects(methods.createLessonMock.call({userId:'owner'}, { TDFId, sessionID:batch.nextSessionID },times,2,sessionID), /successor/);
    await page.click('[type=submit]');
    await page.waitForFunction(() => document.querySelector('[role=alert]') || document.querySelector('[role=status]')?.innerText.includes('.complete'));
    assert.equal(await page.locator('[role=alert]').allTextContents().then(a => a.join()), '');
    assert.equal(users.length, 2);
    for (const user of users) {
      assert.equal(user.lessonMock.complete,true);
      const rows = records.filter(row => row.userId === user._id);
      assert.equal(rows.filter(row => row.levelUnitType === 'schedule').length,mixed ? 2 : 0);
      assert.equal(rows.filter(row => row.levelUnitType === 'model').length,3);
    }
    let tsv = '';
    await writeHistoryExport(records, chunk => { tsv += chunk; }, error => { throw error; });
    const [header, ...rows] = tsv.trimEnd().split('\n').map(line => line.split('\t'));
    const type = header.indexOf('Level (Unittype)');
    const mock = header.indexOf('CF (Mock User)');
    const assessed = records.filter(previewObservation).length;
    assert.equal(assessed > 0, mixed);
    assert.equal(rows.filter(r => r[type] === 'schedule').length, mixed ? 4 : 0);
    assert.equal(rows.filter(r => r[type] === 'model').length, 6);
    assert.equal(rows.filter(r => r[header.indexOf('CF (SPARC Attempt)')] === '1').length, assessed);
    assert.equal(rows.length, (mixed ? 10 : 6) + assessed);
    assert.ok(rows.every(r => r[mock] === '1'));
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByText('sparc.simulator.download').click()]);
    assert.equal(JSON.parse(fs.readFileSync(await download.path())).sessionID,users[1].lessonMock.sessionID);
  } finally {
    await browser.close();
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
