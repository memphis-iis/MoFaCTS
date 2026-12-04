import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { localDockerInvoker } from './localDockerBuilder.mjs';
import { collectTestInputs, supplementalDigest, TEST_INPUTS } from './testInputs.mjs';
import { readBuildVerificationBundle, validateBuildVerificationBundle, verificationBundleHash } from './imageVerificationBundle.mjs';
import { parseBuildIdentity } from '../../../common/securityAudit/buildIdentity.ts';
import { extractSnapshot, inspectSnapshotTree, sha256, snapshotPath, invalidSnapshot } from './sourceSnapshot.mjs';

const repoRoot = fileURLToPath(new URL('../../../../', import.meta.url));
const workspacePrefix = 'mofacts-qualified-build-';
const maxControlBytes = 1024 * 1024;
const verificationSecret = 'mofacts_verification_bundle';
const verificationHashArg = 'MOFACTS_VERIFICATION_BUNDLE_SHA256';
const carryVerification = 'RUN --mount=type=secret,id=mofacts_verification_bundle node /captured-source/mofacts/scripts/security-audit/qualification/imageVerificationBundle.mjs /source-observation.json /captured-source/mofacts/.meteor/release /run/secrets/mofacts_verification_bundle /verification-artifacts "$MOFACTS_VERIFICATION_BUNDLE_SHA256"';

// Only previously declared, read-only stage inputs are admitted for the
// two Meteor packages whose compiled loaders bind physical UUID paths.
const compilerUuidMounts = ['ddp-server/3.6.2', 'inter-process-messaging/0.1.4'].map(owner =>
  `--mount=type=bind,from=compiler_npm,source=/compiler-npm/node_modules/uuid,target=/root/.meteor/packages/${owner}/npm/node_modules/uuid`);
const compilerUuidPrefix = `RUN ${compilerUuidMounts.join(' ')} cd $APP_SOURCE_FOLDER && `;

/** Bounded relative-path metadata only; never source contents or absolute paths. */
export function capturedSourceDifferences(before, after) {
  const index = entries => new Map(entries.map(entry => [snapshotPath(entry[0]), entry]));
  const baseline = index(before);
  const observed = index(after);
  const differences = [];
  for (const name of [...new Set([...baseline.keys(), ...observed.keys()])].sort()) {
    if (isDeepStrictEqual(baseline.get(name), observed.get(name))) continue;
    differences.push({ change: !baseline.has(name) ? 'added' : !observed.has(name) ? 'removed' : 'modified', path: name });
    if (differences.length === 20) break;
  }
  return differences;
}

export async function readControl(file) {
  const stat = await fs.lstat(file);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size > maxControlBytes) invalidSnapshot();
  const result = await fs.readFile(file);
  if (result.length > maxControlBytes) invalidSnapshot();
  return result;
}

// Intentionally bounded to the canonical recipe's supported registration shape.
// This reads COPY ownership, not Docker ignore patterns. Unsupported acquisition
// families fail acquisition; this parser never executes an application build.
export function captureRoots(recipe) {
  const lines = recipe.replace(/\\\r?\n/g, ' ').split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith('#'));
  const roots = [];
  const stages = new Set();
  const observationInstructions = [];
  let stage;
  let captureMetadata = false;
  for (const line of lines) {
    const from = /^FROM (\S+)(?: AS ([a-z_]+))?$/i.exec(line);
    if (from) {
      stage = from[2];
      if (!stage || stages.has(stage)) invalidSnapshot();
      if (stage === 'source_inputs' && (stages.size || from[1] !== 'scratch')) invalidSnapshot();
      if (stage === 'source_capture' && from[1] !== 'source_inputs') invalidSnapshot();
      stages.add(stage);
      continue;
    }
    if (/^ADD\b/i.test(line)) invalidSnapshot();
    if (/--mount[= ]/i.test(line)) {
      const instruction = line.replace(/\s+/g, ' ');
      const verification = stage === 'source_observation' && instruction === carryVerification;
      const compilerInputs = stage === 'meteor_builder' && stages.has('compiler_npm')
        && instruction.startsWith(compilerUuidPrefix) && !/--mount[= ]/i.test(instruction.slice(compilerUuidPrefix.length));
      if (!verification && !compilerInputs) invalidSnapshot();
    }
    if (stage === 'source_inputs') {
      if (line === 'COPY ./Dockerfile ./.dockerignore /') {
        if (captureMetadata) invalidSnapshot();
        captureMetadata = true;
        continue;
      }
      const copy = /^COPY \.\/([^\s]+) \/([^\s]+)$/.exec(line);
      if (!copy || copy[1] !== copy[2] || !copy[1].endsWith('/')) invalidSnapshot();
      const root = snapshotPath(copy[1].slice(0, -1));
      if (roots.some((existing) => root === existing || root.startsWith(`${existing}/`) || existing.startsWith(`${root}/`))) invalidSnapshot();
      roots.push(root);
    } else if (stage === 'source_capture') {
      invalidSnapshot();
    } else if (stage === 'source_observation') {
      observationInstructions.push(line.replace(/\s+/g, ' '));
    } else if (/^COPY\b/i.test(line)) {
      const copy = /^COPY --from=([a-z_]+)\s+/.exec(line);
      if (!copy || !stages.has(copy[1]) || copy[1] === stage || copy[1] === 'source_capture') invalidSnapshot();
    }
  }
  if (!roots.length || !captureMetadata || !stages.has('source_capture') || stage !== 'runtime') invalidSnapshot();
  if (!isDeepStrictEqual(observationInstructions, [
    'ARG MOFACTS_SOURCE_SNAPSHOT_DIGEST_SHA256=',
    'ARG MOFACTS_SOURCE_REVISION=unknown',
    'ARG MOFACTS_SOURCE_INCLUDED_UNCOMMITTED_LOCAL_CHANGES=',
    'COPY --from=source_inputs / /captured-source/',
    'RUN node /captured-source/mofacts/scripts/security-audit/qualification/imageSourceObservation.mjs /captured-source /source-observation.json "$MOFACTS_SOURCE_SNAPSHOT_DIGEST_SHA256" "$MOFACTS_SOURCE_REVISION" "$MOFACTS_SOURCE_INCLUDED_UNCOMMITTED_LOCAL_CHANGES"',
    'ARG MOFACTS_VERIFICATION_BUNDLE_SHA256=',
    carryVerification,
  ])) invalidSnapshot();
  return roots;
}

export function contextOverride(candidate, identity) {
  if (!path.isAbsolute(candidate)) invalidSnapshot();
  const build = { context: candidate };
  if (identity !== undefined) {
    const parsed = parseBuildIdentity(identity);
    build.args = {
      MOFACTS_SOURCE_SNAPSHOT_DIGEST_SHA256: parsed.sourceSnapshotDigestSha256,
      MOFACTS_SOURCE_INCLUDED_UNCOMMITTED_LOCAL_CHANGES: String(parsed.includedUncommittedLocalChanges),
    };
  }
  return { services: { mofacts: { build } } };
}

export function assertSourceBoundBuildChange(before, after, candidate, identity) {
  const comparison = structuredClone(after);
  const args = contextOverride(candidate, identity).services.mofacts.build.args;
  for (const [name, value] of Object.entries(args)) {
    if (comparison.services?.mofacts?.build?.args?.[name] !== value) invalidSnapshot();
    if (Object.hasOwn(before.services.mofacts.build.args ?? {}, name)) {
      comparison.services.mofacts.build.args[name] = before.services.mofacts.build.args[name];
    } else delete comparison.services.mofacts.build.args[name];
  }
  assertContextOnlyChange(before, comparison, candidate);
}

export function assertContextOnlyChange(before, after, candidate) {
  const expected = structuredClone(before);
  if (!expected.services?.mofacts?.build || expected.services.mofacts.build.dockerfile !== 'Dockerfile') invalidSnapshot();
  const actualContext = after?.services?.mofacts?.build?.context;
  if (typeof actualContext !== 'string' || !path.isAbsolute(actualContext)
    || path.resolve(actualContext) !== path.resolve(candidate)) invalidSnapshot();
  expected.services.mofacts.build.context = actualContext;
  if (!isDeepStrictEqual(expected, after)) invalidSnapshot();
}

export function assertCapturedEntries(entries, roots) {
  for (const [name, type] of entries) {
    if (name === 'Dockerfile' || name === '.dockerignore') {
      if (type !== 'file') invalidSnapshot();
    } else if (!roots.some((root) => name === root || name.startsWith(`${root}/`)
      || (type === 'directory' && root.startsWith(`${name}/`)))) invalidSnapshot();
  }
  for (const root of roots) if (!entries.some(([name, type]) => name === root && type === 'directory')) invalidSnapshot();
}

async function docker(args, { input, consume, timeout = 10 * 60 * 1000 } = {}) {
  const child = spawn('docker', args, { shell: false, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  let timer;
  let failure = false;
  const exit = new Promise((resolve, reject) => {
    child.once('error', () => reject(new Error('Docker invocation unavailable')));
    child.once('close', (code) => code === 0 && !failure ? resolve(code) : reject(new Error('Docker invocation failed')));
    timer = setTimeout(() => { failure = true; child.kill(); reject(new Error('Docker invocation timed out')); }, timeout);
  });
  // Drain, but never retain/print commands, resolved config, build logs or errors.
  child.stderr.resume();
  child.stdin.on('error', () => { failure = true; });
  child.stdin.end(input);
  const output = (async () => {
    if (consume) return consume(child.stdout);
    const chunks = [];
    let bytes = 0;
    for await (const chunk of child.stdout) {
      bytes += chunk.length;
      if (bytes > 8 * 1024 * 1024) throw new Error('Docker output exceeded bound');
      chunks.push(chunk);
    }
    return Buffer.concat(chunks).toString('utf8');
  })();
  try { return (await Promise.all([output, exit]))[0]; }
  catch {
    child.kill();
    child.stdout.destroy();
    child.stdin.destroy();
    // Do not remove an incomplete workspace while its consumer still writes.
    await Promise.allSettled([output, exit]);
    throw new Error('Docker acquisition or command failed');
  }
  finally { clearTimeout(timer); }
}

async function exportSource(context, recipe, builder, destination, invoke = docker) {
  return invoke(['buildx', 'build', '--builder', builder, '--file', '-', '--target', 'source_capture',
    '--output', 'type=tar,dest=-', context], { input: recipe, consume: (stream) => extractSnapshot(stream, destination) });
}

export async function requireWorkspace(workspace) {
  const resolved = path.resolve(workspace);
  const temporary = await fs.realpath(os.tmpdir());
  const stat = await fs.lstat(resolved);
  if (!stat.isDirectory() || stat.isSymbolicLink() || path.dirname(await fs.realpath(resolved)) !== temporary
    || !path.basename(resolved).startsWith(workspacePrefix)) invalidSnapshot();
  const marker = JSON.parse(await readControl(path.join(resolved, 'owner.json')));
  if (marker.schema !== 'MoFaCTSCaptureWorkspaceV1' || marker.workspace !== resolved
    || !/^[a-f0-9-]{36}$/.test(marker.id)) invalidSnapshot();
  return resolved;
}

// Only newly created task workspaces may be removed. No caller-supplied broad
// output/deletion path is supported. read-only file modes are restored locally.
async function removeOwnedTree(root) {
  async function writable(directory) {
    await fs.chmod(directory, 0o700);
    for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
      const target = path.join(directory, entry.name);
      const stat = await fs.lstat(target);
      if (stat.isSymbolicLink()) invalidSnapshot();
      if (stat.isDirectory()) await writable(target);
      else if (stat.isFile()) await fs.chmod(target, 0o600);
      else invalidSnapshot();
    }
  }
  await writable(root);
  await fs.rm(root, { recursive: true });
}

async function removeWorkspace(workspace) {
  const root = await requireWorkspace(workspace);
  // A seal owns mount teardown. Never partly delete a still-mounted derivative.
  const sealed = await fs.lstat(path.join(root, 'seal.json')).then(() => true, error => {
    if (error.code !== 'ENOENT') throw error;
    return false;
  });
  if (sealed) throw new Error('Release the capture seal before workspace cleanup');
  // The writable test derivative owns installed dependency/cache links. Remove
  // those links themselves, never their targets; strict build-source cleanup
  // remains unchanged. This exact child is allocated only by this helper.
  const derivative = path.join(root, 'test-context');
  const stat = await fs.lstat(derivative).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (stat) {
    if (!stat.isDirectory() || stat.isSymbolicLink()) invalidSnapshot();
    await fs.rm(derivative, { recursive: true, force: true });
  }
  await removeOwnedTree(root);
}

// Explicit dependencies permit synthetic orchestration tests without executing
// Docker or evaluating operator configuration. The CLI supplies no overrides.
export async function prepareCapture(builder, baseCommit, dirty, dependencies = {}) {
  const repository = dependencies.repositoryRoot ?? repoRoot;
  const invoke = dependencies.docker ?? docker;
  // Identity validation occurs before allocating a workspace or invoking Docker.
  parseBuildIdentity({ schema: 'BuildIdentityV1', baseCommit, includedUncommittedLocalChanges: dirty,
    sourceSnapshotDigestSha256: '0'.repeat(64) });
  if (await fs.lstat(path.join(repository, 'Dockerfile.dockerignore')).then(() => true, (error) => {
    if (error.code !== 'ENOENT') throw error;
    return false;
  })) throw new Error('Dockerfile-specific ignore acquisition is not supported');
  const recipe = await readControl(path.join(repository, 'Dockerfile'));
  const ignore = await readControl(path.join(repository, '.dockerignore'));
  const roots = captureRoots(recipe.toString('utf8'));
  const temporary = await fs.realpath(os.tmpdir());
  const relativeTemporary = path.relative(await fs.realpath(repository), temporary);
  if (!relativeTemporary || (!relativeTemporary.startsWith(`..${path.sep}`)
    && relativeTemporary !== '..' && !path.isAbsolute(relativeTemporary))) invalidSnapshot();
  const workspace = await fs.mkdtemp(path.join(temporary, workspacePrefix));
  await fs.chmod(workspace, 0o700);
  await fs.writeFile(path.join(workspace, 'owner.json'), JSON.stringify({ schema: 'MoFaCTSCaptureWorkspaceV1', workspace, id: randomUUID() }), { flag: 'wx', mode: 0o600 });
  try {
    const candidate = path.join(workspace, 'context');
    await fs.mkdir(candidate, { mode: 0o700 });
    const result = await exportSource(repository, recipe, builder, candidate, invoke);
    assertCapturedEntries(result.entries, roots);
    if (!(await readControl(path.join(candidate, 'Dockerfile'))).equals(recipe)
      || !(await readControl(path.join(candidate, '.dockerignore'))).equals(ignore)) invalidSnapshot();
    const localTree = await inspectSnapshotTree(candidate);
    const receipt = {
      schema: 'MoFaCTSSourceCaptureV1',
      identity: parseBuildIdentity({ schema: 'BuildIdentityV1', baseCommit, includedUncommittedLocalChanges: dirty,
        sourceSnapshotDigestSha256: result.sourceSnapshotDigestSha256 }),
      localTreeDigestSha256: localTree.digestSha256,
      composeDigestSha256: sha256(await readControl(path.join(repository, 'deploy/docker-compose.yml'))),
      recipeDigestSha256: sha256(recipe),
      entryCount: result.entries.length,
    };
    await fs.writeFile(path.join(workspace, 'capture.json'), JSON.stringify(receipt), { flag: 'wx', mode: 0o600 });
    await fs.writeFile(path.join(workspace, 'compose.capture.json'), JSON.stringify(contextOverride(candidate, receipt.identity)), { flag: 'wx', mode: 0o600 });
    return { state: 'captured-unqualified', workspace, identity: receipt.identity, entryCount: receipt.entryCount };
  } catch (error) {
    await removeWorkspace(workspace);
    throw error;
  }
}

export async function verifyCapture(workspace, builder, dependencies = {}) {
  const composePath = path.join(dependencies.repositoryRoot ?? repoRoot, 'deploy/docker-compose.yml');
  const root = await requireWorkspace(workspace);
  const receipt = JSON.parse(await readControl(path.join(root, 'capture.json')));
  const identity = parseBuildIdentity(receipt.identity);
  if (receipt.schema !== 'MoFaCTSSourceCaptureV1' || !/^[a-f0-9]{64}$/.test(receipt.localTreeDigestSha256)
    || receipt.composeDigestSha256 !== sha256(await readControl(composePath))) invalidSnapshot();
  const candidate = path.join(root, 'context');
  if ((await inspectSnapshotTree(candidate)).digestSha256 !== receipt.localTreeDigestSha256) invalidSnapshot();
  const recipe = await readControl(path.join(candidate, 'Dockerfile'));
  if (sha256(recipe) !== receipt.recipeDigestSha256) invalidSnapshot();
  const roots = captureRoots(recipe.toString('utf8'));
  // Every verification owns a new export; a prior successful export is not reused.
  // Verification must also work while the retained workspace is mounted read-only.
  // This exact temporary sibling is allocated here, never supplied by a receipt.
  const roundTrip = await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()), 'mofacts-source-round-trip-'));
  let sourceEntries;
  try {
    const observed = await exportSource(candidate, recipe, builder, roundTrip, dependencies.docker ?? docker);
    assertCapturedEntries(observed.entries, roots);
    if (observed.sourceSnapshotDigestSha256 !== identity.sourceSnapshotDigestSha256
      || (await inspectSnapshotTree(candidate)).digestSha256 !== receipt.localTreeDigestSha256) invalidSnapshot();
    sourceEntries = observed.entries;
  } finally {
    // This exact child was allocated above, never taken from receipt metadata.
    await requireWorkspace(root);
    if (path.dirname(roundTrip) !== await fs.realpath(os.tmpdir()) || !(await fs.lstat(roundTrip)).isDirectory()
      || (await fs.lstat(roundTrip)).isSymbolicLink()) invalidSnapshot();
    await removeOwnedTree(roundTrip);
  }
  const override = contextOverride(candidate, identity);
  if (!isDeepStrictEqual(JSON.parse(await readControl(path.join(root, 'compose.capture.json'))), override)) invalidSnapshot();
  return { root, candidate, receipt, identity, sourceEntries };
}

export async function collectCapturedTestInputs(workspace, builder, dependencies = {}) {
  const checked = await verifyCapture(workspace, builder, dependencies);
  const destination = path.join(checked.root, 'test-context');
  const receiptPath = path.join(checked.root, 'test-inputs.json');
  // A prior derivative is never silently replaced or reused.
  await fs.mkdir(destination, { mode: 0o700 });
  try {
    const receipt = await collectTestInputs(checked.candidate, dependencies.repositoryRoot ?? repoRoot, destination);
    if (receipt.buildLocalTreeDigestSha256 !== checked.receipt.localTreeDigestSha256
      || sha256(await readControl(path.join(destination, 'deploy/docker-compose.yml')))
        !== checked.receipt.composeDigestSha256) invalidSnapshot();
    await fs.writeFile(receiptPath, JSON.stringify({ schema: 'MoFaCTSTestInputsV1',
      identity: checked.identity, ...receipt }), { flag: 'wx', mode: 0o600 });
    return { ...receipt, workspace: checked.root, identity: checked.identity };
  } catch (error) {
    await requireWorkspace(checked.root);
    await removeOwnedTree(destination);
    throw error;
  }
}

export async function verifyCapturedTestInputs(workspace, builder, dependencies = {}) {
  const checked = await verifyCapture(workspace, builder, dependencies);
  const receipt = JSON.parse(await readControl(path.join(checked.root, 'test-inputs.json')));
  if (receipt.schema !== 'MoFaCTSTestInputsV1' || receipt.state !== 'test-inputs-captured-unqualified'
    || !isDeepStrictEqual(parseBuildIdentity(receipt.identity), checked.identity)
    || receipt.buildLocalTreeDigestSha256 !== checked.receipt.localTreeDigestSha256
    || receipt.testInputContractDigestSha256 !== sha256(JSON.stringify(TEST_INPUTS))) invalidSnapshot();
  const derivative = path.join(checked.root, 'test-context');
  const recipe = await readControl(path.join(checked.candidate, 'Dockerfile'));
  if (!(await readControl(path.join(derivative, 'Dockerfile'))).equals(recipe)
    || !(await readControl(path.join(derivative, '.dockerignore')))
      .equals(await readControl(path.join(checked.candidate, '.dockerignore')))
    || await supplementalDigest(derivative) !== receipt.supplementalDigestSha256) invalidSnapshot();
  // Docker owns cache/output exclusions. Never invent a second ignore parser
  // or hash installed node_modules as if it were captured source.
  const roundTrip = await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()), 'mofacts-test-round-trip-'));
  try {
    const observed = await exportSource(derivative, recipe, builder, roundTrip, dependencies.docker ?? docker);
    assertCapturedEntries(observed.entries, captureRoots(recipe.toString('utf8')));
    if (observed.sourceSnapshotDigestSha256 !== checked.identity.sourceSnapshotDigestSha256) {
      for (const difference of capturedSourceDifferences(checked.sourceEntries, observed.entries)) {
        console.error(`Captured source difference: ${JSON.stringify(difference)}`);
      }
      invalidSnapshot();
    }
    if (observed.sourceSnapshotDigestSha256 !== checked.identity.sourceSnapshotDigestSha256
      || await supplementalDigest(derivative) !== receipt.supplementalDigestSha256
      || !(await readControl(path.join(derivative, 'Dockerfile'))).equals(recipe)
      || !(await readControl(path.join(derivative, '.dockerignore')))
        .equals(await readControl(path.join(checked.candidate, '.dockerignore')))
      || (await inspectSnapshotTree(checked.candidate)).digestSha256 !== checked.receipt.localTreeDigestSha256) invalidSnapshot();
  } finally {
    await requireWorkspace(checked.root);
    if (path.dirname(roundTrip) !== await fs.realpath(os.tmpdir()) || !(await fs.lstat(roundTrip)).isDirectory()
      || (await fs.lstat(roundTrip)).isSymbolicLink()) invalidSnapshot();
    await removeOwnedTree(roundTrip);
  }
  return { state: 'test-inputs-verified-unqualified', identity: checked.identity,
    testInputContractDigestSha256: receipt.testInputContractDigestSha256,
    supplementalDigestSha256: receipt.supplementalDigestSha256 };
}

export async function prepareCapturedTestInputs(builder, baseCommit, dirty, dependencies = {}) {
  const captured = await prepareCapture(builder, baseCommit, dirty, dependencies);
  try { return await collectCapturedTestInputs(captured.workspace, builder, dependencies); }
  catch (error) {
    await removeWorkspace(captured.workspace);
    throw error;
  }
}

export async function buildCapturedSource(workspace, builder, envFile, dependencies = {}, verificationBundleFile) {
  const invoke = dependencies.docker ?? docker;
  const checked = await verifyCapture(workspace, builder, dependencies);
  const composePath = path.join(dependencies.repositoryRoot ?? repoRoot, 'deploy/docker-compose.yml');
  const compose = ['compose', '--env-file', path.resolve(envFile), '-f', composePath];
  const qualified = [...compose, '-f', path.join(checked.root, 'compose.capture.json')];
  const baseline = JSON.parse(await invoke([...compose, 'config', '--format', 'json']));
  if (baseline.services.mofacts.build.args?.MOFACTS_SOURCE_REVISION !== checked.identity.baseCommit) invalidSnapshot();
  let proofDirectory;
  let proofParent;
  let removeProofParent = false;
  let bundleDigestSha256;
  const removeProofCarrier = async () => {
    if (!proofDirectory) return;
    await fs.rm(path.join(proofDirectory, 'bundle.json'), { force: true });
    await fs.rm(path.join(proofDirectory, 'compose.json'), { force: true });
    await fs.rmdir(proofDirectory);
    proofDirectory = undefined;
    if (removeProofParent) {
      await fs.rmdir(proofParent);
      removeProofParent = false;
    }
  };
  try {
    let expectedBuildSecrets;
    let expectedSecrets;
    if (verificationBundleFile !== undefined) {
      const proofBytes = await readBuildVerificationBundle(verificationBundleFile);
      const release = (await readControl(path.join(checked.candidate, 'mofacts/.meteor/release'))).toString('utf8').trim();
      await validateBuildVerificationBundle(proofBytes, checked.identity, release);
      bundleDigestSha256 = verificationBundleHash(proofBytes);
      const baseBuild = baseline.services.mofacts.build;
      if (Object.hasOwn(baseline.secrets ?? {}, verificationSecret) || Object.hasOwn(baseBuild.args ?? {}, verificationHashArg)
        || (baseBuild.secrets ?? []).some(secret => (secret.target ?? secret.source) === verificationSecret)) {
        invalidSnapshot();
      }
      // Compose 5 delegates builds to Bake, which requires an explicit host
      // filesystem entitlement for secrets outside the build context. Keep the
      // proof carrier in the captured tree's already ignored local-build area
      // instead: it cannot enter the context and needs no broader entitlement.
      proofParent = path.join(checked.candidate, 'deploy/local-build');
      const parent = await fs.lstat(proofParent).catch(error => {
        if (error.code !== 'ENOENT') throw error;
        return undefined;
      });
      if (parent !== undefined && (!parent.isDirectory() || parent.isSymbolicLink())) invalidSnapshot();
      if (parent === undefined) {
        await fs.mkdir(proofParent, { mode: 0o700 });
        removeProofParent = true;
      }
      proofDirectory = await fs.mkdtemp(path.join(proofParent, 'verification-'));
      const file = path.join(proofDirectory, 'bundle.json');
      const override = path.join(proofDirectory, 'compose.json');
      await fs.writeFile(file, proofBytes, { flag: 'wx', mode: 0o600 });
      const descriptor = { source: verificationSecret, target: verificationSecret };
      const secret = { name: verificationSecret, file };
      expectedBuildSecrets = [...(baseBuild.secrets ?? []), descriptor];
      expectedSecrets = { ...baseline.secrets, [verificationSecret]: secret };
      await fs.writeFile(override, JSON.stringify({
        secrets: { [verificationSecret]: secret },
        services: { mofacts: { build: { secrets: [descriptor], args: { [verificationHashArg]: bundleDigestSha256 } } } },
      }), { flag: 'wx', mode: 0o600 });
      qualified.push('-f', override);
    }
    const effective = JSON.parse(await invoke([...qualified, 'config', '--format', 'json']));
    if (proofDirectory) {
      const build = effective.services?.mofacts?.build;
      if (build?.args?.[verificationHashArg] !== bundleDigestSha256
        || !isDeepStrictEqual(build.secrets, expectedBuildSecrets) || !isDeepStrictEqual(effective.secrets, expectedSecrets)) {
        invalidSnapshot();
      }
      delete build.args[verificationHashArg];
      if (baseline.services.mofacts.build.secrets === undefined) delete build.secrets;
      else build.secrets = baseline.services.mofacts.build.secrets;
      if (baseline.secrets === undefined) delete effective.secrets;
      else effective.secrets = baseline.secrets;
    }
    assertSourceBoundBuildChange(baseline, effective, checked.candidate, checked.identity);
    // Source compilation remains Compose-owned. No push, test:ci, SSH or deployment.
    await invoke([...qualified, 'build', '--builder', builder, '--no-cache', 'mofacts'], {
      timeout: 60 * 60 * 1000, consume: async (stream) => { for await (const chunk of stream) void chunk; },
    });
    await removeProofCarrier();
    if ((await inspectSnapshotTree(checked.candidate)).digestSha256 !== checked.receipt.localTreeDigestSha256) invalidSnapshot();
    return bundleDigestSha256 === undefined ? { state: 'built-unqualified', identity: checked.identity }
      : { state: 'built-unqualified', identity: checked.identity, bundleDigestSha256 };
  } finally {
    await removeProofCarrier();
  }
}

export async function main(argv) {
  const [action, ...rest] = argv;
  const args = new Map();
  for (let i = 0; i < rest.length; i += 2) {
    if (!/^--[a-z][a-z0-9-]*$/.test(rest[i]) || !rest[i + 1] || args.has(rest[i])) invalidSnapshot();
    args.set(rest[i], rest[i + 1]);
  }
  const allowed = { prepare: ['--builder', '--base-commit', '--dirty'],
    'prepare-tests': ['--builder', '--base-commit', '--dirty'], verify: ['--builder', '--workspace'],
    'collect-tests': ['--builder', '--workspace'],
    'verify-tests': ['--builder', '--workspace'],
    'compose-proof': ['--builder', '--workspace', '--native-results', '--native-receipt-sha256', '--registry'],
    build: ['--builder', '--workspace', '--env-file', ...(args.has('--verification-bundle') ? ['--verification-bundle'] : [])], cleanup: ['--workspace'] }[action];
  if (!allowed || allowed.length !== args.size || allowed.some((key) => !args.has(key))) invalidSnapshot();
  const builder = args.get('--builder');
  if (builder !== undefined && !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$/.test(builder)) invalidSnapshot();
  const dependencies = { docker: localDockerInvoker(builder, docker) };
  if (action === 'prepare' || action === 'prepare-tests') {
    if (!['true', 'false'].includes(args.get('--dirty'))) invalidSnapshot();
    const prepare = action === 'prepare' ? prepareCapture : prepareCapturedTestInputs;
    return prepare(builder, args.get('--base-commit'), args.get('--dirty') === 'true', dependencies);
  }
  if (action === 'verify') {
    const { identity } = await verifyCapture(args.get('--workspace'), builder, dependencies);
    return { state: 'capture-verified-unqualified', identity };
  }
  if (action === 'build') return buildCapturedSource(args.get('--workspace'), builder, args.get('--env-file'), dependencies, args.get('--verification-bundle'));
  if (action === 'collect-tests') return collectCapturedTestInputs(args.get('--workspace'), builder, dependencies);
  if (action === 'verify-tests') return verifyCapturedTestInputs(args.get('--workspace'), builder, dependencies);
  if (action === 'compose-proof') {
    const root = await requireWorkspace(args.get('--workspace'));
    const expectedTestInputs = await verifyCapturedTestInputs(root, builder, dependencies);
    const { writeCapturedVerificationBundle } = await import('./composeVerificationBundle.mjs');
    return writeCapturedVerificationBundle({
      root, expectedTestInputs, resultsDirectory: args.get('--native-results'),
      expectedReceiptSha256: args.get('--native-receipt-sha256'), registryFile: args.get('--registry'),
    });
  }
  await removeWorkspace(args.get('--workspace'));
  return { state: 'temporary-capture-removed' };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((result) => process.stdout.write(`${JSON.stringify(result)}\n`), () => {
    process.stderr.write('Build-source operation failed; no qualification was issued.\n');
    process.exitCode = 1;
  });
}
