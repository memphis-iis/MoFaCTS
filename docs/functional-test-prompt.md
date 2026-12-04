# Repeatable functional test prompt

This stored scenario is for an **explicitly requested regular-staging run**.
Regular staging is the user's preview server; a production request does not
invoke this scenario or authorize updating/testing that server. Agent release
qualification belongs on staging2, using its own authorized fixture identities
and settings. Do not transfer this scenario's credentials or account permissions
to staging2. The historical results and account bindings below remain specific
to regular staging.

Status: setup and repairs are deployed on regular staging. The ordinary test student is email-verified, uses its saved credential, and has a verified 20-upload daily allowance. Four canonical ZIPs are ready. Full retest `20261129T224626Z-functional` completed 19 answers and reconciled exports and student reports; its `fix-evidence-map.md` records the original repairs. Targeted run `20261130T001503Z-next-kc` closed R1 after verifying student-initiated target advancement and resume. Source `fd690896` passed the approved replacement Meteor CI run, all four repository Security checks, and unchanged-image promotion through staging2 to regular staging. Targeted run `20261130T013645Z-math` closed R2: inline/display formulas rendered correctly and survived reload. It saved 15 screenshots and two matching 40-record downloads, reconciled two attempts with both progress pages, deleted the disposable lesson, and signed out. R3 remains open for review: one wrong choice was correctly scored INCORRECT, but its explanatory feedback began "Correct." No repair was made during that browser run. The earlier full suite did not establish embedded SPARC video or confirmed background-time exclusion; the original detached Chrome tab cleanup also remains unverified. Verify and record the deployed candidate at the beginning of every run.

## Decisions to settle once

| Setting | Draft requirement / unresolved choice |
| --- | --- |
| Target | **Regular staging**, `https://staging.optimallearning.org`. Never infer production authorization. |
| Student and content owner | Dedicated ordinary student created and email-verified. Its exact identity is in `private\student-account.json` under the evidence root. Display name: **Functional Test Student**. Reuse it for uploading, ownership, practice, downloads and deletion. No teacher/admin account or course testing. |
| Credentials | Windows DPAPI-encrypted `private\student.credential.xml` under the evidence root, restricted to the operator Windows account. Normal password login verified by the setup probe. Browser login must use dedicated Chrome-tab controls, never native browser-window control. Do not expose passwords in source control, chat, reports, screenshots, or command arguments. |
| Upload allowance | Deployed and verified: **20 packages per UTC day for this student only** through private setting `uploads.dailyLessonPackageLimits`. The account binding is retained in `private\quota-settings.fragment.json`. Normal saved-credential login and the own-quota method reported 20/day, 0 used and 20 remaining after deployment. Verify the upload-page display at the start of each browser run. The ordinary role and 10 MiB file limit remain unchanged. Do not use concurrent uploads or quota counter resets to bypass the active limit. |
| SPARC full setup | Confirmed: exercise all configured instructional support and media, including images and videos, along with questions and feedback. |
| AI/provider settings | Confirmed: use the model and provider settings already configured in each canonical TDF and on regular staging, including the effective reasoning setting where applicable. Inspect and record effective nonsecret settings during setup and each run. Use the existing authorized provider credential path without exposing credentials. Do not substitute models/providers or change settings to obtain a pass. If the dedicated student cannot use the configured provider path, report the setup blocker. |
| Retention interval | **60 seconds**, accepted using the existing whole-minute setting (`lockoutminutes: 1`). |
| Assessment feedback | Confirmed: include wrong/right feedback-enabled scheduled trials and wrong/right genuine test trials that intentionally suppress feedback. Verify no-feedback scores in the downloaded history. |
| Repeatability | Confirmed: reuse the student; upload fresh disposable copies of all four packages each run through supported UI, record generated identities, verify student progress and downloaded history, then delete those copies. Preserve canonical source packages and previous history. |
| Evidence | Save screenshots of tests in progress, copies of actual downloaded history files, and a repair list in a separate folder for each run. Default local root: `C:\Users\ppavl\Documents\MoFaCTS-functional-tests\regular-staging`. Preserve evidence across runs and content cleanup; no automatic deletion. Public handoff contains only sanitized summaries. |
| Bug handling | Confirmed: record bugs and continue remaining independent tests wherever possible. Save proposed repairs for review afterward; do not implement repairs during the test run. |
| Progress pages | Confirmed: check **Practice** and **My Learning** as the test student, along with any in-session progress display. “Student progress reports” means My Learning; teacher reporting is outside scope. |

Use a supported credential-store integration to perform normal sign-in. This is the proposed way to avoid repeated permission requests; do not bypass authentication, inject a login token, disable verification/MFA, or grant the student extra privileges. If the current tools cannot securely consume the selected credential store, resolve that integration during setup before claiming unattended operation. Existing audit-account credentials or permissions are not automatically authorized for this suite.

## Evidence folder for each run

Create a unique timestamped run folder under the evidence root during execution. Keep these artifacts outside source control. Use this structure:

```text
regular-staging/
  <UTC-date-time>-<run-id>/
    report.md
    repair-list.md
    evidence-index.md
    screenshots/
      01-full-sparc/
      02-sparc-autotutor/
      03-practice-assessment-retention/
      04-video/
      account-upload-cleanup/
    downloads/
      personal-history/
      01-full-sparc/
      02-sparc-autotutor/
      03-practice-assessment-retention/
      04-video/
```

For **each TDF and each tested answer-bearing unit/context**, save a screenshot of a visible trial/question, the wrong-answer feedback, and the right-answer feedback. Capture the entered answer before submission where useful. For no-feedback assessment trials, capture the question/entered answer and subsequent state; use the history file for scoring evidence rather than inventing a feedback screenshot. Save separate images of configured SPARC support/media, AutoTutor scaffold/progress, video checkpoints, the active retention wait and its release, and student progress before/after practice. Also retain upload success, deletion result and any failure state. Capture feedback while visible; do not replay an answer merely to recreate missing evidence without recording that additional attempt.

Use ordered descriptive filenames, such as `010-assessment-no-feedback-wrong-answer.png` or `020-learning-correct-feedback.png`. In `evidence-index.md`, map each artifact to its run, package/TDF identity, unit/context, observation time, action, expected/observed result, and matching downloaded record where applicable. Link these files from `report.md` so a reviewer can follow each test from screen observation to exported history.

Save `repair-list.md` beside the report, screenshots and downloads. Give each bug a stable run-local ID, impact, affected TDF/unit, reproduction steps, expected versus observed behavior, and relative links to its screenshots and relevant downloaded-file evidence. Distinguish confirmed observations from suspected causes and proposed repairs; record any tests blocked by the bug. Keep the original failure evidence even if a later attempt succeeds. If no bugs are observed, state that explicitly and retain any coverage gaps. This list is for review after testing and does not authorize repairs.

Preserve downloaded files byte-for-byte in their original encoding and record original filenames and SHA-256 hashes in the evidence index. Put any parsed or filtered analysis in separate files; never overwrite the original downloads. Keep screenshot/download evidence after deleting disposable uploaded content. Capture only the synthetic test account's content and data; exclude passwords, provider keys, login tokens and signed download URLs from screenshots and indexes. Missing required screenshots or files must be reported as an evidence gap.

## Four canonical source packages

Reusable sources and all four upload ZIPs are in `C:\dev\mofacts_config`. The exact ZIP names and hashes are recorded in `Functional Test Suite\README.md` and the local setup evidence's `fixture-catalog.json`. Mixed/video sources, answer keys and complete English reviews are in their named fixture folders. These are prepared packages, not live functional passes. Freeze these versions for a run and record each uploaded copy's generated identity. This is a test-suite record, not a new config-storage requirement.

| Package | Candidate / fixture specification | Required coverage |
| --- | --- | --- |
| 1. Full SPARC | Confirmed: **SPARC Confidence Interval (student-selected)**, using `SPARC Confidence Interval\SPARC_Confidence_Interval_student_TDF.json` and its matching stimuli. Verify its instructional mode/support settings satisfy the agreed full setup, including images and videos; report any fixture gap. | Instruction, configured support/media, learner question, wrong-answer feedback, right-answer feedback, model/progress update, persisted resume. |
| 2. SPARC AutoTutor | Confirmed: **AutoTutor Confidence Interval**, using `AutoTutor Confidence Interval\AutoTutor_Confidence_Interval_TDF.json` and matching stimuli. This uses `sparcsession`; distinguish it by its actual controller/policy, not a presumed separate unit type. | Opening tutor turn, misconception/incomplete response, tutor feedback/scaffolding, correct expectation-covering response, scoring/progress and persisted dialogue. |
| 3. Practice, assessment, retention | Prepared: `Functional Test Practice Assessment Retention\payload\Functional_Test_Mixed_TDF.json`. Three arithmetic facts; adaptive learning capped at four trials using the selected SPARC lesson's unchanged model formula; two feedback trials; two no-feedback trials; real 60-second lockout; two post-interval feedback trials. | Wrong and right in learning, wrong and right in each assessed context, normal unit advancement, blocked early continuation, elapsed-time release and resumed answers. |
| 4. Short video | Prepared: `Functional Test Early Video\payload\Functional_Test_Video_TDF.json`, with the existing original project-generated 20-second MP4 and ordinary question checkpoints at **5 and 10 seconds**. | Real playback, checkpoint pause, wrong and right responses, feedback, continuation, video and answer history. |

Use `SPARC_Confidence_Interval_student.zip`, `Functional_Test_AutoTutor_Confidence_Interval_v1.zip`, `Functional_Test_Practice_Assessment_Retention_v1.zip`, and `Functional_Test_Early_Video_v1.zip`. The AutoTutor suite ZIP was created from exact current source bytes because an older archive differs; the old archive is preserved. The new video fixture reuses the existing original test clip from `Video Worksheet Study Draft` with an ordinary question sequence; it does not include the worksheet study's TDF or conditions.

Give each answer-bearing context at least two genuine answer opportunities; use more if the scheduler or dialogue requires them. Keep feedback visible long enough to inspect. Maintain an answer key with clearly false answers and clearly correct answers. For generated SPARC questions, judge against the actual displayed question and approved source content; record the application's actual evaluation, including partial-credit outcomes. An intended wrong/right answer does not establish that the app scored it that way.

The waiting period itself has no answer box. Test wrong/right answers in the post-interval assessment, plus the wait's enforcement, persistence and release. A display timer is not an acceptable substitute for persisted retention lockout.

## Reusable execution prompt

Run the complete MoFaCTS functional suite defined in this file against regular staging, using the approved four canonical package versions and the dedicated ordinary student account. All workflows use that student's permissions, including ownership of uploaded content. Teacher functions, Instructor Reporting and course setup are outside scope. Read the applicable `AGENTS.md` and inspect current contracts where necessary. Treat this as live browser functional verification of the listed workflows. It does not establish complete coverage of every MoFaCTS feature, release qualification, or the security audit.

### Scope and standing permission when this prompt is invoked

Once the setup table is completed and approved, invoking this prompt authorizes normal login/logout with the dedicated student, the configured bounded provider usage, fixture uploads/import-as-copy, learner submissions, navigation/reloads, student progress viewing, private downloads, and deletion of only the disposable content created by this run. Carry out these steps without asking permission again for each action; do not require the user to log in on the agent's behalf during routine runs.

The user has selected creation of one reusable ordinary test student during one-time setup. A routine run does not create replacement accounts, reset passwords, change roles or quotas, delete learner accounts or histories, change canonical packages, repair the app, commit, push, deploy, build releases, or run `npm run test:ci`. Complete account/credential/fixture preparation and any supported quota change before the recurring suite. If any required configuration is still TBD, request that missing information and continue only independent work.

For localhost, use only `deploy/hotfix-local.ps1` and the canonical `http://localhost:3200` watcher when startup is necessary. Do not change environments to get a pass. Do not use ad hoc fallbacks, direct database seeding, mocked providers, forced correctness, manipulated clocks, hidden state changes, or API submissions in place of the required learner UI actions.

### 1. Establish the run and authenticate

1. Create a unique run ID. Record target URL, observed app version/source or deployed image identity when available, browser, UTC start time, fixture hashes and effective nonsecret provider settings. Distinguish locally inspected source from the deployed version; mark an unknown version as unknown.
2. Confirm no concurrent run is using the same student. Resolve leftover disposable content by exact ownership and prior run record; never delete by a broad name prefix.
3. Start from a signed-out browser state and perform normal student login using the established secure credentials. Verify the actual account identity and ordinary student role. Stay in that account for the entire suite.
4. Record baseline practice-dashboard and student progress metrics and filters/dates before practice. Check the remaining upload allowance can accommodate the four packages. Scope every download to this synthetic student's data and owned fixtures.

### 2. Upload and establish disposable lesson identities

1. As the ordinary student, use **Content Upload** (`/contentUpload`) to upload the approved ZIPs. Use the supported **Import as copy** workflow for canonical identities that must remain unchanged. Never overwrite a shared/canonical lesson to obtain a fresh attempt.
2. Observe upload validation and success/error feedback. Record exact resulting package/TDF identities, display names and owner in the private run record. A ZIP filename or visible list row alone does not prove successful import or a working lesson.
3. Confirm copied stimulus/media references and assets resolve. Verify each copy is owned by and available to the student through the ordinary practice interface.
4. Verify the new copies have the expected fresh state. If the UI cannot create repeatable isolated copies as specified, report the setup gap; do not reset existing history or patch database identity.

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

For student-selected SPARC, explicitly test Next KC after meeting a goal while other goals remain unfinished. Record the prior target and its credited completion, reload the pending menu, select Next KC and a move/format, then record the resulting target. Require one student-initiated advance using the agent condition's target sequence, skipping completed goals. Offering the menu must not change the active target or cause the subsequent Next KC choice to take a second step. Same KC must refer to the last selected target. Do not count a repeated completed goal as passing Next KC; record the failure even if the answer credits other targets.

For SPARC instructional text, inspect both inline and display mathematical notation. Require readable rendered formulas rather than exposed LaTeX commands, then reload saved content and verify the same formulas remain rendered. Compare answer markings, explanatory feedback and downloaded outcomes: an incorrect choice must not receive feedback that calls the submitted answer correct, even when its recorded score is correct.

Observe keyboard operation, visible focus, labels, clipped/overlapping content, loading/error states and media failures on the exercised path. Record defects encountered without expanding this into an unrelated accessibility or localization audit.

### 4. Reconcile Practice and My Learning progress

1. After each context, inspect any in-session progress display and then return to **Practice**. Record displayed attempt totals, accuracy, practiced items, time, session/day counts, last-used lesson, current unit, completion/mastery or analogous metrics actually offered for that context.
2. As the same student, open **My Learning** and inspect progress for the exact copied lesson. Record its visible metrics, filters and metric definitions. Compare these with the Practice page and the observed/downloaded activity using each metric's actual meaning. My Learning is the requested student progress report; do not substitute teacher-only Instructor Reporting or another page.
3. Compare the baseline-to-final changes with the observed answers and downloaded records. Calculate expected values independently using the documented metric rules. For example, two ordinary counted attempts with one correct imply +2 attempts and +1 correct, but not necessarily 50% cumulative accuracy when earlier attempts exist. Do not treat SPARC partial credit, mastery, video controls, elapsed lockout time or days-with-sessions as interchangeable with binary trial accuracy or practice time.
4. Verify the correct lesson/student is shown, saved progress survives reload and login, incomplete lessons are not marked completed, and completion advances only after its real criterion. Check combined-package totals and unit-level detail wherever available.
5. Document rounding and expected update timing before judging numerical agreement. Missing reporting coverage for a required context is a gap, not a pass. A legitimately inapplicable metric needs its contract and reason recorded; do not silently waive the user's progress requirement.

For the approved SPARC reporting contract, count one attempt per accepted learner submission, including a submission whose provider call fails. Retries/resume must not duplicate it. Count distinct authored KC targets with evidence from the current learner answer; displayed support, old cumulative citations and rescoring untouched targets do not add practiced items. Reconcile active learning intervals while the lesson is visible, focused and readable; exclude background/unfocused time, retention waits and unreadable provider-only waits. Exercise leaving/reopening and a brief background interval through ordinary browser actions, retaining timestamp evidence. Missing historic time/item measurements must remain distinct from an observed zero. Covered targets and active misconceptions are integer threshold counts; continuous coverage/strength and per-target score changes are separate from binary accuracy.

Record initial loading and the time at which fresh metrics appear. Brief initial refresh lag alone is not a defect; investigate prolonged or persistent stale results. Preserve evidence before a reload used to check persistence.

### 5. Download and reconcile actual history files

1. Before deleting any disposable lesson, use the real **Data** / **Detailed Data** interface (`/dataDownload`) as the student. Download personal history and per-lesson history for each copied lesson owned by this same student. This tests ordinary account ownership and export access without switching roles.
2. Save the completed downloads privately. Verify actual files open, are nonempty, have the expected headers/encoding and contain this run's records. The current ordinary format is UTF-16 little-endian TSV with repeated `Condition Name`/`Condition Type` headers; parse by column position or disambiguated header index so columns are not silently overwritten.
3. Match every observed submission to its exported representation using the synthetic student, exact lesson mapping, unit/name/type, session/attempt context, timestamp, prompt/target and response. Do not assume every event shares one session-ID format, or that every SPARC turn maps to one ordinary binary trial row.
4. Check fields applicable to the row type: `Level (Unit)`, `Level (Unitname)`, `Level (Unittype)`, `Input`, `Outcome`, `Feedback Text`, `Feedback Classification`, `Time`, `Problem Start Time`, `Event Type`, and available dialogue/score/KC fields. Standard answer outcomes should match the observed `CORRECT`/`INCORRECT`; dialogue evidence must preserve the evaluation the current export contract promises. Intentionally suppressed assessment feedback and non-answer video rows must not be falsely required to contain feedback or binary outcomes.
5. Require both wrong and right evidence for every answer-bearing context, including the post-interval assessment. Reconcile additional attempts too. Detect missing answers, duplicate answer saves, wrong lesson/unit attribution, incorrect outcomes, missing promised feedback, or impossible ordering/timing. Separate legitimate instruction/video/dialogue events from duplicated answers.
6. Confirm personal and owned-lesson exports from the same student account agree for the overlapping run records. Use the actual downloaded files as acceptance evidence; server logs or database reads cannot replace the download-interface test. If needed data is absent from the supported export, record the exact limitation as a failure/gap rather than manufacturing it.

For new SPARC records, reconcile `CF (SPARC Attempt)`, `CF (SPARC Active Learning Ms)` and `CF (SPARC Assessment)` with the approved metrics above. Assessment JSON must retain response/event identity, practiced target IDs, and per-target before/after scores and changes. Include one relevant answer longer than 255 characters and check that `CF (SPARC Answer)` retains it (up to the documented 65,000-character custom-field limit), while the standard `Input` remains capped at 255. Do not classify that standard-column cap as data loss when the complete answer is present in the custom field.

### 6. Delete uploaded test content and verify cleanup

1. Finish and retain progress/export observations first. Record any failure evidence before cleanup.
2. As the ordinary student, delete only this run's copied packages through Content Upload. Confirm exact identity and ownership before each deletion. Do not delete canonical packages, source files, the reusable student account, or prior learner history.
3. Observe delete confirmation/result and verify the copied lessons are no longer listed or launchable, including after reload. Verify the original canonical lessons remain intact. If deletion is blocked or incomplete, record the exact remaining resource and recovery action; do not force cleanup through the database.
4. Check history/progress behavior after deletion against the current deletion contract. Ordinary lesson downloads becoming unavailable after lesson deletion is intentional; retain and reconcile downloads before deletion, and do not report this access change as a bug. If the requested operation would erase learner records or unrelated assets outside the approved scope, stop that deletion and report the conflict. Retain the verified downloads under the private evidence policy.
5. Sign out the test sessions and report all remaining run-owned resources. Cleanup is part of the result, including on a failed run.

### 7. Report honestly

Produce a compact report with target/version, run ID, canonical fixture versions/hashes, effective nonsecret AI settings, duration, and a coverage table. Include rows for login, each answer-bearing context, retention enforcement/resume, Practice progress, My Learning progress, personal download, each owned-lesson download, upload, deletion, and cleanup. Retain separate screenshot evidence for Practice and My Learning.

For each row state **PASS**, **FAIL**, **BLOCKED**, or **NOT RUN**, with expected versus observed behavior and a private evidence reference. Distinguish a known contract-based **N/A** metric from an untested required feature. Include per-context wrong/right observations, progress reconciliation and matched export counts. Do not mark the suite passed if any required row is failed, blocked or not run.

List reproducible defects by impact in `repair-list.md` and link it from the run report. Include remaining setup decisions, unexpected provider usage and leftover resources in the report. Preserve first-failure evidence and identify any retest explicitly. Continue independent coverage after an isolated failure wherever possible; mark dependent tests blocked with the associated bug ID. Do not repair the app or change fixtures mid-run. Leave proposed repairs for user review after the run. If later authorized to fix defects, report the changed candidate and rerun affected coverage under the required verification rules.

## Source anchors checked while drafting

- [Project agent guide](../AGENTS.md) and [maintained context](../CHATGPT_CONTEXT.md).
- [Delivery field registry](../mofacts/common/fieldRegistry.ts): `lockoutminutes` is currently integer minutes; [instruction/wait runtime](../mofacts/client/views/experiment/instructions.ts) persists and resumes the wait.
- [Trial-type definitions](../mofacts/client/views/experiment/svelte/machine/constants.ts): drill trials show feedback; test and button-test trials do not.
- [Practice dashboard](../mofacts/client/views/home/learningDashboard.html) and [download UI](../mofacts/client/views/experimentReporting/dataDownload.html).
- [Upload policy](../mofacts/common/fileUploadPolicy.ts), [upload enforcement](../mofacts/common/Collections.ts), and [upload documentation](uploads.md): ordinary-account package allowance and file-size limit. These are current-source observations; verify the deployed staging version during setup.
- Canonical wiki: `C:\dev\MoFaCTS.wiki\Data-Output.md` for export semantics and ownership.

Setup evidence is in `C:\Users\ppavl\Documents\MoFaCTS-functional-tests\regular-staging\setup-2026-11-29`; setup deployment verification is in sibling `release-f2bac26d-2026-11-29`. The first browser run, downloads, screenshots and repair status are in sibling `20261129T183208Z-functional`. That run exercised standalone video; full-SPARC support selected images, so embedded SPARC video remains a coverage gap. Report any repeated gap without changing fixtures mid-run or claiming full coverage. The account setup probe is a protocol check, not browser evidence. Routine staging uses technical qualification on staging2 and learner functional testing on regular staging; no full 70-control audit was run for the setup release under the approved staging policy.
