// Production Tools host/editor/worker under the application CSP, synthetic
// presentation only. Requests are intercepted: no extra app server or accounts.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { it } = require('node:test');
const app = path.resolve(__dirname, '..');
const directory = path.resolve(app, '../tmp/sparc-tools-components');
const fixturePrefix = '/__sparc-tools-fixture__/';
const origin = 'http://localhost:3200';

async function build() {
  const { rspack, NormalModuleReplacementPlugin } = require('@rspack/core');
  fs.mkdirSync(directory, { recursive: true });
  const locale = path.join(directory, 'locale.js');
  fs.writeFileSync(locale, "export const getActiveUiLocale = () => 'en';");
  const source = name => JSON.stringify(path.join(app, 'client/views/experiment/svelte', name).replaceAll('\\', '/'));
  const entry = path.join(directory, 'entry.js');
  fs.writeFileSync(entry, `import { mount, unmount, tick } from 'svelte';
    import { writable } from 'svelte/store';
    import Bridge from ${source('components/ComponentMountBridge.svelte')};
    import Host from ${source('components/SparcToolsHost.svelte')};
    import { createSparcToolsContext } from ${source('services/sparcToolsContext.ts')};
    const context = createSparcToolsContext();
    const propsStore = writable({ context, identity: 'synthetic-attempt-a', allowed: true });
    const instance = mount(Bridge, { target: document.querySelector('#host'), props: { component: Host, propsStore } });
    let registration = context.register(); registration.update({ scope: 'synthetic-surface-a', progress: null });
    window.toolsFixture = {
      async preview(enabled) {
        registration.update({ scope: 'synthetic-surface-a', progress: null,
          simulator: enabled ? { busy: false, open: () => { window.simulatorOpened = true; } } : undefined });
        await tick();
      },
      async enableTools() { propsStore.update(props => ({ ...props, toolsEnabled: true })); await tick(); },
      async disableTools() { propsStore.update(props => ({ ...props, toolsEnabled: false })); await tick(); },
      async unregister() { registration.destroy(); await tick(); },
      async register() { registration = context.register(); registration.update({ scope: 'synthetic-surface-b', progress: null }); await tick(); },
      async changeAttempt() { propsStore.set({ context, identity: 'synthetic-attempt-b', allowed: true, toolsEnabled: true }); await tick(); },
      async destroy() { await unmount(instance); context.destroy(); },
    };`);
  const compiler = rspack({ mode: 'production', devtool: false, context: app, entry,
    output: { path: directory, filename: 'bundle.js', chunkFilename: '[name].[contenthash].js', publicPath: fixturePrefix, globalObject: 'globalThis' },
    resolve: { extensions: ['.ts', '.js', '.svelte'], conditionNames: ['svelte','browser','import','default'], modules: [path.join(app,'node_modules'),'node_modules'] },
    module: { rules: [
      { test: /\.svelte$/, use: [{ loader: require.resolve('./loaders/svelte-loader-wrapper.cjs'), options: { compilerOptions: { dev: false } } }] },
      { test: /\.ts$/, exclude: /node_modules/, use: [{ loader: 'builtin:swc-loader', options: { jsc: { parser: { syntax: 'typescript' }, target: 'es2022' } } }] },
    ] },
    plugins: [new NormalModuleReplacementPlugin(/interfaceLocaleState$/, locale)],
    optimization: { minimize: true, splitChunks: false }, performance: { hints: false },
  });
  await new Promise((resolve, reject) => compiler.run((error, stats) => compiler.close(closeError => {
    if (error || closeError) reject(error || closeError);
    else if (stats.hasErrors()) reject(new Error(stats.toString({ all: false, errors: true })));
    else resolve();
  })));
}

async function browserCheck() {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const inventory = JSON.parse(fs.readFileSync(path.join(app, 'private/sparc-tools-assets/inventory.json')));
  const caddy = fs.readFileSync(path.join(app, '../deploy/Caddyfile.self-hosted.example'), 'utf8');
  const csp = caddy.match(/Content-Security-Policy\s+"([^"]+)"/)[1];
  const html = `<html><head><meta charset="utf-8"><link rel="stylesheet" href="${fixturePrefix}classic.css"><link rel="stylesheet" href="${fixturePrefix}instructional-content.css"><link rel="stylesheet" href="${fixturePrefix}katex.css"></head><body><div class="sparc-tools-route" id="host"></div><script src="${fixturePrefix}bundle.js"></script></body></html>`;
  await context.route(origin + '/**', async route => {
    const name = new URL(route.request().url()).pathname;
    let file, contentType;
    if (name === fixturePrefix) return route.fulfill({ body: html, contentType: 'text/html; charset=utf-8', headers: { 'Content-Security-Policy': csp } });
    if (Object.hasOwn(inventory, name)) { file = path.join(app,'private/sparc-tools-assets',inventory[name].variants.identity.file); contentType = inventory[name].type; }
    else if (name.startsWith(fixturePrefix)) {
      const relative = name.slice(fixturePrefix.length);
      if (['classic.css','instructional-content.css'].includes(relative)) file = path.join(app,'public/styles',relative);
      else if (relative === 'katex.css') file = path.join(app,'node_modules/katex/dist/katex.min.css');
      else if (/^fonts\/[^/]+\.woff2$/.test(relative)) file = path.join(app,'node_modules/katex/dist',relative);
      else if (/^[\w.-]+\.js$/.test(relative)) file = path.join(directory,relative);
      contentType = relative.endsWith('.css') ? 'text/css; charset=utf-8' : relative.endsWith('.woff2') ? 'font/woff2' : 'text/javascript; charset=utf-8';
    }
    if (!file || !fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ body: fs.readFileSync(file), contentType });
  });
  try {
    const page = await context.newPage(); page.setDefaultTimeout(35000);
    const errors = [], violations = [], requests = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => requests.push(request.url()));
    await page.exposeFunction('recordCsp', value => violations.push(value));
    await page.addInitScript(() => document.addEventListener('securitypolicyviolation', event => window.recordCsp(event.violatedDirective)));
    await page.goto(origin + fixturePrefix);
    assert.equal(await page.locator('.sparc-tools-popout > summary').isVisible(), false);
    assert.equal(page.workers().length, 0);
    await page.evaluate(() => window.toolsFixture.enableTools());
    await page.locator('.sparc-tools-stack').waitFor({ state: 'visible' });
    assert.equal(requests.filter(url => /wordnet|woff2/.test(url)).length, 0);
    await page.locator('.sparc-tools-popout > summary').click();
    await page.waitForFunction(() => { const b = document.querySelector('.sparc-tools-body button[type="submit"]'); return b && !b.disabled; }).catch(async error => {
      throw new Error(`${error.message}\n${JSON.stringify({ errors, violations, text: await page.locator('.sparc-tools-body').innerText(), requests })}`);
    });
    assert.equal(page.workers().length, 1);
    await page.locator('math-field').evaluate(field => { field.value = '1/3'; field.dispatchEvent(new Event('input', { bubbles: true })); window.savedEditor = field._mathfield; window.savedField = field; });
    await page.getByRole('button', { name: 'Calculate', exact: true }).click();
    await page.locator('.sparc-tools-result > p').filter({ hasText: '0.333333333333' }).waitFor();
    const worker = page.workers()[0];
    const launch = page.getByRole('button', { name: 'Student simulator' });
    assert.equal(await launch.count(), 0);
    await page.evaluate(() => window.toolsFixture.preview(true));
    assert.equal(await page.getByRole('tab').count(), 2);
    await launch.click();
    assert.equal(await page.evaluate(() => window.simulatorOpened), true);
    assert.equal(await page.locator('.sparc-tools-popout').evaluate(node => node.open), false);
    await page.evaluate(() => window.toolsFixture.preview(false));
    const count = requests.length;
    await page.evaluate(() => window.toolsFixture.disableTools());
    assert.equal(await page.locator('.sparc-tools-popout > summary').isVisible(), false);
    await page.evaluate(() => window.toolsFixture.enableTools());
    await page.evaluate(() => window.toolsFixture.unregister());
    assert.equal(await page.locator('.sparc-tools-stack').isVisible(), false);
    assert(await page.evaluate(() => window.savedField.isConnected));
    await page.evaluate(() => window.toolsFixture.register());
    await page.locator('.sparc-tools-popout > summary').click();
    assert(await page.locator('math-field').evaluate(field => field._mathfield === window.savedEditor));
    assert.equal(page.workers()[0], worker); assert.equal(requests.length, count);
    await page.evaluate(() => window.toolsFixture.changeAttempt());
    await page.waitForFunction(() => window.savedField._mathfield === null);
    assert.equal(await page.locator('math-field').count(), 0);
    await page.locator('.sparc-tools-popout > summary').click();
    await page.waitForFunction(() => { const b = document.querySelector('.sparc-tools-body button[type="submit"]'); return b && !b.disabled; });
    assert.equal(await page.locator('math-field').evaluate(field => field.value), '');
    assert.notEqual(page.workers()[0], worker);
    await page.evaluate(() => window.toolsFixture.destroy());
    assert.equal(await page.locator('math-field').count(), 0);
    assert.deepEqual(errors, []); assert.deepEqual(violations, []);
  } finally { await browser.close(); }
}

it(process.argv.includes('--build-only') ? 'builds the production Tools component fixture' : 'retains the real editor and worker across surface registration, clears attempt state, and respects CSP', { timeout: 120000 }, async () => {
  // Split execution supports the pinned Linux build + installed workstation
  // Chromium without installing another browser inside the local watcher.
  if (!process.argv.includes('--browser-only')) await build();
  if (!process.argv.includes('--build-only')) await browserCheck();
});
