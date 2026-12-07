import fs from 'node:fs/promises';
import path from 'node:path';
import { readCiFile } from '../../mofacts/scripts/security-audit/qualification/collectCiEvidence.mjs';
import { sha256 } from './manifest.mjs';
import { changesBetween, classifyChanges, createPolicySnapshot, parsePolicySnapshot } from './policy.mjs';

export const POLICY_SNAPSHOT_FILE = 'release-policy.json';

export function policySnapshotFor(operation, repository) {
  const { manifest, manifestSha256 } = operation;
  const runtimeSettingsChanged = manifest.updates.length > 0;
  const policy = classifyChanges(changesBetween(repository, manifest.baseRevision, manifest.deploymentRevision),
    { runtimeSettingsChanged });
  return createPolicySnapshot(policy, { manifestSha256, baseRevision: manifest.baseRevision,
    deploymentRevision: manifest.deploymentRevision, runtimeSettingsChanged });
}

export function policySnapshotBytes(snapshot) {
  return Buffer.from(JSON.stringify(parsePolicySnapshot(snapshot), null, 2) + '\n');
}

export async function retainPolicySnapshot(operation, repository) {
  const snapshot = policySnapshotFor(operation, repository);
  const bytes = policySnapshotBytes(snapshot);
  const destination = path.join(operation.manifest.evidenceDirectory, POLICY_SNAPSHOT_FILE);
  try { await fs.writeFile(destination, bytes, { flag: 'wx', mode: 0o600 }); }
  catch (error) {
    if (error.code !== 'EEXIST' || !(await readCiFile(destination, 1024 * 1024)).equals(bytes)) throw Error('Frozen release policy differs; select a new release run');
  }
  return { snapshot, sha256: sha256(bytes), file: destination };
}

export async function readPolicySnapshot(operation) {
  const file = path.join(operation.manifest.evidenceDirectory, POLICY_SNAPSHOT_FILE);
  const bytes = await readCiFile(file, 1024 * 1024);
  const snapshot = parsePolicySnapshot(JSON.parse(bytes.toString('utf8')));
  if (snapshot.manifestSha256 !== operation.manifestSha256
    || snapshot.baseRevision !== operation.manifest.baseRevision
    || snapshot.deploymentRevision !== operation.manifest.deploymentRevision
    || snapshot.runtimeSettingsChanged !== (operation.manifest.updates.length > 0)) throw Error('Frozen release policy belongs to another operation');
  return { snapshot, sha256: sha256(bytes), file };
}
