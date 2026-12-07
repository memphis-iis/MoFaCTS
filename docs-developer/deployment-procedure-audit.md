# Deployment procedure audit and automation recommendations

Audit date: December 5, 2026. Scope: the accepted deployment/documentation
cleanup plan, including deployment and security guidance throughout the wiki.
This is a procedure and documentation audit, not a new vulnerability scan or
live production qualification. This section records the audit checkpoint before
implementation; subsequent accepted changes and verification are tracked in
the [automation completion reports](release-automation-status.md).

## Evidence and outcome

The reviewed baseline was application repository `18bc9256`, config repository
`9dc44054` and wiki `4514d500`, each on `main` and synchronized with its tracked
upstream. The unrelated untracked `docs-developer/pedagogical-agent-plan.md`
was preserved. Review used then-current source and the December 4 corrective-release
and December 5 export records in the dated
[security ledger](security-audit-durable-redesign-status.md#december-4-corrective-release).
Current accepted production status now belongs to the
[automation completion report](release-automation-status.md).
Those records distinguish the unchanged app, service replacements, 70-control
staging2 report, all-severity service scans, production host checks and final
learner/export acceptance. Historical failed attempts remain evidence.

The [complete-system release procedure](../docs/deployment/complete-system-release.md)
now owns the release path, preflight, check ownership, evidence reuse,
invalidation, recovery and completion rules. The wiki introduces those rules
and links to their owners. Operator-sheet comments identify prerequisites and
current limitations without changing its commands. Runtime pins are referenced
at their source rather than copied into multiple wiki pages.

## Confirmed documentation findings and disposition

| Finding | Consequence | Disposition |
| --- | --- | --- |
| Deployment and Local Install named Meteor 3.5.4 / Node 24.22.1 / npm 11.19.1; current release/engines are 3.6.2 / 26.13.1 / 11.20.0. | A new operator could select obsolete tools. | Replaced copied pins with authoritative source locations; removed the old Meteor password-code line reference. |
| Security operations described elapsed-time reset expiry without the bounded qualification procedure. | A release could wait an hour unnecessarily. | Documented exact-candidate isolated expiry proof plus one fresh live reset; no changed token policy or relabeled evidence. |
| Repository guides still called production remediation/cutover pending and the November staging image current. | Closed work could be repeated or an old image selected. | Linked current acceptance to the ledger; labeled original activation and dated releases historical. Preserved correction evidence. |
| Hosted workflow description did not clearly establish its incompatible historical V1 selection and unavailable billing. | A declared schedule could be mistaken for current audit coverage. | Explicitly documented the current operator path and the unqualified hosted path. Executable workflow remains unchanged pending a separate change. |
| Wiki deployment narrative did not present one staging2-to-production sequence or service-only path. | Duplicate staging work, app rebuilds or incomplete system checks. | Added path selection, complete inventory and reuse rules; regular staging remains explicitly requested preview only. |
| Remote Install mixed new-host bootstrap/IP cutover with routine release guidance and a 24-hour post-cutover wait. | Unnecessary host work or delayed closeout. | Scoped bootstrap to an authorized new host, selected qualified immutable images, separated ongoing monitoring from immediate acceptance. |
| Troubleshooting advised repulling a tag. | A changed tag could select an unqualified image. | Required qualified digest/source comparison and the authorized recovery procedure. |
| Production MCP retirement was absent from general wiki security operations. | Optional diagnostic images could be mistaken for required production services. | Documented retirement and absence checks while retaining approved nonproduction tooling. |

## Recommended automation changes, in order

The user accepted all six recommendations and their implementation plan on
December 5, 2026. The findings below preserve the audit's original evidence;
current implementation and verification belong in the
[six completion reports](release-automation-status.md). Do not interpret the
original gaps as either current failures or completed repairs without that report.

### 1. Finish recovery capture before automating more deployment steps

**Confirmed gap:** `deploy production.txt` captures env, Compose overlays and
the app receipt, but subsequently uploads settings, mounted Mongo/SAML keys,
certificates, helper files and proxy configuration outside that retained set.
The Apache command restores its prior vhost only if its immediate config test
or reload fails; it discards that copy after success. A later learner failure
therefore cannot rely on this block for complete recovery.

Extend the existing owner to inventory every destination it will overwrite,
save each with original path/mode/ownership in one private recovery unit, and
verify completeness before the first mutation. Write only required container
metadata directly to private evidence; avoid the existing unfiltered inspect
through `/tmp`. Its effective exposure depends on host permissions and was not
measured in this audit. Add disk-capacity preflight before pulls and backups.
Until implemented, the procedure requires the operator to complete these
backups explicitly. Validation should inject failures before/after each
mutation on synthetic staging2 state, restore configuration/receipt/image as a
unit, and verify that newer learner writes are not overwritten by recovery.

### 2. Put release selection and preflight in one maintained command

The current sheet mixes production, settings-only, local and regular-staging
MCP operations. It also calls `Update-ProductionVideoCatalogKeys` before later
candidate checks and invokes the qualification verifier with ambient `node`
despite resolving a pinned Node executable elsewhere.

Extract operation-specific entry points around the existing owners. Accept
an explicit target, release type and selected evidence directory. Resolve
permissions, pinned tools, source/image identities, scan/receipt completeness,
disk and recovery requirements before settings or host mutation. Return a
content-free preflight result with exact missing prerequisites. Preserve the
existing independent staging2 identity rechecks immediately before promotion
and deployment; they detect intervening changes and are not redundant.
Validate wrong target, missing permission, stale receipt, moved tag, wrong Node,
missing service and insufficient disk cases without contacting production.

### 3. Reuse one release manifest and existing evidence verifiers

Keep the existing `release-services.staging2.json` and
`release-services.production.json` contracts. Extend their maintained owner,
rather than introducing another parallel release identity, to carry app source,
service/build/deployment source, immutable image graphs, tool identities,
evidence hashes/timestamps and stage outcomes. Generate the inventories and
content-free closeout records through existing observers, verifiers and the
release-record writer. Successful service replacement used ignored local
scripts; maintained orchestration should implement the documented Mongo/Redis
contract and not depend on files under `tmp/` or remembered chat commands.

Resume an interrupted run only after reobserving target state and validating
the recorded inputs. Reuse unchanged application CI for service-only releases.
Do not reuse pre-deployment target acceptance or a report from another window.
Test interrupted steps, changed manifest inputs, extra containers, mismatched
scan configuration digests and changed private configuration without logging
its contents. Keep source, audit and production acceptance results distinct.

### 4. Make gate selection match policy without weakening verification

The root guide exempts documentation/presentation-only changes from a complete
70-control audit when no security boundary changes. The production app block
currently requires the full-audit verifier unconditionally. Add an explicit,
reviewable classification and route through existing verification owners.
Security-boundary and uncertain classifications retain the full gate; a
documentation-only change has no deployment. Keep ordinary image, staging2,
production and receipt checks for actual application releases. Test examples
covering dependency/lockfile, download authorization, host/proxy, presentation,
docs and audit-tooling changes. Never manufacture a passing audit for the
lighter path.

### 5. Resolve the obsolete hosted workflow deliberately

`.github/workflows/production-security-audit.yml` still checks out V1 scanner
`09f0c32f` with Node 24.22.1. It cannot qualify the accepted V2 receiver.
Recommend explicitly disabling its obsolete scheduled path and documenting the
operator path as the active owner until a separately authorized hosted service
has compatible pins, credentials, receiver acceptance and missed-run detection.
Alternatively update and qualify the entire hosted pairing if recurring hosted
execution is wanted and available. Do not merely update the SHA or dispatch a
billing-blocked job. Validate the selection regression and receiver compatibility;
configured scheduling must remain distinct from observed accepted runs.

### 6. Consolidate reporting and browser acceptance, not independent coverage

The four-job executor already runs the aggregate suite once; that duplication
was fixed in `6d6e12ca`. Do not count it as a new proposed saving. Preserve the
four job outcomes, all/runtime dependency views and separate image scans.
Collect service metadata once per required deployment boundary and share the
immutable observation among consumers in that window. A later target change
requires another observation.

Record authenticated readiness, learner response/save/reload/resume, affected
saved math/media and the authorized personal-history export in one guided
acceptance session. Store separate outcomes and private export evidence, and
read back the protected receipt after recording. Do not assert success from
download initiation alone. Use bounded readiness polling instead of fixed
waits; reset expiry already has a no-hour-wait proof. Measure per-step duration
and rerun reasons before claiming a numerical time saving; this audit did not
benchmark a release.

## Coverage and review boundaries

All wiki Markdown pages were included in discovery for deployment/security
terms and cross-links. The operational pages reviewed and edited were
Deployment Guide, Security Audit Operations, Remote Install, Local Install,
Troubleshooting, Settings Reference and Data Privacy. Relevant sections and
links in Admin Reference, Developer Reference, FAQ, Home, sidebar, Data Output,
PhET, Gaze Tracking and License Guidance were checked for deployment ownership,
backup/privacy boundaries, CSP and navigation. Other instructional uses of
"production", "staging", "expiry" and "rollback" were not treated as server
procedures. This does not claim a new code-security audit of every documented
application feature or a review of external vendor pages.

Repository comparison covered the root guide, maintained context, audit guide,
complete-system release, staging2 operating record, scanner selection, bounded
reset qualification, operator Security executor, Compose runtime definitions,
current runtime pins, production operator sheet and dated acceptance ledger.
Historical receipts and failed attempts were not rewritten. Current source
behavior and dated deployed acceptance are identified separately.

## Validation and publication boundary

The application, supporting-service, documentation-only, explicit preview and
interrupted-release paths were walked through against the canonical matrix.
Recovery distinguishes failure before writes resume from failure after new
writes, where snapshot restoration alone is insufficient. The local check of
149 file/anchor references in the edited documents passed after repairing one
pre-existing staging2 anchor. An expanded pass covering all reader-facing wiki
pages and the edited repository documents passed 869 local file/anchor
references. Discovery inventoried all 48 wiki Markdown files and their sections;
no hidden Markdown comments were found. A local review CSV outside the wiki
records scope, disposition, preservation and separate verification states.
All three repositories passed `git diff --check` and remained at their original
commits with zero divergence from their locally tracked upstream references.
The production operator sheet parsed with zero PowerShell syntax errors and
its non-comment executable lines match the prior version exactly.

A local HTML preview was generated with the existing Markdown renderer, but
the browser tool refused the `file:` URL under its URL security policy.
Desktop/narrow visual inspection is therefore pending, not passed. No policy
workaround was attempted. External URL availability and new-host command
execution were not tested. No Meteor invocation, build, live scan, production
action or new dependency was needed or performed for this documentation change.

The audit above records the documentation-only checkpoint before implementation.
The user subsequently accepted all six recommendations and authorized their
implementation through production verification. Current changes, publication and
end-to-end results belong in [release-automation-status.md](release-automation-status.md).
Publishing a wiki edit remains distinct from saving it locally. The original
procedure findings are not newly discovered production vulnerability findings.
