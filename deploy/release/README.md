# Maintained release operations

This owner implements the accepted six-recommendation release automation plan.
Its rollout and verification status is in the
[implementation report](../../docs-developer/release-automation-status.md).
Do not interpret source tests as completed staging2 or production acceptance.

The [complete-system procedure](../../docs/deployment/complete-system-release.md)
defines policy. This command orchestrates its existing service-image verifier,
source verification bundle, full-audit verifier, deployment image observer and
release-record writer. The existing `release-services.<target>.json` remains
the image inventory. The operation JSON below selects files and work; it is not
a second release receipt or an attestation that tests passed.

## Commands

Obtain one authorization for the selected end-to-end release before execution.
It covers the required checks, routine candidate corrections and necessary
retries, build/publication, staging2 qualification and requested production
promotion/verification within the approved operating boundaries. Record each
Meteor invocation; do not ask again at each stage. This is the root guide's
December 5 authorization policy, not a waiver of any verification gate.

Use the pinned Node version from `mofacts/package.json`. On Windows use
`Invoke-MofactsRelease.ps1 -NodeExecutable <absolute-pinned-node>` with
`-Manifest <private-operation.json>` and one `-Action`:

| Action | Behavior |
| --- | --- |
| `preflight` | Read-only source/evidence, SSH, target, private input and capacity checks. No settings edits, registry writes, pulls or host files. |
| `deploy` | Recheck prerequisites; capture and verify the complete affected configuration; pull immutable images; perform the selected application, service or settings operation; retain technical evidence. |
| `status` | Read host state and retained stages after interruption. Never assumes that a lost connection means success or failure. |
| `rollback` | Validate the complete recovery unit before restoration. Restore configuration and retained images together. Persistent snapshots cannot overwrite data after possible resumed learner writes. |
| `accept` | Verify current complete inventory, fresh operator observations and actual personal-export bytes; invoke the existing release-record owner; install/read back the protected receipt; retain/read back content-free acceptance. |

`accept` additionally requires `-Acceptance`, `-PersonalExport` and
`-ExportExpectation`. Node/Linux operators use
`node deploy/release/run.mjs ACTION MANIFEST [ACCEPTANCE EXPORT EXPECTATION]`.
These commands do not grant permissions, run Meteor CI, build images or dispatch
hosted workflows. Complete those required source/image qualifications first.

Both host operations and final image recording use explicit SSH configuration
(`-F none`), the selected key, strict host checking and the selected trust file.
Personal SSH configuration is outside the operation contract; do not change its
permissions or broaden host trust to make a release command work.

For a full staging2 security audit, establish cloud firewall read access before
timing. The existing `WebsiteUser` CLI identity has the scoped
`MoFaCTSReadLightsailFirewallOhio` read-only policy for
`lightsail:GetInstancePortStates` in `us-east-2`. Query the exact `mofacts-test`
instance through the AWS API, then retain a sanitized, current ports, protocols
and source-range observation in the report window. A host firewall observation
or old console screenshot cannot enumerate the cloud rules. Browser sign-in is
not part of this check; resolve an API denial before a timed full-audit release.

## Operation inputs

Store the operation draft, generated JSON and evidence privately outside the
checkout. Generate the operation from the exact clean candidate; do not assemble
revision or update hashes by hand:

```powershell
node deploy/release/prepare-operation.mjs <absolute-private-draft.json> <absolute-private-operation.json>
```

The draft contains every field below except `schema`, `deploymentRevision` and
`scannerRevision`; update rows omit `sha256`. The generator takes both revisions
from the clean checkout, hashes the selected update bytes, validates the complete
manifest and refuses to overwrite an output. All paths are absolute. Keep source
and evidence files immutable for one `runId`; altered inputs require a new run.
Before timing, read both generated operations with the maintained manifest
reader and compare each selected application digest with its service inventory
and source index. A production draft copied from the previous release can retain
the old app digest. Correct drafts before timing; never edit a generated
operation in place.

Required generated fields are:

| Field | Contract |
| --- | --- |
| `schema` | `MoFaCTSReleaseOperationV1` |
| `runId`, `staging2RunId` | Unique bounded alphanumeric/hyphen/underscore names; the second identifies the actual staging2 acceptance directory. |
| `target` | `staging2` or `production`. Regular staging is deliberately not a target. |
| `operation` | `application`, `services` or `settings`. Service-only retains the qualified app; settings changes recreate the app using its retained image. |
| `baseRevision`, `deploymentRevision`, `scannerRevision` | Exact commits; scanner and executing deployment checkout must match. The base is the previous accepted deployment source. |
| `application` | `revision`, immutable `image`, existing `tag`, `publishedImage` graph, absolute `sourceObservation` and `verificationBundle` files, and `meteorRelease`. Reuse qualified app evidence only when its inputs remain valid. |
| `recordPath` | Existing workstation deployment-release authority. No new parallel record. |
| `evidenceDirectory` | Existing private directory for this run, complete image scans and stage journal. |
| `serviceManifest` | Existing four-service inventory: app, MongoDB, initializer, Redis. MongoDB and initializer use the same digest. |
| `securitySummary` | Exact-source four-job operator summary; all referenced artifact bytes must match. |
| `ssh`, `staging2Ssh` | Existing approved `host`, absolute `key` and `knownHosts`; explicit `hostKeyAlias` where the retained trust uses one. No new credential, host or trust bypass. |
| `updates` | Explicit destination inventory: absolute private `source`, approved remote `destination`, `sha256`, and `mode` (`0600`, `0644`, `0755`). `newFile: true` records intentional prior absence. No inferred secret copying. |
| `changedServices` | Explicit selected services. MongoDB and initializer change together. Include `mofacts` for application/settings replacement. |
| `requiredBytes` | Required free bytes for pulls and recovery, minimum 2 GiB; account for image and persistent snapshot sizes. |

Retain the existing `source-and-evidence.json` index in the evidence directory.
It names `applicationRevision`, `databaseImageSource`, `redisImageSource`,
`composeSource`, `deploymentSource` and the hashed `inventory` of retained files.
The driver checks every indexed file, every service scan and each image's source
label. Supporting-service build sources remain separate from application source.
The exact-source operator summary must include successful lint, typecheck,
release lint, recovery tests and all four Security jobs with their retained logs.

The driver uses the qualified tag only for the existing human-readable release
record. Runtime image selection uses the immutable digest in a maintained
`/etc/mofacts/release/images.compose.json` override. Every subsequent driver
operation includes that override; never use an older standalone Compose command
that omits it. Recovery preserves the override's previous contents or absence.

Production preflight also independently observes staging2 and its protected
receipt/acceptance. Copy the content-free `staging2-acceptance.json` into the
production evidence directory. Security changes require the actual receiver
readback `staging2-report-readback.json`, its independent retained
`staging2-report-receipt.json`, and the matching in-window
`staging2-report-image-scan.json`; the current catalog, selected scanner commit,
application/image and deployment window must match. Presentation-only releases
retain normal source, image, staging2 and production acceptance without inventing
a full-audit result. Unknown impact takes the full audit path.

The operation generator also creates private `release-policy.json`; preflight
requires and revalidates the same bytes. It is bound to the operation-manifest hash, exact base/candidate revisions and
runtime-update state. Browser, preparation and final acceptance read this file;
none may recalculate a smaller policy from a later checkout. Re-running preflight
with different policy bytes requires a new run rather than overwriting evidence.

## Recovery and interruption

The root-private `/etc/mofacts/service-releases/<runId>` captures every declared
overwrite, canonical Compose/env/settings, mounted file credentials, SAML asset
configuration, proxy file and protected receipt. It preserves original hashes,
paths, modes and ownership; symlinks, hard links, missing required files and
changed sources fail. No credentials or learner rows enter public reports.
The existing workstation release record is preserved separately in the private
run directory and checked against the host receipt before mutation. Rollback
restores it through its original atomic history owner after host recovery.
On Windows, the controller materializes the exact existing OneDrive authority
and content-addressed history before strict reads. This changes neither path
nor bytes. Prepare private key, trust and indexed evidence files before the
timer as well, so cloud placeholders do not delay the release.
Persistent-service replacement stops the app, verifies service authentication,
retains a cold volume snapshot, and checks Mongo roles/replica/FCV or Redis auth
before resuming the app. Major database migrations are outside this operation.

Failures retain their evidence. Automatic recovery is attempted when restoration
is safe; a failed attempt is still a failed release. Once a persistent-service
candidate may have accepted new writes, snapshot restoration refuses. Preserve
both states and obtain a reviewed reconciliation decision; do not erase new
learner work. Interrupted completed stages may be reused only after observing
the same host fingerprint and unchanged input/evidence hashes. An unresolved
mutation is recovered, never blindly replayed.
Acceptance recording can resume with identical private inputs after a transport
interruption. The controller checks the unchanged runtime independently of the
receipt being installed; the existing record owner reobserves image identity and
rejects any conflicting retained observation. Existing evidence is not overwritten.

If the host acquisition ages out during receipt recording, the controller uses
the protected `acceptance-verified` journal time only for the same hashed inputs
on resume. A new attempt still requires a current acquisition. The release
record owner streams the running image to prove source identity; include that
transfer in the timer. A shorter replacement must prove the same identity.

## Acceptance inputs and privacy

The [production student runner](../functional-tests/production.md) performs the
ordinary learner checks and real personal-history export in an isolated browser.
For SPARC Tools or student-assisted learning-preview changes, run its separate
`-Mode features` check on the same dedicated account before the timer closes;
retain its exact-revision result as targeted production evidence. The frozen
core release policy and protected receipt remain separate from that additional
feature observation.
Run its access preflight before a new timed release. Reuse the prepared dedicated
account and synthetic fixtures; no personal SSO session or desktop unlocking is
required. Its acceptance-input assembler feeds the existing `accept` command;
the release-record and protected-receipt owners remain unchanged.

After technical deployment, run the maintained administrator readiness collector
and bind the full-audit host artifacts to this run:

```powershell
./deploy/functional-tests/production-readiness.ps1 -OperationPath <production-operation.json>
node deploy/functional-tests/bind-production-host-evidence.mjs <production-operation.json>
```

The administrator wrapper uses the one-time
`deploy/functional-tests/setup-production-readiness.ps1` DPAPI credential setup, normal login,
the normal `/admin/tests` UI and exact eleven readiness rows. The host binder
parses the canonical V2 acquisition and **V3 internal producer artifact**.
Generate that artifact from current production host observations, the release's
disposable MongoDB authentication proof, and live production MongoDB health,
auth flag and private binding. The older V1 host producer has a different
MongoDB contract and cannot be relabeled as V3. Their output
includes the production run, application revision, technical fingerprint,
deployment timestamp, observation timestamp and hashes of the raw host inputs.
The host acquisition's carried protected receipt must match the operation's
exact previous workstation authority, binding it to the selected production
host rather than trusting a target label added later. The final acceptance
embeds hashes of both bound artifacts and the frozen policy.

The acceptance file has `kind: operator-observed-release-acceptance`, target,
`applicationRevision`, `technicalFingerprint`, `exportSha256` and distinct
`checks` entries with `id`, `status: PASS` and actual `observedAt` timestamps.
Core checks are HTTPS, administrator readiness, learner login, lesson
discovery, response save, reload/resume, personal-history export and host
security. Preflight derives saved-math from actual runtime changes and adds
media for player/media, CSP/proxy, dependency/build, settings or unknown changes.
Known documentation, test and release/audit-controller paths omit both; unrelated
runtime changes do not repeat the media playback check. The full-security
audit decision remains separate. Production independently verifies the selected
coverage in staging2's acceptance. Use the exact IDs in the frozen policy;
omitted checks are not represented as passes.
These are operator observations; a file is not a substitute for performing them.

The private export expectation contains the authorized functional test student's
`identity`, `minimumRows`, and observed `requiredEvents` (`outcome`, `input`,
`atOrAfter`). The parser derives the column order from the released source,
requires the download's UTF-16 little-endian BOM, rejects malformed encoding,
handles quoted TSV cells, requires every row to belong to that account and
matches the observed trial. Public evidence retains only hash, byte/row/column
counts and match counts. Do not put the expectation or export in Git.

## Timed end-to-end run

Finish procedure development, private credential setup, fixture preparation,
cloud API access and generated-operation validation before the benchmark.
Preparation does not start the clock or qualify a release. Build the canonical
synthetic package from `mofacts_config/Release Acceptance` and check it against
the current upload contract during setup; do not repeat upload or AI generation
for each release. For full-audit image proof, scan the selected Linux platform
manifest digest, not only its multi-platform index.
Freeze the operation manifests, then prepare a separate private timing directory:

```powershell
node deploy/release/timing.mjs prepare <private-timing-directory> <staging2-operation.json> <production-operation.json>
node deploy/release/timing.mjs status <private-timing-directory>
```

At the actual start, before the first release preflight, run `start` once.
Run the normal documented pipeline without pausing the timer. `status` reports
elapsed milliseconds; `watch` displays a live update each second for a bounded
60-second observation and can be invoked again without resetting anything.

```powershell
node deploy/release/timing.mjs start <private-timing-directory>
node deploy/release/timing.mjs checkpoint <private-timing-directory> preflight completed
node deploy/release/timing.mjs watch <private-timing-directory>
node deploy/release/timing.mjs finish <private-timing-directory>
```

Checkpoint stages are `preflight`, `source-verification`, `meteor`, `image`,
`staging2`, `security-audit`, `production`, and `acceptance`. Outcomes are
`completed`, `reused`, `not-required`, `blocked`, or `failed`. Record reused
qualification honestly: measuring its verification is not a measurement of a
new build or CI run. Required Meteor invocations and corrective retries are
covered by the release's initial authorization and remain individually recorded.
Keep waiting and retries in the total. Checkpoint intervals include intervening
work and are not CPU-time measurements. Use one operator to update the timer.
Never change frozen operation bytes. If a failure requires a corrected operation,
prepare new immutable operations for the changed targets, then run
`node deploy/release/timing.mjs supersede <private-timing-directory> <new-staging2-operation.json> <new-production-operation.json> "nonsecret reason"`.
Pass the unchanged staging2 operation again when only production needs a
corrected manifest. This retains the original start, failed checkpoints and
prior hashed operation references. All repair, verification and waiting time
remains included. The exact accepted production operation must match the final
timer reference, even if that reference is rebound after acceptance. Old
acceptance cannot finish a different production operation. No release gate is
waived.
A clock moving backwards fails rather than inventing a duration.

`finish` requires this run's matching, hash-verified production acceptance in
the existing release journal. Timing metadata cannot issue qualification,
override a failed gate or write a deployment receipt. Report total elapsed time,
stage intervals, reused evidence, delays and final production identity together.

## Verification owners

Run Node tests under `deploy/release/tests/*.test.mjs` and Linux Python tests
using `python3 -B -m unittest discover -s deploy/release/tests -p '*_test.py'`.
The Node tests are included once in the existing source-security aggregate.
Use the approved isolated Linux/Docker lane for real recovery rehearsals and
the frozen Meteor candidate. The initial end-to-end release authorization covers
its required Meteor invocations; standalone test requests follow the root guide's
single-use rule. The full end-to-end report must identify
the actual staging2 and production execution; mocked rejection tests alone do
not establish deployment acceptance.
