# Repeatable functional test prompt — draft

Status: draft for review, 2026-11-29. This file defines a future browser test; drafting it does not run tests, create accounts, upload/delete content, or authorize deployments. Resolve the setup decisions below once, then reuse the completed prompt for each run.

## Decisions to settle once

| Setting | Draft requirement / unresolved choice |
| --- | --- |
| Target | Exact base URL and environment: **TBD**. Never infer production authorization. |
| Student | One dedicated, ordinary synthetic student account, reused each run: **TBD**. |
| Content owner / teacher | Dedicated account that owns the test packages and can view the test course's Instructor Reporting: **TBD**. Admin only if a required setup operation needs that role. |
| Credentials | Approved secure credential-store references for these accounts: **TBD**. No passwords in this file, source control, chat, reports, screenshots, or command arguments. |
| Course | Dedicated synthetic course, student enrollment, instructor access, package assignments and reporting dates: **TBD**. |
| SPARC full setup | Proposed: exercise the full configured instructional cycle and each configured support/media mode. Confirm the desired modes. |
| AI/provider settings | Approved model, reasoning setting where applicable, provider route, credential source reference, and usage limit: **TBD**. Record effective settings without secret values; do not silently choose another provider/model. |
| Retention interval | Requested: **30 seconds**. Current `lockoutminutes` registry requires a nonnegative integer and normalizes as an integer. A supported 30-second contract needs a separately authorized implementation change; `0.5` is not an approved fixture. Alternative requiring a decision: **60 seconds**. |
| Assessment feedback | Proposed: include two feedback-enabled scheduled trials plus two genuine test trials that intentionally suppress feedback. Confirm this, or choose one behavior explicitly. |
| Repeatability | Proposed: reuse the student; import disposable copies of the four approved packages through supported UI each run, record generated identities, assign to the synthetic course, export and verify before deletion. Preserve canonical source packages and previous history. Confirm during setup. |
| Evidence | Approved private local directory outside the repositories, with an agreed retention policy: **TBD**. Public handoff contains only sanitized summaries. |

Use a supported credential-store integration to perform normal sign-in. This is the proposed way to avoid repeated permission requests; do not bypass authentication, inject a login token, disable verification/MFA, or grant the student extra privileges. If the current tools cannot securely consume the selected credential store, resolve that integration during setup before claiming unattended operation. Existing audit-account credentials or permissions are not automatically authorized for this suite.

## Proposed four canonical source packages

Keep reusable sources and upload ZIPs in `C:\dev\mofacts_config`. These are candidates and specifications, not four already-qualified fixtures. Prepare them as a separate authorized setup task, preserving the originals. Freeze the selected package versions after review. Record source path, ZIP name and SHA-256, expected lesson/unit names, source TDF identities, stimulus/media references, answer key, and expected transitions in the suite's fixture record. This is a test-suite record, not a new config-storage requirement.

| Package | Candidate / fixture specification | Required coverage |
| --- | --- | --- |
| 1. Full SPARC | Candidate: `SPARC Confidence Interval\SPARC_Confidence_Interval_student_TDF.json` and its matching stimuli. Confirm its instructional mode/support settings satisfy full setup. | Instruction, configured support/media, learner question, wrong-answer feedback, right-answer feedback, model/progress update, persisted resume. |
| 2. SPARC AutoTutor | Candidate: `AutoTutor Confidence Interval\AutoTutor_Confidence_Interval_TDF.json` and matching stimuli. This uses `sparcsession`; distinguish it by its actual controller/policy, not a presumed separate unit type. | Opening tutor turn, misconception/incomplete response, tutor feedback/scaffolding, correct expectation-covering response, scoring/progress and persisted dialogue. |
| 3. Practice, assessment, retention | New small mixed lesson using supported `learningsession`, `assessmentsession`, and the real persisted waiting-period mechanism. Use a few unambiguous synthetic items and a real adaptive model. Sequence: bounded practice → assessment → retention boundary → post-interval assessment. | Wrong and right in learning, wrong and right in each assessed context, normal unit advancement, blocked early continuation, elapsed-time release and resumed answers. |
| 4. Short video | New or adapted small lesson with bundled licensed/local video and ordinary question checkpoints near **5 and 10 seconds**. Retain enough playback after checkpoint 2 to test resume/completion. | Real playback, checkpoint pause, wrong and right responses, feedback, continuation, video and answer history. |

The existing `Video Worksheet Study Draft` has checkpoints at 0/5/10/15 seconds, but uses worksheets and a study-specific sequence. It is a candidate media/reference source, not evidence that the ordinary video-question path is covered. Do not silently substitute worksheet coverage for standard video questions.

Give each answer-bearing context at least two genuine answer opportunities; use more if the scheduler or dialogue requires them. Keep feedback visible long enough to inspect. Maintain an answer key with clearly false answers and clearly correct answers. For generated SPARC questions, judge against the actual displayed question and approved source content; record the application's actual evaluation, including partial-credit outcomes. An intended wrong/right answer does not establish that the app scored it that way.

The waiting period itself has no answer box. Test wrong/right answers in the post-interval assessment, plus the wait's enforcement, persistence and release. A display timer is not an acceptable substitute for persisted retention lockout.

## Reusable execution prompt

Run the complete MoFaCTS functional suite defined in this file against the configured target, using the approved four canonical package versions and dedicated synthetic accounts/course. Read the applicable `AGENTS.md` and inspect current contracts where necessary. Treat this as live browser functional verification of the listed workflows. It does not establish complete coverage of every MoFaCTS feature, release qualification, or the security audit.

### Scope and standing permission when this prompt is invoked

Once the setup table is completed and approved, invoking this prompt authorizes normal login/logout with the named accounts, the configured bounded provider usage, fixture uploads/import-as-copy, synthetic-course assignment changes for those copies, learner submissions, navigation/reloads, report viewing, private downloads, and deletion of only the disposable content created by this run. Carry out these steps without asking permission again for each action.

It does not authorize account creation/password resets/role changes, deletion of learner accounts or histories, changes to shared courses or canonical packages, app repairs, commits, pushes, deployments, release builds, or `npm run test:ci`. One-time account/course/fixture preparation needs its own concrete approved setup. If any required configuration is still TBD, request that missing information and continue only independent work.

For localhost, use only `deploy/hotfix-local.ps1` and the canonical `http://localhost:3200` watcher when startup is necessary. Do not change environments to get a pass. Do not use ad hoc fallbacks, direct database seeding, mocked providers, forced correctness, manipulated clocks, hidden state changes, or API submissions in place of the required learner UI actions.

### 1. Establish the run and authenticate

1. Create a unique run ID. Record target URL, observed app version/source or deployed image identity when available, browser, UTC start time, fixture hashes and effective nonsecret provider settings. Distinguish locally inspected source from the deployed version; mark an unknown version as unknown.
2. Confirm no concurrent run is using the same student/course. Resolve leftover disposable content by exact ownership and prior run record; never delete by a broad name prefix.
3. Start from a signed-out browser state and perform normal student login. Verify the actual account identity and ordinary student role. Use a separate browser session for the content owner/teacher, or explicitly sign out and sign in when switching roles. Verify identity after each switch.
4. Confirm the test course/enrollment and reporting access. Record baseline practice-dashboard metrics and report filters/dates before practice. Scope every download to synthetic data; do not export a real class to obtain this evidence.

### 2. Upload and establish disposable lesson identities

1. As the owner, use **Content Upload** (`/contentUpload`) to upload the approved ZIPs. Use the supported **Import as copy** workflow for canonical identities that must remain unchanged. Never overwrite a shared/canonical lesson to obtain a fresh attempt.
2. Observe upload validation and success/error feedback. Record exact resulting package/TDF identities, display names and owner in the private run record. A ZIP filename or visible list row alone does not prove successful import or a working lesson.
3. Confirm copied stimulus/media references and assets resolve. Add only the new copies to the dedicated test course through normal controls. Verify each is available to the ordinary student.
4. Verify the new copies have the expected fresh state. If the UI cannot create repeatable isolated copies or assign them as specified, report the setup gap; do not reset existing history or patch database identity.

### 3. Run every answer-bearing context

For each context below, record lesson/unit identity, prompt or target, answer, intended outcome, observed outcome, visible feedback, approximate submission time, and progression. Keep raw evidence private and synthetic. Capture a concise before/after observation for each action.

| Context | Minimum actions and acceptance |
| --- | --- |
| Full SPARC | Launch from the student's ordinary lesson/course interface. Observe explanation and all agreed configured support/media. Submit one clearly wrong response and one clearly correct response on actual questions. Observe feedback after both and the next instructional/question state. Check controls remain usable and no accepted content is lost or duplicated on resume. |
| SPARC AutoTutor | Observe the opening turn. Submit a known misconception or substantively incomplete response and inspect the resulting evaluation/scaffold. Then submit a correct response addressing the active expectations. Verify actual score/target progress and tutor response. Partial credit is not automatically a correct-answer pass; report a mismatch and make only bounded additional attempts without hiding the initial result. |
| Optimized learning | Use actual adaptive selection, answer one item incorrectly and one correctly, and observe feedback after each. Verify a subsequent item is selected and model/progress changes are coherent. Do not require a predetermined next item when the model legitimately chooses among several. Complete the short bounded unit so the next unit is reached normally. |
| Assessment | Follow the approved feedback choice. In feedback-enabled scheduled trials, submit wrong/right and observe both feedback states. In genuine test trials, submit wrong/right and confirm answer feedback is suppressed as intended; verify scoring in the download/report. Record these as distinct coverage, never claim invisible feedback was observed. |
| Video | Play the actual video at normal speed. Confirm checkpoints occur near their authored early times and pause/gate playback. Answer one incorrectly and one correctly; inspect feedback and configured rewind/continue behavior. Resume playback and finish the short unit. Video play/pause events do not count as answer trials. |
| Retention boundary and post-interval assessment | Reach the actual wait through normal progression. Record wait start and expected unlock time. Try to continue before expiry and confirm refusal. Reload/reopen during the wait and verify the original deadline persists rather than restarting or disappearing. Wait real elapsed time, observe unlock, continue and submit wrong/right answers with the agreed feedback behavior. Verify answers and progress remain associated with the correct lesson/unit after return. |

For every lesson, after at least one saved response, leave and reopen it through the normal interface, including a reload. Confirm saved progress and appropriate next state, with no missing or duplicated response. Perform at least one student logout/login during the suite and verify resume. Do not use refresh to conceal a failed live update: capture that failure before separately testing persistence.

Observe keyboard operation, visible focus, labels, clipped/overlapping content, loading/error states and media failures on the exercised path. Record defects encountered without expanding this into an unrelated accessibility or localization audit.

### 4. Reconcile practice and student progress reports

1. After each context, inspect any in-session progress display and then return to **Practice**. Record displayed attempt totals, accuracy, practiced items, time, session/day counts, last-used lesson, current unit, completion/mastery or analogous metrics actually offered for that context.
2. As the teacher, open **Instructor Reporting**, select the dedicated course and exact copied lesson, and inspect the test student's row. Record deadlines, date filters and metric definitions. Also inspect any separate student-facing progress report exposed by the current app; identify pages by their visible labels.
3. Compare the baseline-to-final changes with the observed answers and downloaded records. Calculate expected values independently using the documented metric rules. For example, two ordinary counted attempts with one correct imply +2 attempts and +1 correct, but not necessarily 50% cumulative accuracy when earlier attempts exist. Do not treat SPARC partial credit, mastery, video controls, elapsed lockout time or days-with-sessions as interchangeable with binary trial accuracy or practice time.
4. Verify the correct lesson/student/course is shown, saved progress survives reload and login, incomplete lessons are not marked completed, and completion advances only after its real criterion. Check combined-package totals and unit-level detail wherever available.
5. Document rounding and expected update timing before judging numerical agreement. Missing reporting coverage for a required context is a gap, not a pass. A legitimately inapplicable metric needs its contract and reason recorded; do not silently waive the user's progress requirement.

### 5. Download and reconcile actual history files

1. Before deleting any disposable lesson, use the real **Data** / **Detailed Data** interface (`/dataDownload`). Download the student's own history and the content owner's per-lesson history for each copied lesson. Ownership, not merely admin/teacher status, governs owned-lesson export access.
2. Save the completed downloads privately. Verify actual files open, are nonempty, have the expected headers/encoding and contain this run's records. The current ordinary format is UTF-16 little-endian TSV with repeated `Condition Name`/`Condition Type` headers; parse by column position or disambiguated header index so columns are not silently overwritten.
3. Match every observed submission to its exported representation using the synthetic student, exact lesson mapping, unit/name/type, session/attempt context, timestamp, prompt/target and response. Do not assume every event shares one session-ID format, or that every SPARC turn maps to one ordinary binary trial row.
4. Check fields applicable to the row type: `Level (Unit)`, `Level (Unitname)`, `Level (Unittype)`, `Input`, `Outcome`, `Feedback Text`, `Feedback Classification`, `Time`, `Problem Start Time`, `Event Type`, and available dialogue/score/KC fields. Standard answer outcomes should match the observed `CORRECT`/`INCORRECT`; dialogue evidence must preserve the evaluation the current export contract promises. Intentionally suppressed assessment feedback and non-answer video rows must not be falsely required to contain feedback or binary outcomes.
5. Require both wrong and right evidence for every answer-bearing context, including the post-interval assessment. Reconcile additional attempts too. Detect missing answers, duplicate answer saves, wrong lesson/unit attribution, incorrect outcomes, missing promised feedback, or impossible ordering/timing. Separate legitimate instruction/video/dialogue events from duplicated answers.
6. Confirm the student and owner exports agree for the overlapping run records. Use the actual downloaded files as acceptance evidence; server logs or database reads cannot replace the download-interface test. If needed data is absent from the supported export, record the exact limitation as a failure/gap rather than manufacturing it.

### 6. Delete uploaded test content and verify cleanup

1. Finish and retain progress/export observations first. Record any failure evidence before cleanup.
2. Remove only this run's disposable assignments as required by the supported UI, then delete only this run's copied packages through Content Upload. Confirm exact identity and ownership before each deletion. Do not delete canonical packages, source files, the shared test account/course, or prior learner history.
3. Observe delete confirmation/result and verify the copied lessons are no longer listed or launchable, including after reload. Verify the original canonical lessons remain intact. If deletion is blocked or incomplete, record the exact remaining resource and recovery action; do not force cleanup through the database.
4. Check history/progress behavior after deletion against the current deletion contract. If the requested operation would erase learner records or unrelated assets outside the approved scope, stop that deletion and report the conflict. Retain the verified downloads under the private evidence policy.
5. Sign out the test sessions and report all remaining run-owned resources. Cleanup is part of the result, including on a failed run.

### 7. Report honestly

Produce a compact report with target/version, run ID, canonical fixture versions/hashes, effective nonsecret AI settings, duration, and a coverage table. Include rows for login, each answer-bearing context, retention enforcement/resume, practice progress, Instructor Reporting, personal download, each owned-lesson download, upload, deletion, and cleanup.

For each row state **PASS**, **FAIL**, **BLOCKED**, or **NOT RUN**, with expected versus observed behavior and a private evidence reference. Distinguish a known contract-based **N/A** metric from an untested required feature. Include per-context wrong/right observations, progress reconciliation and matched export counts. Do not mark the suite passed if any required row is failed, blocked or not run.

List reproducible defects by impact, remaining setup decisions, unexpected provider usage and leftover resources. Preserve first-failure evidence and identify any retest explicitly. Continue independent coverage after an isolated failure when safe, but do not silently repair the app or change fixtures mid-run. If later authorized to fix defects, report the changed candidate and rerun affected coverage under the required verification rules.

## Source anchors checked while drafting

- [Project agent guide](../AGENTS.md) and [maintained context](../CHATGPT_CONTEXT.md).
- [Delivery field registry](../mofacts/common/fieldRegistry.ts): `lockoutminutes` is currently integer minutes; [instruction/wait runtime](../mofacts/client/views/experiment/instructions.ts) persists and resumes the wait.
- [Trial-type definitions](../mofacts/client/views/experiment/svelte/machine/constants.ts): drill trials show feedback; test and button-test trials do not.
- [Practice dashboard](../mofacts/client/views/home/learningDashboard.html), [Instructor Reporting](../mofacts/client/views/experimentReporting/instructorReporting.html), and [download UI](../mofacts/client/views/experimentReporting/dataDownload.html).
- Canonical wiki: `C:\dev\MoFaCTS.wiki\Data-Output.md` and `Class-Setup-and-Assignment-Workflow.md` for export semantics, ownership and reporting scope.

These source observations establish draft constraints, not successful runtime tests. No canonical test packages have been created or qualified by writing this file.
