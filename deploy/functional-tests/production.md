# Production student acceptance

The agent runs and supervises these checks under the initial release
authorization. The operator authorized the dedicated ordinary production student,
synthetic lesson setup and its personal-history downloads on December 6, 2026.
This is an on-demand test process, not a background service. It uses an isolated
headless browser; it does not attach to personal Chrome, require an unlocked
desktop, or depend on a personal Microsoft/Google sign-in session.

## Existing setup

Use PowerShell 7 and the operator's existing Windows identity. The credential is
a DPAPI-encrypted PSCredential under
`%USERPROFILE%/Documents/MoFaCTS-functional-tests/production/private`. That
directory permits only its owning Windows user. Never log decrypted credentials,
copy browser tokens, inject login sessions or use an administrator as the learner.
The runner enters the saved password through the normal application login form.

Private files are `student.credential.xml`, `student-account.json` and
`fixtures.json`. The account binding contains the exact production `origin`,
`username`, `syntheticOnly: true` and `historyDownloadAuthorized: true`. The
fixture binding has `baseline`, `math` and `video`, each with its exact copied
`tdfId` and displayed `name`; `math.mathElements` is 10. Keep these identities
private. Regular-staging credentials cannot substitute for this account.

The account has ordinary learner permissions. Its email was verified using the
normal application verification link acquired from the existing connected
mailbox, restricted to that exact synthetic recipient. No mailbox credential or
new provider grant is stored in the runner. Reprovisioning another account or
changing credentials is a separate setup action, not a routine release step.

The canonical synthetic sources are `C:\dev\mofacts_config\Release Acceptance`.
The reusable upload package is stored at that repository's root as
`Release_Acceptance_Fixtures_v1.zip`. To rebuild from those sources, use the local
app checkout:

```powershell
node deploy/functional-tests/build-production-fixtures.mjs tmp/production-acceptance-fixtures.zip
```

For explicitly authorized new setup, create and verify an ordinary account,
save its generated password as a PSCredential using `Export-Clixml` under the
restricted private directory, and set its display name through Profile. Upload
the package through Content with **Import as a separate copy** selected. Record
the actual private copied IDs from its lesson controls. Retain package SHA-256
and source revision in setup evidence. Do not reuse another account's IDs.
Existing releases reuse the prepared account and fixtures; they do not repeat
signup, verification mail, uploads or AI generation.

For a release changing SPARC Tools or the student-assisted learning preview,
the same test account has one separately copied, private
`SPARC Species and Speciation (student-assisted)` lesson from the canonical
`C:\dev\mofacts_config\SPARC Species and Speciation` package. Its exact private
`tdfId`, lesson name and package hash are retained as `toolsPreview` in
`fixtures.json`; do not infer them from a title or another account. Run the
targeted check before finishing a timed release:

```powershell
./deploy/functional-tests/production-student.ps1 -Mode features -OperationPath $productionOperation
```

This mode uses the existing exclusive account lock and normal login/logout. It
checks calculator evaluation, an English dictionary result, the student move
menu, and the Best/Worst learning-preview interaction. It does not confirm an
AI instruction. The run writes private evidence and a `latest-features.json`
pointer. Verify its revision and observation time; a prior result cannot qualify
a later image. It is a targeted feature observation in addition to the protected
core release receipt, not a replacement for the ordinary learner/export suite.

The math fixture contains ten authored equations in a saved SPARC tutor message,
including the reported elementwise-product expression. It exercises the same
Markdown/KaTeX renderer as saved AI instructional output and checks restoration
after reload. This is deterministic rendering coverage, not a live-generation
test. It needs no API key or model call. The canonical video fixture packages
the project-owned synthetic `acceptance-video.mp4`; actual decoded frames and
playback time are observed inside the real player without an external provider.
YouTube is tested separately only when that provider integration changes. A
previously uploaded YouTube fixture must be replaced through the normal separate-
copy setup before it can qualify a media-required release. Use the dedicated
provisioner for that one-time replacement:

```powershell
./deploy/functional-tests/provision-production-video-fixture.ps1 -Mode separate-copy
```

It builds a video-only package from the canonical config sources, verifies that
the source references the packaged local MP4, uploads it through the normal
Content UI with **Import as a separate copy**, and proves native decoded-frame
playback on production. Only then does it atomically replace the private `video`
fixture binding. It retains the prior binding and a private update receipt for
rollback; it neither deletes the old lesson nor changes the application image.
If the account's enforced daily package quota prevents that operation and the
existing synthetic video lesson is owned by the account, use the normal editor
repair path explicitly:

```powershell
./deploy/functional-tests/provision-production-video-fixture.ps1 -Mode repair-existing
```

This downloads a private rollback package, uploads the local MP4 through the
lesson's Media manager, updates `videosource` through the schema-driven TDF
editor, and restores the prior source automatically if playback verification
fails. It does not bypass or alter the package quota.
Historical lesson names containing "Staging2" do not select a server: the
production origin is enforced separately.

## Release commands

After the controller `preflight` has frozen `release-policy.json`, and before
starting a new timed release, run the access preflight. It verifies the
browser, ordinary account and fixture bindings without creating a practice
response or qualifying acceptance:

Before starting the timer, also verify that the one-time production
`admin.credential.xml` and `admin-account.json` described below exist under the
same restricted private root. If either is absent, complete that setup before
the timed run; a learner credential cannot produce administrator readiness.

```powershell
./deploy/functional-tests/production-student.ps1 -Mode preflight -OperationPath $productionOperation
```

After the exact qualified image has completed production technical deployment:

```powershell
./deploy/functional-tests/production-student.ps1 -Mode run -OperationPath $productionOperation
```

The wrapper uses the repository-pinned Node and existing Playwright installation.
It holds an exclusive OS file handle for this account: concurrent normal logins
revoke one another, so learner checks must run sequentially. Individual waits
are bounded to 15–30 seconds, and the wrapper kills only its owned process tree
at five minutes. It never kills personal Chrome or alters authentication policy.

Each run has a new private timestamped evidence directory. `latest-run.json`
points to the successful run; failed runs retain their own failure/checkpoint
files and never update that pointer. Always verify its revision and timestamps
against the current operation, rather than treating an old pointer as a pass.
Normal logout and ephemeral browser cleanup follow both success and failure.

The run performs real login, lesson discovery, one known correct response,
save/return/reload/resume and the normal personal-history download. The existing
release policy selects saved-math restoration and actual video playback when
required by the exact change inventory; the runner does not repeat those feature
checks for an operation whose policy omits them. It checks the released UTF-16LE TSV schema,
every account label, and the newly observed response. The production runner binds
SPARC rows to the authenticated test student's ordinary SPARC pseudonym. It
derives that single label inside the exact running app container over the
existing approved SSH route. The production key stays in the container. An
unrelated label fails verification even if it has the same pseudonym format.
Public results contain
only check outcomes, timestamps, counts and hashes. Downloads and screenshots
remain private. A successful download without parsed verification is not a pass.

## Final receipt and timer

After technical deployment, create fresh bound administrator and host evidence.
The administrator credential is established once as `admin-account.json` and a
DPAPI-encrypted `admin.credential.xml` beside the existing private browser lock.
Neither credential file belongs in the checkout or evidence report.

The one-time setup uses the dedicated password-based production administrator
test account. Its administrator role was granted through the normal admin UI;
the human's Google SSO account is not a credential source for this runner. The
private directory must already exist with its restricted ownership. Credential
setup is outside a timed release:

```powershell
./deploy/functional-tests/setup-production-readiness.ps1
```

The helper refuses to overwrite either file. Credential rotation is an explicit
setup action. After setup, the agent can run every readiness check without an
interactive sign-in or desktop browser.

```powershell
./deploy/functional-tests/production-readiness.ps1 -OperationPath $productionOperation
node deploy/functional-tests/bind-production-host-evidence.mjs $productionOperation
```

The readiness collector uses normal production login, `/admin/tests` and the
supported `/auth/logout` route; it writes evidence after logout and requires all
eleven exact rows to pass. The host binder consumes the canonical V3 internal
`host-controls.json` and V2 `host-acquisition-before-receipt.json` produced by
the full-audit owner. It creates `host-acceptance-observation.json` with the run,
revision, technical fingerprint, deployment window and hashes of both raw files.
It also requires the protected receipt carried by the acquisition to match the
operation's exact previous workstation authority, preventing another host's
observations from being relabeled as production. Copied, stale, wrong-target or
hand-assembled evidence fails before acceptance.
The learner runner grants itself neither administrator nor host access.

Assemble the inputs using the successful learner run directory:

```powershell
node deploy/functional-tests/prepare-production-acceptance.mjs $productionOperation $browserRunDirectory
node deploy/release/run.mjs accept $productionOperation "$browserRunDirectory/acceptance.json" "$browserRunDirectory/personal-history.tsv" "$browserRunDirectory/export-expectation.json"
```

Run the second command with the maintained, verified deployment controller and
record any operator-tool corrections made after the image candidate froze. The
first command only prepares inputs; it cannot issue
acceptance. The existing release owner independently checks the live image and
complete inventory, records the release, and installs/reads back the protected
receipt and acceptance. After success, complete the acceptance checkpoint and
finish the original timer with `deploy/release/timing.mjs` after any targeted
changed-feature check. Do not reset it or
exclude waits, setup or repairs from an already-started run.

On failure, inspect the named phase, preserve the failed evidence and correct
the owning problem. A selector/readiness correction in the test runner does not
require rebuilding an unchanged qualified application. A genuine app/image
change returns to the applicable qualification gate. Retry receipt recording
with identical retained inputs through the existing resume contract; do not
relabel browser success as a completed protected receipt.
