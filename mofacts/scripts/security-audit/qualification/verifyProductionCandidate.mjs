import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { AUDIT_CATALOG_V3 } from '../../../common/securityAudit/catalogRegistry.ts';
import { parseSecurityAuditReportV2 } from '../../../common/securityAudit/reportV2.ts';
import { parseAuditFileV2, readAuditFileV2 } from '../core/producerFilesV2.mjs';
import { readCiFile } from './collectCiEvidence.mjs';
import { parseCiEvidenceJson } from './ciEvidence.mjs';
import { closeoutImageControls } from './reproducibleCloseoutV3.mjs';

/** The readback comes from the authenticated staging2 receiver. Its archived
 * receipt is independent of the copy supplied to this promotion. */
export async function verifyProductionCandidate({ revision, scannerRevision, deployedAt, image, readbackBytes, receipt, scanBytes }) {
  // The caller obtains these independently from the frozen scanner checkout and
  // protected staging2 deployment receipt, not from the report being verified.
  if (!/^[a-f0-9]{40}$/.test(revision) || !/^[a-f0-9]{40}$/.test(scannerRevision)
      || !Number.isFinite(Date.parse(deployedAt))) throw Error('Explicit application, scanner and deployment identities required');
  const report = await parseSecurityAuditReportV2(parseAuditFileV2(readbackBytes), { purpose: 'retained' });
  if (report.target !== 'https://staging2.optimallearning.org' || report.reportType !== 'full' ||
      report.catalogDigestSha256 !== AUDIT_CATALOG_V3.catalogDigestSha256 ||
      report.deployedApplicationRevision.state !== 'observed' || report.deployedApplicationRevision.value !== revision ||
      report.deployedImageDigest.state !== 'observed' || report.deployedImageDigest.value !== image ||
      report.scannerSourceRevision !== scannerRevision || Date.parse(report.startedAt) < Date.parse(deployedAt)) {
    throw Error('Staging2 report identity or deployment window differs from the release candidate');
  }
  if (receipt.ingestedReportMatched !== true || receipt.target !== report.target ||
      receipt.reportId !== report.reportId || receipt.digestSha256 !== report.digestSha256 ||
      receipt.reportBytesSha256 !== createHash('sha256').update(readbackBytes).digest('hex')) {
    throw Error('Staging2 receiver readback differs from its retained receipt');
  }
  if (report.counts.pass !== 70 || report.executionErrors.length ||
      Object.values(report.sections).some(section => section.controls.some(control => control.status !== 'PASS'))) {
    throw Error('Staging2 full report contains unresolved controls');
  }
  for (const row of closeoutImageControls(scanBytes, report)) {
    const recorded = report.sections.repository.controls.find(control => control.controlId === row.controlId);
    if (row.status !== 'PASS' || recorded?.evidence.metrics?.findingCount !== row.evidence.metrics.findingCount ||
        recorded?.evidence.metrics?.evaluatedCount !== row.evidence.metrics.evaluatedCount) {
      throw Error('Runtime image scan conflicts with the accepted staging2 report');
    }
  }
  const inventory = parseCiEvidenceJson(scanBytes, 8 * 1024 * 1024);
  if (inventory.Results.some(result => result.Vulnerabilities?.length)) {
    throw Error('Corrective release application image has unresolved vulnerability findings');
  }
  return { reportId: report.reportId, revision, scannerRevision, deployedAt, image, digestSha256: report.digestSha256 };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [revision, scannerRevision, deployedAt, image, readbackFile, receiptFile, scanFile] = process.argv.slice(2);
  if (process.argv.length !== 9) throw Error('Expected application revision, frozen scanner revision, protected deployment time, image, receiver readback, receipt, and scan');
  const [readbackBytes, receiptBytes, scanBytes] = await Promise.all([
    readAuditFileV2(readbackFile), readAuditFileV2(receiptFile), readCiFile(scanFile, 8 * 1024 * 1024),
  ]);
  console.log(JSON.stringify(await verifyProductionCandidate({
    revision, scannerRevision, deployedAt, image, readbackBytes, receipt: parseCiEvidenceJson(receiptBytes, 65536), scanBytes,
  })));
}
