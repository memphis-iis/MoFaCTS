# Shared probability functions for SPARC and flashcards

Lesson authors can set a SPARC unit's probability function in the TDF. When the setting is absent, Learning Preview uses its current SPARC fixed-gain model. Researchers can vary the tutor and student equations independently and run a batch through an entire supported TDF. Each student carries the same ordered practice history across activities.

## In scope

- Reuse the [shared model infrastructure](../learning-components/models/README.md) and the flashcard approach to configuring equations. Keep lesson presentation and move selection in their units.
- Let the equation count prior successes and failures by trial type for each knowledge component. Derive counts from ordered practice history when needed.
- Pass the current or proposed trial's format assistance and instructional assistance separately. Keep prior assistance available to model its effect on learning.
- Preserve saved history and resume behavior. Keep the tutor's estimate separate from the simulated student's knowledge.
- Simulate the entire TDF in the browser, including flashcard and SPARC practice. Include controls, mock students, individual and batch runs, saved practice history and resume.

## Equations in the TDF

**Tutor.** Use the unit's `calculateProbability` when supplied. Otherwise use the current SPARC model for Learning Preview.

**Simulated student.** Allow an optional second equation in the TDF. If omitted, the student inherits the tutor's resolved equation. The student's prediction determines the sampled answer. Only the tutor's estimate drives mastery decisions. The proposed field name is `simulateProbability`.

**Model parameters belong in the equations.** Follow the [existing flashcard equation](../learning-components/models/adaptive-logistic/probabilityFunctions.ts). In `0.51 * p.stimSuccessCount`, the equation contains the coefficient and history supplies the success count. The tutor and student equations each contain their own coefficients, including any proficiency offset, learning multiplier or assistance discount. The simulator supplies observations and trial conditions. It neither passes separate model coefficients nor adjusts the equationâ€™s result.

## Confidence Interval migration

**Replace the flashcard equation in both preview TDFs with an explicit SPARC equation.** The agent and student examples should reproduce the stock model. Compare both with an omitted equation on the same histories, including assisted trials, correct and incorrect answers, and resumed sessions.

Both Confidence Interval preview TDFs in `mofacts_config` set `sparcsession.calculateProbability` to the flashcard equation at line 26. The [SPARC unit engine](../learning-components/units/sparcsession/SparcSessionUnitEngine.ts) already reads this field for adaptive practice. [Learning Preview](../learning-components/units/sparcsession/sparcInstructionalCycle.ts) currently calls the fixed-gain model directly. Reusing the field for Preview makes those existing values consequential.

## Proposed model boundaries

- Give each equation approved helpers for counting outcomes in ordered history and numeric inputs for assistance. Keep structured records inside the shared model. Count each accepted assessment once.
- Keep prediction deterministic. The simulator samples an answer from the student prediction. Each unit handles how to submit the answer and resume the run.
- Check existing saved runs for [student model adjustments](../learning-components/units/sparcsession/sparcSimulatedLearning.ts) so replay preserves recorded outcomes and resume never applies an adjustment twice.

## Practice across units

**Share ordered practice history in both directions.** Each equation decides how to weight the same evidence. Verify that a flashcard answer contributes once in SPARC and vice versa, including after resume. Keep different learners, mock students and launch contexts isolated.

The [shared practice key](../learning-components/runtime/sharedModelPracticeIdentity.ts) identifies a learner and KC within a course, or within a TDF for direct launches. The [practice filter](../learning-components/runtime/historyStimulusIdentity.ts) accepts model and schedule records. Map accepted Preview answers to shared practice once and keep lesson replay local. See the [shared cluster plan](./shared-cluster-model-plan.md).

**Credit equivalent response formats equally.** For the same KC and outcome, a short answer earns the same base gain in flashcards and SPARC. Apply the stock instructional assistance discount when applicable. Keep format, practice mode, unit and assistance distinct so custom equations can weight them separately.

The [flashcard selection policy](../learning-components/models/adaptive-logistic/testTypePolicy.ts) distinguishes study, drill and test. Those labels alone cannot establish whether an answer was typed or selected. Verify what each saved record can establish before assigning a format.

**Retain older answers with an unknown format.** Include each answer once in general history and in predictors supported by the record, such as overall successes and recency. Exclude it from all format-specific counts and gains. Test that the same distinction holds after resume.

## Policy access

**All SPARC policies can query the shared model.** Each policy decides when to use its predictions. Replace the fixed-gain calls in agent and student Learning Preview through the [instructional controller](../learning-components/units/sparcsession/sparcInstructionalControl.ts). Preserve the existing scoring and selection behavior of other policies.

### Learning Preview bars

**Keep the existing display and interpretation.** The [current preview bars](../learning-components/units/sparcsession/sparcFixedGainModel.ts) start from the evaluator score and include the proposed moveâ€™s assistance. The tracer separately predicts success from its KC estimate. Verify that the stock model and its explicit TDF equivalent reproduce the existing bars. For custom equations, the proposed approach is to evaluate hypothetical correct and incorrect answers without saving either. Preserve the evaluator baseline and the same assistance when displaying the projected changes.

## Simulation scope

**Run the entire TDF.** Each simulated student follows the authored lesson from start to finish. Keep the same mock learner and ordered KC history across units. Start the next student in a batch only after the current student finishes the lesson.

Verify a flashcard pretest, SPARC practice and flashcard posttest in sequence. Resume on either side of a unit transition without losing or repeating practice. Reuse the [lesson progression rules](../mofacts/client/views/experiment/svelte/services/unitProgression.ts). The [current mock service](../mofacts/server/methods/sparcMockMethods.ts) scopes runs to a SPARC unit and page. Separate lesson ownership from validation of the active unit.

Share equation selection, prediction and sampling of correctness. Keep menu choices and dialogue submissions in the [SPARC simulator](../learning-components/units/sparcsession/sparcStudentSimulator.ts). Exercise the real flashcard selection, scoring and history paths. Verify that resuming a batch preserves the student, equations, trial and results without sampling a saved response again.

**First release.** Support instructions, scheduled assessments, adaptive flashcards and SPARC Learning Preview. Check the [unit types](../mofacts/common/types/svelteServices.ts) on reachable paths before a run. Block the run before it starts if a reachable unit requires video, another SPARC mode, gaze calibration or the skeleton demo. Identify each unsupported unit. Keep mock progression separate from participant counts.

**Progression checks.** Apply the configured reading time and authored time limits to instructions. Continue into the current activity for introductory text and advance after a standalone instruction unit. Preserve the assigned condition, adaptive path, reset rules and randomized assessment order on resume. Restore the saved schedule and derive the next item from accepted answers. Keep a displayed but unanswered item pending. If a response was already sampled, reuse it while reconciling the submission. Count the accepted schedule record once, excluding duplicate companion records.

## Timing

**Set timing in the simulator interface.** Configure time constants and the open-ended practice duration before starting a run or batch. Assign durations to study, responses, instruction and feedback. Sum the components delivered on each trial. Preserve the chosen values on resume.

**Open-ended practice.** Use a configurable simulated duration for each practice unit that requires voluntary completion. Count study time even when no answer is required. Respect authored time and trial limits. Resume with the time already spent in that unit.

The [current SPARC constants](../learning-components/units/sparcsession/sparcMoveParameters.ts) assign 10 seconds each for a question, instruction, visual support and review after a miss.

Proposed defaults retain those values and add 10 seconds for study, zero for correct feedback and 600 seconds for open-ended practice.

### Proposed clock

Use a simulated clock for both models, scheduling and time limits. Keep playback speed and recorded event timestamps separate. With the same random draws and settings, pausing or accelerating playback should leave the trial sequence and stopping point unchanged.

The [flashcard completion rules](../learning-components/models/adaptive-logistic/learningUnitFinished.ts) include trial counts, elapsed practice, display timers and manual completion. [Study trials](../learning-components/models/adaptive-logistic/answerUpdates.ts) do not advance the answered trial count.

## Deferred

Estimate response latency in a later version. The current design uses constants without a latency equation.

## Implementation plan

The six stages below are proposed for review. Establish the baseline first. Stages 1â€“3 deliver shared modeling. Stage 4 supplies the simulation services that stage 5 uses. Prepare the two lesson changes alongside stage 3 so an existing placeholder equation cannot silently change the experiment. Complete the joint checks in stage 6 before distribution.

### Ownership and data flow

| Owner | Responsibility |
| --- | --- |
| [Runtime](../learning-components/runtime/modelPracticeHistoryExchange.ts) | Identify the learner, context and KC. Normalize accepted records for replay and prediction. |
| [Adaptive logistic model](../learning-components/models/adaptive-logistic/probabilityCalculation.ts) | Derive predictors and evaluate the chosen equation. Keep trial selection separate from prediction. |
| [Safe expression engine](../learning-components/safe-expression/safeExpressionEngine.ts) | Validate numeric inputs, permitted helpers and outputs for both equations. |
| [Unit engines](../learning-components/units/) | Interpret authored trials, choose activities, score submissions and report completion. |
| [Browser application](../mofacts/client/views/experiment/) | Coordinate the run, clocks, lesson transitions, setup, observation and resume through explicit dependencies. |
| [Meteor server](../mofacts/server/methods/) | Authorize mock users, validate progress, commit records and serve permitted exports. Keep learner model execution in the browser. |

For example, a scheduled short answer on KC A contributes one observation. SPARC then evaluates a proposed multiple choice question on A using that history and the current assistance. The tutor forecasts success. The simulated student supplies a probability for one random draw. After scoring, the accepted outcome joins the history once. The next flashcard can use both observations. A projection, retry or interrupted display adds no practice.

### 1. Establish the baseline and shared history

- Capture current behavior in tests before moving calculations. Cover both preview policies, all 16 move combinations, correct and incorrect answers, mastery, saved outcomes, assisted bars, simulated time and the existing flashcard default. Include a case where the evaluator and tracer disagree.
- Trace [practice updates](../learning-components/runtime/modelPracticeUpdates.ts), the [SPARC bridge](../learning-components/units/sparcsession/sparcPracticeHistoryBridge.ts) and replay. Match each accepted assessment to its existing durable event identity. When a linked model record exists, use it once. For an assessment represented only by a SPARC transition, derive the observation from that accepted transition and its saved question. Cover both representations in reads across units.
- Reuse the existing learner, course or direct TDF, and normalized clusterKC key. Carry outcome, format, practice mode, move, assistance, time and source when evidenced. Keep study exposures distinct from scored attempts. Preserve authored resets. Leave original histories intact.
- Derive counts on demand. Use the same ordering and identity checks for live updates, reconstruction and authorized mock replay. Keep general learner queries isolated from mock data.

**Pass when** a mixed history yields identical predictors live and after reload. Include duplicate submissions, a pending answer, older unknown formats, a study exposure, identical KC labels in different contexts and two mock students. Verify one assessment credit and one exported question per answered trial.

### 2. Extend the existing equation path

- Trace [TDF fields](../mofacts/common/tdfFieldRegistries.ts), schema generation, upload validation, runtime configuration and the [equation factory](../learning-components/models/adaptive-logistic/tdfProbabilityFunction.ts). Recheck the app and config repositories for equivalent fields before adding the proposed student field. Preserve the existing flashcard default and its scheduling outputs.
- Resolve the tutor equation per unit. Use the stock SPARC equation for omitted Learning Preview settings. For scheduled assessments, use the authored schedule for selection and evaluate the student equation only to generate responses. Where an assessment has no probability setting, propose the flashcard default for response generation. Document this default in the authoring guide.
- Factor the prediction step away from card preparation. Bind approved helpers to the scoped ordered observations. Support counts by outcome, response format and instructional assistance, with optional move or unit distinctions. Supply the two current assistance values separately. Do not expose mutable history or require SPARC to invent a card or response identity.
- Keep coefficients in the authored or stock expression. The stock SPARC calculation starts at the existing KC baseline. For each prior answer, add the format and outcome coefficient divided by one plus the equation's discount times the prior instructional assistance. Add current format and instruction assistance only when predicting the proposed response. Apply the logistic transform once.

| Base logit gain | Correct | Incorrect |
| --- | ---: | ---: |
| Short answer | 2.8 | 1.4 |
| Cloze | 2.1 | 1.05 |
| Multiple choice | 1.4 | 0.7 |
| True or false | 0.7 | 0.35 |

- Use the existing parser and interpreter. Supply every approved helper at each evaluation site. Reject invalid expressions, unavailable required evidence and nonfinite or out-of-range predictions with the unit and field identified. A supplied invalid equation must never trigger the stock model.

**Pass when** the omitted and explicit stock equations match the baseline within a documented floating point tolerance. Include a hand calculation with one correct short answer and one incorrect multiple choice answer at zero discount, adding 3.5 logits before current assistance. Verify separate student and tutor equations, inheritance, malformed input, and unchanged existing flashcard predictions on the same history.

### 3. Connect SPARC policies and Learning Preview

- Expose a read-only prediction operation through the existing controller context. Route mastery, assisted forecasts and both preview policies through it. Preserve the 80% stock mastery criterion, student menu strategies, agent competition and instructional content reuse. Leave other policies' decisions unchanged.
- For each projected outcome, evaluate a temporary copy of the proposed evidence at a consistent evaluation time. Apply the projected change in log odds to the existing assisted evaluator baseline. Use the existing bounded probability conversion for endpoints. Keep correct and incorrect branches distinct if a custom equation predicts a decrease. Check that the actual tracer alone governs advancement.
- Remove duplicated live gain calculations once equivalence is demonstrated. Preserve recorded deltas, timing and mock outcomes for historical replay. Test recovery of an unfinished legacy run with its original settings. If faithful continuation cannot be established, surface that incompatibility before writing new history.

**Pass when** existing bars and decisions match under the stock equation, hypothetical previews produce no records, a custom model changes the expected predictions and a student-only change leaves tutor predictions unchanged for identical evidence.

### 4. Generalize the simulator and its clock

- Move shared prediction and outcome sampling out of SPARC-specific submission code. Keep response construction in each unit. Use one correctness draw per scored trial. A wrong choice can require a separate draw among valid distractors. Study and instruction consume time without a correctness draw.
- Inject time and random sources through existing runtime dependencies. Trace [model preparation](../learning-components/models/adaptive-logistic/learningSessionModelPreparation.ts), answer timestamps, spacing, recency, selection, feedback and completion. Ordinary play retains its existing clock. Bind simulated time to the current student across units and reset only the unit timer on entry.
- Preserve the effective lesson version, equations, timing settings, selection state, pending response and elapsed time for resume. Reject incompatible changes during a batch. Use existing checkpoint and event identities so a retry cannot draw a replacement answer or charge time twice.
- For open-ended practice, finish at the first permitted transition once the configured duration is reached. Include study time. Detect nonprogressing configurations such as a study-only loop with no advancing timer. Report the affected unit and prevent an unattended infinite run.

**Pass when** a controlled run with the same content and random draws produces the same predictions, sequence, modeled time and endpoint at normal speed, accelerated speed and after an interruption. Include a gap between units that changes a recency predictor.

### 5. Run and resume the whole lesson

- Extend the existing administrator diagnostic entry point so a supported TDF can start from its first unit even when it contains no SPARC. Preserve the current Tools drawer work, independent calculator and dictionary settings, and the administrator's learner session. Provide start, pause, resume, exit, batch size, timing settings, current student, unit, elapsed time, outcomes and download access.
- Preflight the selected lesson and reachable activities. Use the [instruction continuation policy](../mofacts/client/views/experiment/instructionContinuePolicy.ts), [assessment engine](../learning-components/units/assessment-session/AssessmentUnitEngine.ts), [learning session engine](../learning-components/units/learning-session/LearningSessionUnitEngine.ts) and SPARC controller. Follow actual prepare, submit, score, advance and completion paths. Exercise typed and choice responses, feedback, study trials, randomized schedules and adaptive branches.
- Generalize mock ownership and batch sequencing in the server methods. Validate the administrator, mock learner, lesson, active unit, allowed event and expected sequence on every write. Keep SPARC page and policy validation for its own turns. Reuse [history commit storage](../mofacts/server/lib/historyCommitStorage.ts) for atomic retries. Record lesson completion before creating the next mock learner.
- Keep mock rows marked and excluded from real dashboards, condition counts, grades and learner progress. Verify authorized DataShop exports across all supported activities. Retain internal events for replay without multiplying exported question rows.

**Pass when** a browser batch completes two independent students through instructions, scheduled pretest, SPARC, adaptive flashcards and scheduled posttest. Also run a flashcard-only lesson. Interrupt before and after a unit transition and after submission but before acknowledgement. Check export totals, pending items, batch ownership, blocked unauthorized access and the absence of real participant side effects.

### 6. Migrate examples, document and verify

- In the sibling mofacts_config repository, update only the agent and student preview TDFs in the SPARC Confidence Interval folder and their corresponding root upload ZIPs. Keep lesson identities, stimuli and other settings intact. Use app-owned tests for equation parity. Follow config repository rules for any separate validators or generators.
- Update [instructional cycle](./sparc-instructional-cycle.md), [Tools](./sparc-tools.md), [history](./history.md) and the corresponding wiki pages, including Learning Algorithms Reference. Document equation authorship, supported predictors, inheritance, mock isolation, timing, supported units, resume and migration. Preserve existing edits in the app and wiki.
- From the mofacts directory run `npm run generate:schemas` for registry changes and inspect the generated diff. Run full `npm run typecheck` and `npm run lint`. Extend and run `node scripts/sparcTools.test.cjs` and `node scripts/sparcStudentSimulatorBrowser.test.cjs`. Cover shared history, expression validation, unit engines and server commits in their owning test suites.
- Follow the [verification matrix](../AGENTS.md) for Meteor integration in a supported environment. Outside a separately authorized release, each `npm run test:ci` invocation needs its own explicit authorization. Check diffs in each affected repository. Report failed and unrun checks separately. Resolve required failures before publication.
- Record numerical comparisons, browser results, resume and export counts, and any discrepancies. Code changes, publication, deployment and live acceptance are separate steps. This planning document authorizes none of them.

**Pass when** both preview examples reproduce the stock predictions, the documented defaults match the tested behavior, and the verification record lists each required check and its outcome. Identify any remaining integration checks before claiming readiness.

## Local implementation and verification

The implementation uses the existing equation interpreter, ordered KC history and the existing unit engines. The administrator can open **Whole lesson simulator** from the content surface. The original single-unit Preview remains in Tools. Scheduled assessments use the flashcard default for simulated responses if neither equation is present. Timing settings are fixed at batch creation. The new simulator runs automatically with pause and resume. It has no playback-speed control.

| Check | Local result |
|---|---|
| Stock equation | Both Confidence Interval preview TDFs and their upload archives received the stock expression. The equation test compares the gain for each outcome and each move to the original move parameters. A typed success plus a multiple-choice miss adds 3.5 logits. An additional success of unknown format leaves that gain unchanged. |
| Preview bars | With evaluator coverage 0.65, the stock and explicit predicted probabilities, bars and gains agree within 1e-12 across all categorized moves. Projections leave the source facts unchanged. |
| Practice and progression | All 9 lesson simulation tests passed, including linked evidence, mixed history, an adaptive assessment insertion, interrupted practice and stock parity. Three correct 10-second flashcards plus a 10-second instruction took 40 modeled seconds. |
| Chromium | Both whole-lesson tests passed. Two students per batch completed a flashcard lesson and a mixed lesson. Each batch recovered a lost acknowledgement, blocked early succession and unauthorized reads, and downloaded the final student. The original Preview browser test and Tools test also passed. |
| DataShop | The production TSV formatter emitted 6 flashcard rows in the first batch. The mixed batch emitted 4 scheduled rows, 6 adaptive flashcard rows and exactly one row per SPARC attempt. The number of SPARC attempts varies with sampled answers. All exported rows carried the mock marker. |
| Other regression checks | SPARC rules 415 passed, assessment history 79, analytics methods 64, downloads and access 25, interface translations 31. The combined engine and adaptive-model run passed 68 tests. Suites overlap. |
| Build checks | Generated schemas, full typecheck, lint and diff checks passed. Lint reported 19 existing email package warnings. |

The browser fixtures use real unit engines, lesson RPC handlers and the TSV formatter with in-memory persistence and synthetic instruction generation. They cover typed flashcards. Changed stimulus order currently blocks resume. The tests do not establish live provider access, package upload acceptance or production performance.

### Follow-up audit on December 29, 2026

- The adaptive coordinator now receives the individual stimuli used by its outcome lookup. A randomized choice assessment was interrupted after the first response, restored in saved order and followed by a generated study assessment. The two branches selected the expected different clusters. The all-correct path took 30 modeled seconds and the all-incorrect path took 50.
- The interrupted and continuous flashcard runs matched on trial times and predictions. Ten seconds of reading between units changed the tutor probability from 0.5 to 0.6. The student probability stayed at 1. A separate test covers exact endpoint probabilities and the 0.5 scheduling threshold.
- A disposable MongoDB replica set exercised the production lesson handlers, analytics write path and history transactions with synthetic users, an in-process method adapter and synthetic content. Two students completed the mixed lesson with 33 internal records each. An accepted write survived a dropped acknowledgement. No participant records were created.
- On the isolated Ubuntu-MoFaCTS worker, initial setup lost its connection to the package warehouse before invoking tests. Preparing the same source again succeeded. The full Meteor run on isolated snapshot `c8bf48a8c55560c989ce6a8db6394334046eb192` recorded 1,280 server passes, 15 pending and one failure. Chromium recorded 1,319 passes, seven pending and zero failures. Worker cleanup completed. The failed run did not issue a successful integration receipt.
- The startup inventory contained 203 methods. The test still expected 198. The corrected assertion checks the new total and all five whole-lesson method names. The authorization catalog and dedicated simulator denial case now cover those methods too. Seven standalone authorization and test evidence checks passed. The corrected startup inventory and authorization checks passed in the full rerun.
- The isolated Linux Meteor rerun on December 29 verified 1,281 server passes and 1,319 Chromium passes. There were no failed tests or failed hooks. Fifteen server tests and seven client tests remained pending. The worker verified source integrity, recorded the startup registry and completed cleanup. This run covers local integration only.
