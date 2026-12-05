import { execFileSync } from 'node:child_process';

const SHA = /^[a-f0-9]{40}$/;
export function classifyChanges(changes, { runtimeSettingsChanged = false } = {}) {
  if (!Array.isArray(changes) || (!changes.length && !runtimeSettingsChanged)) throw Error('An exact nonempty change inventory is required');
  const classes = new Set();
  if (runtimeSettingsChanged) classes.add('security');
  for (const { path, patch = '' } of changes) {
    if (typeof path !== 'string' || path.startsWith('/') || path.split('/').includes('..')) throw Error('Invalid changed path');
    if (/^(?:docs\/|docs-developer\/).*\.md$|^(?:AGENTS|CHATGPT_CONTEXT|README|audit)\.md$/.test(path)) classes.add('documentation');
    else if (/^mofacts\/client\/.*\.(?:css|scss)$/.test(path)
      && !/url\s*\(|@import|content\s*:|expression\s*\(/i.test(patch)) classes.add('presentation');
    else if (/^deploy\/docker\/|^deploy\/docker-compose|^deploy\/mongodb\/|^deploy\/mongo-init\//.test(path)) classes.add('service');
    else classes.add('security'); // Unknown changes cannot select a lighter gate.
  }
  const documentationOnly = [...classes].every(value => value === 'documentation');
  const fullAudit = classes.has('service') || classes.has('security');
  const appInputsChanged = changes.some(({ path }) => /^(?:mofacts\/|learning-components\/|Dockerfile$|package|eslint|\.github\/workflows\/ci\.yml$)/.test(path));
  return { classification: documentationOnly ? 'documentation' : fullAudit ? 'security' : 'presentation',
    deploy: !documentationOnly, fullAudit, sourceChecks: !documentationOnly,
    meteor: !documentationOnly && appInputsChanged, appInputsChanged,
    services: classes.has('service'), changedPaths: changes.map(change => change.path).sort() };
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
