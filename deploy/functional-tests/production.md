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

The math fixture contains ten authored equations in a saved SPARC tutor message,
including the reported elementwise-product expression. It exercises the same
Markdown/KaTeX renderer as saved AI instructional output and checks restoration
after reload. This is deterministic rendering coverage, not a live-generation
test. It needs no API key or model call. The video fixture is the existing
embedded YouTube acceptance example; actual decoded frames and playback time
are observed inside the real player. Historical lesson names containing
"Staging2" do not select a server: the production origin is enforced separately.

## Release commands

Before starting a new timed release, run the access preflight. It verifies the
browser, ordinary account and fixture bindings without creating a practice
response or qualifying acceptance:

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
every account label, and the newly observed response. Public results contain
only check outcomes, timestamps, counts and hashes. Downloads and screenshots
remain private. A successful download without parsed verification is not a pass.

## Final receipt and timer

Reuse valid administrator readiness and host evidence in the operation's private
directory: `readiness-ui-observation.json`, `host-controls.json`, and
`host-acquisition-before-receipt.json`. Their identities, deployment window and
invalidation conditions remain owned by the release procedure. The browser
runner neither creates administrator evidence nor grants itself administrator
access. Assemble the inputs using the successful run directory:

```powershell
node deploy/functional-tests/prepare-production-acceptance.mjs $productionOperation $browserRunDirectory
node deploy/release/run.mjs accept $productionOperation "$browserRunDirectory/acceptance.json" "$browserRunDirectory/personal-history.tsv" "$browserRunDirectory/export-expectation.json"
```

Run the second command from the exact frozen deployment-controller checkout
named by the operation. The first command only prepares inputs; it cannot issue
acceptance. The existing release owner independently checks the live image and
complete inventory, records the release, and installs/reads back the protected
receipt and acceptance. After success, complete the acceptance checkpoint and
finish the original timer with `deploy/release/timing.mjs`. Do not reset it or
exclude waits, setup or repairs from an already-started run.

On failure, inspect the named phase, preserve the failed evidence and correct
the owning problem. A selector/readiness correction in the test runner does not
require rebuilding an unchanged qualified application. A genuine app/image
change returns to the applicable qualification gate. Retry receipt recording
with identical retained inputs through the existing resume contract; do not
relabel browser success as a completed protected receipt.
