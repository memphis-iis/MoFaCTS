export function parseNmapPortStates(xml) {
  if (typeof xml !== 'string' || !xml.includes('<nmaprun') || !xml.includes('</nmaprun>')) {
    throw new Error('nmap XML is missing or malformed');
  }
  const ports = [];
  const hostPattern = /<host[\s\S]*?<address addr="([^"]+)"[^>]*addrtype="(?:ipv4|ipv6)"[^>]*\/>[\s\S]*?<ports>([\s\S]*?)<\/ports>[\s\S]*?<\/host>/g;
  for (const hostMatch of xml.matchAll(hostPattern)) {
    for (const portMatch of hostMatch[2].matchAll(/<port protocol="([^"]+)" portid="(\d+)">[\s\S]*?<state state="([^"]+)"([^>]*)/g)) {
      const reason = portMatch[4].match(/\breason="([^"]+)"/)?.[1]?.toLowerCase();
      ports.push({
        endpoint: `${hostMatch[1]}/${portMatch[1]}/${portMatch[2]}`,
        state: portMatch[3].toLowerCase(),
        ...(reason ? { reason } : {}),
      });
    }
  }
  return ports;
}

export function parseNmapOpenPorts(xml) {
  return parseNmapPortStates(xml)
    .filter((entry) => entry.state === 'open')
    .map((entry) => entry.endpoint);
}

export function classifyUdpPortStates(entries, expectedResultCount) {
  if (!Array.isArray(entries) || !Number.isSafeInteger(expectedResultCount) || expectedResultCount < 1
    || entries.some((entry) => !entry || typeof entry.endpoint !== 'string' || typeof entry.state !== 'string')) {
    throw new Error('UDP port-state input is invalid');
  }
  const openPortCount = entries.filter((entry) => entry.state === 'open').length;
  const inconclusivePortCount = entries.filter((entry) => entry.state !== 'open' && entry.state !== 'closed').length;
  const openEndpoints = entries.filter((entry) => entry.state === 'open').map((entry) => entry.endpoint);
  const inconclusiveEndpoints = entries
    .filter((entry) => entry.state !== 'open' && entry.state !== 'closed')
    .map((entry) => `${entry.endpoint} state=${entry.state}${entry.reason ? ` reason=${entry.reason}` : ''}`);
  const uniqueResultCount = new Set(entries.map((entry) => entry.endpoint)).size;
  const complete = entries.length === expectedResultCount && uniqueResultCount === expectedResultCount;
  return {
    status: openPortCount > 0 ? 'FAIL' : inconclusivePortCount > 0 || !complete ? 'ERROR' : 'PASS',
    openPortCount,
    inconclusivePortCount,
    openEndpoints,
    inconclusiveEndpoints,
    observedResultCount: entries.length,
    expectedResultCount,
  };
}

export function parseNmapTlsCipherReport(output) {
  if (typeof output !== 'string' || !/ssl-enum-ciphers:/i.test(output)) {
    throw new Error('TLS cipher enumeration output is missing or malformed');
  }
  const ciphers = [];
  for (const line of output.split(/\r?\n/)) {
    const match = line.match(/^\s*\|?\s*(TLS_[A-Z0-9_]+)\b.*?\s-\s([A-F])\s*$/i);
    if (match) ciphers.push({ name: match[1].toUpperCase(), grade: match[2].toUpperCase() });
  }
  if (ciphers.length === 0) throw new Error('TLS cipher enumeration contained no cipher entries');
  const weak = ciphers.filter(({ name, grade }) =>
    /(?:3DES|RC4|_NULL_|_ANON_|(?:^|_)ADH_|AECDH|EXPORT|DES_CBC)/i.test(name)
      || ['C', 'D', 'F'].includes(grade));
  return { cipherCount: ciphers.length, weakCipherCount: weak.length };
}

export function parseNpmAuditVulnerabilityCount(value) {
  const vulnerabilities = value?.metadata?.vulnerabilities;
  if (!vulnerabilities || typeof vulnerabilities !== 'object') {
    throw new Error('npm audit JSON is missing vulnerability metadata');
  }
  const counts = Object.values(vulnerabilities);
  if (counts.some((count) => !Number.isSafeInteger(count) || count < 0)) {
    throw new Error('npm audit vulnerability counts are invalid');
  }
  return counts.reduce((sum, count) => sum + count, 0);
}

function safeIdentifier(value, maxLength = 100) {
  return String(value || '').replace(/[^A-Za-z0-9@._/+:-]/g, '-').slice(0, maxLength) || 'unknown';
}

export function boundedGitleaksObservations(value, limit = 12) {
  if (!Array.isArray(value)) throw new Error('Gitleaks JSON is malformed');
  return value.slice(0, limit).map((finding) => {
    if (!finding || typeof finding.RuleID !== 'string' || typeof finding.File !== 'string') {
      throw new Error('Gitleaks finding is malformed');
    }
    const commit = typeof finding.Commit === 'string' ? safeIdentifier(finding.Commit.slice(0, 12), 12) : 'unknown';
    const line = Number.isSafeInteger(finding.StartLine) && finding.StartLine > 0 ? finding.StartLine : 'unknown';
    return `gitleaks.${safeIdentifier(finding.RuleID, 48)}: ${safeIdentifier(finding.File)}:${line} commit=${commit}`;
  });
}

export function npmAuditFindings(value) {
  if (!value?.vulnerabilities || typeof value.vulnerabilities !== 'object' || Array.isArray(value.vulnerabilities)) {
    throw new Error('npm audit JSON is missing vulnerability details');
  }
  return Object.entries(value.vulnerabilities)
    .map(([name, vulnerability]) => {
      if (!vulnerability || typeof vulnerability.severity !== 'string') {
        throw new Error('npm audit vulnerability is malformed');
      }
      // npm also lists dependent packages via string references. Only the
      // object entries are advisories. Never print arbitrary registry URLs.
      const advisories = new Map();
      for (const via of Array.isArray(vulnerability.via) ? vulnerability.via : []) {
        if (!via || typeof via !== 'object' || !['number', 'string'].includes(typeof via.source)) continue;
        const source = safeIdentifier(String(via.source), 80);
        const ghsa = /^https:\/\/github\.com\/advisories\/(GHSA-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4})$/i.exec(via.url)?.[1];
        const severity = ['info', 'low', 'moderate', 'high', 'critical'].includes(via.severity) ? via.severity : undefined;
        advisories.set(source, { source, ghsa, severity });
      }
      return {
        name: safeIdentifier(name, 80),
        severity: safeIdentifier(vulnerability.severity.toLowerCase(), 16),
        direct: vulnerability.isDirect === true,
        advisoryIds: [...advisories.keys()],
        advisories: [...advisories.values()],
      };
    });
}

export function boundedNpmFindings(findings, limit = 12) {
  if (!Array.isArray(findings)) throw new Error('npm audit finding list is malformed');
  const severityOrder = { critical: 0, high: 1, moderate: 2, low: 3, info: 4 };
  return [...findings]
    .sort((a, b) => (severityOrder[a.severity] ?? 5) - (severityOrder[b.severity] ?? 5)
      || a.name.localeCompare(b.name))
    .slice(0, limit)
    .map((entry) => `npm.${entry.name}: severity=${entry.severity}, direct=${entry.direct ? 'yes' : 'no'}`);
}

export function developmentOnlyNpmFindings(allFindings, runtimeFindings) {
  if (!Array.isArray(allFindings) || !Array.isArray(runtimeFindings)) {
    throw new Error('npm audit finding lists are malformed');
  }
  const runtimePackages = new Map(runtimeFindings.map(finding => [finding.name, new Set(finding.advisoryIds)]));
  return allFindings.flatMap(finding => {
    const runtime = runtimePackages.get(finding.name);
    if (!runtime) return [finding];
    // A second version of the same package can have development-only advisories.
    const advisoryIds = finding.advisoryIds.filter(id => !runtime.has(id));
    if (!advisoryIds.length) return [];
    const advisories = finding.advisories.filter(row => !runtime.has(row.source));
    const severity = ['critical', 'high', 'moderate', 'low', 'info'].find(level => advisories.some(row => row.severity === level));
    return [{ ...finding, advisories, advisoryIds, severity: severity ?? finding.severity }];
  });
}

export function boundedNpmAuditObservations(value, limit = 12) {
  return boundedNpmFindings(npmAuditFindings(value), limit);
}

export function parseTrivyHighCritical(value) {
  if (!value || !Array.isArray(value.Results)) throw new Error('Trivy JSON is missing Results');
  return value.Results.flatMap((result) => Array.isArray(result.Vulnerabilities)
    ? result.Vulnerabilities.map((vulnerability) => ({
      ...vulnerability,
      auditTarget: typeof result.Target === 'string' ? result.Target : 'unknown',
      auditClass: typeof result.Class === 'string' ? result.Class : 'unknown',
    }))
    : [])
    .filter((vulnerability) => vulnerability.Severity === 'HIGH' || vulnerability.Severity === 'CRITICAL');
}

export function boundedTrivyObservations(vulnerabilities, limit = 12) {
  if (!Array.isArray(vulnerabilities)) throw new Error('Trivy vulnerability list is malformed');
  return vulnerabilities
    .map((entry) => {
      if (!entry || typeof entry.VulnerabilityID !== 'string' || typeof entry.PkgName !== 'string'
        || !['HIGH', 'CRITICAL'].includes(entry.Severity)) {
        throw new Error('Trivy vulnerability is malformed');
      }
      return {
        id: safeIdentifier(entry.VulnerabilityID, 48),
        packageName: safeIdentifier(entry.PkgName, 80),
        severity: entry.Severity,
        installedVersion: safeIdentifier(entry.InstalledVersion, 48),
        fixedVersion: typeof entry.FixedVersion === 'string' && entry.FixedVersion.trim() !== ''
          ? safeIdentifier(entry.FixedVersion, 80) : 'unavailable',
        target: safeIdentifier(entry.auditTarget, 120),
        targetClass: safeIdentifier(entry.auditClass, 40),
      };
    })
    .sort((a, b) => (a.severity === b.severity ? a.id.localeCompare(b.id) : a.severity === 'CRITICAL' ? -1 : 1))
    .slice(0, limit)
    .map((entry) => `trivy.${entry.id}: package=${entry.packageName}, installed=${entry.installedVersion}, fixed=${entry.fixedVersion}, severity=${entry.severity}, class=${entry.targetClass}, target=${entry.target}`);
}

export function findCanaryLeaks(channels, canaries) {
  if (!Array.isArray(channels) || !Array.isArray(canaries)) throw new Error('canary scan input is invalid');
  const haystack = channels.map(String).join('\n');
  return canaries.filter((canary) => typeof canary === 'string' && canary.length >= 8 && haystack.includes(canary));
}

export function countPotentialSensitiveLogStatements(sourceText) {
  if (typeof sourceText !== 'string') throw new Error('source text is required');
  const statements = sourceText.match(/(?:serverConsole|clientConsole|console\.(?:log|info|warn|error|debug))\s*\([\s\S]{0,600}?\);/g) || [];
  return statements.filter((statement) => {
    const expressionsOnly = statement.replace(/(['"`])(?:\\.|(?!\1)[\s\S])*\1/g, '');
    return /\b(?:email|username|password|token|cookie|sessionId|userRecord|dispUsr|normalizedEmail)\b/i.test(expressionsOnly);
  }).length;
}
