import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyServiceImages } from './verify-service-images.mjs';

const digest = 'sha256:' + 'a'.repeat(64);
const configDigest = 'sha256:' + 'b'.repeat(64);
const image = 'registry.example/mongo@' + digest;
const candidate = { service: 'mofacts/mongodb', image, scanFile: 'mongo.json',
  publishedImage: { kind: 'manifest', digest, configDigest, platform: 'linux/amd64' } };
const observed = { service: candidate.service, engineImageReference: configDigest };
const scan = { ArtifactName: image, CreatedAt: '2026-12-04T18:00:00Z',
  Metadata: { ImageID: configDigest, OS: { Family: 'ubuntu' } },
  Results: [{ Target: 'ubuntu', Class: 'os-pkgs', Vulnerabilities: [] }] };
const run = (release = [candidate], inventory = [observed], report = scan) =>
  verifyServiceImages(release, inventory, new Map([['mongo.json', Buffer.from(JSON.stringify(report))]]));

test('accepts matching service and complete zero-finding scan', () => {
  assert.equal(run()[0].findings, 0);
});
test('rejects omitted services and an unqualified extra service', () => {
  assert.throws(() => run([], [observed]));
  assert.throws(() => run([candidate], [observed, { service: 'mofacts/redis' }]));
  assert.throws(() => run([candidate], [{ ...observed, service: 'other/mongodb' }]));
});
test('rejects a deployed image that differs from the scanned candidate', () => {
  assert.throws(() => run([candidate], [{ ...observed, engineImageReference: 'sha256:' + 'c'.repeat(64) }]));
});
test('rejects findings at every severity including an unfixed low finding', () => {
  for (const Severity of ['UNKNOWN', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL']) {
    const report = structuredClone(scan);
    report.Results[0].Vulnerabilities = [{ VulnerabilityID: 'CVE-2026-12345', PkgName: 'libc6', Severity }];
    assert.throws(() => run([candidate], [observed], report), /unresolved/);
  }
});
test('rejects wrong scan identity, missing coverage and duplicate services', () => {
  assert.throws(() => run([candidate], [observed], { ...scan, ArtifactName: 'other' }));
  assert.throws(() => run([candidate], [observed], { ...scan, Metadata: { ImageID: digest } }));
  assert.throws(() => run([candidate], [observed], { ...scan, Results: [] }));
  assert.throws(() => run([candidate, candidate], [observed, observed]));
});
