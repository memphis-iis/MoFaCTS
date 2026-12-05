# Staging2 security-audit operating baseline

## Current server roles (2026-12-04)

Staging2 owns agent testing and release qualification. Qualified releases go
directly from staging2 to production when production is authorized. Regular
staging is the user's preview server, updated only on their explicit request;
it is not a production gate or an agent test target without that request.
Earlier dated records below describe historical execution, not the current
promotion sequence. Follow the current root agent guide.

The current staging2 application release and rollback revision are recorded in
the [audit status](../../docs-developer/security-audit-durable-redesign-status.md).
Use that ledger for current image, receipt and acceptance coordinates. Dated
release sections below preserve earlier execution and must not select the next
candidate. The [complete-system procedure](../../docs/deployment/complete-system-release.md)
owns the current production path.

## Historical routine staging release (2026-11-30 UTC)

Staging2 and regular staging run application candidate
`b444741cfbb6c089ce6263e3275faa5b7b3752fc`. This repairs student Next KC
selection to use the agent condition's unfinished-target sequence, initiated
by the student. Menu presentation does not advance the active target.

One freshly authorized exact-commit Meteor invocation passed 1,181 server and
1,264 client tests, with zero failures and 15/seven pending. All four routine
operator Security jobs passed. Local verification passed 459 focused tests,
full typecheck and lint (zero errors; 19 existing email-package warnings).
The canonical image was built once and promoted unchanged:

- Registry root: `sha256:35d26a1e6aa8b7825ff416bf59c437cc3db9239a2632f5e96cc6d08e46f04b15`.
- Linux/amd64 manifest: `sha256:30e48e85baa93c6122a9542dfe224004955d8d216dc8f71f8a509d2eba3e880f`.
- Configuration: `sha256:e0989468b8188c88a340432c67bb5ff6c6baef7ae9f036172c5e40d959230cac`.

Staging2 technical readiness, ordinary saved-account login, registry/source
proof, exact running-image identity, HTTPS and protected receipt readback passed.
The guarded atomic release-record writer initially rejected history-file
metadata reads, then passed unchanged; both results are retained. Regular
staging health, HTTPS/CSP, exact image and normal dedicated-student sign-in
passed. The student retained the 20-upload allowance and ordinary role; the
fresh import changed remaining quota from 20 to 19. Private settings and
MongoDB/Redis container identities were unchanged.

Targeted learner run `20261130T001503Z-next-kc` passed two Next KC advances
after completing goals and reloading saved menus: construction, then proportion
count conditions, then repeated-sampling assumptions. Same KC retained the
third target after an incorrect answer. Both exports contained the same 66
records, including four attempts and four assessments. Practice/My Learning
matched four attempts, four practiced targets, 2/3 binary accuracy and 2.3
minutes (137,122 ms). The full 615-character written response survived in the
custom answer field. Twenty-one screenshots and two downloads are retained.
The disposable copy was deleted afterward, and the active student session
signed out and closed. R1 is closed with deployed evidence.

A separate raw-LaTeX display defect in generated instruction was recorded as
R2 for review; it was not repaired during testing. The earlier full-suite
embedded-SPARC-video and hidden/unfocused-time checks remain unverified. This
was a targeted regression, not a rerun of the entire four-package suite. Under
the approved routine-staging policy, no 70-control audit or duplicate staging2
learner practice was run. Production was unchanged.

Rollback units preserve prior candidate `45b2fd75`:
`/etc/mofacts/rollback-release-b444741c-20261130T000335Z-functional-tests`
on staging2 and
`/var/www/mofacts-staging/rollback-staging-20261130001340Z-b444741cfbb6`
on regular staging. Private operator records retain the distinct source,
Meteor, deployment, targeted browser and historical full-audit evidence.

## Prior routine staging release (2026-11-29)

Staging2 and regular staging run application candidate
`45b2fd753eca08a3a8c3c5df3738ebf7283d37b0`. The image was built once after
1,181 server and 1,264 browser Meteor passes (zero failures; 15/seven pending)
and all four operator Security jobs passed. Registry root:
`sha256:d61988fc3ac32885b52907ebd78fc2ccb69181e27fb1696de452fbfa107d69ca`;
Linux/amd64 manifest:
`sha256:d3d92027b83a82da803066e034001839988fc8985bd073dfffe5d417f5e25d19`;
configuration:
`sha256:bbc3edabc3f25df40269bad4297904e3a4244f31c705ee2f4d346e0a6990d8dd`.

Staging2 passed technical readiness, saved-account login, deployed registry and
source-proof matching, image identity, HTTPS and protected receipt readback.
The same registry graph was promoted to regular staging without rebuilding.
Regular staging passed HTTPS/CSP and the dedicated student's normal password
login/identity/own-quota check: 20/day, four used, 16 remaining, ordinary role and
unchanged 10 MB limit. The regular-staging functional retest completed 19 learner
submissions across the six required contexts. Practice/My Learning counts and
recorded durations reconciled with actual downloads; 597- and 688-character
SPARC responses were preserved in the custom answer field. All four disposable
copies were deleted after downloading evidence. Full functional acceptance is
still incomplete: embedded SPARC video was not selected, background visibility/
focus could not be established for the time-exclusion check, and the original
detached browser tab's final logout was unverified. The replacement cleanup
session signed out normally. No application repair was made during the run.
Under the staging policy approved on this date, no 70-control audit or
duplicate staging2 learner practice was run. Production is unchanged.

Rollback units are `/etc/mofacts/rollback-release-45b2fd75-20261129T222003Z-functional-tests`
on staging2 and `/var/www/mofacts-staging/rollback-staging-20261129224150Z-45b2fd753eca`
on regular staging; the latter also retains the previous private settings.

The staging2 streamed archive observation failed; the unchanged canonical
archive validator passed on-host against the running image. The standard atomic
release-record writer also initially failed a guarded history-file metadata
read, then succeeded without relaxing its checks. Both first failures and the
successful observations remain in private release evidence. These operational
results are distinct from browser functional acceptance and full audit evidence.

## Prior Meteor 3.6.1 maintenance qualification (2026-11-28)

Staging2 runs exact source
`567bde11f65784d5acbca7c40370145a23ca1796` under tag
`ppavlikmemphis/mofacts-staging2:release-567bde11-20261128-meteor361`.
It is the single canonical image that passed the fresh supported Meteor run,
staging2 acceptance and regular-staging promotion without rebuilding. Registry
root:
`sha256:180b97152e27acc4084c821ddd13389cf93912d2f97d0ad719aeabd867d43528`;
Linux/amd64 manifest:
`sha256:6017667299f53299083ec0fac251c7a3fb7e683634042f7624bda61d451decd3`;
configuration:
`sha256:7883176aa5d6b8f365d350169cddf85218f822191ede9217d605e1bd3be734a9`.

Receipt, restricted host acquisition, HTTPS/CSP, Google administrator sign-in,
lesson submission, reload/resume and logout passed. Report
`staging2-reproducible-closeout-567bde11-meteor361-20261128` contains 70 PASS
and zero FAIL/ERROR/NA. Report digest:
`51a75f3695184c41ae9a3032852eb38287854ba9e975f6442f1e14ead35eba2e`;
writer/receiver bytes SHA-256:
`166eac9f70b12be06c261eb025e679f43f32c567febec67aa2a352877ccf980e`;
encrypted archive SHA-256:
`7fffb003432697ad1d03361676cbce0d9c799d4585e615bd54d479055de65fb1`.
The administrator readback and in-memory offline-key decryption matched before
temporary plaintext removal. The accepted workstation release-record SHA-256 is
`c8e5dd06513a48a0445add07f66f1ad6b01a6de498c0ef1f69d3766d7c11449c`.
The root-protected rollback set is
`/etc/mofacts/rollback-567bde11-meteor361-20261128`.

## Prior combined-release qualification (2026-11-28)

Staging2 runs exact source
`248858525c0cd78d67a9c257c1584bc868c2cf90`. This is the single image that
passed exact-source Meteor verification and regular-staging/staging2 acceptance,
then was promoted by manifest to production without rebuilding. Staging2
registry root:
`sha256:4e158fce2124c0cc0696577527be8ef263fde16b16c01e2791545fa44e9dff95`;
Linux/amd64 manifest:
`sha256:bcd91bc9939136aaa8f23e737c2e641b50df188f28fc08228a3dfe9a0aa24993`;
configuration:
`sha256:3b7f985bdc409a3882818aa724b6574caffaca59c478781d947faea5a7f44798`.

The receipt, host acquisition, public/browser acceptance and the signed Full
report passed. Report
`staging2-reproducible-closeout-24885852-proof-20261128` contains 70 PASS and
zero FAIL/ERROR/NA. Report digest:
`3964b09c7e28547c3bb852119629728d1518e04648b98cec7efb6c8db78236c3`;
writer/readback SHA-256:
`35ea370b9d6a7415e4c995e133b6006be586af0d545ddc78e339956eaeb1edb3`;
encrypted archive SHA-256:
`3adb10b13ae2403e3de4291689ea8a3e6966dc4624d73090db1db0e353407be4`.
The earlier receiver/image/report coordinates below remain dated rollback and
audit history; they are not the current release or an open acceptance queue.

## Historical V3 receiver qualification (2026-11-27)

Staging2 runs exact source
`41e02b2ed3b66256331e930c4dd02e1b1e3e7141` with the V3 receiver selected
explicitly in the server composition. The separately owned scheduled producer
selection remains unchanged. V1, V2 and V3 report catalogs remain readable; new
staging2 ingestion accepts V3 only.

Published tag:
`ppavlikmemphis/mofacts-staging2:audit-v3-41e02b2e-20261127`.
Registry root:
`sha256:3515794a3335ab5f11400903c22f2cfa5a7e403968c478700eff5a4162c96fed`.
Linux/amd64 manifest:
`sha256:a7c8ca34cab60e3edef2d33e65fb2629b8452794b6faba4bbc2ca4381d8f27cf`.
Configuration:
`sha256:27b3d52e68c006ed8c34ea2fc558e7c5878fc13ccd839edb903727d4cf9dfdcd`.
The accepted source snapshot is
`cbe3a8d1f8f6ef2bc6d26aa4c8bf75507b9f8761bbe7971526f5cb4f8dc460f7`;
the embedded 255-case verification bundle is
`741a6ae2b65dca1585c12ae9b47b4100978e06d316fbe21dcf66154c314aad9b`.

The running container became ready at
`2026-11-27T21:43:12.56899507Z`. HTTPS health, protected administrator login,
the exact runtime inventory, public image mapping, installed V2 receipt and the
current host acquisition all matched. The root-private rollback directory is
`/etc/mofacts/rollback-41e02b2e-20261127`; it retains the previous environment,
receipt and image observation. Do not replace that recovery set with inferred
coordinates.

The accepted report ID is
`staging2-reproducible-closeout-41e02b2e-20261127`. It has 70 PASS, zero
FAIL/ERROR/NA and no execution errors. Report digest:
`6a828baa6226304209035569b6db32f0332d17298de4bf38b518861cbca94227`;
writer/readback bytes SHA-256:
`9935a18a5c66ad1f8ce43a6dc6b7fdb63b4a469ba69b9fef756d094d073cf1ef`;
encrypted archive SHA-256:
`30a92de92e489cfb19eba5663bef9d5331b122f17b65f1179f5bcc041eb22097`.
The receiver returned HTTP 201, independent administrator readback matched the
writer bytes and catalog, and workstation in-memory decryption matched the same
bytes. Temporary plaintext source/readback files were removed only after those
comparisons passed. The encrypted archive and receipts remain in the protected
release-evidence store.

The earlier V3 attempt from `e89e10eb` was rejected before storage because the
running receiver still selected V2. Preserve its protected diagnostic evidence
as a failed attempt; it is not an accepted report or rollback authority.

## Historical V2 activation baseline (2026-11-11)

On 2026-11-11 the clean Meteor-accepted application revision
`1c72734b3f03f9c3b95bbbbab1bd1e1a0ce07140` was accepted on staging2.
It uses the published tag `ppavlikmemphis/mofacts-staging2:audit-v2-1c72734b-20261111-2303`.
The immutable registry root is
`sha256:a3d9bdca33831351a042fc4ba4bbcd466887b4776aea1a214d783b9be630dae9`;
Linux/amd64 manifest is
`sha256:1e8503c49c1ba74fb7a3832384f6bbd3c0f0dbf39fab121ea101a6ac78609ace`;
configuration is
`sha256:82da247e1a5f45178d44717ec710e664f3265f684dbc0952a7929b6a40413f39`.
These are distinct identities, not interchangeable Docker `.Id` observations.

## Application and receipt

The existing project is `staging2`, directory `/opt/mofacts/deploy`, environment
`/etc/mofacts/.env.self-hosted`. Its Compose files, in order, are:

1. `docker-compose.yml`.
2. `docker-compose.staging2-runtime.yml`.
3. `security-audit-receiver-release.compose.yml`, the exact public
   [receipt overlay](receiver-release.compose.yml).

Use that complete configuration for later operations. The last file mounts only
`/etc/mofacts/release` read-only at `/run/mofacts/release`; it does not mount the
secret-bearing parent. The directory is root:root 0700 and its single receipt
root:root 0600. No automatic bind-path creation or alternate receipt is allowed.

The workstation release record remains authoritative. Its ordinary eight-field
record and history are written by `qualification/releaseRecordStore.mjs write-v2`
only after real readiness/participant acceptance and independent running-image
and registry mapping checks. See [the release owner](release-records.md).
Current record SHA-256 is
`c8e5dd06513a48a0445add07f66f1ad6b01a6de498c0ef1f69d3766d7c11449c`.
It is an accepted operational baseline, without a fabricated ReleaseQualification.
The four public image fields in the Desktop staging2 profile match the host;
the exact previous credential-bearing profile stays in its approved Desktop
backup folder. Credential values were not transferred during this change.

## Restricted host pairing

The existing forced-command path `/usr/local/sbin/mofacts-host-exposure-audit`
now contains `host-audit-v2.sh` (root:root 0755). It runs the qualified collector
at `/usr/local/libexec/mofacts-security-audit/host-observations.sh` and the shared
protected receipt tool, returning `MoFaCTSHostAuditAcquisitionV2`. The nine-file
raw-measurement cohort is unchanged from its prior qualification. No SSH key,
sudo rule, forwarding permission or network grant changed.

The manual access workflow pins Node checker
`c79735ff91e2dcd9109d9dc389c03c6646104152`. Supply the exact accepted workstation
record digest above on a later authorized dispatch. The current acceptance used
actual restricted SSH plus the new shared Node evaluator: eleven host controls
PASS and receipt MATCH. Arbitrary commands did not execute and PTYs were denied.
The earlier tagged-runner/44-negative-connection proof is retained for unchanged
access rules; a fresh tagged-runner execution is not claimed.

The separate manual V2 report workflow is now published as
`.github/workflows/staging2-security-audit-v2.yml`. Its existing main-only GitHub
environment has the additional staging2 report-signing binding and public
RSA-3072 encryption-key variable. The private key stays in the approved operator
Desktop folder. Saved-key encryption/decryption, binding withdrawal and actual
HTTPS signer checks passed: the valid signer reaches invalid-report validation
(400), while an incorrect signer receives 401; no report was accepted by these
probes. See [setup/custody evidence](staging2-report-writer-review.md).

GitHub currently refuses to start jobs because of an account billing lock.
Use the [operator exposure workflow](operator-exposure-v2.md) for the existing
approved Linux/operator lane. It composes the same V2 owners and keeps the final
incomplete-execution assertion; GitHub billing is not a prerequisite.
No fresh hosted audit was dispatched into that known block, no paid change was
made, and no hosted acceptance is claimed. The installed binding is a continuing
staging2-only audit function; ordinary app and restricted-host access are unchanged.

## Rollback and retained evidence

The live rehearsal saved exact root-private previous environment, active V1
receipt, protected tools and helper presence/modes before changing the app.
The configuration inode used by the receipt lock was preserved. The operator's
bounded one-use controller and its hashes, job pointers, backup inventory and
results are retained in private `phase1-20261105/live-v2-1c72734b` evidence.
Inspect that owner/job before recovery; do not guess paths, start another owner
or restore another server's configuration. Keep the previous image locally.

Recovery restores the saved app environment and V1 tools/receipt, removes only
the owned optional overlay and newly added helper files, then starts only the
`mofacts` service with the original two-file Compose configuration using
`up -d --no-deps --no-build --pull never mofacts`. It restores the exact previous
workstation record through the same history owner. It does not roll back Mongo,
delete accepted reports or restart Redis, Mongo or unrelated JEDM services.

The rehearsal actually restored V1 and then restored the candidate/V2 pair.
Independent snapshots confirmed one unchanged V2 report and an empty V1 report
collection throughout. V1 rejected V2 get/download operations; restored V2 JSON
and HTML hashes matched. The separate sealed three-image synthetic trial also
verified positive existing V1 and V2 records; do not confuse these two datasets.
Both fixture attempts' four accounts, role assignments and seven rows are absent.

## Provider sign-in evidence

Use the approved Google and Microsoft test accounts in a regular Chrome tab.
The operator handles the provider prompts in their own browser.

1. Open the [staging2 sign-in page](https://staging2.optimallearning.org/auth/login).
   Choose Google and confirm that the browser returns to staging2 and MoFaCTS
   displays an authenticated session.
2. Sign out of MoFaCTS and repeat with Microsoft.
3. Record the provider outcomes and test times with the observed staging2
   release. A passing observation requires the signed-in return to staging2.
   Use only a sanitized outcome or error summary in the evidence record.

For `401 invalid_client`, inspect the outgoing client identifier and check
whether the private staging2 settings contain both `google.clientId` and
`google.secret`. Verify a Google Auth Platform Web client has the exact
`https://staging2.optimallearning.org/_oauth/google` callback before installing
its pair. Verify the corrected authorization request before asking the operator
to retry. [Google OAuth Web client configuration](https://developers.google.com/identity/protocols/oauth2/web-server#creatingcred)

For `Username already exists [403]` after returning from the provider, use the
existing MoFaCTS account's established sign-in method. Do not create an
unnecessary second identity or weaken account linking to obtain a passing test.

## Historical November acceptance boundary

The historical 22-PASS/one-UDP-ERROR exposure result and the separate 22-control
authentication result remain valid only in their original scopes. They are not
the current completion claim. The 2026-11-27 V3 report supersedes the fifteen
formerly open evidence requirements through the approved reproducible contracts
and closes all seventy controls for the exact staging2 release recorded above.

That record established staging2 acceptance only. Subsequent production
acceptance is recorded separately in the current execution ledger. Each future
production promotion requires its own exact image, receipt, host observation,
applicable report, readback, archive and recovery record under explicit
production authorization. Never present a staging2 result as production evidence.
