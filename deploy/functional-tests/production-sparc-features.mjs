import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { PRODUCTION_ORIGIN } from './production-browser-checks.mjs';

// Targeted follow-up for releases changing SPARC Tools or learning preview.
// Uses the same ordinary, private test account and a separately copied,
// student-assisted Tools fixture. It never confirms an AI instruction.
export async function checkProductionSparcFeatures({ browser, binding, fixtures, input, directory, revision }) {
  assert.equal(binding.origin, PRODUCTION_ORIGIN);
  assert.equal(binding.username, input.username);
  assert.equal(binding.syntheticOnly, true);
  assert.match(revision, /^[a-f0-9]{40}$/);
  const fixture = fixtures.toolsPreview;
  assert.match(fixture?.tdfId || '', /^tdf_[a-f0-9]{24}$/);
  assert.equal(typeof fixture.name, 'string');
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.setDefaultNavigationTimeout(30000);
  let phase = 'login';
  try {
    const response = await page.goto(PRODUCTION_ORIGIN + '/auth/login', { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200);
    await page.locator('#signInUsername').fill(input.username);
    await page.locator('#password').fill(input.password);
    input.password = '';
    await page.locator('#signInButton').click();
    await page.waitForURL(PRODUCTION_ORIGIN + '/home');
    phase = 'fixture-privacy';
    await page.goto(PRODUCTION_ORIGIN + '/contentUpload', { waitUntil: 'domcontentloaded' });
    const publicToggle = page.locator(`.public-private-toggle[data-tdfid="${fixture.tdfId}"]`);
    await publicToggle.waitFor();
    assert.equal(await publicToggle.isChecked(), false, 'Test lesson must remain private');
    await page.goto(PRODUCTION_ORIGIN + '/home', { waitUntil: 'domcontentloaded' });
    phase = 'fixture-launch';
    const button = page.locator(`.learning-dashboard-row button[data-tdfid="${fixture.tdfId}"]`)
      .filter({ hasText: /^Start$|^Continue$/ });
    await button.waitFor();
    assert.equal(await button.getAttribute('data-lessonname'), fixture.name);
    await button.click();
    await page.waitForURL(/\/(content|instructions)(?:[/?#]|$)/);
    if (new URL(page.url()).pathname.startsWith('/instructions/')) {
      await page.locator('#continueButton').waitFor({ state: 'visible' });
      await page.locator('#continueButton').click();
      await page.waitForURL(/\/content(?:[/?#]|$)/);
    }
    phase = 'tools';
    const tools = page.locator('.sparc-tools-popout:visible');
    await tools.waitFor({ timeout: 30000 });
    await tools.locator('summary').click();
    await page.locator('#sparc-tools-calculator math-field').waitFor({ state: 'attached', timeout: 30000 });
    await page.locator('#sparc-tools-calculator button[type="submit"]:enabled').waitFor({ timeout: 40000 });
    await page.locator('#sparc-tools-calculator math-field').evaluate(field => {
      field.value = '1+1';
      field.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.locator('#sparc-tools-calculator button[type="submit"]').click();
    await page.locator('#sparc-tools-calculator .sparc-tools-result strong').first().waitFor();
    assert.equal((await page.locator('#sparc-tools-calculator .sparc-tools-result p').last().innerText()).trim(), '2');
    await page.locator('#sparc-tools-tab-dictionary').click();
    await page.locator('#sparc-dictionary-query').fill('child');
    await page.locator('#sparc-tools-dictionary button[type="submit"]:enabled').click();
    await page.locator('.sparc-tools-definition').first().waitFor({ timeout: 30000 });
    const dictionaryResults = await page.locator('.sparc-tools-definition').count();
    await tools.locator('summary').click();
    phase = 'learning-preview';
    const menu = page.locator('.sparc-assisted-menu:visible');
    const preview = menu.locator('.sparc-learning-preview');
    await preview.waitFor({ timeout: 90000 });
    await menu.getByRole('button', { name: 'Question (Q)', exact: true }).click();
    await menu.getByRole('button', { name: 'Text answer', exact: true }).click();
    assert.equal(await preview.getByRole('button', { name: 'Confirm' }).isEnabled(), true);
    const best = await preview.locator('.sr-only').innerText();
    await preview.getByRole('button', { name: 'Worst Case' }).click();
    const worst = await preview.locator('.sr-only').innerText();
    assert.equal(await preview.getByRole('button', { name: 'Worst Case' }).getAttribute('aria-pressed'), 'true');
    assert.notEqual(best, worst);
    const result = { state: 'production-sparc-features-passed', revision, observedAt: new Date().toISOString(),
      calculatorResult: '2', dictionaryResults, learningPreview: 'best-and-worst-differ', confirmedInstruction: false };
    await fs.writeFile(path.join(directory, 'result.json'), JSON.stringify(result) + '\n', { flag: 'wx', mode: 0o600 });
    return result;
  } catch (error) {
    await fs.writeFile(path.join(directory, 'failure.json'), JSON.stringify({ phase, errorType: error.name,
      observedAt: new Date().toISOString() }) + '\n', { flag: 'wx', mode: 0o600 });
    await fs.writeFile(path.join(directory, 'failure-detail.txt'), error.message, { flag: 'wx', mode: 0o600 });
    throw error;
  } finally {
    try {
      await page.goto(PRODUCTION_ORIGIN + '/auth/logout', { waitUntil: 'domcontentloaded', timeout: 10000 });
      await page.waitForURL(PRODUCTION_ORIGIN + '/', { timeout: 10000 });
    } finally { await context.close(); }
  }
}
