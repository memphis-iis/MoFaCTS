import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  boundedNpmFindings,
  developmentOnlyNpmFindings,
  npmAuditFindings,
  parseNpmAuditVulnerabilityCount,
} from './scanner-parsers.mjs';
import {
  boundedBuildExposureObservations,
  classifyDevelopmentDependencyPosture,
} from './dependency-posture.mjs';

function validatedFindings(audit) {
  if (audit?.error) throw new Error('npm audit reported an execution error');
  parseNpmAuditVulnerabilityCount(audit);
  const findings = npmAuditFindings(audit);
  if (Object.values(audit.vulnerabilities).some(row => !Array.isArray(row.via)
    || row.via.some(via => typeof via !== 'string' && !['string', 'number'].includes(typeof via?.source)))) {
    throw new Error('npm audit advisory details are incomplete');
  }
  for (const severity of ['info', 'low', 'moderate', 'high', 'critical']) {
    const count = audit.metadata.vulnerabilities[severity];
    if (!Number.isSafeInteger(count) || count < 0
      || count !== findings.filter((finding) => finding.severity === severity).length) {
      throw new Error('npm audit severity counts do not match its findings');
    }
  }
  if (audit.metadata.vulnerabilities.total !== findings.length) {
    throw new Error('npm audit total count does not match its findings');
  }
  return findings;
}

export function assessCiDependencies(allAudit, runtimeAudit, policy, lockfile) {
  const allFindings = validatedFindings(allAudit);
  const runtimeFindings = validatedFindings(runtimeAudit);
  const developmentFindings = developmentOnlyNpmFindings(allFindings, runtimeFindings);
  const developmentPosture = classifyDevelopmentDependencyPosture(developmentFindings, policy, lockfile);
  const blockingRuntimeFindings = runtimeFindings.filter((finding) => ['high', 'critical'].includes(finding.severity));
  return {
    runtimeFindings,
    developmentFindings,
    developmentPosture,
    blockingRuntimeFindings,
    status: blockingRuntimeFindings.length > 0 || developmentPosture.status === 'FAIL' ? 'FAIL' : 'PASS',
  };
}

function reportFindings(lockfile, scope, findings) {
  const ids = new Set(findings.flatMap(row => row.advisories.map(via => via.ghsa ?? via.source)));
  console.log(`${lockfile} ${scope}  ${findings.length} affected packages, ${ids.size} distinct advisories`);
  // The audit log must enumerate even low severity findings beyond the preview
  // limit. Retain the display parser's identifier bounds, never raw tool text.
  for (const observation of boundedNpmFindings(findings, findings.length)) console.log(observation);
  for (const finding of findings) {
    for (const via of finding.advisories) {
      const severity = via.severity ? ` severity=${via.severity}` : '';
      console.log(`npm.${finding.name} advisory=${via.ghsa ?? via.source}${severity}`);
    }
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  try {
    const [lockfile, allPath, runtimePath] = process.argv.slice(2);
    if (!allPath || !runtimePath || process.argv.length !== 5) {
      throw new Error('Expected a lockfile identity and full/runtime npm audit JSON files');
    }
    const policy = JSON.parse(fs.readFileSync(new URL('./development-dependency-exposure.json', import.meta.url), 'utf8'));
    const result = assessCiDependencies(
      JSON.parse(fs.readFileSync(allPath, 'utf8')),
      JSON.parse(fs.readFileSync(runtimePath, 'utf8')),
      policy,
      lockfile,
    );
    reportFindings(lockfile, 'runtime', result.runtimeFindings);
    reportFindings(lockfile, 'development', result.developmentFindings);
    const { confirmed } = result.developmentPosture;
    for (const observation of boundedBuildExposureObservations(confirmed, confirmed.length)) console.log(observation);
    console.log(`${lockfile} ${result.status}  ${result.blockingRuntimeFindings.length} high/critical runtime packages, ${confirmed.length} confirmed build exposures`);
    process.exitCode = result.status === 'PASS' ? 0 : 1;
  } catch {
    console.error('Dependency audit failed: output or exposure policy is missing, invalid, or reports an execution error.');
    process.exitCode = 1;
  }
}
