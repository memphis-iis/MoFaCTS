import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { readOperation, readSteps, appendStep, json, sha256 } from './manifest.mjs';
import { assertPreflight } from './policy.mjs';
import { policySnapshotFor, readPolicySnapshot, retainPolicySnapshot } from './policy-store.mjs';
import { verifySourceEvidence, verifyStagingQualification, verifyRegistry, assertLive } from './evidence.mjs';
import { exportHeaders, verifyPersonalExport, verifyAcceptance } from './acceptance.mjs';
import { readCiFile } from '../../mofacts/scripts/security-audit/qualification/collectCiEvidence.mjs';
import { recordDeploymentRelease } from '../../mofacts/scripts/security-audit/qualification/recordDeploymentRelease.mjs';
import { parseReleaseBytes, prepareReleaseRecordStorage, readReleaseBytes, writeReleaseRecord } from '../../mofacts/scripts/security-audit/qualification/releaseRecordStore.mjs';
import { acceptanceEvidenceIdentity, createHostAcceptanceEvidence, deploymentContext, parseHostAcceptanceEvidence,
  parseReadinessEvidence } from '../functional-tests/acceptance-evidence.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const git = args => execFileSync('git', ['-C', ROOT, ...args], { encoding: 'utf8', maxBuffer: 8 * 1024 ** 2, stdio: ['ignore', 'pipe', 'pipe'] }).trim();

async function retainExact(file, bytes) {
  try { await fs.writeFile(file, bytes, { flag: 'wx', mode: 0o600 }); }
  catch (error) { if (error.code !== 'EEXIST' || !(await readCiFile(file, 16 * 1024 ** 2)).equals(Buffer.from(bytes))) throw error; }
}

async function retainDeploymentResult(manifest, manifestSha256, fingerprint, deployedAt) {
  const value = { schema: 'MoFaCTSDeploymentResultV1', target: manifest.target, runId: manifest.runId,
    manifestSha256, applicationRevision: manifest.application.revision, technicalFingerprint: fingerprint, deployedAt };
  await retainExact(path.join(manifest.evidenceDirectory, 'deployment-result.json'), JSON.stringify(value, null, 2) + '\n');
  return value;
}

export async function host(ssh, request) {
  const recovery = await fs.readFile(new URL('./recovery.py', import.meta.url));
  const driver = await fs.readFile(new URL('./host.py', import.meta.url));
  const b64 = value => Buffer.from(value).toString('base64');
  const program = `import sys,types,base64,json\nr=types.ModuleType('recovery')\nexec(base64.b64decode('${b64(recovery)}'),r.__dict__)\nsys.modules['recovery']=r\nh={'__name__':'release_host'}\nexec(base64.b64decode('${b64(driver)}'),h)\ntry:\n print(json.dumps(h['main'](json.loads(base64.b64decode('${b64(JSON.stringify(request))}')))))\nexcept Exception as error:\n print(json.dumps({'state':'operation-failed','errorType':type(error).__name__,'reason':str(error) if type(error) is ValueError else 'Host prerequisite or operation unavailable'}))\n sys.exit(1)\n`;
  const args = ['-F', 'none', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', '-o', 'IdentitiesOnly=yes',
    '-o', 'StrictHostKeyChecking=yes', '-o', `UserKnownHostsFile=${ssh.knownHosts}`, '-i', ssh.key];
  if (ssh.hostKeyAlias) args.push('-o', `HostKeyAlias=${ssh.hostKeyAlias}`);
  args.push(ssh.host, 'sudo', '-n', 'python3', '-');
  return new Promise((resolve, reject) => {
    const child = spawn('ssh', args, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    const chunks = []; let size = 0;
    const timer = setTimeout(() => child.kill(), 1800000); // Individual host commands have shorter deadlines.
    child.stdout.on('data', data => { size += data.length; if (size > 8 * 1024 ** 2) child.kill(); else chunks.push(data); });
    child.stderr.resume(); // SSH or subprocess diagnostics may contain private paths.
    child.on('error', () => { clearTimeout(timer); reject(Error('Release transport failed')); });
    child.on('close', code => {
      clearTimeout(timer);
      if (code !== 0 || size > 8 * 1024 ** 2) {
        let reason = 'Release host operation failed';
        try { const result = JSON.parse(Buffer.concat(chunks).toString('utf8')); if (result.state === 'operation-failed') reason += ': ' + result.errorType + ': ' + result.reason; } catch { /* No raw transport diagnostics. */ }
        return reject(Error(reason + '; use status before any retry'));
      }
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(Error('Invalid host observation')); }
    });
    child.stdin.on('error', () => {});
    child.stdin.end(program);
  });
}

export async function preflight(operation, remote = host) {
  const { manifest } = operation;
  const pins = (await json(path.join(ROOT, 'mofacts/package.json'))).engines;
  const policy = policySnapshotFor(operation, ROOT).policy;
  const evidence = await verifySourceEvidence(operation, pins);
  await verifyRegistry(operation);
  const observed = await remote(manifest.ssh, { action: 'observe', target: manifest.target, updates: manifest.updates,
    changedServices: manifest.changedServices });
  await prepareReleaseRecordStorage(manifest.recordPath);
  const recordBytes = await readReleaseBytes(manifest.recordPath);
  parseReleaseBytes(recordBytes);
  if (sha256(recordBytes) !== observed.receipt.recordDigestSha256) throw Error('Workstation authority and protected target receipt disagree');
  const result = assertPreflight({ manifest, policy, observed, pins, currentNode: process.versions.node,
    privateFilesPresent: true, clean: git(['status', '--porcelain', '--untracked-files=all']) === '',
    sourceRevision: git(['rev-parse', 'HEAD']), requiredBytes: manifest.requiredBytes + observed.dataRecoveryBytes, evidenceVerified: true });
  if (manifest.target === 'production') {
    const staging = await remote(manifest.staging2Ssh, { action: 'qualification-observation', target: 'staging2', updates: [],
      runId: manifest.staging2RunId });
    await verifyStagingQualification(operation, staging, policy);
  }
  return { ...result, observed, evidence };
}

export async function run(action, manifestFile, extra = []) {
  const operation = await readOperation(manifestFile);
  const { manifest, manifestSha256 } = operation;
  const request = { target: manifest.target, runId: manifest.runId, updates: manifest.updates };
  const steps = await readSteps(manifest.evidenceDirectory, manifestSha256);
  const last = name => steps.findLast(row => row.step === name);
  if (last('preflight') && last('preflight').evidenceSha256 !== operation.evidenceSha256) throw Error('Retained evidence changed; select a new release run');
  const record = (step, outcome) => appendStep(manifest.evidenceDirectory, manifestSha256, step, outcome);
  if (action === 'preflight') {
    const result = await preflight(operation);
    const frozen = await retainPolicySnapshot(operation, ROOT);
    return { ...result, policySha256: frozen.sha256 };
  }
  if (action === 'status') return host(manifest.ssh, { ...request, action: 'status' });
  if (action === 'rollback') {
    if (!last('recovery')) throw Error('Verified recovery record required');
    const previous = await readReleaseBytes(path.join(manifest.evidenceDirectory, 'previous-release-record.json'));
    if (sha256(previous) !== last('workstation-recovery')?.recordSha256
      || sha256(Buffer.from(JSON.stringify(parseReleaseBytes(previous), null, 2) + '\n')) !== sha256(previous)) throw Error('Previous workstation record recovery is unavailable');
    const current = await readReleaseBytes(manifest.recordPath);
    if (!current.equals(previous)) {
      const candidateReceipt = await json(path.join(manifest.evidenceDirectory, 'release-record', 'release-receipt.json'));
      if (sha256(current) !== candidateReceipt.recordDigestSha256) throw Error('Another release changed the workstation authority; preserve both records');
    }
    const status = await host(manifest.ssh, { ...request, action: 'status' });
    const outcome = status.restoredFingerprint === status.observation.fingerprint ? status.observation
      : await host(manifest.ssh, { ...request, action: 'restore', recoverySha256: last('recovery').manifestSha256Recovery });
    if (sha256(previous) !== outcome.receipt.recordDigestSha256) throw Error('Restored host receipt differs from the previous authority');
    if (!current.equals(previous)) {
      await writeReleaseRecord(manifest.recordPath, previous);
      if (sha256(await readReleaseBytes(manifest.recordPath)) !== sha256(previous)) throw Error('Workstation recovery readback differs');
    }
    await record('restored', { fingerprint: outcome.fingerprint });
    return { state: 'restored-acceptance-pending', fingerprint: outcome.fingerprint };
  }
  if (action === 'deploy') {
    if (last('technical')) {
      const live = await host(manifest.ssh, { ...request, action: 'observe' });
      assertLive(live, operation);
      if (live.fingerprint !== last('technical').fingerprint) throw Error('Completed stage no longer matches the host');
      await retainDeploymentResult(manifest, manifestSha256, live.fingerprint, last('technical').deployedAt);
      return { state: 'technical-complete-acceptance-pending', fingerprint: live.fingerprint };
    }
    if (last('mutation-requested')) {
      const status = await host(manifest.ssh, { ...request, action: 'status' });
      if (status.restoredFingerprint === status.observation.fingerprint) {
        await record('restored', { fingerprint: status.observation.fingerprint });
        return { state: 'previous-release-restored-candidate-not-deployed', fingerprint: status.observation.fingerprint };
      }
      if (status.technicalFingerprint && status.technicalFingerprint === status.observation.fingerprint) {
        assertLive(status.observation, operation);
        await record('technical', { fingerprint: status.observation.fingerprint, deployedAt: status.observation.capturedAt });
        await retainDeploymentResult(manifest, manifestSha256, status.observation.fingerprint, status.observation.capturedAt);
        return { state: 'technical-complete-acceptance-pending', fingerprint: status.observation.fingerprint };
      }
      if (status.mutationStarted) throw Error('Interrupted mutation: recover the captured unit; do not replay blindly');
    }
    const ready = await preflight(operation);
    const frozen = await retainPolicySnapshot(operation, ROOT);
    await record('preflight', { fingerprint: ready.observed.fingerprint, evidenceSha256: operation.evidenceSha256,
      policySha256: frozen.sha256, sourceEvidence: ready.evidence });
    if (!last('workstation-recovery')) {
      const previous = await readReleaseBytes(manifest.recordPath);
      const selected = path.join(manifest.evidenceDirectory, 'previous-release-record.json');
      try { await fs.writeFile(selected, previous, { flag: 'wx', mode: 0o600 }); }
      catch (error) { if (error.code !== 'EEXIST' || !(await readReleaseBytes(selected)).equals(previous)) throw error; }
      await record('workstation-recovery', { recordSha256: sha256(previous) });
    }
    let capture = last('recovery');
    if (!capture) {
      const status = await host(manifest.ssh, { ...request, action: 'status' });
      const result = status.capture ?? await host(manifest.ssh, { ...request, action: 'capture', fingerprint: ready.observed.fingerprint });
      if (result.fingerprint !== ready.observed.fingerprint) throw Error('Interrupted capture no longer matches the target');
      capture = await record('recovery', { manifestSha256Recovery: result.manifestSha256, fingerprint: result.fingerprint, durationMs: result.durationMs });
    }
    const updates = await Promise.all(manifest.updates.map(async row => ({ ...row,
      contentBase64: (await readCiFile(row.source, 16 * 1024 ** 2)).toString('base64') })));
    await record('mutation-requested', { fingerprint: ready.observed.fingerprint });
    const result = await host(manifest.ssh, { ...request, action: 'apply', updates, services: operation.services,
      changedServices: manifest.changedServices, recoverySha256: capture.manifestSha256Recovery });
    assertLive(result, operation);
    await record('technical', { fingerprint: result.fingerprint, deployedAt: result.capturedAt, durationMs: result.durationMs });
    await retainDeploymentResult(manifest, manifestSha256, result.fingerprint, result.capturedAt);
    return { state: 'technical-complete-acceptance-pending', fingerprint: result.fingerprint, deployedAt: result.capturedAt };
  }
  if (action === 'accept') {
    if (extra.length !== 3 || !last('technical') || last('restored')) throw Error('Supply acceptance JSON, private export and private export expectation after technical completion');
    const live = await host(manifest.ssh, { ...request, action: 'observe' });
    assertLive(live, operation);
    const verified = last('acceptance-verified');
    if (verified ? live.runtimeFingerprint !== verified.runtimeFingerprint : live.fingerprint !== last('technical').fingerprint) throw Error('Runtime changed after technical verification');
    const frozen = await readPolicySnapshot(operation);
    if (!isDeepStrictEqual(frozen.snapshot, policySnapshotFor(operation, ROOT))) throw Error('Frozen release policy differs from the candidate source');
    const policy = frozen.snapshot.policy;
    let expectedEvidence; const boundInputs = [];
    if (manifest.target === 'production') {
      const deployment = deploymentContext(operation, await json(path.join(manifest.evidenceDirectory, 'deployment-result.json')));
      if (deployment.technicalFingerprint !== last('technical').fingerprint || deployment.deployedAt !== last('technical').deployedAt) throw Error('Deployment result differs from the release journal');
      const readinessBytes = await readCiFile(path.join(manifest.evidenceDirectory, 'readiness-ui-observation.json'), 1024 * 1024);
      const hostBytes = await readCiFile(path.join(manifest.evidenceDirectory, 'host-acceptance-observation.json'), 1024 * 1024);
      parseReadinessEvidence(JSON.parse(readinessBytes.toString('utf8')), deployment);
      const hostEvidence = parseHostAcceptanceEvidence(JSON.parse(hostBytes.toString('utf8')), deployment);
      const controlsBytes = await readCiFile(path.join(manifest.evidenceDirectory, 'host-controls.json'), 8 * 1024 ** 2);
      const acquisitionBytes = await readCiFile(path.join(manifest.evidenceDirectory, 'host-acquisition-before-receipt.json'), 1024 * 1024);
      const previousRecordBytes = await readCiFile(path.join(manifest.evidenceDirectory, 'previous-release-record.json'), 1024 * 1024);
      if (hostEvidence.rawEvidence.controlsSha256 !== sha256(controlsBytes)
        || hostEvidence.rawEvidence.acquisitionSha256 !== sha256(acquisitionBytes)
        || hostEvidence.rawEvidence.previousRecordSha256 !== sha256(previousRecordBytes)) throw Error('Bound host evidence differs from its audited source');
      if (!isDeepStrictEqual(hostEvidence, await createHostAcceptanceEvidence({ controlsBytes, acquisitionBytes,
        previousRecordBytes }, deployment, verified ? new Date(verified.observedAt) : new Date()))) {
        throw Error('Bound host evidence does not reproduce from its audited source');
      }
      expectedEvidence = acceptanceEvidenceIdentity({ readinessBytes, hostBytes, policySha256: frozen.sha256 });
      boundInputs.push(readinessBytes, hostBytes, controlsBytes, acquisitionBytes, previousRecordBytes);
    }
    const acceptanceInputs = await Promise.all(extra.map(file => readCiFile(path.resolve(file), 16 * 1024 ** 2)));
    const inputSha256 = sha256(Buffer.concat([...acceptanceInputs, ...boundInputs]));
    if (verified && verified.inputSha256 !== inputSha256) throw Error('Interrupted acceptance inputs changed');
    const exportResult = verifyPersonalExport(await readCiFile(path.resolve(extra[1]), 16 * 1024 ** 2),
      exportHeaders(ROOT, manifest.application.revision), await json(path.resolve(extra[2])));
    const acceptance = verifyAcceptance(await json(path.resolve(extra[0])), { target: manifest.target,
      revision: manifest.application.revision, deployedAt: last('technical').deployedAt, fingerprint: last('technical').fingerprint,
      exportResult, requiredChecks: policy.acceptanceChecks, expectedEvidence });
    if (!verified) await record('acceptance-verified', { runtimeFingerprint: live.runtimeFingerprint, inputSha256 });
    if (manifest.operation !== 'services' && !last('release-recorded')) {
      const directory = path.join(manifest.evidenceDirectory, 'release-record');
      await fs.mkdir(directory, { mode: 0o700, recursive: true });
      const candidate = path.join(directory, 'candidate.json');
      const app = manifest.application;
      const candidateValue = { deployedAtUtc: new Date(last('technical').deployedAt).toISOString(), baseCommit: app.revision,
        includedUncommittedLocalChanges: false, image: app.image.slice(0, app.image.lastIndexOf('@')) + ':' + app.tag,
        tag: app.tag, digest: app.publishedImage.digest };
      const authority = await readReleaseBytes(manifest.recordPath);
      const previous = await readReleaseBytes(path.join(manifest.evidenceDirectory, 'previous-release-record.json'));
      const current = parseReleaseBytes(authority);
      if (!authority.equals(previous) && Object.entries(candidateValue).some(([key, value]) => current[key] !== value)) throw Error('Another release changed the workstation authority');
      await retainExact(candidate, JSON.stringify(candidateValue) + '\n');
      await prepareReleaseRecordStorage(manifest.recordPath);
      await recordDeploymentRelease({ recordPath: manifest.recordPath, candidatePath: candidate, sshHost: manifest.ssh.host,
        sshKey: manifest.ssh.key, knownHosts: manifest.ssh.knownHosts, hostKeyAlias: manifest.ssh.hostKeyAlias,
        evidenceDirectory: directory, participantChecksPassed: true, resumeInterrupted: Boolean(verified) });
      const receiptBytes = await readCiFile(path.join(directory, 'release-receipt.json'), 8192);
      await host(manifest.ssh, { ...request, action: 'install-receipt', contentBase64: receiptBytes.toString('base64') });
      await record('release-recorded', { receiptSha256: sha256(receiptBytes) });
    }
    const final = await host(manifest.ssh, { ...request, action: 'observe' });
    assertLive(final, operation);
    if (manifest.operation !== 'services') {
      const receipt = await json(path.join(manifest.evidenceDirectory, 'release-record', 'release-receipt.json'));
      if (!isDeepStrictEqual(final.receipt, receipt) || sha256(await readReleaseBytes(manifest.recordPath)) !== receipt.recordDigestSha256) throw Error('Final receipt and workstation authority differ');
    } else if (sha256(await readReleaseBytes(manifest.recordPath)) !== final.receipt.recordDigestSha256) throw Error('Retained application authority changed');
    const bytes = Buffer.from(JSON.stringify({ ...acceptance, technicalFingerprint: final.fingerprint }) + '\n');
    await host(manifest.ssh, { ...request, action: 'retain-acceptance', fingerprint: final.fingerprint,
      contentBase64: bytes.toString('base64'), sha256: sha256(bytes) });
    const readback = await host(manifest.ssh, { ...request, action: 'read-acceptance' });
    if (readback.sha256 !== sha256(bytes)) throw Error('Independent acceptance readback differs');
    await retainExact(path.join(manifest.evidenceDirectory, manifest.target + '-acceptance.json'), bytes);
    if (!last('accepted')) await record('accepted', { fingerprint: final.fingerprint, acceptanceSha256: sha256(bytes) });
    return { state: 'accepted', target: manifest.target, acceptanceSha256: sha256(bytes), checks: acceptance.checks };
  }
  throw Error('Use preflight, deploy, status, rollback or accept');
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const [action, manifestFile, ...extra] = process.argv.slice(2);
    const result = await run(action, manifestFile, extra);
    process.stdout.write(JSON.stringify(result) + '\n');
  } catch (error) { process.stderr.write(error.message + '\n'); process.exitCode = 1; }
}
