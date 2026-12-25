import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyPersonalExport, verifyAcceptance, ACCEPTANCE_CHECKS } from '../acceptance.mjs';
import { CORE_ACCEPTANCE_CHECKS } from '../policy.mjs';

test('export verification checks the downloaded records and account without emitting their contents', () => {
  const headers = ['Anon Student Id', 'Outcome', 'Input', 'Time'];
  const text = '\ufeff' + headers.join('\t') + '\nsynthetic\tCORRECT\t"quoted\tanswer \u03b1 \ud83d\ude80"\t1000\n';
  const bytes = Buffer.from(text, 'utf16le');
  const expected = { identity: 'synthetic', minimumRows: 1,
    requiredEvents: [{ outcome: 'CORRECT', input: 'quoted\tanswer \u03b1 \ud83d\ude80', atOrAfter: '1970-01-01T00:00:00.500Z' }] };
  const result = verifyPersonalExport(bytes, headers, expected);
  assert.equal(result.records, 1); assert.equal(JSON.stringify(result).includes('synthetic'), false);
  assert.throws(() => verifyPersonalExport(bytes, headers, { ...expected, identity: 'another' }), /scope/);
  assert.throws(() => verifyPersonalExport(Buffer.alloc(0), headers, expected));
  assert.throws(() => verifyPersonalExport(Buffer.from(text, 'utf8'), headers, expected), /UTF-16/);
  assert.throws(() => verifyPersonalExport(bytes.subarray(2), headers, expected), /UTF-16/);
  assert.throws(() => verifyPersonalExport(bytes.subarray(0, bytes.length - 1), headers, expected), /UTF-16/);
  assert.throws(() => verifyPersonalExport(Buffer.from([0xff, 0xfe, 0x00, 0xd8]), headers, expected), /encoding/);
  assert.throws(() => verifyPersonalExport(bytes, headers, { ...expected, minimumRows: 2 }));
  assert.throws(() => verifyPersonalExport(bytes, headers, { ...expected, requiredEvents: [{ ...expected.requiredEvents[0], input: 'absent' }] }));
});

test('export scope accepts the bound student SPARC label and rejects another pseudonym', () => {
  const headers = ['Anon Student Id', 'Outcome', 'Input', 'Time'];
  const label = 'a'.repeat(55);
  const rows = '\ufeff' + headers.join('\t') + `\nstudent\tCORRECT\tred\t1000\n${label}\tCORRECT\tblue\t2000\n`;
  const expected = { identity: 'student', sparcPseudonym: label, minimumRows: 2,
    requiredEvents: [{ outcome: 'CORRECT', input: 'red', atOrAfter: '1970-01-01T00:00:00.500Z' }] };
  assert.equal(verifyPersonalExport(Buffer.from(rows, 'utf16le'), headers, expected).records, 2);
  assert.throws(() => verifyPersonalExport(Buffer.from(rows.replace(label, 'b'.repeat(55)), 'utf16le'), headers, expected), /scope/);
  assert.throws(() => verifyPersonalExport(Buffer.from(rows, 'utf16le'), headers, { ...expected, sparcPseudonym: 'student' }), /pseudonym/);
});

test('health alone, stale browser checks and unverified exports cannot close acceptance', () => {
  const context = { target: 'production', revision: 'a'.repeat(40), deployedAt: '2026-01-01T00:00:00Z',
    fingerprint: 'b'.repeat(64), exportResult: { state: 'personal-export-verified', sha256: 'c'.repeat(64) },
    expectedEvidence: { readinessSha256: 'd'.repeat(64), hostSha256: 'e'.repeat(64), policySha256: 'f'.repeat(64) } };
  const value = { kind: 'operator-observed-release-acceptance', target: 'production', applicationRevision: context.revision,
    technicalFingerprint: context.fingerprint, exportSha256: context.exportResult.sha256, evidence: context.expectedEvidence,
    checks: ACCEPTANCE_CHECKS.map(id => ({ id, status: 'PASS', observedAt: '2026-01-01T01:00:00Z' })) };
  assert.equal(verifyAcceptance(value, context).state, 'operator-acceptance-verified');
  const core = { ...value, checks: value.checks.filter(row => CORE_ACCEPTANCE_CHECKS.includes(row.id)) };
  assert.equal(verifyAcceptance(core, { ...context, requiredChecks: CORE_ACCEPTANCE_CHECKS }).state, 'operator-acceptance-verified');
  assert.throws(() => verifyAcceptance(core, context), /coverage/);
  assert.throws(() => verifyAcceptance(core, { ...context, requiredChecks: CORE_ACCEPTANCE_CHECKS.filter(id => id !== 'response-save') }), /coverage/);
  assert.throws(() => verifyAcceptance({ ...value, checks: value.checks.slice(0, 1) }, context));
  assert.throws(() => verifyAcceptance(value, { ...context, exportResult: null }));
  assert.throws(() => verifyAcceptance({ ...value, evidence: { ...value.evidence, hostSha256: '0'.repeat(64) } }, context), /identity/);
  assert.throws(() => verifyAcceptance({ ...value, checks: value.checks.map(row => ({ ...row, observedAt: '2025-01-01T00:00:00Z' })) }, context));
  assert.throws(() => verifyAcceptance({ ...value, checks: value.checks.map(row => ({ ...row, status: 'FAIL' })) }, context));
});
