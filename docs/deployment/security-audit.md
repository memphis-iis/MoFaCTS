# Periodic Confidentiality and Account-Compromise Audit

MoFaCTS records evidence about confidentiality, authentication, host/public
exposure and repository security. Audit findings do not stop services, change
permissions/firewalls, deploy code or alter real accounts. Backup/recovery and
application availability remain separate responsibilities.

Current release acceptance is recorded in the
[release automation status](../../docs-developer/release-automation-status.md#completed-timed-execution-december-56).
The December 4 correction and export follow-up remain in the older
[security ledger](../../docs-developer/security-audit-durable-redesign-status.md#december-4-corrective-release)
as dated evidence, not current status or reusable authority. Neither record is a perpetual security guarantee.
Use the [complete-system procedure](complete-system-release.md) for the next
release; historical corrections below cannot qualify a different candidate.

## Password reset qualification

Use the exact candidate’s embedded Meteor test result for expired-token rejection.
Use a single fresh reset for the staging2 mail and login check. Release tests
do not wait for the one-hour token lifetime. See the [reset qualification procedure](../../deploy/security-audit/connected-reset-qualification.md).

## Correction to the November 30 production record (2026-12-04)

Regular staging had accepted source `054fdf8f` at registry index
`sha256:8d99fa066ecaabbf8ddbd0a9eb2aa00cf9cd0e1b3e73e72fd4e1528a00affabd`
before the production cutover. Production instead received source `567bde11`
at index `sha256:180b97152e27acc4084c821ddd13389cf93912d2f97d0ad719aeabd867d43528`
from an older Desktop handoff. The November 30 production receipt identifies
that older image. The original receipt and archive remain historical evidence.

The production report `production-reproducible-closeout-567bde11-meteor361-20261130`
recorded 70 passes. Its V3 assembly carried forward 55 control results, including
both runtime image vulnerability tiers. The operator assembly script supplied
literal pass values for authentication executions. Report readback and archive
verification established byte integrity. Release-specific control measurements
must be verified independently before relying on those claims.

December 4 all-severity Trivy scans of the published Linux application manifests
reported 3 critical, 37 high, 16 medium and 7 low occurrences in each image.
At that point, production qualification for a replacement remained open.

The December 4 application replacement `74af72b2` subsequently passed its
application checks and reached production with a protected receipt match.
MongoDB, Redis and both then-enabled MCP container images initially remained
on older releases. The subsequent complete-system correction replaced MongoDB
and Redis and retired both production MCP services. Its scans, production host
checks, learner acceptance and export follow-up are recorded in the ledger
linked above. Preserve older failed and superseded evidence without presenting
it as the current production finding inventory.

For a security-sensitive production promotion, keep the release-specific
Trivy JSON as `trivy-published.json` and the independent readback receipt as
`receiver-readback-receipt.json` in the staging2 tag's evidence directory.
Obtain a fresh copy of the same administrator download as
`receiver-readback.json` for preflight. Treat that download as private audit
material and remove it through the established retention procedure after
verification. The release verifier checks report integrity, catalog, target,
source, platform manifest, all 70 results, readback bytes and image findings.
An empty scanner result set or a report from another candidate stops promotion.
Set `MOFACTS_PRODUCTION_CANDIDATE_REVISION` from the approved build manifest.
Production independently compares that SHA with staging2. Regular staging is
the user's preview server and is not a production-release gate.

## Historical production baseline (2026-11-28)

The November 28 production deployment ran exact source `248858525c0cd78d67a9c257c1584bc868c2cf90`
from the same immutable image accepted on staging2; production promotion did not
rebuild it. Registry root:
`sha256:4e158fce2124c0cc0696577527be8ef263fde16b16c01e2791545fa44e9dff95`;
Linux/amd64 manifest:
`sha256:bcd91bc9939136aaa8f23e737c2e641b50df188f28fc08228a3dfe9a0aa24993`;
configuration:
`sha256:3b7f985bdc409a3882818aa724b6574caffaca59c478781d947faea5a7f44798`.
The credential-free release receipt is mounted read-only, its host comparison
matches, and the previous production unit is retained under the root-private
rollback set named in the audit ledger.

Deployment Readiness, administrator sign-in, practice save/reload, history
export and media delivery passed. The installed host collector, full public TCP
inventory and effective network evidence passed. Targeted UDP probes remained
inconclusive (`open|filtered`), so the V3 evaluator used the combined cloud/host
firewall, listener and Docker-publication evidence instead of treating silence
as proof. Production report
`production-reproducible-closeout-24885852-proof-20261128` contains 70 PASS,
zero FAIL/ERROR/NA and no findings or execution errors. Its report digest is
`830c52a7224c5922244e6b585f1fb510b0ebe5f4f800981a9c14487a0e5cc76c`;
administrator readback and encrypted-archive verification are recorded in the
[audit ledger](../../docs-developer/security-audit-durable-redesign-status.md).

## Current execution and deployment

The qualification/scanner host is **staging2**, independent of the operator's
desktop. Regular staging is updated only when explicitly requested for the
user's testing; agent testing and release qualification belong on staging2.
Read-only host inventory is complete; no recurring audit timer or cloud
mail-handoff service is required for the accepted manual qualification. The
[staging2 unattended design](../../deploy/security-audit/staging2-unattended-design.md)
records measured prerequisites, the connected-Gmail boundary and required
independent missed-run detection. This is planned architecture, not acceptance.

GitHub billing is unavailable. The four repository Security jobs use the
[standard operator Linux executor](../../deploy/security-audit/operator-security-checks.md).
Its exact-commit result is operator evidence, not a GitHub check or release
qualification. The optional GitHub Security workflow is manual-only.

For routine staging2 releases, use the applicable source
checks, explicitly authorized Meteor CI, these four repository Security checks,
and targeted deployed checks for changed behavior. The operator approved this
policy on 2026-11-29. The complete 70-control audit is reserved for explicit audit
runs and production security qualification under the root agent guide; it is
not a gate on every staging release. Preserve exact image identity, rollback
records and honest acceptance evidence when promoting from staging2 directly
to production. Staging2 supplies technical and functional qualification: health,
readiness, authentication, image identity, embedded source proof, learner
practice and applicable changed-feature checks. The user clarified these server
roles on December 4, superseding the earlier two-staging-server procedure.
An explicitly requested regular-staging preview reuses staging2 qualification;
do not update it or conduct agent testing there as part of a production request.

The November 28 staging2/production application source was `24885852`; the
active signed receiver accepts catalog V3. Its live evidence, signed storage,
independent download and archive verification are tracked in
the [historical staging2 qualification](../../deploy/security-audit/staging2-v2-operations.md#historical-v3-receiver-qualification-2026-11-27)
and [control register](../../docs-developer/security-audit-staging2-control-evidence.md).
The [operator exposure workflow](../../deploy/security-audit/operator-exposure-v2.md)
composes the same V2 producers, assembler, encryption, uploader and final
assertion without GitHub scheduling or new server access.

The dated production Full report above used catalog V3 and the signed receiver.
Current acceptance and its report boundaries are recorded in the ledger.
GitHub billing remains unavailable; optional hosted scheduling is not evidence
or a prerequisite for accepted operator qualification. Future releases follow
the complete-system check matrix: exact-source verification, staging2
acceptance, immutable image promotion, production acceptance and the applicable
fresh audit/host evidence. They do not reopen completed redesign phases or
require a full report solely for documentation or presentation changes.

## Reports and evidence semantics

The V2 report has an independently versioned schema, catalog and evidence
contracts. Its exact exposure/full profile comes from the shared catalog;
unknown, duplicate, misclassified or digest-invalid input cannot be ingested.
Missing producer evidence becomes complete catalog-shaped ERROR controls.
An external proven violation remains FAIL even when other evidence is missing;
PASS requires all required safety evidence. A timeout or failed login alone
cannot establish successful access denial or a vulnerability.

Ingestion uses only `/internal/security-audits/v2` on the V2 application. It
requires a timestamped HMAC signature, fresh nonce, bounded canonical report,
matching target and replay/duplicate protection. Its private V2 collection is
separate from retained V1 records. V1 access is retired in the V2 application;
existing records are not rewritten/deleted and no historical reader is added.

A security FAIL is a finding, not an execution failure. Missing tools, malformed
output and incomplete evidence remain ERROR. The workflow encrypts and submits
the report before its final completeness assertion; accepted storage does not
turn an ERROR report green. UDP silence alone is not clearance. The historical
staging2 exposure baseline contained 22 PASS and one evidence-incomplete UDP
ERROR. The separate Phase 2 authentication run passed all 22 controls on its
recorded release. The latest Full report requires evidence for the current
staging2 release. See the [audit ledger](../../docs-developer/security-audit-durable-redesign-status.md).

## Private access and retention

Use the existing [restricted no-argument host command](../../deploy/security-audit/staging2-access.md).
It returns bounded validated host facts and the matching shared release receipt;
it does not grant a shell, PTY, forwarding or broad administrator access.
The [host install/restore procedure](../../deploy/security-audit/host-qualification-review.md)
owns the exact reviewed cohort and recovery hashes. No scanner installs or
upgrades those files automatically.

Acquisition receives neither a signer nor private encryption key. Only the
separate uploader receives the existing staging2 HMAC signer. Reports use the
existing RSA-OAEP-SHA256/AES-256-GCM encryption; the private key stays with the
operator, outside GitHub/server/application settings. Verify retained encrypted
bytes by saved-key decryption and exact report identity before removing that
run's private plaintext. Keep encrypted recovery evidence under the existing
90-day retention policy. Never commit raw reports, keys, settings or diagnostics.

Administrators review bounded summaries at `/admin/security-audits`, including
latest exposure/full cards, separate scanner/application/image identity and
freshness warnings. Full findings are not published to the page. JSON and
escaped HTML downloads require authenticated admin access and short-lived,
single-use tokens. Responses have no-store/nosniff, download isolation and
exact-body SHA-256 protection. Verify report ID/digest through list/get/download
before retrying an upload whose transport outcome is uncertain.

## Verification and release ownership

From `mofacts/`, lint and `npm run security:surfaces` check registration
ownership in application source and local Meteor packages. The maintained
upload package has one reviewed registration in its FilesCollection constructor.
The integration suite separately verifies its installed handlers. Access and
data-egress classifications belong to the registration descriptors and their
reviewed verification cases. The sealed runtime registry supplies the installed
inventory. Management route metadata links to those server surfaces for review.
The standard repository executor runs both source-security entry points and the
existing full/runtime dependency policies. Development-only advisories remain
visible; they block only under the reviewed build-exposure policy. Runtime and
built-image findings retain their independent gates.

Use the separately authorized [isolated Linux Meteor worker](../../deploy/meteor-integration/README.md)
for actual Meteor integration and its bounded allowance ledger. Operator checks,
Meteor proof, accepted image identity and live staging acceptance are distinct.
Reuse accepted unchanged evidence rather than restarting completed trials.
The [source-capture owner](../../deploy/security-audit/source-capture.md) and
[release-record/receipt owner](../../deploy/security-audit/release-records.md)
retain the supported Compose and standard post-acceptance recording contracts;
ordinary builds/startup do not require fabricated qualification metadata.

## Coordinated cutover and rollback

Follow the [scanner selection/cutover procedure](../../deploy/security-audit/scanner-cutover.md).
Before an authorized production change, retain its exact app image, workflow
selection, host cohort, configuration and release authority. Verify candidate
source/Meteor and staging2 report/rollback evidence first; obtain any new
production-specific permission before touching production. Stop the old scanner
before changing its receiver, and switch app, host/receipt and immutable scanner
selection as one reviewed pairing. Do not enable dual ingestion or translate
old-format reports. Verify the new report through actual admin downloads.

If acceptance fails, restore the complete previous app/host/receipt/scanner
pairing using the recorded owner and retained configuration. Preserve MongoDB,
Redis, learner records and both report generations. The staging2 live and sealed
previous-image trials already proved their respective datasets; they need not
be repeated for unchanged inputs. An operational release record is not a
ReleaseQualification receipt. Production actions require their own authorization;
the staging2 standing mandate does not supply it. The [current checklist](../../docs-developer/security-audit-durable-redesign-status.md)
is the authority for completed gates and remaining decisions.
