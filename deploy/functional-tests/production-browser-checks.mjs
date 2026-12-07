import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { exportHeaders, verifyPersonalExport } from '../release/acceptance.mjs';

export const PRODUCTION_ORIGIN = 'https://mofacts.optimallearning.org';
const hash = value => createHash('sha256').update(value).digest('hex');
const now = () => new Date().toISOString();

export function validateStudentBinding(binding, fixtures, input, requiredChecks = ['saved-math', 'media']) {
  assert.equal(binding.origin, PRODUCTION_ORIGIN);
  assert.equal(input.username, binding.username);
  assert.equal(binding.syntheticOnly, true);
  assert.equal(binding.historyDownloadAuthorized, true);
  assert.equal(typeof input.password, 'string');
  assert.ok(input.password.length >= 8);
  const requiredFixtures = ['baseline', ...(requiredChecks.includes('saved-math') ? ['math'] : []),
    ...(requiredChecks.includes('media') ? ['video'] : [])];
  for (const key of requiredFixtures) assert.match(fixtures[key]?.tdfId || '', /^tdf_[a-f0-9]{24}$/);
  assert.equal(new Set(requiredFixtures.map(key => fixtures[key].tdfId)).size, requiredFixtures.length);
  if (requiredChecks.includes('saved-math')) assert.equal(fixtures.math.mathElements, 10);
}

/** Real UI actions only. Fixture provisioning is a separate, explicit setup. */
export async function checkProductionStudent({ browser, binding, fixtures, input, directory, revision, repository, requiredChecks,
  preflight = false, progress = console.log }) {
  validateStudentBinding(binding, fixtures, input, requiredChecks);
  assert.match(revision, /^[a-f0-9]{40}$/);
  assert.ok(Array.isArray(requiredChecks), 'Release policy must supply required checks');
  const startedAt = now(), checks = [];
  const retain = (name, value) => fs.writeFile(path.join(directory, name), JSON.stringify(value) + '\n', { flag: 'wx', mode: 0o600 });
  const pass = async id => {
    checks.push({ id, status: 'PASS', observedAt: now() });
    await retain(`${id}.json`, checks.at(-1)); progress(`PASS ${id}`);
  };
  const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  page.setDefaultTimeout(15000); page.setDefaultNavigationTimeout(30000);
  let phase = 'login';
  const launch = async fixture => {
    await page.goto(PRODUCTION_ORIGIN + '/home', { waitUntil: 'domcontentloaded' });
    const button = page.locator(`.learning-dashboard-row button[data-tdfid="${fixture.tdfId}"]`).filter({ hasText: /^Start$|^Continue$/ });
    await button.waitFor();
    assert.equal(await button.getAttribute('data-lessonname'), fixture.name);
    await button.click();
    await page.waitForURL(/\/(content|instructions)(?:[/?#]|$)/);
  };
  const returnHome = async () => {
    await page.locator('#saveReturnPracticeMenuButton').click();
    await page.waitForURL(PRODUCTION_ORIGIN + '/home');
  };
  try {
    const response = await page.goto(PRODUCTION_ORIGIN + '/auth/login', { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200); assert.equal(new URL(page.url()).origin, PRODUCTION_ORIGIN);
    await pass('https');
    await page.locator('#signInUsername').fill(input.username);
    await page.locator('#password').fill(input.password);
    await page.locator('#signInButton').click();
    await page.waitForURL(PRODUCTION_ORIGIN + '/home');
    // Read the normal profile page, not a token, session store or database.
    await page.goto(PRODUCTION_ORIGIN + '/profile', { waitUntil: 'domcontentloaded' });
    await page.locator('#profileEmail').waitFor();
    assert.equal(await page.locator('#profileEmail').inputValue(), binding.username);
    await page.locator('#userToggle').getByText('Learner', { exact: true }).waitFor();
    assert.equal(await page.locator('#adminControlsButton, #userAdminButton').count(), 0);
    await pass('learner-login');
    phase = 'lesson-discovery';
    await page.goto(PRODUCTION_ORIGIN + '/home', { waitUntil: 'domcontentloaded' });
    const requiredFixtures = ['baseline', ...(requiredChecks.includes('saved-math') ? ['math'] : []),
      ...(requiredChecks.includes('media') ? ['video'] : [])];
    for (const key of requiredFixtures) {
      const button = page.locator(`.learning-dashboard-row button[data-tdfid="${fixtures[key].tdfId}"]`).filter({ hasText: /^Start$|^Continue$/ });
      await button.waitFor(); assert.equal(await button.getAttribute('data-lessonname'), fixtures[key].name);
    }
    await pass('lesson-discovery');
    if (preflight) {
      const result = { state: 'browser-access-preflight-passed', startedAt, completedAt: now(), acceptance: false };
      await retain('result.json', result); return result;
    }

    phase = 'response-save'; await launch(fixtures.baseline);
    await page.locator('#continueButton, input.text-input').first().waitFor();
    if (await page.locator('#continueButton').isVisible()) await page.locator('#continueButton').click();
    const prompt = page.getByText(/^Type (red|blue)$/); await prompt.waitFor();
    const answer = (await prompt.innerText()).split(' ').at(-1);
    const event = { atOrAfter: now(), outcome: 'CORRECT', input: answer };
    await retain('observed-trial.json', event);
    await page.locator('input.text-input').fill(answer);
    await page.locator('input.text-input').press('Enter');
    await page.getByText(/^100(?:\.0+)?%$/).first().waitFor();
    await returnHome(); await pass('response-save');
    phase = 'reload-resume';
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator(`.learning-dashboard-row button.continue-lesson[data-tdfid="${fixtures.baseline.tdfId}"]`).waitFor();
    await launch(fixtures.baseline);
    await page.locator('input.text-input').waitFor();
    await page.getByText(/^Type (red|blue)$/).waitFor();
    await page.waitForFunction(() => document.querySelector('input.text-input')?.disabled === false);
    await pass('reload-resume'); await returnHome();

    if (requiredChecks.includes('saved-math')) {
    phase = 'saved-math'; await launch(fixtures.math);
    const mathState = () => page.locator('[data-node-id="production-saved-math-example"]').evaluate(element => ({
      text: element.textContent,
      annotations: [...element.querySelectorAll('math annotation')].map(node => node.textContent),
      count: element.querySelectorAll('math').length,
      errors: element.querySelectorAll('.katex-error').length,
      visible: [...element.querySelectorAll('.katex')].every(node => node.getBoundingClientRect().width > 0),
    }));
    await page.locator('[data-node-id="production-saved-math-example"] math').nth(9).waitFor({ state: 'attached' });
    const before = await mathState();
    assert.equal(before.count, fixtures.math.mathElements); assert.equal(before.errors, 0); assert.equal(before.visible, true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('[data-node-id="production-saved-math-example"] math').nth(9).waitFor({ state: 'attached' });
    const after = await mathState(); assert.deepEqual(after, before);
    await page.screenshot({ path: path.join(directory, 'saved-math.png'), fullPage: true });
    await retain('math-observation.json', { mathElements: after.count, sameSavedTextAndMathAfterReload: true,
      renderedTextSha256: hash(after.text), fixtureOrigin: 'authored-synthetic-tutor-message', observedAt: now() });
    await pass('saved-math'); await returnHome();
    }

    if (requiredChecks.includes('media')) {
    phase = 'media'; await launch(fixtures.video);
    await page.locator('#continueButton, video, .plyr__video-embed iframe').first().waitFor();
    if (await page.locator('#continueButton').isVisible()) await page.locator('#continueButton').click();
    await page.locator('video, .plyr__video-embed iframe').first().waitFor();
    await page.locator('button[data-plyr="play"]:visible').first().click();
    const video = await page.locator('video').count() ? page.locator('video')
      : page.frameLocator('.plyr__video-embed iframe').locator('video');
    await video.waitFor({state:'attached',timeout:20000});
    const playback = await video.evaluate(video => new Promise((resolve,reject)=>{
      const read=()=>({ currentTime: video.currentTime,
      readyState: video.readyState, decodedFrames: video.getVideoPlaybackQuality().totalVideoFrames, error: video.error?.code || null });
      const deadline=setTimeout(()=>{clearInterval(poll);reject(Error('Playback did not advance'));},20000);
      const poll=setInterval(()=>{if(video.currentTime>=2 && video.readyState>=2 && !video.error){clearInterval(poll);clearTimeout(deadline);resolve(read());}},100);
    }));
    assert.ok(playback.decodedFrames > 0); assert.equal(playback.error, null);
    await retain('media-observation.json', { ...playback, observedAt: now() });
    await pass('media'); await returnHome();
    }

    phase = 'personal-history-export';
    await page.goto(PRODUCTION_ORIGIN + '/dataDownload', { waitUntil: 'domcontentloaded' });
    const pending = page.waitForEvent('download', { timeout: 30000 });
    await page.locator('#ownHistoryDownloadButton').click();
    const download = await pending;
    const file = path.join(directory, 'personal-history.tsv'); await download.saveAs(file);
    const expected = { identity: binding.username, minimumRows: 1, requiredEvents: [event] };
    const exported = verifyPersonalExport(await fs.readFile(file), exportHeaders(repository, revision), expected);
    await retain('export-expectation.json', expected); await retain('export-verification.json', exported);
    await pass('personal-history-export');
    const result = { state: 'production-learner-checks-passed', applicationRevision: revision,
      startedAt, completedAt: now(), elapsedSeconds: (Date.now() - Date.parse(startedAt)) / 1000, checks, export: exported };
    await retain('result.json', result); return result;
  } catch (error) {
    await retain('failure.json', { state: 'failed', phase, observedAt: now(), completedChecks: checks.map(row => row.id),
      errorType: error.name, detail:phase==='login'?'Authentication unavailable':error.message });
    if (phase !== 'login') await fs.writeFile(path.join(directory, 'failure-page.txt'), (await page.locator('body').innerText()).slice(0,20000), {flag:'wx',mode:0o600});
    const failure = new Error(`Production browser check failed at ${phase}; private failure record retained`);
    failure.phase = phase; throw failure;
  } finally {
    // Normal logout, followed by destruction of the ephemeral browser context.
    try {
      await page.goto(PRODUCTION_ORIGIN + '/home', { waitUntil: 'domcontentloaded', timeout: 10000 });
      if (await page.locator('#userToggle').isVisible()) {
        await page.locator('#userToggle').click();
        await page.locator('[data-home-action="logout"]').click({ timeout: 5000 });
        await page.waitForURL(PRODUCTION_ORIGIN + '/', {timeout:10000});
      }
    } finally { await context.close(); }
  }
}
