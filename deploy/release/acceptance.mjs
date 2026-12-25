import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { sha256 } from './manifest.mjs';
import { CORE_ACCEPTANCE_CHECKS, FEATURE_ACCEPTANCE_CHECKS } from './policy.mjs';
const require = createRequire(new URL('../../mofacts/package.json', import.meta.url));
const Papa = require('papaparse');
const { parseExpressionAt } = require('acorn');

export const ACCEPTANCE_CHECKS = Object.freeze([...CORE_ACCEPTANCE_CHECKS, ...FEATURE_ACCEPTANCE_CHECKS]);

export function exportHeaders(repository, revision) {
  if (!/^[a-f0-9]{40}$/.test(revision)) throw Error('Exact released source required');
  const source = execFileSync('git', ['-C', repository, 'show', `${revision}:mofacts/common/Definitions.ts`],
    { encoding: 'utf8', maxBuffer: 1024 * 1024 });
  const marker = /export const outputFields\s*=\s*/.exec(source);
  if (!marker) throw Error('Released export schema unavailable');
  const expression = parseExpressionAt(source, marker.index + marker[0].length, { ecmaVersion: 'latest' });
  if (expression.type !== 'ArrayExpression' || expression.elements.some(row => row?.type !== 'Literal' || typeof row.value !== 'string')) {
    throw Error('Released export schema needs explicit review');
  }
  return expression.elements.map(row => row.value.replace(/^Condition Name[a-d]$/, 'Condition Name').replace(/^Condition Type[a-d]$/, 'Condition Type'));
}

export function verifyPersonalExport(bytes, headers, expected) {
  if (!Buffer.isBuffer(bytes) || bytes.length === 0 || bytes.length > 16 * 1024 ** 2 || !expected
    || typeof expected.identity !== 'string' || !expected.identity || !Number.isSafeInteger(expected.minimumRows)
    || expected.minimumRows < 1 || !Array.isArray(expected.requiredEvents) || !expected.requiredEvents.length) throw Error('Private export expectation required');
  if (expected.sparcPseudonym !== undefined && (typeof expected.sparcPseudonym !== 'string'
    || !/^[a-f0-9]{55}$/.test(expected.sparcPseudonym) || expected.sparcPseudonym === expected.identity)) {
    throw Error('Invalid bound SPARC export pseudonym');
  }
  // Match the personal-history download contract. Hash the original bytes.
  if (bytes.length < 2 || bytes.length % 2 !== 0 || bytes[0] !== 0xff || bytes[1] !== 0xfe) {
    throw Error('Personal export must be BOM-marked UTF-16 little-endian TSV');
  }
  const parsed = Papa.parse(new TextDecoder('utf-16le', { fatal: true }).decode(bytes), { delimiter: '\t', skipEmptyLines: true });
  const [observed, ...rows] = parsed.data;
  if (parsed.errors.length || JSON.stringify(observed) !== JSON.stringify(headers) || rows.length < expected.minimumRows
    || rows.some(row => row.length !== headers.length)) throw Error('Export schema or records do not match the released contract');
  const column = name => {
    const index = headers.indexOf(name); if (index < 0) throw Error('Required export column missing'); return index;
  };
  const identityColumn = column('Anon Student Id');
  if (rows.some(row => row[identityColumn] !== expected.identity && row[identityColumn] !== expected.sparcPseudonym)) {
    throw Error('Personal export account scope differs');
  }
  for (const event of expected.requiredEvents) {
    if (!event || !Number.isFinite(Date.parse(event.atOrAfter)) || !['CORRECT', 'INCORRECT'].includes(event.outcome)
      || typeof event.input !== 'string') throw Error('Invalid observed trial expectation');
    if (!rows.some(row => row[column('Outcome')] === event.outcome && row[column('Input')] === event.input
      && Number(row[column('Time')]) >= Date.parse(event.atOrAfter))) throw Error('Observed trial is absent from personal export');
  }
  return { state: 'personal-export-verified', sha256: sha256(bytes), bytes: bytes.length, columns: headers.length,
    records: rows.length, observedTrialsMatched: expected.requiredEvents.length };
}

export function verifyAcceptance(value, { target, revision, deployedAt, fingerprint, exportResult, requiredChecks = ACCEPTANCE_CHECKS,
  expectedEvidence }) {
  if (!Array.isArray(requiredChecks) || new Set(requiredChecks).size !== requiredChecks.length
    || CORE_ACCEPTANCE_CHECKS.some(id => !requiredChecks.includes(id))
    || requiredChecks.some(id => !ACCEPTANCE_CHECKS.includes(id))) throw Error('Invalid required acceptance coverage');
  if (!value || value.kind !== 'operator-observed-release-acceptance' || value.target !== target
    || value.applicationRevision !== revision || value.technicalFingerprint !== fingerprint
    || !Number.isFinite(Date.parse(deployedAt)) || !Array.isArray(value.checks)
    || value.checks.length !== requiredChecks.length || new Set(value.checks.map(row => row.id)).size !== value.checks.length) {
    throw Error('Acceptance identity or coverage is incomplete');
  }
  for (const id of requiredChecks) {
    const row = value.checks.find(row => row.id === id);
    if (!row || row.status !== 'PASS' || !Number.isFinite(Date.parse(row.observedAt))
      || Date.parse(row.observedAt) < Date.parse(deployedAt) || Date.parse(row.observedAt) > Date.now()) throw Error('Acceptance check is missing, failed or stale');
  }
  if (exportResult?.state !== 'personal-export-verified' || value.exportSha256 !== exportResult.sha256) throw Error('Verified private export required');
  if (expectedEvidence && !isDeepStrictEqual(value.evidence, expectedEvidence)) throw Error('Acceptance evidence identity differs');
  return { state: 'operator-acceptance-verified', target, applicationRevision: revision, technicalFingerprint: fingerprint,
    checks: value.checks.map(({ id, status, observedAt }) => ({ id, status, observedAt })), export: exportResult,
    ...(expectedEvidence ? { evidence: expectedEvidence } : {}) };
}
