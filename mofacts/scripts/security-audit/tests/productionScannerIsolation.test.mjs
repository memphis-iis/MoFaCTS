import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TEST_INPUTS } from '../qualification/testInputs.mjs';
import test from 'node:test';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const retained = '09f0c32fc2af6d220c699dd805133df3c0507c2e';
const source = name => execFileSync('git', ['-C', root, 'show', `${retained}:${name}`],
  { encoding: 'utf8', maxBuffer: 1024 * 1024 });

test('obsolete V1 workflow is absent from active triggers and captured test inputs', () => {
  assert.equal(fs.existsSync(new URL('../../../../.github/workflows/production-security-audit.yml', import.meta.url)), false);
  assert.equal(TEST_INPUTS.some(([name]) => name === '.github/workflows/production-security-audit.yml'), false);
  const directory = new URL('../../../../.github/workflows/', import.meta.url);
  for (const name of fs.readdirSync(directory).filter(name => /\.ya?ml$/.test(name))) {
    const workflow = fs.readFileSync(new URL(name, directory), 'utf8');
    assert.equal(workflow.includes(retained), false);
    assert.doesNotMatch(workflow, /scripts\/security-audit\/production-auth-audit\.mjs|internal\/security-audits\/v1/);
  }
});

test('retired scanner source stays in immutable history without an active executable copy', () => {
  for (const name of ['external-audit.mjs', 'production-auth-audit.mjs', 'repository-audit.mjs', 'assemble-report.mjs',
    'internal-audit-contract.mjs', 'composite-exposure.mjs', 'write-internal-execution-error.mjs',
    'upload-report.mjs', 'encrypt-report.mjs', 'assert-execution-complete.mjs']) {
    assert.equal(fs.existsSync(new URL(`../${name}`, import.meta.url)), false);
    assert(source(`mofacts/scripts/security-audit/${name}`).length > 0);
  }
  assert.match(source('mofacts/scripts/security-audit/upload-report.mjs'), /\/internal\/security-audits\/v1/);
});

test('supported capture retains current V2 owners and release orchestration', () => {
  for (const required of ['.github/workflows/staging2-audit-access.yml', '.github/workflows/staging2-security-audit-v2.yml',
    'deploy/security-audit/host-audit-v2.sh', 'deploy/release']) {
    assert(TEST_INPUTS.some(([file]) => file === required));
  }
});
