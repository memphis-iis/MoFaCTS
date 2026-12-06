# Regular-staging functional test setup

For production acceptance, use the separate [production student procedure](production.md).
It uses the explicitly authorized ordinary production account and isolated
browser checks. The credentials and server scope described below remain
regular-staging-only.

This setup documents the existing regular-staging test account. As clarified
on December 4, regular staging is the user's preview server; deploy or run
agent tests there only when explicitly requested. Production qualification and
agent functional checks belong on staging2. Do not repurpose this account or
its credentials for another server. Historical regular-staging results below
do not make regular staging a production-release prerequisite.

The [functional test prompt](../../docs/functional-test-prompt.md) owns the agreed
suite, fixtures, student-only scope, evidence and cleanup. Use dedicated Chrome-tab
controls for browser work; do not control the user's whole browser window.

The local operator evidence root is
`C:\Users\ppavl\Documents\MoFaCTS-functional-tests\regular-staging`.
Its `private` directory contains the exact account binding, a Windows
DPAPI-encrypted PSCredential, and the prepared quota-setting fragment. Credentials
are restricted to the operator's Windows account. Do not commit or display them.
Keep setup observations separate from actual learner-run evidence.

## Normal authentication probe

This probe checks normal password authentication, exact account identity and the
caller's own allowance. It logs out its connection and does not upload content,
create learner responses or prove browser login. It accepts no alternate host.
Run from the app repository root as the Windows user who owns the credential:

```powershell
$privateRoot = 'C:\Users\ppavl\Documents\MoFaCTS-functional-tests\regular-staging\private'
$account = Get-Content -LiteralPath (Join-Path $privateRoot 'student-account.json') -Raw | ConvertFrom-Json
$credential = Import-Clixml -LiteralPath (Join-Path $privateRoot 'student.credential.xml')
if ($credential.UserName -ne $account.username) { throw 'Unexpected credential identity' }
@{
    username = $credential.UserName
    password = $credential.GetNetworkCredential().Password
    expectedUserId = $account.userId
} | ConvertTo-Json -Compress | node deploy/functional-tests/verify-student.cjs
if ($LASTEXITCODE -ne 0) { throw 'Staging authentication probe failed' }
```

Do not log the input object or run this under a transcript that captures stdin.
The output contains only authentication/identity results and nonsecret quota fields.
Browser runs must still enter the saved credential through normal Chrome-tab login
controls; do not inject the probe's token into the browser or substitute protocol
calls for the prompt's UI tests.

## Encrypted Chrome sign-in handoff

Use PowerShell 7.2 or later under the Windows account that owns the saved student
credential. The dedicated browser session generates a fresh RSA-3072 key pair,
keeps its private key in memory, and writes its SPKI public PEM to
`tmp/functional-credential-bridge-public.pem` under the checkout. Pass the SHA-256
fingerprint calculated by that session over the exact PEM bytes:

```powershell
./deploy/functional-tests/export-student-credential-envelope.ps1 -PublicKeySha256 $browserFingerprint
```

The helper defaults to the `Documents/MoFaCTS-functional-tests/regular-staging/private`
directory under the operator's Windows profile. Use `-PrivateRoot` for a different
private evidence directory. The helper writes only the RSA-OAEP-SHA256 envelope
to the ignored file `tmp/functional-credential-envelope.json`. It refuses to
overwrite an existing envelope. Remove a stale envelope before starting a new
handoff. The browser session checks the fixture identity, fingerprint, and
three-minute expiry, enters the credential through the normal regular-staging
sign-in form, then discards the decrypted payload, private key, and envelope.
Keep both handoff files and all credential inputs out of commits and logs.

## Quota activation and verification

The source implements `uploads.dailyLessonPackageLimits` in private settings,
keyed by canonical account ID. The setup fragment specifies 20 for the dedicated
student. Preserve other settings and overrides when applying it through the
supported release/configuration process; do not replace an entire settings file
with the fragment. Candidate `f2bac26d` was deployed through staging2 to regular
staging on 2026-11-29; the post-deployment probe verified this setting is active.

The policy keeps the normal three-package default for other ordinary accounts,
existing teacher/admin exemptions, 10 MiB size limit and UTC reset. It preserves
the existing soft daily admission semantics; it does not reserve slots or clear
usage. Removing the override restores the default with existing usage retained.

Before activation, follow the root guide's exact-candidate release pipeline and
required Meteor/security gates for changes to uploads. The added installed test is
`lessonPackageQuota.test.ts` / `enforces and reports the private per-account allowance without granting roles`.
Full Meteor integration, the four repository Security checks, image qualification
and targeted staging2 acceptance remain distinct gates. A regular-staging
preview is a separate, explicitly requested operation.
Routine staging releases do not require the complete 70-control audit; reserve
that audit for explicit audit runs and production security qualification.
Do not patch the running server or grant an elevated role to bypass these gates.

The post-deployment probe reported an exact identity match, ordinary account,
20/day, 0 used, 20 remaining and the unchanged 10 MB file limit. Its receipt is
in `release-f2bac26d-2026-11-29` beneath the evidence root. Confirm the upload UI
at the start of the actual four-package functional run; that separate browser
test retains screenshots, downloaded history and a repair list.
