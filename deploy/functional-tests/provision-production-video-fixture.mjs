import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { PRODUCTION_ORIGIN, validateStudentBinding } from './production-browser-checks.mjs';

const require = createRequire(new URL('../../mofacts/package.json', import.meta.url));
const { chromium } = require('playwright');
const JSZip = require('jszip');
const repository = fileURLToPath(new URL('../../', import.meta.url));
const configRoot = 'C:/dev/mofacts_config';
const sourceDirectory = path.join(configRoot, 'Release Acceptance');
const sourceFiles = ['acceptance-video.mp4', 'csp_video_TDF.json', 'csp_video_stims.json'];
const sha256 = value => createHash('sha256').update(value).digest('hex');
const timestamp = () => new Date().toISOString();
const safeTimestamp = () => timestamp().replace(/[:.]/g, '-');

async function buildPackage(output) {
  if (process.env.MOFACTS_CONFIG_REPO && path.resolve(process.env.MOFACTS_CONFIG_REPO).toLowerCase() !== path.resolve(configRoot).toLowerCase()) {
    throw Error('Canonical config repository differs');
  }
  const entries = new Map();
  for (const name of sourceFiles) entries.set(name, await fs.readFile(path.join(sourceDirectory, name)));
  const tdf = JSON.parse(entries.get('csp_video_TDF.json').toString('utf8'));
  assert.equal(tdf.tutor?.unit?.find(unit => unit.videosession)?.videosession?.videosource, 'acceptance-video.mp4');
  assert.equal(tdf.tutor?.setspec?.stimulusfile, 'csp_video_stims.json');
  const lessonName = tdf.tutor?.setspec?.lessonname;
  assert.equal(typeof lessonName, 'string');
  assert.ok(lessonName.length > 0);
  const zip = new JSZip();
  for (const name of sourceFiles) zip.file(name, entries.get(name), { date: new Date('2026-12-06T00:00:00Z') });
  const bytes = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  await fs.writeFile(output, bytes, { flag: 'wx', mode: 0o600 });
  return { lessonName, packageSha256: sha256(bytes), videoSha256: sha256(entries.get('acceptance-video.mp4')) };
}

async function replaceFixtureBinding(directory, fixtures, video, receipt) {
  const fixturePath = path.join(directory, 'fixtures.json');
  const tempPath = path.join(directory, `.fixtures-${safeTimestamp()}.tmp`);
  const backupPath = path.join(directory, `fixtures-before-video-${safeTimestamp()}.json`);
  const next = { ...fixtures, video: { ...fixtures.video, ...video } };
  await fs.writeFile(tempPath, JSON.stringify(next, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  await fs.copyFile(fixturePath, backupPath, fsConstants.COPYFILE_EXCL);
  try {
    await fs.rm(fixturePath);
    await fs.rename(tempPath, fixturePath);
  } catch (error) {
    await fs.copyFile(backupPath, fixturePath, fsConstants.COPYFILE_EXCL).catch(() => {});
    await fs.rm(tempPath, { force: true });
    throw error;
  }
  await fs.writeFile(path.join(directory, `video-fixture-update-${safeTimestamp()}.json`), JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
}

async function saveVideoSource(page, tdfId, value) {
  await page.goto(`${PRODUCTION_ORIGIN}/tdfEdit/${encodeURIComponent(tdfId)}`, { waitUntil: 'domcontentloaded' });
  const candidates = page.locator('[data-schemapath$=".videosource"]').locator('input, textarea');
  await candidates.first().waitFor({ state: 'attached', timeout: 30000 });
  const visibleFields = page.locator('[data-schemapath$=".videosource"] input:visible, [data-schemapath$=".videosource"] textarea:visible');
  for (let depth = 0; depth < 12 && await visibleFields.count() === 0; depth += 1) {
    const collapsed = page.locator('#tdf-editor-container .json-editor-btntype-toggle[title="Expand"]:visible');
    const count = await collapsed.count();
    if (count === 0) break;
    for (let index = 0; index < count; index += 1) await collapsed.nth(index).click();
  }
  await visibleFields.first().waitFor({ state: 'visible', timeout: 10000 });
  assert.equal(await visibleFields.count(), 1, 'Expected one visible video source field');
  const field = visibleFields.first();
  const previous = await field.inputValue();
  if (previous === value) return previous;
  await field.fill(value);
  await field.blur();
  await page.waitForFunction(() => {
    const button = document.querySelector('.save-btn');
    return button && !button.disabled;
  });
  await page.locator('.save-btn').click();
  try {
    await page.waitForURL(PRODUCTION_ORIGIN + '/contentUpload', { timeout: 2500 });
  } catch {
    const confirm = page.locator('.admin-confirmation-confirm');
    await confirm.waitFor({ state: 'visible', timeout: 10000 });
    await confirm.click();
    await page.waitForURL(PRODUCTION_ORIGIN + '/contentUpload', { timeout: 30000 });
  }
  return previous;
}

const [mode, directory] = process.argv.slice(2);
let browser;
let phase = 'private-input';
try {
  if (!['separate-copy', 'repair-existing'].includes(mode)) throw Error('Explicit provisioning mode required');
  if (!path.isAbsolute(directory || '')) throw Error('Absolute private directory required');
  const chunks = [];
  let length = 0;
  for await (const chunk of process.stdin) {
    length += chunk.length;
    if (length > 16384) throw Error('Input exceeds bound');
    chunks.push(chunk);
  }
  const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  chunks.forEach(chunk => chunk.fill(0));
  const read = async name => JSON.parse(await fs.readFile(path.join(directory, name), 'utf8'));
  const binding = await read('student-account.json');
  const fixtures = await read('fixtures.json');
  validateStudentBinding(binding, fixtures, input, ['media']);
  const pinned = JSON.parse(await fs.readFile(path.join(repository, 'mofacts/package.json'), 'utf8')).engines.node;
  if (process.versions.node !== pinned) throw Error('Repository-pinned Node required');

  const runDirectory = path.join(directory, 'runs', `${safeTimestamp()}-video-fixture-provision`);
  await fs.mkdir(runDirectory, { recursive: true });
  const packagePath = path.join(runDirectory, 'production-video-fixture.zip');
  const fixture = await buildPackage(packagePath);

  phase = 'browser-start';
  browser = await chromium.launch({ headless: true, timeout: 15000 });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.setDefaultNavigationTimeout(30000);
  let newTdfId;
  let priorVideoSource;
  let repairSaved = false;
  try {
    phase = 'login';
    const response = await page.goto(PRODUCTION_ORIGIN + '/auth/login', { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200);
    assert.equal(new URL(page.url()).origin, PRODUCTION_ORIGIN);
    await page.locator('#signInUsername').fill(input.username);
    await page.locator('#password').fill(input.password);
    await page.locator('#signInButton').click();
    await page.waitForURL(PRODUCTION_ORIGIN + '/home');
    input.password = '';

    phase = mode === 'separate-copy' ? 'content-upload' : 'existing-fixture-repair';
    await page.goto(PRODUCTION_ORIGIN + '/contentUpload', { waitUntil: 'domcontentloaded' });
    await page.locator('#upload-file').waitFor({ state: 'attached' });
    assert.equal(new URL(page.url()).pathname, '/contentUpload');
    if (mode === 'separate-copy') {
      const rows = page.locator('.content-upload-table tbody tr').filter({ has: page.locator('.asset-title', { hasText: fixture.lessonName }) });
      const before = new Set(await rows.locator('.public-private-toggle[data-tdfid]').evaluateAll(elements => elements.map(element => element.dataset.tdfid)));
      const copy = page.locator('#importPackageAsCopy');
      if (!(await copy.isChecked())) await copy.check();
      assert.equal(await copy.isChecked(), true);
      await page.locator('#upload-file').setInputFiles(packagePath);

      const uploaded = await page.waitForFunction(({ lessonName, previous }) => {
        const prior = new Set(previous);
        for (const row of document.querySelectorAll('.content-upload-table tbody tr')) {
          if (row.querySelector('.asset-title')?.textContent?.trim() !== lessonName) continue;
          const id = row.querySelector('.public-private-toggle[data-tdfid]')?.getAttribute('data-tdfid');
          if (id && !prior.has(id)) return id;
        }
        const error = [...document.querySelectorAll('.admin-status-error, .pending-error .asset-error')]
          .map(node => node.textContent?.trim()).filter(Boolean).join(' ');
        if (error) throw Error(error.slice(0, 500));
        return false;
      }, { lessonName: fixture.lessonName, previous: [...before] }, { timeout: 120000 });
      newTdfId = await uploaded.jsonValue();
      assert.match(newTdfId, /^tdf_[a-f0-9]{24}$/);
    } else {
      newTdfId = fixtures.video.tdfId;
      const ownedRow = page.locator('.content-upload-table tbody tr').filter({
        has: page.locator(`.public-private-toggle[data-tdfid="${newTdfId}"]`),
      });
      await ownedRow.waitFor({ state: 'visible', timeout: 30000 });
      assert.equal((await ownedRow.locator('.asset-title').innerText()).trim(), fixtures.video.name);

      const pendingDownload = page.waitForEvent('download', { timeout: 30000 });
      await ownedRow.locator('#tdf-download-btn').click();
      const download = await pendingDownload;
      await download.saveAs(path.join(runDirectory, 'pre-repair-package.zip'));

      await ownedRow.locator('.manage-media-btn').click();
      await ownedRow.locator('.media-manager-panel').evaluate(panel => new Promise((resolve, reject) => {
        const ready = () => panel.querySelector('.media-file-table')
          || [...panel.querySelectorAll('.media-empty-state .content-upload-empty-text')]
            .some(node => node.textContent?.trim() && node.textContent.trim() !== 'Loading media...');
        if (ready()) return resolve(true);
        const observer = new MutationObserver(() => {
          if (!ready()) return;
          observer.disconnect();
          clearTimeout(deadline);
          resolve(true);
        });
        const deadline = setTimeout(() => {
          observer.disconnect();
          reject(Error('Media manager did not become ready'));
        }, 30000);
        observer.observe(panel, { childList: true, subtree: true, characterData: true });
      }));
      const mediaInput = ownedRow.locator(`.media-file-input[data-tdfid="${newTdfId}"]`);
      await mediaInput.waitFor({ state: 'attached' });
      const mediaRow = ownedRow.locator('.media-file-table tbody tr').filter({ hasText: 'acceptance-video.mp4' });
      if (await mediaRow.count() === 0) {
        await mediaInput.setInputFiles(path.join(sourceDirectory, 'acceptance-video.mp4'));
        await mediaRow.waitFor({ state: 'visible', timeout: 60000 });
      }
      priorVideoSource = await saveVideoSource(page, newTdfId, 'acceptance-video.mp4');
      repairSaved = priorVideoSource !== 'acceptance-video.mp4';
    }

    phase = 'lesson-discovery';
    await page.goto(PRODUCTION_ORIGIN + '/home', { waitUntil: 'domcontentloaded' });
    const launch = page.locator(`.learning-dashboard-row button[data-tdfid="${newTdfId}"]`).filter({ hasText: /^Start$|^Continue$/ });
    await launch.waitFor({ timeout: 30000 });
    assert.equal(await launch.getAttribute('data-lessonname'), fixture.lessonName);
    await launch.click();
    await page.waitForURL(/\/(content|instructions)(?:[/?#]|$)/);

    phase = 'native-video-playback';
    await page.locator('#continueButton, video, .plyr__video-embed iframe').first().waitFor();
    if (await page.locator('#continueButton').isVisible()) await page.locator('#continueButton').click();
    const video = page.locator('video').first();
    await video.waitFor({ state: 'attached', timeout: 30000 });
    assert.equal(await page.locator('.plyr__video-embed iframe').count(), 0, 'External video embed is not allowed for the production fixture');
    const source = await video.evaluate(element => element.currentSrc || element.getAttribute('src') || element.querySelector('source')?.src || '');
    assert.ok(source);
    const sourceUrl = new URL(source, PRODUCTION_ORIGIN);
    assert.equal(sourceUrl.origin, PRODUCTION_ORIGIN);
    const playButton = page.locator('button[data-plyr="play"]:visible').first();
    if (await playButton.isVisible()) await playButton.click();
    else await video.evaluate(element => element.play());
    const playback = await video.evaluate(element => new Promise((resolve, reject) => {
      const deadline = setTimeout(() => { clearInterval(poll); reject(Error('Playback did not advance')); }, 20000);
      const poll = setInterval(() => {
        if (element.currentTime >= 2 && element.readyState >= 2 && !element.error) {
          clearInterval(poll);
          clearTimeout(deadline);
          resolve({ currentTime: element.currentTime, readyState: element.readyState,
            decodedFrames: element.getVideoPlaybackQuality().totalVideoFrames, error: null });
        }
      }, 100);
    }));
    assert.ok(playback.decodedFrames > 0);

    const observedAt = timestamp();
    const receipt = {
      schema: 'mofacts-production-video-fixture-update/v1',
      origin: PRODUCTION_ORIGIN,
      observedAt,
      lessonName: fixture.lessonName,
      oldTdfId: fixtures.video.tdfId,
      newTdfId,
      provisioningMode: mode,
      packageSha256: fixture.packageSha256,
      videoSha256: fixture.videoSha256,
      sourceOrigin: sourceUrl.origin,
      nativeVideo: true,
      playback,
    };
    phase = 'private-binding-update';
    if (mode === 'separate-copy') {
      await replaceFixtureBinding(directory, fixtures, { name: fixture.lessonName, tdfId: newTdfId }, receipt);
    } else {
      await fs.writeFile(path.join(directory, `video-fixture-update-${safeTimestamp()}.json`), JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    }
    await fs.writeFile(path.join(runDirectory, 'result.json'), JSON.stringify({ ...receipt, oldTdfId: '[private]', newTdfId: '[private]' }, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    console.log(JSON.stringify({ state: 'production-video-fixture-provisioned', mode, nativeVideo: true,
      playbackSeconds: playback.currentTime, decodedFrames: playback.decodedFrames }));
  } catch (error) {
    let rollback = 'not-required';
    if (mode === 'repair-existing' && repairSaved && priorVideoSource) {
      phase = 'existing-fixture-rollback';
      try {
        await saveVideoSource(page, fixtures.video.tdfId, priorVideoSource);
        rollback = 'passed';
      } catch {
        rollback = 'failed';
      }
    }
    await fs.writeFile(path.join(runDirectory, 'failure.json'), JSON.stringify({ state: 'failed', phase, observedAt: timestamp(),
      rollback, detail: error.message }, null, 2) + '\n', { flag: 'wx', mode: 0o600 }).catch(() => {});
    throw error;
  } finally {
    try {
      await page.goto(PRODUCTION_ORIGIN + '/home', { waitUntil: 'domcontentloaded', timeout: 10000 });
      if (await page.locator('#userToggle').isVisible()) {
        await page.locator('#userToggle').click();
        await page.locator('[data-home-action="logout"]').click({ timeout: 5000 });
      }
    } catch {
      // Best-effort logout must not hide the owning upload or playback result.
    }
    await context.close();
  }
} catch (error) {
  console.error(`Production video fixture operation failed at ${phase}; private failure evidence is retained.`);
  process.exitCode = 1;
} finally {
  await browser?.close();
}
