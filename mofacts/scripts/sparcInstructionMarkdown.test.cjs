// Isolated real Markdown/KaTeX/DOMPurify contracts; no Meteor or provider calls.
require('./registerHistoryTypescript.cjs');
const { describe, it, after } = require('node:test');
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><html><body></body></html>');
Object.assign(globalThis, { describe, it, window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement });
after(() => { dom.window.close(); delete global.window; delete global.document; delete global.HTMLElement; });
require('../client/views/experiment/svelte/services/sparcInstructionMarkdown.test.ts');
