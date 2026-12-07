import { execFileSync } from 'node:child_process';

const SHA = /^[a-f0-9]{40}$/;
export const CORE_ACCEPTANCE_CHECKS = Object.freeze(['https', 'administrator-readiness', 'learner-login', 'lesson-discovery',
  'response-save', 'reload-resume', 'personal-history-export', 'host-security']);
export const FEATURE_ACCEPTANCE_CHECKS = Object.freeze(['saved-math', 'media']);

const isDocumentationPath = path => /\.md$/i.test(path) || /^dependency-licenses(?:-all)?\.csv$/.test(path);
const isControllerPath = path => /^deploy\/(?:release|security-audit)\//.test(path)
  || /^deploy\/functional-tests\/(?:README\.md|.*\.(?:mjs|ps1))$/.test(path)
  || /^mofacts\/scripts\/security-audit\//.test(path)
  || path === 'mofacts/scripts/scan-staged-secrets.cjs'
  || /^(?:mofacts|learning-components)\/.*\.test\.(?:ts|mjs|cjs|js)$/.test(path);
const isMediaSensitivePath = path => /(?:^|[/_.-])(?:video|media|youtube|plyr|csp|security[-_]?headers?)/i.test(path)
  || /^(?:Dockerfile$|mofacts\/package(?:-lock)?\.json$|deploy\/docker(?:-compose|\/)|deploy\/apache\/)/.test(path);
const isKnownProjectPath = path => /^(?:mofacts\/|learning-components\/|deploy\/|docs(?:-developer)?\/|\.github\/)/.test(path)
  || /^(?:AGENTS|CHATGPT_CONTEXT|README|audit|THIRD_PARTY_NOTICES)\.md$/.test(path)
  || /^(?:Dockerfile|package(?:-lock)?\.json|eslint.*)$/.test(path);

// Exempt only paths with an established non-runtime owner. Runtime changes keep
// saved-output coverage; media/build/settings and unknown changes also keep playback.
export function requiredAcceptanceChecks(changes, { runtimeSettingsChanged = false } = {}) {
  if (!Array.isArray(changes) || (!changes.length && !runtimeSettingsChanged)) throw Error('Exact change inventory required');
  const nonRuntime = path => isDocumentationPath(path)
    || /^\.github\//.test(path)
    || isControllerPath(path);
  const needsFeatures = runtimeSettingsChanged || changes.some(row => typeof row.path !== 'string' || !nonRuntime(row.path));
  const needsMedia = runtimeSettingsChanged || changes.some(row => typeof row.path !== 'string'
    || isMediaSensitivePath(row.path) || (!isKnownProjectPath(row.path) && !isDocumentationPath(row.path)));
  return [...CORE_ACCEPTANCE_CHECKS, ...(needsFeatures ? ['saved-math'] : []), ...(needsMedia ? ['media'] : [])];
}
export function classifyChanges(changes, { runtimeSettingsChanged = false } = {}) {
  if (!Array.isArray(changes) || (!changes.length && !runtimeSettingsChanged)) throw Error('An exact nonempty change inventory is required');
  const classes = new Set();
  if (runtimeSettingsChanged) classes.add('security');
  for (const { path, patch = '' } of changes) {
    if (typeof path !== 'string' || path.startsWith('/') || path.split('/').includes('..')) throw Error('Invalid changed path');
    if (isDocumentationPath(path)) classes.add('documentation');
    else if (/^mofacts\/client\/.*\.(?:css|scss)$/.test(path)
      && !/url\s*\(|@import|content\s*:|expression\s*\(/i.test(patch)) classes.add('presentation');
    else if (/^deploy\/docker\/|^deploy\/docker-compose|^deploy\/mongodb\/|^deploy\/mongo-init\//.test(path)) classes.add('service');
    else classes.add('security'); // Unknown changes cannot select a lighter gate.
  }
  const documentationOnly = [...classes].every(value => value === 'documentation');
  const fullAudit = classes.has('service') || classes.has('security');
  const appInputsChanged = changes.some(({ path }) => /^(?:mofacts\/|learning-components\/|Dockerfile$|package)/.test(path)
    && !isControllerPath(path) && !isDocumentationPath(path));
  return { classification: documentationOnly ? 'documentation' : fullAudit ? 'security' : 'presentation',
    deploy: !documentationOnly, fullAudit, sourceChecks: !documentationOnly,
    meteor: !documentationOnly && appInputsChanged, appInputsChanged,
    acceptanceChecks: requiredAcceptanceChecks(changes, { runtimeSettingsChanged }),
    services: classes.has('service'), changedPaths: changes.map(change => change.path).sort() };
}

export function createPolicySnapshot(policy, { manifestSha256, baseRevision, deploymentRevision, runtimeSettingsChanged }) {
  if (!policy || !/^[a-f0-9]{64}$/.test(manifestSha256 || '') || !SHA.test(baseRevision || '')
    || !SHA.test(deploymentRevision || '') || typeof runtimeSettingsChanged !== 'boolean') throw Error('Frozen policy identity required');
  return parsePolicySnapshot({ schema: 'MoFaCTSReleasePolicyV1', manifestSha256, baseRevision, deploymentRevision,
    runtimeSettingsChanged, policy });
}

export function parsePolicySnapshot(value) {
  const names = ['schema', 'manifestSha256', 'baseRevision', 'deploymentRevision', 'runtimeSettingsChanged', 'policy'];
  if (!value || Object.keys(value).sort().join() !== names.sort().join() || value.schema !== 'MoFaCTSReleasePolicyV1'
    || !/^[a-f0-9]{64}$/.test(value.manifestSha256 || '') || !SHA.test(value.baseRevision || '')
    || !SHA.test(value.deploymentRevision || '') || typeof value.runtimeSettingsChanged !== 'boolean') throw Error('Invalid frozen release policy');
  const policy = value.policy;
  const policyNames = ['classification', 'deploy', 'fullAudit', 'sourceChecks', 'meteor', 'appInputsChanged',
    'acceptanceChecks', 'services', 'changedPaths'];
  if (!policy || Object.keys(policy).sort().join() !== policyNames.sort().join()
    || !['documentation', 'presentation', 'security'].includes(policy.classification)
    || ['deploy', 'fullAudit', 'sourceChecks', 'meteor', 'appInputsChanged', 'services'].some(name => typeof policy[name] !== 'boolean')
    || !Array.isArray(policy.acceptanceChecks) || new Set(policy.acceptanceChecks).size !== policy.acceptanceChecks.length
    || CORE_ACCEPTANCE_CHECKS.some(id => !policy.acceptanceChecks.includes(id))
    || policy.acceptanceChecks.some(id => ![...CORE_ACCEPTANCE_CHECKS, ...FEATURE_ACCEPTANCE_CHECKS].includes(id))
    || !Array.isArray(policy.changedPaths) || policy.changedPaths.some(path => typeof path !== 'string')
    || [...policy.changedPaths].sort().join('\0') !== policy.changedPaths.join('\0')) throw Error('Invalid frozen release policy');
  return value;
}

export function changesBetween(root, base, candidate) {
  if (!SHA.test(base) || !SHA.test(candidate)) throw Error('Exact base and candidate revisions are required');
  const git = args => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'] });
  for (const revision of [base, candidate]) {
    if (git(['rev-parse', `${revision}^{commit}`]).trim() !== revision) throw Error('Unknown revision');
  }
  // No rename hiding: both removed and added paths contribute to classification.
  return git(['diff', '--no-renames', '--name-only', '-z', base, candidate]).split('\0').filter(Boolean)
    .map(path => ({ path, patch: /\.(css|scss)$/.test(path) ? git(['diff', '--no-ext-diff', base, candidate, '--', path]) : '' }));
}

export function assertPreflight({ manifest, policy, observed, pins, currentNode, privateFilesPresent, clean,
  sourceRevision, requiredBytes, evidenceVerified }) {
  if (!manifest || !['staging2', 'production'].includes(manifest.target)) throw Error('Unknown release target');
  if (!['application', 'services', 'settings'].includes(manifest.operation)) throw Error('Unknown release operation');
  if (manifest.operation !== 'application' && policy.appInputsChanged) throw Error('Application inputs changed; service/settings-only reuse is invalid');
  if (!policy.deploy) throw Error('Documentation-only changes have no deployment');
  if (!clean || sourceRevision !== manifest.deploymentRevision) throw Error('Freeze the exact clean deployment source');
  if (currentNode !== pins.node || !privateFilesPresent) throw Error('Pinned tools or private inputs are unavailable');
  if (!observed || observed.target !== manifest.target || observed.sudo !== true || observed.appHealthy !== true
    || observed.composeProject !== manifest.remote.project || observed.kernel === undefined) throw Error('Target preflight failed');
  if (!Number.isSafeInteger(requiredBytes) || requiredBytes < 1073741824 || observed.freeBytes < requiredBytes) throw Error('Insufficient release/recovery capacity');
  if (evidenceVerified !== true) throw Error('Release evidence has not passed its owning verifiers');
  return { state: 'preflight-passed', target: manifest.target, operation: manifest.operation, gates: policy };
}
