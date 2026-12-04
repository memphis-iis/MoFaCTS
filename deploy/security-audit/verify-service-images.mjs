import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { readCiFile, realDirectory } from '../../mofacts/scripts/security-audit/qualification/collectCiEvidence.mjs';
import { parseCiEvidenceJson } from '../../mofacts/scripts/security-audit/qualification/ciEvidence.mjs';
import { parsePublishedImage } from '../../mofacts/common/securityAudit/releaseReceipt.mjs';
import { parseTrivyRepositoryObservationV2 } from '../../mofacts/scripts/security-audit/repository/observationsV2.mjs';

// Supplement the application receipt with every service observed on the host.
// Inventory entries contain only Compose identity and native image reference.
export function verifyServiceImages(release, inventory, scans) {
  if (!Array.isArray(release) || !release.length || !Array.isArray(inventory)
    || release.length !== inventory.length) throw Error('Incomplete service inventory');
  const expected = new Map(release.map(service => [service.service, service]));
  if (release.some(service => typeof service.service !== 'string' || !/^[a-z0-9_-]+\/[a-z0-9_-]+$/.test(service.service))
    || expected.size !== release.length || new Set(inventory.map(service => service.service)).size !== inventory.length) {
    throw Error('Duplicate service identity');
  }
  return inventory.map(observed => {
    const candidate = expected.get(observed.service);
    if (!candidate) throw Error('Unqualified deployed service');
    const publication = parsePublishedImage(candidate.publishedImage);
    const reference = candidate.image;
    if (typeof reference !== 'string' || !reference.endsWith('@' + publication.digest)) {
      throw Error('Service image must use its immutable registry digest');
    }
    const nativeIds = [publication.digest, publication.configDigest, publication.platformManifestDigest];
    if (typeof observed.engineImageReference !== 'string' || !nativeIds.includes(observed.engineImageReference)) {
      throw Error('Deployed service image differs from the qualified image');
    }
    const scanBytes = scans.get(candidate.scanFile);
    const scan = parseCiEvidenceJson(scanBytes, 8 * 1024 * 1024);
    const image = reference.slice(0, reference.lastIndexOf('@') + 1)
      + (publication.platformManifestDigest ?? publication.digest);
    const parsed = parseTrivyRepositoryObservationV2({ exitCode: 0, stdout: scanBytes }, image);
    if (parsed.state !== 'observed' || scan.Metadata?.ImageID !== publication.configDigest
      || !scan.Results.some(result => result.Class === 'os-pkgs')
      || scan.Metadata?.OS?.EOSL === true || !Number.isFinite(Date.parse(scan.CreatedAt))) {
      throw Error('Service scan identity or coverage is incomplete');
    }
    const findings = scan.Results.flatMap(result => result.Vulnerabilities ?? []);
    if (findings.length) throw Error('Service image has unresolved security findings');
    return { service: observed.service, image: reference, configDigest: publication.configDigest,
      scanTime: scan.CreatedAt, findings: 0 };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const [releaseFile, inventoryFile, evidenceDirectory, ...extra] = process.argv.slice(2);
    if (!evidenceDirectory || extra.length) throw Error('Expected release, inventory and evidence directory');
    const directory = await realDirectory(evidenceDirectory);
    const release = parseCiEvidenceJson(await readCiFile(path.resolve(releaseFile), 65536), 65536);
    const inventory = parseCiEvidenceJson(await readCiFile(path.resolve(inventoryFile), 65536), 65536);
    const scans = new Map();
    for (const candidate of release) {
      if (typeof candidate.scanFile !== 'string' || path.basename(candidate.scanFile) !== candidate.scanFile) {
        throw Error('Scan must be a file in the evidence directory');
      }
      scans.set(candidate.scanFile, await readCiFile(path.join(directory, candidate.scanFile), 8 * 1024 * 1024));
    }
    console.log(JSON.stringify({ state: 'service-images-verified', services: verifyServiceImages(release, inventory, scans) }));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
