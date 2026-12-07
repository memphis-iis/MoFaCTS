import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createReadinessEvidence, deploymentContext } from './acceptance-evidence.mjs';
import { parseManifest, sha256 } from '../release/manifest.mjs';

const require = createRequire(new URL('../../mofacts/package.json', import.meta.url));
const { chromium } = require('playwright');
const [privateRoot, operationPath] = process.argv.slice(2);
let browser; let input;
try {
  if (!path.isAbsolute(privateRoot || '') || !path.isAbsolute(operationPath || '')) throw Error('Exact private and operation paths required');
  const chunks = []; let length = 0;
  for await (const chunk of process.stdin) { length += chunk.length; if (length > 16384) throw Error('Input exceeds bound'); chunks.push(chunk); }
  input = JSON.parse(Buffer.concat(chunks).toString('utf8')); chunks.forEach(chunk => chunk.fill(0));
  const account = JSON.parse(await fs.readFile(path.join(privateRoot, 'admin-account.json'), 'utf8'));
  if (account.origin !== 'https://mofacts.optimallearning.org' || account.username !== input.username
    || account.administratorOnly !== true || typeof input.password !== 'string' || input.password.length < 8) throw Error('Production administrator binding mismatch');
  const operationBytes = await fs.readFile(operationPath);
  const loaded = { manifest: parseManifest(JSON.parse(operationBytes.toString('utf8'))), manifestSha256: sha256(operationBytes) };
  const operation = loaded.manifest;
  const deployment = JSON.parse(await fs.readFile(path.join(operation.evidenceDirectory, 'deployment-result.json'), 'utf8'));
  const context = deploymentContext(loaded, deployment);
  browser = await chromium.launch({ headless: true, timeout: 15000 });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(20000); page.setDefaultNavigationTimeout(30000);
  const response = await page.goto(account.origin + '/auth/login', { waitUntil: 'domcontentloaded' });
  if (response.status() !== 200 || new URL(page.url()).origin !== account.origin) throw Error('Production administrator login page unavailable');
  await page.locator('#signInUsername').fill(input.username);
  await page.locator('#password').fill(input.password);
  input.password = '';
  await page.locator('#signInButton').click();
  await page.waitForURL(account.origin + '/home');
  await page.goto(account.origin + '/admin/tests', { waitUntil: 'domcontentloaded' });
  await page.locator('.run-deployment-readiness[aria-busy="false"]').click();
  const rows = page.locator('#deployment-readiness-output .admin-readiness-table tbody tr');
  await rows.nth(10).waitFor();
  await page.waitForFunction(() => {
    const values = [...document.querySelectorAll('#deployment-readiness-output .admin-readiness-table tbody tr')];
    return values.length === 11 && values.every(row => row.classList.contains('table-success'));
  });
  const checks = await rows.locator('td:first-child').allTextContents();
  const evidence = createReadinessEvidence({ checks: checks.map(value => value.trim()), observedAt: new Date().toISOString() }, context);
  const destination = path.join(operation.evidenceDirectory, 'readiness-ui-observation.json');
  await fs.writeFile(destination, JSON.stringify(evidence, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  await page.goto(account.origin + '/home', { waitUntil: 'domcontentloaded' });
  await page.locator('#userToggle').click();
  await page.locator('[data-home-action="logout"]').click();
  await page.waitForURL(account.origin + '/');
  process.stdout.write(JSON.stringify({ state: 'production-administrator-readiness-passed', checks: evidence.checks.length,
    observedAt: evidence.observedAt }) + '\n');
} catch (error) {
  process.stderr.write(`Production administrator readiness failed: ${error.message}\n`); process.exitCode = 1;
} finally { input && (input.password = ''); await browser?.close(); }
