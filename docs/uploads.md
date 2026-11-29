# Upload ownership and transport

MoFaCTS uses DDP for package and media uploads through its maintained local
`ostrio:files` 3.0.1 source package. See
[package maintenance](../mofacts/packages/ostrio-files/MAINTENANCE.md) for the
immutable upstream revision, owner and upgrade procedure. Existing npm and Meteor
dependencies are preserved.

Application upload callers explicitly set `transport: 'ddp'`. Explicit HTTP or
other transports fail; `/cdn/storage/Assets/__upload` returns **410 Gone** before
asset lookup. Downloads retain their existing URLs and public/private rules.

Upload start derives `file.userId` from the authenticated DDP invocation.
Continuation, finish and abort require that same persisted pending owner before
filesystem access. Client ownership claims are ignored. Client `FSName` does not
choose the storage path; the upload identifier or a configured server naming
function owns it. An identifier already present in pending or completed records
cannot replace an upload. Anonymous callers, other users and administrators
cannot operate another user's upload. Completed assets cannot be aborted; normal
guarded asset-management methods still own completed-file deletion.

Pending uploads with trustworthy owners remain resumable within the existing
upload TTL, including after reconnect or process restart. Missing owners are
rejected and require a new upload; filenames, cookies and the current caller do
not supply a missing owner. No learner-history or completed-asset migration runs.

`disableSetTokenCookie: true` is required. The package expires the old host-only
`x_mtok` cookie at `/` without renewing it during login or reconnect. Accounts
authentication and storage are unchanged.

Verification from `mofacts/`:

```sh
npm run typecheck
npm run lint
npm run security:test:source
node --test scripts/voicePreview.test.cjs
```

Meteor integration discovers `server/runtime/uploadOwnership.test.ts`,
`server/runtime/dynamicAssetsRoute.test.ts`, `client/lib/uploadTransport.test.ts`
and `client/views/themeConfirmation.test.ts`. Each `npm run test:ci` invocation
requires fresh single-use authorization. Package-handler tests use synthetic
records and real Mongo/filesystem streams; simulated stream disposal does not
replace a staging process-restart test.

Theme deletion keeps the existing inline controller. Cancel/Escape return focus
to the row's Delete button. Confirm moves focus to the existing Export Active
Theme control, which remains available while the selected row is disabled or
removed. Closing a confirmation hides its retained section; it does not require
removing that section from the DOM.

Before release, exercise normal package/media uploads, synthetic owner-versus-other
operations and restart/resume on staging2. Verify Chrome voice playback, visible
theme confirmation with Cancel/Escape/focus return and selected-theme deletion,
cookie absence after login/reload/reconnect, and existing CSP, public/private
assets, learner resume, Anki analysis, hosted fonts and YouTube playback. A WAV
response alone does not establish successful playback. Keep production and the
older staging installation outside this qualification batch.

## Replacing lesson files

The manual creator and Anki importer upload a separate archive before asking for confirmation of a lesson update. The lesson editor uploads media to a new URL. Saving the lesson commits that URL. Cancelling an update, abandoning an edit, or failing to upload leaves the original available.

Replacing a file does not grant permission to delete every copy with the same name. The application retains previously published files when it cannot establish that all references have been removed. Repeated replacements can therefore increase storage usage.

In the Content Upload media list, dropping files and using the file picker both skip names already present in the lesson. Other files in the selection continue uploading. Use the lesson editor to replace a specific media reference, or give the new file another name to keep both.

Regular accounts have a default soft daily limit of three lesson packages, reset at midnight UTC. A new upload can start while the recorded count is below the account's allowance. Packages already in progress can finish, so overlapping uploads can take the count above the allowance. Standalone lesson media do not use the package allowance and can still be uploaded after it is reached. The 10 MiB per-file limit and lesson access checks still apply. Teachers and administrators are exempt from the daily allowance.

Operators can set an ordinary account's allowance in private deployment settings with `uploads.dailyLessonPackageLimits`, an object mapping exact canonical account IDs to nonnegative integer limits. For example, `{ "uploads": { "dailyLessonPackageLimits": { "ACCOUNT_ID": 20 } } }` permits that account 20 packages per UTC day without granting a role. Omit an account to retain the default; zero prevents new package uploads. Invalid settings fail validation rather than reverting to the default. Keep this mapping outside `public`; the quota status method returns only the signed-in caller's effective allowance. Applying a changed private setting requires the supported deployment/configuration workflow. Removing an override restores the default without clearing the day's usage.
