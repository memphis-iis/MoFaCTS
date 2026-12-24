# Architecture Overview

MoFaCTS, the Mobile Fact and Concept Training System, is a Meteor/Svelte web application for adaptive learning practice, assessment, and research.

## Main Application Areas

- `mofacts/client/`: browser application, including learner-facing practice flows, administration screens, content upload, and Svelte components.
- `mofacts/common/`: shared types, helpers, and logic used by client and server code.
- `mofacts/server/`: server startup, publications, methods, authentication, imports, exports, and persistence logic.
- `mofacts/packages/`: local Meteor packages used by the application.
- `mofacts/public/`: static client assets and theme resources.
- `deploy/`: Docker Compose build and deployment workflow.

## Learning Content

MoFaCTS lessons are driven by Tutor Definition Files (TDFs). A TDF defines lesson structure, stimulus and response behavior, scheduling parameters, and supporting metadata. TDFs may reference text, images, audio, video, cloze prompts, multiple-choice options, typed responses, and speech-recognition-based responses.

## Adaptive Practice

The learner-facing flow combines content from TDFs with adaptive scheduling logic based on cognitive memory models. The application records learner interactions and uses those interactions to select and present later practice opportunities.

## Client Runtime

The central application theme owns presentation, including generated instructional markup and shared tables. See [central application presentation](theme-presentation.md) for stylesheet ownership and verification.

The active learner card experience uses Svelte components and state-machine-oriented runtime logic. Existing Meteor client code still provides routing, data subscriptions, account context, administrative workflows, and integration points.

Practice, Courses, analytics, experiment sign-in and direct routes share `lessonLaunchRunner.ts` and `lessonLaunchInitializer.ts`. Practice owns the mobile gesture, audio warmup, loading indicators and inline feedback. The runner uses the prepared progress once, including a completed unit zero. Condition counts use the canonical child ID at entry and completion. Owner previews do not advance counts.

Preparation reads one authorized lesson or progressive prefix. `lessonRouteData.ts` owns the subscriptions for the instructions and content routes. It waits for scoped media, switches to the chosen condition before rendering its content and releases its handles on route, assignment or user changes. Only editor browsing needs the broader asset listing. In-lesson performance uses the requested history scope, including unit time when `resetStudentPerformance` is enabled.

Leaving practice waits for the mounted runtime before session cleanup or Prolific finalization. An unanswered prompt or a lesson that never initialized can exit without writing a trial. During evaluation, review or saving, repeated leave requests wait for the same acknowledgement. Success parks the machine in `navigationReady` before another card or fade begins. Force correction keeps the originally submitted answer.

Each accepted ordinary card gets one `PendingTrial` in the live machine. Its `trialId` (UUID v4) identifies a single presentation within the broader `sessionID`. The first history attempt captures the answer, timing, conditions and course context. For new ordinary writes (`eventType: ''`), the server requires this ID, derives the row key from the authenticated learner and trial ID, and rejects client-supplied row IDs or sequences. Identical retries acknowledge the existing row. Changed data under the same identity is a conflict. A repeat presentation gets a new identity. Existing history and the specialized SPARC and worksheet identities need no migration.

The learner sequence, history insert and eligible stimulus crowd counters commit in one Mongo transaction. Only newly accepted rows increment counters. The browser publishes its staged outcome histories after acknowledgement, then completes required state and engine work. An interrupted adaptive update rolls back its mutations. A retry reuses the first engine timestamp and skips completed work, including advancement when only the completion check failed.

An evaluation, history, state or engine failure enters `trialSaveFailed` and rejects both an outstanding leave and later leave attempts. The localized inline retry resumes the failed step on the mounted page. After recovery, leaving requires a new request. The pending answer lives in memory only. Closing or reloading can lose unconfirmed work.

During `transition.fadingOut`, the machine invokes a cancellable browser-side wait for the outgoing card's own opacity transition. `ContentSurface` supplies the DOM-bound implementation through the machine's actor interface; the machine's existing completion guards own card commitment and unit continuation. The central theme still owns the CSS fade. Browser rendering can be throttled, so elapsed wall-clock time is not an animation-failure criterion. Zero-duration fades complete only after the outgoing element is confirmed hidden. Unexpected animation cancellation, a missing/replaced element, or a visible final state fails explicitly. Leaving the state aborts the wait and prevents late handoffs. Transition events provide diagnostics and do not independently advance the machine.

### Runtime diagnostics

Routine client and server messages should identify the operation without printing learner, lesson, course or condition identifiers. Keep full lesson and unit documents out of console output. These rules concern diagnostic output only. Resume and practice history still use the complete records they require.

The administrator's **Browser Console Logging** setting applies to signed-in browsers. **Off** is the default. **Detailed Trace** (level 2) can print the learner's answer during feedback. Use this level for controlled debugging. Switching back to **Off** stops future messages and leaves any existing console output in place.

Run `node --test scripts/runtimeDiagnostics.test.cjs` from `mofacts/` to check logging levels and diagnostic data handling with synthetic inputs. This check leaves saved settings unchanged.

## Learning Component Modularity

Reusable unit behavior lives under `learning-components/`. Component registration and explicit runtime capabilities define unit/trial boundaries. SPARC owns current AutoTutor dialogue; the original standalone AutoTutor runtime is removed. See [the removal boundary](standalone-autotutor-removal.md). See `../docs-developer/modularity-extension-boundary-plan.md`.

For current contributor work, treat `learning-components/` as the source root for unit behavior:

- Unit packages live under `learning-components/units/`.
- Unit manifests live in `learning-components/units/*/manifest.ts`.
- The default in-repo component catalog is `learning-components/defaultLearningComponentCatalog.ts`.
- The app-facing unit creation facade is `learning-components/units/createUnitEngine.ts`.
- The app path `mofacts/client/views/experiment/unitEngine.ts` should stay a behavior-preserving dependency facade.

The public package at `packages/unit-engine-api` is not the implementation entry point yet; it is a scaffold for a future stable contract. See [development.md](development.md#modify-or-add-a-unit-type) and [learning-component-contracts.md](learning-component-contracts.md) before adding or changing a unit type.

Fixed assessment schedules are assembled by `learning-components/units/assessment-session/createAssessmentSchedule.ts`. Every output position must have exactly one question. Overlapping template location offsets and gaps fail before a schedule is accepted; the engine must not overwrite trials or compact missing positions. For two independently shuffled blocks of ten words, a word's repeated template entries use offsets `0` and `10`, followed by `permutefinalresult: "0-9 10-19"`. Resume continues to use the accepted schedule and committed history count.

## Server Runtime

Password reset links expire one hour after issue. MongoDB automatically removes reset-request records on its background cleanup cycle once they are two minutes past expiry. This interval permits the audit to verify rejection of a still-present expired link. Reset audit events are stored separately.

Server code handles persistence, authentication and authorization checks, content upload, external integrations, import/export workflows, and data access that cannot safely run on the client.

New server methods should be added only when the task requires database access, authentication enforcement, secret handling, or external service access. Pure computation should live in `common/` or client-side code.

### Startup integrity

Startup verifies unique indexes for sequenced history, lesson assignments, source identities, dashboard caches, course snapshots and learner experiment states. `server/migrations/requiredIntegrityIndexes.ts` checks key order, uniqueness, sparse and partial coverage, collation and expiration. It creates missing constraints and verifies the result. Conflicting specifications or duplicate data that prevent verification block startup. The verifier never drops an index or edits a record. Optional query indexes are attempted independently and failures emit warnings.

#### Duplicate experiment states

Each learner can have at most one saved state per root lesson. The `unique_user_tdf` index enforces this rule on the `userId` and `TDFId` fields in `GlobalExperimentStates`. If duplicates prevent index creation, startup stops and reports MongoDB code 11000 without exposing learner or lesson identifiers. All original records remain intact. A different error for this index may indicate an invalid specification or a database access failure. Diagnose the reported cause before retrying.

Any data repair requires separate approval. Keep writes stopped, preserve a protected, restorable copy of every affected record, and verify the copy before changing anything. Review the assigned condition, unit, schedule and committed history together. A timestamp alone cannot establish the correct resume point. Leave unresolved groups untouched. For an approved repair, work in bounded, restartable batches and log only counts and outcomes. Verify the selected states and the unique index before resuming writes. If validation fails, keep writes stopped and use the approved rollback plan to restore the affected originals without overwriting newer work.

### Whole-family deletion

`server/lib/packageDeletionPlan.ts` verifies the owner, package identity, condition membership and revisions in a Mongo snapshot. The transaction saves the deletion plan in `TdfMutationJobs` and removes the entire family and its direct and progressive assignments. New assignments and private copies write the same short-lived per-lesson markers as deletion. This makes concurrent operations conflict even when a copy only reads the original lesson. A changed plan requires another review.

`server/lib/packageDeletion.ts` resumes the remaining work from its last confirmed step. It invalidates course snapshots, archives learner data and removes eligible files. The [media and recovery guide](content-media-identity.md#recovering-an-interrupted-deletion) describes retry behavior and file protection.

### Incremental Dashboard Progress

Practice saves record history without rebuilding dashboard summaries. `server/lib/historyCommitStorage.ts` owns single-record and assessment-batch commits: each new row receives a per-user `historySequence` in the same Mongo transaction as the source counter update. Duplicate durable writes receive no new sequence. Server-only `HistoryCommitState` stores that counter and a `repairRevision`; it is independent of the disposable dashboard cache. All active history writers must use this owner.

On dashboard entry, `dashboardHistoryRefresh.ts` reads only the committed sequence range after `lastHistorySequence`, in projected batches of at most 1,000 rows. It resolves the lessons in those rows, updates their existing statistics, and retains unchanged lessons. Statistics and the consumed source position commit together in one snapshot transaction. The cache's `historyTdfTargets` records the source-to-root grouping actually summarized; a changed grouping encountered with new activity requests a full repair in that same snapshot. Interface timestamps and arbitrary history IDs do not certify freshness.

Full scans are reserved for missing, old-version or incomplete caches, explicit administrator refresh, and repair after reset, archival, restore or a detected grouping change. Initialization includes existing unsequenced histories without modifying them. Reset and bounded archival advance the affected learner's repair revision atomically with their history mutation. Administrative cache pruning invalidates its processed position. Restore validates committed sequences, reconciles source counters and clears derived dashboard fields while retaining learner settings before replacing database collections. Account deletion removes source metadata too.

The normal delta index is `{userId, historySequence}` with uniqueness limited to sequenced rows. Initialization/repair uses `{userId, _id}`; archival uses its TDF/user/archive/ID index. The supported replica set supplies snapshot transactions and write-conflict retries. A first-source or durable-ID duplicate-key race permits one fresh transaction; other failures propagate. Update all history-writing application instances together when first introducing this contract; older writers cannot remain active after a versioned cache baseline is established. Required source indexes are created by the normal startup index owner.

The isolated regression path is `node scripts/sparcAutoTutorRules.test.cjs --include-history-contracts` from `mofacts/`. It exercises synthetic transaction boundaries and aggregate parity. Actual Meteor/Mongo integration requires the supported integration environment and fresh authorization for `npm run test:ci`.

### Administrative Queries and History Downloads

`filteredUsers` publishes a bounded snapshot of the requested user page. Its returned role-assignment cursor is reactive only for those users and includes `user._id` and `inheritedRoles._id`, the fields consumed by the role UI. Re-subscribing replaces page membership through Meteor's normal publication lifecycle. It does not publish the deployment's full role-assignment collection.

Owned-lesson exports use `downloadDataByTeacher` or `downloadDataById` to authorize an exact lesson scope and issue a five-minute, single-use `/data-download/owned-history` URL. The HTTP boundary rechecks the user and scope before reading and again after sorting, before returning data. Lesson discovery projects only the required IDs and authorization metadata; history queries group at most 500 lesson IDs and return projected rows in cursor batches of 500. The existing TSV formatter and student/time ordering are retained. Backpressure and connection cancellation propagate to cursor and scratch-file cleanup.

Personal `/data-download/own-history` exports retain the current user's scope and `recordedServerTime`, `time`, `eventId` ordering. Both routes use `server/lib/historyDownloadResponse.ts` for cancellation-aware response writes. The personal-history handler closes its cursor on completion, failure or disconnection, including while waiting for a row or socket backpressure. Isolated accessor authorization and download lifecycle regressions run with `node --test scripts/accessAndHistoryDownloads.test.cjs` from `mofacts/`; they do not start Meteor or access a database.

`server/lib/boundedExternalSort.ts` owns the stable external sort shared by exports and course migration ordering. It uses bounded in-memory runs, a bounded merge fan-in and private temporary files; records retain their Date and numeric values. Successful completion, errors and cancellation remove the active run. Canonical startup cleans only this owner's marked runs whose process is no longer alive. These files contain sensitive export or migration data and must remain in the server's private temporary storage.

Learner analytics authorizes the requested lesson and family on every page. A committed sequence bounds the report, including older unsequenced records. The last row ID controls traversal. A changed family or history repair requires restarting the report. Subsequent pages do not rebuild the Practice listing.

Adaptive transitions use the final authorized outcome per stimulus from `getAdaptiveOutcomeRows`. Model hydration retains the ordered observations for active clusters. SPARC controller replay loads the latest attempt for the requested page and applies its policy check in the browser. Worksheet and full model-history reads keep their own scopes. The SPARC management browser uses the administrator-only `listSparcInstructionalComponents` listing for instructional content and images.

## Deployment

The canonical deployment workflow is Docker Compose under `deploy/`. Public documentation should point to that workflow for release-confidence build and deployment validation.
