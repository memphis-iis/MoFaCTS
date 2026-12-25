import './tests/applicationMeteorRegistration.test.mjs';
import './tests/uploadBoundary.test.mjs';
import './tests/catalogRegistry.test.mjs';
import './tests/verificationBundle.test.mjs';
import './tests/meteorCaseEvidence.test.mjs';
import './tests/composeVerificationBundle.test.mjs';
import './tests/assemblyV2.test.mjs';
import './tests/reportV2.test.mjs';
import './tests/ingestionV2.test.mjs';
import './tests/reportStorageV2.test.mjs';
import './tests/reportPresentationV2.test.mjs';
import './tests/receiverIdentity.test.mjs';
import './tests/receiverCompositionV2.test.mjs';
import './tests/receiverRelease.test.mjs';
import './tests/httpV2.test.mjs';
import './tests/producerFilesV2.test.mjs';
import './tests/udpExposureV2.test.mjs';
import './tests/hostObservationsV2.test.mjs';
import './tests/hostCollectorV2.test.mjs';
import './tests/checkCiDependencies.test.mjs';
import './tests/hostMongoRoles.test.mjs';
import './tests/hostSidecarPolicy.test.mjs';
import './tests/hostExposure.test.mjs';
import './tests/staging2Access.test.mjs';
import './tests/recoveryTransfer.test.mjs';
import '../mongoReadConcernRole.test.cjs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

import { historicalScannerSource, historicalScannerModule } from './tests/helpers/historicalScanner.mjs';
const {
  canonicalJson,
  control,
  finalizeReport,
  isExecutionErrorControl,
  sanitizedMetrics,
  sanitizedText,
  section,
} = await historicalScannerModule('audit-lib.mjs');
const { resolveCompositeUdpExposure } = await historicalScannerModule('composite-exposure.mjs');
// Historical V1 behavior only; current passwordless policy lives in the source catalog.
const { passwordlessContainmentOutcomes } = await historicalScannerModule('authentication-probes.mjs');
import {
  boundedBuildExposureObservations,
  classifyDevelopmentDependencyPosture,
} from './dependency-posture.mjs';
const {
  INTERNAL_CONTROL_DEFINITIONS,
  INTERNAL_EXECUTION_CATEGORIES,
  internalExecutionError,
} = await historicalScannerModule('internal-audit-contract.mjs');
import {
  boundedGitleaksObservations,
  boundedNpmAuditObservations,
  boundedNpmFindings,
  boundedTrivyObservations,
  classifyUdpPortStates,
  developmentOnlyNpmFindings,
  findCanaryLeaks,
  countPotentialSensitiveLogStatements,
  parseNmapOpenPorts,
  parseNmapPortStates,
  parseNmapTlsCipherReport,
  parseNpmAuditVulnerabilityCount,
  npmAuditFindings,
  parseTrivyHighCritical,
} from './scanner-parsers.mjs';
import {
  decryptReportEnvelope,
  encryptReportBuffer,
  verifyCanonicalReportDigest,
} from './report/reportCrypto.mjs';
import {
  assertUniqueSemanticProbeIds,
  classifyAuthenticationTiming,
  classifyEnumeration,
  routeProbePassed,
  selectExpiredResetLink,
  semanticAuthorizationProbeId,
  throttleResultCategory,
  throttleWasObserved,
} from './authentication-probes.mjs';

const repositoryRoot = fileURLToPath(new URL('../../../', import.meta.url));

test('Meteor builder resolves the public uWebSockets repository over HTTPS without changing its ref', () => {
  const recipe = fs.readFileSync(path.join(repositoryRoot, 'Dockerfile'), 'utf8');
  const stage = recipe.split(' AS meteor_builder')[1].split('\nFROM ')[0];
  const settings = [...stage.matchAll(/git config --global --add (url\.\S+\.insteadOf) (\S+)/g)];
  assert.equal(settings.length, 2);
  assert.ok(stage.indexOf('git config --global') < stage.indexOf('meteor update --npm'));
  const args = settings.flatMap((match) => ['-c', `${match[1]}=${match[2]}`]);
  const url = 'https://github.com/unetworking/uWebSockets.js.git';
  for (const source of [url, 'ssh://git@github.com/unetworking/uWebSockets.js.git', 'git@github.com:unetworking/uWebSockets.js.git']) {
    assert.equal(execFileSync('git', [...args, 'ls-remote', '--get-url', source], { encoding: 'utf8' }).trim(), url);
    assert.equal(execFileSync('git', [...args, 'ls-remote', '--get-url', `${source}#v20.66.0`], { encoding: 'utf8' }).trim(), `${url}#v20.66.0`);
  }
  const unrelated = 'ssh://git@github.com/another/repository.git';
  assert.equal(execFileSync('git', [...args, 'ls-remote', '--get-url', unrelated], { encoding: 'utf8' }).trim(), unrelated);
  // Deny HTTPS before network access: failure must remain failure, not use SSH.
  assert.throws(() => execFileSync('git', [...args, '-c', 'protocol.https.allow=never', 'ls-remote',
    'ssh://git@github.com/unetworking/uWebSockets.js.git'], { stdio: 'pipe' }),
  (error) => error.status !== 0 && error.stderr.toString().includes("transport 'https' not allowed"));
});

function runtimeSourceFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) return runtimeSourceFiles(absolutePath);
    if (!/\.(?:[cm]?js|tsx?|svelte)$/.test(entry.name) || /\.(?:test|spec)\.[^.]+$/.test(entry.name)) return [];
    return [absolutePath];
  });
}

function scriptBodies(filePath, source) {
  if (!filePath.endsWith('.svelte')) return [source];
  return [...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((match) => match[1] || '');
}

function dynamicEvaluationSites(filePath) {
  const source = fs.readFileSync(filePath, 'utf8');
  const findings = [];
  for (const body of scriptBodies(filePath, source)) {
    const sourceFile = ts.createSourceFile(filePath, body, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const visit = (node) => {
      if (ts.isNewExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'Function') {
        findings.push(`${path.relative(repositoryRoot, filePath)}:new Function`);
      }
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'Function') {
        findings.push(`${path.relative(repositoryRoot, filePath)}:Function`);
      }
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'eval') {
        findings.push(`${path.relative(repositoryRoot, filePath)}:eval`);
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }
  return findings;
}

test('canonical reports hash deterministically and exclude the digest from its payload', () => {
  const sections = Object.fromEntries(['external', 'authentication', 'internal', 'repository'].map((sectionId) => [
    sectionId, { sectionId, status: 'NOT_APPLICABLE', controls: [] },
  ]));
  const input = {
    schema: 'SecurityAuditReportV1', reportId: 'audit-12345678', reportType: 'full',
    startedAt: '2026-01-01T00:00:00.000Z', completedAt: '2026-01-01T00:01:00.000Z',
    target: 'https://mofacts.optimallearning.org', sourceRevision: 'abcdef0', productionImage: `sha256:${'b'.repeat(64)}`,
    toolVersions: { node: '24.15.0' }, sections, executionErrors: [],
  };
  const report = finalizeReport(input);
  const { digestSha256, ...payload } = report;
  assert.equal(digestSha256, crypto.createHash('sha256').update(canonicalJson(payload)).digest('hex'));
  assert.equal(finalizeReport(input).digestSha256, digestSha256);
});

test('redaction removes emails and credential-shaped evidence', () => {
  const result = sanitizedText('user@example.org password=hunter2 Authorization:Bearer-value');
  assert.doesNotMatch(result, /user@example\.org|hunter2|Bearer-value/);
  assert.deepEqual(sanitizedMetrics({ count: 2, passwordValue: 'no', note: 'user@example.org' }), {
    count: 2,
    note: '[redacted-email]',
  });
});

test('nmap parser handles passing, vulnerable, malformed, and missing output', () => {
  const prefix = '<?xml version="1.0"?><nmaprun><host><address addr="192.0.2.2" addrtype="ipv4"/><ports>';
  assert.deepEqual(parseNmapOpenPorts(`${prefix}</ports></host></nmaprun>`), []);
  assert.deepEqual(parseNmapOpenPorts(`${prefix}<port protocol="tcp" portid="6379"><state state="open"/></port></ports></host></nmaprun>`), ['192.0.2.2/tcp/6379']);
  const udp = parseNmapPortStates(`${prefix}<port protocol="udp" portid="53"><state state="open|filtered" reason="no-response"/></port><port protocol="udp" portid="443"><state state="closed"/></port></ports></host></nmaprun>`);
  assert.deepEqual(udp, [
    { endpoint: '192.0.2.2/udp/53', state: 'open|filtered', reason: 'no-response' },
    { endpoint: '192.0.2.2/udp/443', state: 'closed' },
  ]);
  assert.deepEqual(parseNmapOpenPorts(`${prefix}<port protocol="udp" portid="53"><state state="open|filtered"/></port></ports></host></nmaprun>`), []);
  assert.throws(() => parseNmapOpenPorts('<nmaprun>'));
  assert.throws(() => parseNmapOpenPorts(undefined));
});

test('TLS cipher parser ignores NULL compression but rejects weak cipher entries and malformed output', () => {
  const strong = `| ssl-enum-ciphers:\n|   TLSv1.2:\n|     ciphers:\n|       TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256 (ecdh_x25519) - A\n|     compressors:\n|       NULL\n|_  least strength: A`;
  assert.deepEqual(parseNmapTlsCipherReport(strong), { cipherCount: 1, weakCipherCount: 0 });
  const weak = `| ssl-enum-ciphers:\n|   TLSv1.2:\n|     ciphers:\n|       TLS_RSA_WITH_NULL_SHA (rsa 2048) - F\n|_  least strength: F`;
  assert.deepEqual(parseNmapTlsCipherReport(weak), { cipherCount: 1, weakCipherCount: 1 });
  assert.throws(() => parseNmapTlsCipherReport('| ssl-enum-ciphers:\n| compressors:\n| NULL'));
  assert.throws(() => parseNmapTlsCipherReport(undefined));
});

test('UDP classification distinguishes closed, open, inconclusive, and incomplete scans', () => {
  const closed = [{ endpoint: '192.0.2.2/udp/53', state: 'closed' }];
  assert.equal(classifyUdpPortStates(closed, 1).status, 'PASS');
  assert.equal(classifyUdpPortStates([{ ...closed[0], state: 'open' }], 1).status, 'FAIL');
  assert.equal(classifyUdpPortStates([{ ...closed[0], state: 'open|filtered' }], 1).status, 'ERROR');
  assert.deepEqual(classifyUdpPortStates([{ ...closed[0], state: 'open|filtered' }], 1).inconclusiveEndpoints,
    ['192.0.2.2/udp/53 state=open|filtered']);
  assert.deepEqual(classifyUdpPortStates([{ ...closed[0], state: 'open|filtered', reason: 'no-response' }], 1).inconclusiveEndpoints,
    ['192.0.2.2/udp/53 state=open|filtered reason=no-response']);
  assert.equal(classifyUdpPortStates([], 1).status, 'ERROR');
  assert.equal(classifyUdpPortStates([closed[0], closed[0]], 2).status, 'ERROR');
  assert.throws(() => classifyUdpPortStates(null, 1));
});

test('composite UDP exposure resolves silence only with complete host evidence', () => {
  const externalUdp = (status, metrics = {}) => section('external', [control(
    'external.public-udp-ports',
    'Selected UDP ports are closed',
    status,
    'HIGH',
    status === 'ERROR' ? 'External UDP probes were inconclusive.' : 'External UDP probe result.',
    { observations: ['inconclusive-endpoint: 192.0.2.2/udp/53 state=open|filtered reason=no-response'], metrics },
  )]);
  const internalUdp = ({ listeners = 0, firewallAllows = 0, publications = 0, active = true, deny = true } = {}) => (
    section('internal', [
      control('internal.listening-sockets', 'listeners', listeners ? 'FAIL' : 'PASS', 'HIGH', 'listener evidence', {
        metrics: { unexpectedUdpListenerCount: listeners },
      }),
      control('internal.firewall', 'firewall', active && deny && !firewallAllows ? 'PASS' : 'FAIL', 'HIGH', 'firewall evidence', {
        metrics: { unexpectedUdpAllowRuleCount: firewallAllows, firewallActive: active, defaultDenyInbound: deny },
      }),
      control('internal.docker-ports', 'docker', publications ? 'FAIL' : 'PASS', 'HIGH', 'Docker evidence', {
        metrics: { unexpectedUdpPublicationCount: publications },
      }),
    ])
  );

  const silent = externalUdp('ERROR', { inconclusive: true, inconclusivePortCount: 7 });
  const resolved = resolveCompositeUdpExposure(silent, internalUdp());
  assert.equal(resolved.status, 'PASS');
  assert.equal(resolved.controls[0].status, 'PASS');
  assert.equal(resolved.controls[0].evidence.metrics.inconclusivePortCount, 7);
  assert.equal(resolved.controls[0].evidence.metrics.internalEvidenceComplete, true);

  assert.equal(resolveCompositeUdpExposure(silent, internalUdp({ listeners: 1 })).controls[0].status, 'FAIL');
  assert.equal(resolveCompositeUdpExposure(silent, internalUdp({ firewallAllows: 1 })).controls[0].status, 'FAIL');
  assert.equal(resolveCompositeUdpExposure(silent, internalUdp({ publications: 1 })).controls[0].status, 'FAIL');
  assert.equal(resolveCompositeUdpExposure(silent, internalUdp({ active: false })).controls[0].status, 'FAIL');

  const externallyClosedButContradicted = resolveCompositeUdpExposure(
    externalUdp('PASS', { closedSelectedUdpPortCount: 7 }),
    internalUdp({ deny: false }),
  );
  assert.equal(externallyClosedButContradicted.controls[0].status, 'FAIL');

  const missingHostEvidence = resolveCompositeUdpExposure(silent, section('internal', []));
  assert.equal(missingHostEvidence.controls[0].status, 'ERROR');
  assert.equal(missingHostEvidence.controls[0].evidence.metrics.internalEvidenceComplete, false);

  const confirmedOpen = externalUdp('FAIL', { openSelectedUdpPortCount: 1 });
  assert.equal(resolveCompositeUdpExposure(confirmedOpen, internalUdp()).controls[0].status, 'FAIL');

  const scannerFailure = externalUdp('ERROR', { inconclusive: false });
  assert.equal(resolveCompositeUdpExposure(scannerFailure, internalUdp()).controls[0].status, 'ERROR');
});

test('authentication timing classification uses paired robust samples and rejects malformed evidence', () => {
  const passing = classifyAuthenticationTiming(
    [900, 910, 920, 930, 940],
    [880, 900, 910, 920, 930],
    [100, 110],
    [105, 115],
  );
  assert.equal(passing.status, 'PASS');
  assert.equal(passing.login.differentialMs, 10);
  const failing = classifyAuthenticationTiming(
    [900, 910, 920, 930, 940],
    [80, 90, 100, 110, 120],
    [100, 110],
    [105, 115],
  );
  assert.equal(failing.status, 'FAIL');
  const inconclusive = classifyAuthenticationTiming(
    [1000, 1000, 1000, 10, 10],
    [0, 0, 0, 900, 900],
    [100, 110],
    [105, 115],
  );
  assert.equal(inconclusive.status, 'ERROR');
  assert.equal(inconclusive.login.dominantDirectionCount, 3);
  assert.equal(inconclusive.login.requiredDirectionCount, 4);
  assert.throws(() => classifyAuthenticationTiming([1], [1], [1], [1]));
});

test('inconclusive controls remain visible without becoming execution failures or severity findings', () => {
  const inconclusive = {
    status: 'ERROR', severity: 'HIGH', evidence: { summary: 'No conclusive response.', metrics: { inconclusive: true } },
  };
  assert.equal(isExecutionErrorControl(inconclusive), false);
  assert.equal(isExecutionErrorControl({ ...inconclusive, evidence: { summary: 'Tool failed.' } }), true);
  const sections = { external: { controls: [inconclusive] } };
  const report = finalizeReport({ sections });
  assert.equal(report.counts.error, 1);
  assert.equal(report.counts.high, 0);
});

test('dependency parsers never turn incomplete evidence into a pass', () => {
  assert.equal(parseNpmAuditVulnerabilityCount({ metadata: { vulnerabilities: { high: 0, critical: 0 } } }), 0);
  assert.equal(parseNpmAuditVulnerabilityCount({ metadata: { vulnerabilities: { high: 2, critical: 1 } } }), 3);
  assert.throws(() => parseNpmAuditVulnerabilityCount({}));
  assert.deepEqual(parseTrivyHighCritical({ Results: [{ Vulnerabilities: [] }] }), []);
  assert.deepEqual(parseTrivyHighCritical({ Results: [{ Target: '/app/package-lock.json', Class: 'lang-pkgs', Vulnerabilities: [{ Severity: 'CRITICAL' }] }] }), [
    { Severity: 'CRITICAL', auditTarget: '/app/package-lock.json', auditClass: 'lang-pkgs' },
  ]);
  assert.throws(() => parseTrivyHighCritical({}));
});

test('repository findings expose bounded identifiers without raw scanner evidence', () => {
  assert.deepEqual(boundedGitleaksObservations([
    { RuleID: 'generic-api-key', File: 'mofacts/server/example.test.ts', Secret: 'must-not-appear' },
  ]), ['gitleaks.generic-api-key: mofacts/server/example.test.ts:unknown commit=unknown']);
  assert.deepEqual(boundedNpmAuditObservations({
    vulnerabilities: {
      transitive: { severity: 'moderate', isDirect: false },
      direct: { severity: 'high', isDirect: true },
    },
  }), [
    'npm.direct: severity=high, direct=yes',
    'npm.transitive: severity=moderate, direct=no',
  ]);
  assert.deepEqual(boundedNpmFindings(npmAuditFindings({
    vulnerabilities: {
      direct: {
        severity: 'high',
        isDirect: true,
        via: [{ source: 1234567, title: 'bounded advisory metadata' }, 'transitive-package'],
      },
    },
  })), ['npm.direct: severity=high, direct=yes']);
  assert.deepEqual(npmAuditFindings({
    vulnerabilities: {
      direct: { severity: 'high', isDirect: true, via: [{ source: 1234567 }, { source: 'GHSA-test' }] },
    },
  })[0].advisoryIds, ['1234567', 'GHSA-test']);
  assert.deepEqual(boundedTrivyObservations([
    { VulnerabilityID: 'CVE-2026-1234', PkgName: 'runtime-lib', InstalledVersion: '1.0.0', Severity: 'HIGH', FixedVersion: '2.0.0', auditTarget: '/app/package-lock.json', auditClass: 'lang-pkgs' },
  ]), ['trivy.CVE-2026-1234: package=runtime-lib, installed=1.0.0, fixed=2.0.0, severity=HIGH, class=lang-pkgs, target=/app/package-lock.json']);
  assert.throws(() => boundedGitleaksObservations([{ RuleID: 'generic-api-key' }]));
  assert.throws(() => boundedNpmAuditObservations({}));
  assert.throws(() => boundedTrivyObservations([{ VulnerabilityID: 'CVE-2026-1234' }]));
});

test('development dependency findings exclude runtime packages without mutating source order', () => {
  const all = [
    { name: 'dev-only', severity: 'high', direct: true, advisoryIds: ['1234567'] },
    { name: 'runtime', severity: 'moderate', direct: false, advisoryIds: ['7654321'] },
  ];
  const runtime = [{ name: 'runtime', severity: 'moderate', direct: false, advisoryIds: ['7654321'] }];
  assert.deepEqual(developmentOnlyNpmFindings(all, runtime), [all[0]]);
  boundedNpmFindings(all);
  assert.deepEqual(all.map((finding) => finding.name), ['dev-only', 'runtime']);
});

test('development advisories are informational unless a reviewed build exposure matches exactly', () => {
  const findings = [{ name: '@rspack/cli', severity: 'moderate', direct: true, advisoryIds: ['1234567'] }];
  const emptyPolicy = { schema: 'DevelopmentDependencyExposurePolicyV1', confirmedBuildExposures: [] };
  assert.deepEqual(classifyDevelopmentDependencyPosture(findings, emptyPolicy, 'application'), {
    status: 'PASS',
    severity: 'INFO',
    confirmed: [],
    maintenanceAdvisoryPackageCount: 1,
  });

  const reviewedPolicy = {
    schema: 'DevelopmentDependencyExposurePolicyV1',
    confirmedBuildExposures: [{
      lockfile: 'application',
      package: '@rspack/cli',
      advisoryId: '1234567',
      rationaleId: 'ci-untrusted-input-rce',
    }],
  };
  const confirmed = classifyDevelopmentDependencyPosture(findings, reviewedPolicy, 'application');
  assert.equal(confirmed.status, 'FAIL');
  assert.equal(confirmed.severity, 'MEDIUM');
  assert.deepEqual(boundedBuildExposureObservations(confirmed.confirmed), [
    'confirmed-build-exposure.@rspack/cli: advisory=1234567, rationale=ci-untrusted-input-rce',
  ]);
  assert.equal(classifyDevelopmentDependencyPosture(findings, reviewedPolicy, 'sidecar-mongo').status, 'PASS');
  assert.throws(() => classifyDevelopmentDependencyPosture(findings, {}, 'application'));
  assert.throws(() => classifyDevelopmentDependencyPosture(
    findings,
    { schema: 'DevelopmentDependencyExposurePolicyV1', confirmedBuildExposures: [{}] },
    'application',
  ));
  assert.throws(() => classifyDevelopmentDependencyPosture(
    findings,
    {
      ...reviewedPolicy,
      confirmedBuildExposures: [
        reviewedPolicy.confirmedBuildExposures[0],
        reviewedPolicy.confirmedBuildExposures[0],
      ],
    },
    'application',
  ));
});

test('canary scanning detects retained secrets without emitting their values', () => {
  const canary = 'AUDIT-CANARY-123456';
  assert.equal(findCanaryLeaks(['safe', `payload:${canary}`], [canary]).length, 1);
  assert.deepEqual(findCanaryLeaks(['safe'], [canary]), []);
});

test('sensitive log scanning distinguishes safe summaries from personal identifiers', () => {
  assert.equal(countPotentialSensitiveLogStatements("serverConsole('count', resultCount);"), 0);
  assert.equal(countPotentialSensitiveLogStatements("serverConsole('Password reset completed successfully');"), 0);
  assert.equal(countPotentialSensitiveLogStatements("serverConsole('reset', normalizedEmail.canonical);"), 1);
  assert.throws(() => countPotentialSensitiveLogStatements(null));
});

test('production authentication policy uses ambiguous errors and a 30-day session maximum', () => {
  const source = fs.readFileSync(new URL('../../server/startup/serverStartup.ts', import.meta.url), 'utf8');
  const timingDefense = fs.readFileSync(new URL('../../server/lib/passwordTimingDefense.ts', import.meta.url), 'utf8');
  const authMethods = fs.readFileSync(new URL('../../server/methods/authMethods.ts', import.meta.url), 'utf8');
  assert.match(source, /Accounts as any\)\.config\(\{[\s\S]*?loginExpirationInDays:\s*30,/);
  assert.match(source, /Accounts as any\)\.config\(\{[\s\S]*?ambiguousErrorMessages:\s*true,/);
  assert.match(source, /_selectorForFastCaseInsensitiveLookup[\s\S]*?fields: \{ _id: 1 \}[\s\S]*?limit: 2/);
  assert.match(source, /_checkPasswordAsync[\s\S]*?equalizeFailedPasswordAttempt\(attempt\.user, password, loginQuery\)/);
  assert.match(source, /method_handlers[\s\S]*?wrapPasswordLoginMethodWithResponseEnvelope/);
  assert.match(timingDefense, /checkPasswordAsync\(DECOY_BCRYPT_USER, password\)[\s\S]*?checkPasswordAsync\(DECOY_ARGON2_USER, password\)/);
  assert.match(timingDefense, /FAILED_PASSWORD_RESPONSE_MIN_MS = 1100/);
  assert.match(timingDefense, /FAILED_PASSWORD_RESPONSE_MAX_MS = 1300/);
  assert.match(timingDefense, /cryptoRandomInt/);
  assert.match(timingDefense, /setTimeout/);
  assert.match(authMethods, /PASSWORD_RESET_RESPONSE_FLOOR_MS = 1000/);
  assert.match(authMethods, /requestPasswordReset:[\s\S]*?try \{[\s\S]*?finally \{[\s\S]*?waitForPasswordResetResponseFloor/);
});

test('application startup validates MongoDB before migrations, index creation and timers', () => {
  const source = fs.readFileSync(new URL('../../server/serverComposition.ts', import.meta.url), 'utf8');
  const parsed = ts.createSourceFile('serverComposition.ts', source, ts.ScriptTarget.Latest, true);
  const callbacks = [];
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.getText(parsed) === 'Meteor.startup') callbacks.push(node.arguments[0]);
    ts.forEachChild(node, visit);
  }
  visit(parsed);
  assert.equal(callbacks.length, 1, 'Database-dependent startup has one composition owner');
  const first = callbacks[0].body.statements[0].getText(parsed);
  assert.match(first, /await validateMongoConnection\(Tdfs\.rawDatabase\(\), process\.env\)/);
  const laterStartup = fs.readFileSync(new URL('../../server/startup/serverStartup.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(laterStartup, /validateMongoConnection/);
});

test('public Caddy example sends a one-year HSTS policy', () => {
  const source = fs.readFileSync(new URL('../../../deploy/Caddyfile.self-hosted.example', import.meta.url), 'utf8');
  assert.match(source, /header Strict-Transport-Security "max-age=31536000"/);
});

test('host exposure audit inspects the active Apache HTTPS site rather than inactive Caddy configuration', () => {
  const source = fs.readFileSync(new URL('../../../deploy/security-audit/host-exposure-audit.sh', import.meta.url), 'utf8');
  const config = fs.readFileSync(new URL('../../../deploy/security-audit/security-audit.conf.example', import.meta.url), 'utf8');
  assert.match(config, /^APACHE_HTTPS_SITE_FILE=\/etc\/apache2\/sites-enabled\/000-default-le-ssl\.conf$/m);
  assert.match(config, /^MOFACTS_PUBLIC_HOSTNAME=mofacts\.optimallearning\.org$/m);
  assert.match(source, /APACHE_HTTPS_SITE_FILE MOFACTS_PUBLIC_HOSTNAME/);
  assert.match(source, /host-apache-policy\.awk/);
  assert.doesNotMatch(source, /mofacts\\\.optimallearning\\\.org|"mofacts\.optimallearning\.org"/);
  assert.match(source, /systemctl is-active apache2/);
  assert.match(source, /apache2ctl configtest/);
  assert.match(source, /internal\.reverse-proxy-routes/);
  assert.match(source, /mongodb\.unauthenticated-denied/);
  assert.match(source, /redis\.unauthenticated-denied/);
  assert.match(source, /unauth_redis_output=.*redis-cli --no-auth-warning --raw PING/);
  assert.match(source, /grep -Eq '\^NOAUTH\(\[\[:space:\]\]\|\$\)'/);
  assert.match(source, /unauth_redis=2/);
  assert.match(source, /redis\.application-authenticated-connectivity/);
  assert.match(source, /applicationConnectivityProbeExit/);
  assert.doesNotMatch(source, /redis-cli --no-auth-warning PING >\/dev\/null 2>&1; echo \$\?/);
  assert.match(source, /firewall\.default-deny/);
  assert.match(source, /ufw show added/);
  assert.match(source, /host-firewall-policy\.awk/);
  assert.match(config, /^MOFACTS_SSH_MANAGEMENT_INTERFACE=tailscale0$/m);
  assert.match(source, /unexpected_socket_observations/);
  assert.match(source, /host-listener-policy\.awk/);
  assert.match(source, /127\\\.0\\\.0\\\.1:3000/);
  assert.doesNotMatch(source, /CADDY_CONFIG_FILE|internal\.caddy-routes|caddy adapt/);
});

test('retired production V1 workflow has no active execution', () => {
  assert.equal(fs.existsSync(new URL('../../../.github/workflows/production-security-audit.yml', import.meta.url)), false);
});
test('internal transport failures produce complete sanitized section evidence', () => {
  assert.deepEqual(INTERNAL_EXECUTION_CATEGORIES, [
    'tailnet-connection-failed',
    'ssh-identity-configuration-failed',
    'ssh-transport-failed',
    'forced-command-rejected',
    'host-output-invalid',
  ]);
  for (const category of INTERNAL_EXECUTION_CATEGORIES) {
    const result = internalExecutionError(category);
    assert.equal(result.sectionId, 'internal');
    assert.equal(result.status, 'ERROR');
    assert.equal(result.productionImage, 'unknown');
    assert.equal(result.controls.length, INTERNAL_CONTROL_DEFINITIONS.length);
    assert.deepEqual(
      result.controls.map((control) => control.controlId),
      INTERNAL_CONTROL_DEFINITIONS.map(([controlId]) => controlId),
    );
    assert.ok(result.controls.every((control) => control.status === 'ERROR'));
    assert.ok(result.controls.every((control) => control.evidence.metrics.executionCategory === category));
  }
  assert.throws(() => internalExecutionError('unbounded-raw-ssh-error'));
});

function executablePath(fileUrl) {
  const nativePath = fileURLToPath(fileUrl);
  if (process.platform !== 'win32') return nativePath;
  const match = /^([A-Za-z]):\\(.*)$/.exec(nativePath);
  assert.ok(match, `Cannot map fixture path into WSL: ${nativePath}`);
  return `/mnt/${match[1].toLowerCase()}/${match[2].replaceAll('\\', '/')}`;
}

function classifyHostListenerFixture(fixtureName) {
  const policy = executablePath(new URL('../../../deploy/security-audit/host-listener-policy.awk', import.meta.url));
  const fixture = executablePath(new URL(`./fixtures/${fixtureName}`, import.meta.url));
  const executable = process.platform === 'win32' ? 'wsl.exe' : 'awk';
  const args = process.platform === 'win32'
    ? ['--exec', 'awk', '-f', policy, fixture]
    : ['-f', policy, fixture];
  return execFileSync(executable, args, { encoding: 'utf8' }).trim().split(/\r?\n/).filter(Boolean);
}

function classifyHostFirewallFixture(fixtureName) {
  const policy = executablePath(new URL('../../../deploy/security-audit/host-firewall-policy.awk', import.meta.url));
  const fixture = executablePath(new URL(`./fixtures/${fixtureName}`, import.meta.url));
  const executable = process.platform === 'win32' ? 'wsl.exe' : 'awk';
  const policyArgs = [
    '-v', 'management_interface=tailscale0',
    '-v', 'management_cidrs=100.64.0.0/10,fd7a:115c:a1e0::/48',
    '-f', policy,
    fixture,
  ];
  const args = process.platform === 'win32' ? ['--exec', 'awk', ...policyArgs] : policyArgs;
  return execFileSync(executable, args, { encoding: 'utf8' }).trim().split(/\r?\n/).filter(Boolean);
}

function classifyHostApache(input, publicHostname, mode, expectedSite = '/etc/apache2/sites-enabled/000-default-le-ssl.conf') {
  const policy = executablePath(new URL('../../../deploy/security-audit/host-apache-policy.awk', import.meta.url));
  const executable = process.platform === 'win32' ? 'wsl.exe' : 'env';
  const policyArgs = [`MOFACTS_PUBLIC_HOSTNAME=${publicHostname}`, `APACHE_HTTPS_SITE_FILE=${expectedSite}`,
    'awk', '-v', `mode=${mode}`, '-f', policy];
  const args = process.platform === 'win32' ? ['--exec', 'env', ...policyArgs] : policyArgs;
  return execFileSync(executable, args, { encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe'] }).trim();
}

test('host Apache policy requires a bounded explicit public DNS hostname', () => {
  for (const hostname of ['mofacts.optimallearning.org', 'staging2.optimallearning.org',
    'xn--caf-dma.example', ['a'.repeat(63), 'b'.repeat(63), 'c'.repeat(63), 'd'.repeat(61)].join('.')]) {
    assert.equal(classifyHostApache('', hostname, 'validate'), '', hostname);
  }
  for (const hostname of ['', 'localhost', '127.0.0.1', 'Staging2.optimallearning.org',
    'https://staging2.optimallearning.org', 'staging2.optimallearning.org:443', '*.optimallearning.org',
    'staging2.optimallearning.org.', '.optimallearning.org', 'staging2..optimallearning.org',
    '-staging2.optimallearning.org', 'staging2-.optimallearning.org', 'staging_2.optimallearning.org',
    'a'.repeat(64) + '.example', ['a'.repeat(63), 'b'.repeat(63), 'c'.repeat(63), 'd'.repeat(62)].join('.'),
    'staging2.optimallearning.org other.example', 'staging2.optimallearning.org\nother.example',
    'staging2[.]optimallearning.org', 'staging2\\056optimallearning.org']) {
    assert.throws(() => classifyHostApache('', hostname, 'validate'), { status: 2 }, hostname);
  }
});

test('host Apache policy matches the configured target and enabled site literally in active single-vhost output', () => {
  const site = '/etc/apache2/sites-enabled/000-default-le-ssl.conf';
  const output = hostname => `VirtualHost configuration:\n*:443                  ${hostname} (${site}:1)\n`;
  for (const hostname of ['mofacts.optimallearning.org', 'staging2.optimallearning.org']) {
    assert.equal(classifyHostApache(output(hostname), hostname, 'active-vhosts'), '1');
  }
  const expected = 'staging2.optimallearning.org';
  for (const hostname of ['mofacts.optimallearning.org', 'staging2XoptimallearningXorg',
    'staging2.optimallearning.org.other.example', 'other.staging2.optimallearning.org']) {
    assert.equal(classifyHostApache(output(hostname), expected, 'active-vhosts'), '0', hostname);
  }
  assert.equal(classifyHostApache(output(expected), expected, 'active-vhosts', site + '.other'), '0');
  assert.equal(classifyHostApache(output(expected) + output(expected), expected, 'active-vhosts'), '2');
  assert.equal(classifyHostApache(output(expected).replace(':1)', ':not-a-line)'), expected, 'active-vhosts'), '0');
  // The existing single-vhost contract does not accept a NameVirtualHost group.
  assert.equal(classifyHostApache(`*:443 is a NameVirtualHost\n  default server ${expected} (${site}:1)\n`
    + `  port 443 namevhost ${expected} (${site}:1)\n`, expected, 'active-vhosts'), '0');
});

test('host Apache policy rejects other configured names and wildcard aliases for either target', () => {
  for (const hostname of ['mofacts.optimallearning.org', 'staging2.optimallearning.org']) {
    const config = `# ServerAlias ignored.example\n<VirtualHost *:443>\n  ServerName ${hostname}\n`
      + `  serveralias ${hostname} ${hostname}\n</VirtualHost>\n`;
    assert.equal(classifyHostApache(config, hostname, 'configured-hosts'), '0');
    assert.equal(classifyHostApache(config + 'ServerAlias other.example\n', hostname, 'configured-hosts'), '1');
    assert.equal(classifyHostApache(config + 'ServerAlias *.optimallearning.org\n', hostname, 'configured-hosts'), '1');
    assert.equal(classifyHostApache(`ServerName ${hostname.replaceAll('.', 'X')}\n`, hostname, 'configured-hosts'), '1');
  }
});

test('host listener policy accepts reviewed loopback, DHCP, Tailscale, web, and SSH fixtures', () => {
  assert.deepEqual(classifyHostListenerFixture('host-listeners-expected.fixture'), []);

  const dangerous = classifyHostListenerFixture('host-listeners-dangerous.fixture');
  assert.equal(dangerous.length, 8);
  assert.ok(dangerous.some((line) => line.includes('0.0.0.0:68')));
  assert.ok(dangerous.some((line) => line.includes('ens5:68')));
  assert.ok(dangerous.some((line) => line.includes('0.0.0.0:3000')));
  assert.ok(dangerous.some((line) => line.includes('[::]:27017')));
  assert.ok(dangerous.some((line) => line.includes('*:6379')));
  assert.ok(dangerous.some((line) => line.includes('rogue-tunnel')));
  assert.ok(dangerous.some((line) => line.includes('52.89.109.53:39580')));
  assert.ok(dangerous.some((line) => line.includes('100.69.46.68:27017')));
});

test('DHCPv6 classification rejects wildcard/global/unscoped listeners, other processes and wrong protocols or ports', () => {
  const rejected = classifyHostListenerFixture('host-listeners-dhcpv6-dangerous.fixture');
  assert.equal(rejected.length, 6);
  for (const marker of ['[::]:546', '[2001:db8::1]', '[fe80::1]:546', 'rogue-dhcp6', ':547', 'listener.tcp']) {
    assert.ok(rejected.some(line => line.includes(marker)), marker);
  }
});

test('host firewall policy accepts only private-interface SSH and public web rules', () => {
  assert.deepEqual(classifyHostFirewallFixture('host-firewall-expected.fixture'), []);

  const dangerous = classifyHostFirewallFixture('host-firewall-dangerous.fixture');
  assert.equal(dangerous.length, 5);
  assert.ok(dangerous.some((line) => line.includes('ufw allow 22/tcp')));
  assert.ok(dangerous.some((line) => line.includes('on eth0')));
  assert.ok(dangerous.some((line) => line.includes('ufw allow 3000/tcp')));
  assert.ok(dangerous.some((line) => line.includes('fd7a:115c:a1e0::/48=0')));
  assert.ok(dangerous.some((line) => line.includes('443/tcp=0')));
});

test('first-party runtime code and production CSP prohibit dynamic JavaScript evaluation', () => {
  const runtimeRoots = [
    'learning-components',
    'mofacts/client',
    'mofacts/server',
    'mofacts/common',
  ].map((relativePath) => path.join(repositoryRoot, relativePath));
  const findings = runtimeRoots.flatMap(runtimeSourceFiles).flatMap(dynamicEvaluationSites);
  assert.deepEqual(findings, []);
});

test('production hardening assets preserve reviewed findings and remove unnecessary runtime tooling', () => {
  const ignore = fs.readFileSync(new URL('../../../.gitleaksignore', import.meta.url), 'utf8');
  const ignoredFingerprints = ignore.split(/\r?\n/).filter((line) => line && !line.startsWith('#'));
  assert.equal(ignoredFingerprints.length, 8);
  assert.deepEqual(ignoredFingerprints.filter((line) => line.includes('docs-developer/security-audit-durable-redesign-status.md')), [
    '560063743c3d24fe3ca0dbfe290eaf83fe993986:docs-developer/security-audit-durable-redesign-status.md:generic-api-key:28',
  ]);
  assert.deepEqual(ignoredFingerprints.filter((line) => line.includes('mofacts/.deploy/settings.local.json')), [
    '403ea082da296f5d7e476cfa99786bfb99ec3015:mofacts/.deploy/settings.local.json:generic-api-key:4',
    'bbb9400da27cc4c74c3024c4d1597a31173a298c:mofacts/.deploy/settings.local.json:generic-api-key:4',
  ]);
  const dockerfile = fs.readFileSync(new URL('../../../Dockerfile', import.meta.url), 'utf8');
  const runtimeNpmHardening = fs.readFileSync(new URL('../../../deploy/docker/harden-runtime-npm-dependencies.sh', import.meta.url), 'utf8');
  const replacementManifest = JSON.parse(fs.readFileSync(new URL('../../../deploy/docker/runtime-npm/package.json', import.meta.url), 'utf8'));
  const replacementLock = JSON.parse(fs.readFileSync(new URL('../../../deploy/docker/runtime-npm/package-lock.json', import.meta.url), 'utf8'));
  const emailPackage = fs.readFileSync(new URL('../../packages/email/package.js', import.meta.url), 'utf8');
  const emailSource = fs.readFileSync(new URL('../../packages/email/email.js', import.meta.url), 'utf8');
  const mongoReadiness = fs.readFileSync(new URL('../../../deploy/docker/connect-to-mongo.sh', import.meta.url), 'utf8');
  assert.match(dockerfile, /apk update && apk upgrade --no-cache && apk add --no-cache/);
  assert.match(dockerfile, /harden-runtime-npm-dependencies\.sh/);
  assert.match(dockerfile, /rm -rf "\$SCRIPTS_FOLDER\/runtime-npm"/);
  assert.match(dockerfile, /rm -rf \/docker\/node_modules \/docker\/package\.json \/docker\/package-lock\.json/);
  assert.match(dockerfile, /rm -rf \/usr\/local\/lib\/node_modules\/npm \/usr\/local\/bin\/npm \/usr\/local\/bin\/npx/);
  assert.match(dockerfile, /LABEL org\.opencontainers\.image\.revision=\$MOFACTS_SOURCE_REVISION/);
  assert.match(runtimeNpmHardening, /assert_package_version "\$ACCOUNTS_NPM_ROOT\/bcrypt\/package\.json" '6\.0\.0'/);
  assert.match(runtimeNpmHardening, /assert_package_version "\$ACCOUNTS_NPM_ROOT\/argon2\/package\.json" '0\.44\.0'/);
  assert.match(runtimeNpmHardening, /assert_package_version "\$ACCOUNTS_NPM_ROOT\/node-gyp-build\/package\.json" '4\.8\.4'/);
  assert.doesNotMatch(runtimeNpmHardening, /rm -rf "\$ACCOUNTS_NPM_ROOT"/);
  assert.deepEqual(Object.keys(replacementManifest.dependencies).sort(), [
    '@babel/runtime', 'baseline-browser-mapping', 'browserslist', 'caniuse-lite', 'colord', 'css-select', 'css-what', 'domutils',
    'electron-to-chromium', 'mongodb', 'nanoid', 'node-releases', 'openpgp', 'postcss', 'postcss-selector-parser',
    'semver', 'source-map-js', 'svgo', 'update-browserslist-db', 'uuid', 'websocket-driver',
  ]);
  assert.match(runtimeNpmHardening, /assert_package_version "\$WEBAPP_NPM_ROOT\/cookie\/package\.json" '0\.7\.2'/);
  assert.match(runtimeNpmHardening, /assert_package_version "\$WEBAPP_NPM_ROOT\/tmp\/package\.json" '0\.2\.7'/);
  assert.doesNotMatch(runtimeNpmHardening, /replace_package "\$WEBAPP_NPM_ROOT" (?:cookie|tmp)/);
  assert.equal(replacementManifest.dependencies.semver, '7.8.6');
  assert.match(dockerfile, /"dependencies\.semver=7\.8\.6" 'overrides\.semver@7=\$semver'/);
  assert.deepEqual(replacementLock.packages[''].dependencies, replacementManifest.dependencies);
  for (const [name, version] of Object.entries(replacementManifest.dependencies)) {
    assert.match(version, /^\d+\.\d+\.\d+$/);
    assert.equal(replacementLock.packages[`node_modules/${name}`]?.version, version);
  }
  for (const name of ['css-select', 'css-what', 'domutils']) {
    const installed = Object.keys(replacementLock.packages).filter(key => key.endsWith(`node_modules/${name}`));
    assert.deepEqual(installed, [`node_modules/${name}`]);
    assert.ok(runtimeNpmHardening.includes(`replace_package "$MINIFIER_CSS_NPM_ROOT" ${name}`));
  }
  assert.equal(replacementManifest.overrides.svgo['css-select'], '$css-select');
  assert.equal(replacementManifest.overrides['css-select'].domutils, '$domutils');
  assert.match(runtimeNpmHardening, /inlineStyles/);
  assert.match(runtimeNpmHardening, /npm ci .*--install-strategy=nested --omit=dev/);
  assert.doesNotMatch(runtimeNpmHardening, /ostrio_files|lodash/);
  assert.match(runtimeNpmHardening, /Patched browserslist failed its runtime load check/);
  const nodemailerVersion = /\bnodemailer: '(\d+\.\d+\.\d+)'/.exec(emailPackage)?.[1];
  assert.ok(nodemailerVersion, 'Meteor email must pin Nodemailer at build time');
  assert.ok(runtimeNpmHardening.includes(`assert_package_version "$EMAIL_NPM_ROOT/nodemailer/package.json" '${nodemailerVersion}'`));
  assert.doesNotMatch(runtimeNpmHardening, /replace_package .*nodemailer/);
  assert.match(emailSource, /Npm\.require\('nodemailer'\)/);
  assert.match(emailSource, /requireNodemailerExport\('\.\/lib\/well-known'\)/);
  assert.match(emailSource, /requireNodemailerExport\('\.\/lib\/mail-composer'\)/);
  assert.match(runtimeNpmHardening, /Patched Nodemailer message check failed/);
  assert.match(runtimeNpmHardening, /assert_package_version/);
  assert.match(mongoReadiness, /meteor\/npm-mongo\/node_modules\/mongodb/);
  assert.doesNotMatch(mongoReadiness, /require\('mongodb'\)/);
  const apache = fs.readFileSync(new URL('../../../deploy/maintenance/apache-mofacts-maintenance.conf', import.meta.url), 'utf8');
  assert.match(apache, /ProxyPass \/websocket ws:\/\/127\.0\.0\.1:3000\/websocket/);
  assert.match(apache, /Header always set Content-Security-Policy "/);
  assert.doesNotMatch(apache, /Content-Security-Policy-Report-Only/);
  assert.match(apache, /style-src 'self' https:\/\/fonts\.googleapis\.com/);
  assert.match(apache, /font-src 'self' data: https:\/\/fonts\.gstatic\.com/);
  assert.match(apache, /media-src 'self' blob: data:/);
  assert.match(apache, /script-src 'self'(?:;|$)/);
  assert.doesNotMatch(apache, /unsafe-eval/);
  assert.doesNotMatch(apache, /script-src[^;]*'unsafe-inline'/);
  assert.doesNotMatch(apache, /(?:^|;\s*)style-src\s+[^;]*(?:'unsafe-inline'|'unsafe-eval')/m);
  assert.match(apache, /style-src-attr 'unsafe-inline'/);
  const index = fs.readFileSync(new URL('../../client/index.html', import.meta.url), 'utf8');
  const serverMain = fs.readFileSync(new URL('../../server/main.ts', import.meta.url), 'utf8');
  const cspRuntime = fs.readFileSync(new URL('../../server/runtime/contentSecurityPolicy.ts', import.meta.url), 'utf8');
  const httpRegistration = fs.readFileSync(new URL('../../server/securitySurfaces/registerHttpRoutes.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(index, /<script(?![^>]*\bsrc=)[^>]*>/i);
  assert.doesNotMatch(index, /<style\b/i);
  assert.match(serverMain, /runtime\/contentSecurityPolicy/);
  assert.match(cspRuntime, /await bindFrameworkRuntimeConfig\(webAppInternals, HTTP_FRAMEWORK_RUNTIME_CONFIG_VERIFICATION\)/);
  assert.match(httpRegistration, /await webAppInternals\.setInlineScriptsAllowed\(false\)/);
  assert.doesNotMatch(apache, /ws:\/\/localhost:3000/);
  const auditAdmin = fs.readFileSync(new URL('../../client/views/adminSecurityAuditsV2.ts', import.meta.url), 'utf8');
  assert.match(auditAdmin, /text\(key, options\?\.hash\)/);
  const studentPerformance = fs.readFileSync(new URL('../../client/lib/studentPerformanceRuntime.ts', import.meta.url), 'utf8');
  assert.match(studentPerformance, /clientConsole\(2, 'setStudentPerformance:start'\)/);
  assert.doesNotMatch(studentPerformance, /clientConsole\([^\n]*student(?:ID|Username)/);
  const probabilityCalculation = fs.readFileSync(new URL('../../../learning-components/models/adaptive-logistic/probabilityCalculation.ts', import.meta.url), 'utf8');
  assert.match(probabilityCalculation, /calculateCardProbabilities:complete[\s\S]*stimulusCount: count/);
  assert.doesNotMatch(probabilityCalculation, /JSON\.stringify\(ptemp\)/);
  const compose = fs.readFileSync(new URL('../../../deploy/docker-compose.yml', import.meta.url), 'utf8');
  assert.match(compose, /MOFACTS_SOURCE_REVISION: \$\{MOFACTS_SOURCE_REVISION:-unknown\}/);
  assert.match(compose, /REDIS_URL: "redis:\/\/:\$\{MOFACTS_REDIS_PASSWORD:\?[^}]+\}@redis:6379\/0"/);
  assert.match(compose, /redis-server --appendonly yes --requirepass \\"\$\$MOFACTS_REDIS_PASSWORD\\"/);
  assert.match(compose, /REDISCLI_AUTH=\\"\$\$MOFACTS_REDIS_PASSWORD\\" redis-cli --no-auth-warning ping/);
});

test('encrypted report retention round-trips and detects tampering', () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 3072 });
  const sections = Object.fromEntries(['external', 'authentication', 'internal', 'repository'].map((sectionId) => [
    sectionId, { sectionId, status: 'NOT_APPLICABLE', controls: [] },
  ]));
  const report = finalizeReport({
    schema: 'SecurityAuditReportV1', reportId: 'audit-encryption-test', reportType: 'exposure',
    startedAt: '2026-01-01T00:00:00.000Z', completedAt: '2026-01-01T00:01:00.000Z',
    target: 'https://mofacts.optimallearning.org', sourceRevision: 'unknown', productionImage: 'unknown',
    toolVersions: { node: 'test' }, sections, executionErrors: [],
  });
  const plaintext = Buffer.from(`${canonicalJson(report)}\n`);
  const encrypted = encryptReportBuffer(plaintext, publicKey.export({ type: 'spki', format: 'pem' }));
  const decrypted = decryptReportEnvelope(encrypted, privateKey.export({ type: 'pkcs8', format: 'pem' }));
  assert.deepEqual(verifyCanonicalReportDigest(decrypted), report);
  const tampered = { ...encrypted, ciphertext: `${encrypted.ciphertext.slice(0, -4)}AAAA` };
  assert.throws(() => decryptReportEnvelope(tampered, privateKey.export({ type: 'pkcs8', format: 'pem' })));
});

test('production authentication probes honor session-scoped credentials and fail closed', () => {
  const source = historicalScannerSource('production-auth-audit.mjs');
  assert.match(source, /sessionStorage\.getItem\('Meteor\.loginToken'\)/);
  assert.match(source, /sessionStorage\.setItem\('Meteor\.loginToken', stored\.token\)/);
  assert.doesNotMatch(source, /localStorage\.(?:getItem|setItem)\('Meteor\.(?:loginToken|userId|loginTokenExpires)'/);
  assert.match(source, /if \(!resume\.ok\) \{[\s\S]*?passwordlessContainmentOutcomes\(\{\}\)[\s\S]*?errorControl\(outcome\.id/);
  assert.match(source, /passwordlessContainmentOutcomes\([\s\S]*?issuedToken[\s\S]*?modifiedTargetRejected[\s\S]*?crossUserMethodDenied/);
  assert.match(source, /reset-token\.expired-rejected[\s\S]*?reset-token\.current-single-use[\s\S]*?reset-token\.replay-rejected/);
  assert.match(source, /semanticAuthorizationProbeId\('method'[\s\S]*?semanticAuthorizationProbeId\('route'[\s\S]*?semanticAuthorizationProbeId\('publication'[\s\S]*?semanticAuthorizationProbeId\('download'/);
  assert.doesNotMatch(source, /numberedProbeId/);
  assert.match(source, /observations:\s*authorizationFailures[\s\S]*?omittedFailureCount:/);
  assert.match(source, /const existingSession = await newPage\(\);[\s\S]*?const missingSession = await newPage\(\);/);
  assert.match(source, /login\(existingSession\.page[\s\S]*?login\(missingSession\.page/);
  assert.match(source, /existingSession\.context\.close\(\)[\s\S]*?missingSession\.context\.close\(\)/);
  assert.match(source, /throttle\.connection[\s\S]*?throttle\.identifier[\s\S]*?throttle\.ip/);
  assert.match(source, /index < 11/);
});

test('external UDP probes retain raw uncertainty and assembly resolves it with bounded host facts', () => {
  const source = historicalScannerSource('external-audit.mjs');
  const assembly = historicalScannerSource('assemble-report.mjs');
  const host = fs.readFileSync(new URL('../../../deploy/security-audit/host-exposure-audit.sh', import.meta.url), 'utf8');
  assert.match(source, /'-sU', '--reason', '-p', udpPorts/);
  assert.doesNotMatch(source, /'-sV'|'--max-retries'/);
  assert.match(source, /classification\.status === 'ERROR'/);
  assert.match(source, /inconclusive: true/);
  assert.match(assembly, /resolveCompositeUdpExposure\(external, internal\)/);
  assert.match(host, /unexpectedUdpListenerCount/);
  assert.match(host, /unexpectedUdpPublicationCount/);
  assert.match(host, /unexpectedUdpAllowRuleCount/);
  assert.match(host, /firewallActive/);
  assert.match(host, /defaultDenyInbound/);
});

test('authentication probe helpers produce stable bounded diagnostics', () => {
  const routeProbe = { actor: 'learnerA', path: '/admin/security-audits', expectDenied: true };
  assert.equal(
    semanticAuthorizationProbeId('route', routeProbe),
    semanticAuthorizationProbeId('route', { ...routeProbe }),
  );
  assert.match(semanticAuthorizationProbeId('route', routeProbe), /^authorization\.route\.learnera-admin-security-audits-[a-f0-9]{8}$/);
  assert.match(
    semanticAuthorizationProbeId('download', { actor: 'anonymous', path: `/download/${'a'.repeat(40)}` }),
    /anonymous-download-parameter-/,
  );
  assert.equal(assertUniqueSemanticProbeIds({ route: [routeProbe, { ...routeProbe }] }), false);
  assert.equal(throttleWasObserved({ ok: false, code: 'rate-limit' }), true);
  assert.equal(throttleResultCategory({ ok: false, code: 403 }), 'invalid-credentials');
  assert.deepEqual(
    classifyEnumeration([{ code: '403' }], [{ code: '403' }], true),
    { status: 'PASS', loginCodeMatch: true, resetShapeMatch: true, rateLimitedAttemptCount: 0 },
  );
  assert.equal(classifyEnumeration([{ code: '403' }], [{ code: '404' }], true).status, 'FAIL');
  assert.deepEqual(
    classifyEnumeration([{ code: '403' }], [{ code: 'rate-limit' }], true),
    { status: 'ERROR', loginCodeMatch: false, resetShapeMatch: true, rateLimitedAttemptCount: 1 },
  );
  assert.deepEqual(
    classifyEnumeration([{ code: '403' }], [{ code: '403' }], false, [{ code: 'rate-limit' }]),
    { status: 'ERROR', loginCodeMatch: true, resetShapeMatch: false, rateLimitedAttemptCount: 1 },
  );
  assert.equal(routeProbePassed({
    actor: 'learnerA', requestedPath: '/admin/security-audits', finalPath: '/home', expectDenied: true, authReady: true,
  }), true);
  assert.equal(routeProbePassed({
    actor: 'anonymous', requestedPath: '/profile', finalPath: '/profile', expectDenied: true, authReady: true,
  }), false);
});

test('passwordless containment accepts token issuance and identifies the exact failing boundary', () => {
  const passingState = {
    issuedToken: true,
    tokenLogin: true,
    identityMatches: true,
    experimentFlag: true,
    targetMatches: true,
    modifiedTargetRejected: true,
    adminDenied: true,
    ordinaryAccountDenied: true,
    assignedExperimentAllowed: true,
    crossUserMethodDenied: true,
    crossUserPublicationContained: true,
    tokenNotLeaked: true,
  };
  const passing = passwordlessContainmentOutcomes(passingState);
  assert.equal(passing.length, 12);
  assert.equal(passing.every((outcome) => outcome.passed), true);
  const failing = passwordlessContainmentOutcomes({ ...passingState, modifiedTargetRejected: false });
  assert.deepEqual(failing.filter((outcome) => !outcome.passed).map((outcome) => outcome.id), [
    'authentication.passwordless.modified-target-rejected',
  ]);
});

test('reset expiration probes select only links older than the configured lifetime', () => {
  const now = Date.parse('2026-08-21T12:00:00Z');
  const links = [
    { token: 'recent', issuedAtMs: now - 30 * 60 * 1000 },
    { token: 'expired', issuedAtMs: now - 90 * 60 * 1000 },
    { token: 'invalid-date', issuedAtMs: Number.NaN },
  ];
  assert.equal(selectExpiredResetLink(links, now, 60 * 60 * 1000)?.token, 'expired');
  assert.equal(selectExpiredResetLink(links.slice(0, 1), now, 60 * 60 * 1000), null);
  assert.throws(() => selectExpiredResetLink(null, now, 60 * 60 * 1000));
});

test('public Caddy CSP restricts execution without blocking supported browser dependencies', () => {
  const config = fs.readFileSync(new URL('../../../deploy/Caddyfile.self-hosted.example', import.meta.url), 'utf8');
  const policy = config.match(/^\s*header \?Content-Security-Policy "([^"]+)"$/m)?.[1];
  assert.ok(policy, 'Caddy must supply a deferred default CSP, preserving application-owned policies');
  assert.doesNotMatch(config, /Content-Security-Policy-Report-Only/);
  const directives = new Map(policy.split(';').map((part) => {
    const [name, ...sources] = part.trim().split(/\s+/);
    return [name, sources];
  }));
  for (const name of ['default-src', 'base-uri', 'form-action']) {
    assert.deepEqual(directives.get(name), ["'self'"]);
  }
  for (const name of ['object-src', 'frame-ancestors']) {
    assert.deepEqual(directives.get(name), ["'none'"]);
  }
  for (const sources of directives.values()) {
    assert.ok(!sources.includes("'unsafe-eval'"));
    assert.ok(!sources.some((source) => source.includes('*') || source.startsWith('http:') || source.startsWith('ws:')));
  }
  assert.ok(!directives.get('script-src').includes("'unsafe-inline'"));
  assert.ok(!directives.get('style-src').includes("'unsafe-inline'"));
  assert.deepEqual(directives.get('style-src-attr'), ["'unsafe-inline'"]);
  assert.ok(directives.get('script-src').includes("'wasm-unsafe-eval'"), 'Anki import requires WebAssembly compilation');
  for (const source of ['https://www.youtube.com/iframe_api', 'https://www.youtube.com/s/player/']) {
    assert.ok(directives.get('script-src').includes(source));
  }
  for (const source of ['wss://mofacts.example.org', 'https://openrouter.ai/api/v1/', 'https://en.wikipedia.org/w/api.php', 'https://commons.wikimedia.org/w/api.php', 'https://upload.wikimedia.org', 'https://noembed.com/embed', 'https://cdn.plyr.io/3.8.4/plyr.svg']) {
    assert.ok(directives.get('connect-src').includes(source), `Missing reviewed browser connection: ${source}`);
  }
  assert.ok(directives.get('img-src').includes('https://upload.wikimedia.org'));
  assert.ok(directives.get('frame-src').includes('https://www.youtube-nocookie.com'));
  assert.ok(!directives.get('frame-src').includes('https://www.youtube.com'));
  for (const source of ['https://cloud.google.com', 'https://docs.cloud.google.com']) {
    assert.ok(directives.get('media-src').includes(source));
    assert.ok(!directives.get('script-src').includes(source));
  }
});
