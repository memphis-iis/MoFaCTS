# Learning event timing and recency in MoFaCTS and PolicyFactory2

**The focused MoFaCTS checks, full Meteor integration and PF2 selector comparison passed. PF2 adoption and paper replication remain open.** Align live MoFaCTS practice, replay, and whole-TDF simulation with the specialized MoFaCTS tracer in PolicyFactory2 (PF2). Keep the existing PF2 trial loop and LKT package. Share the selection functions as a separate implementation step. This extends the [SPARC probability and simulation plan](sparc-probability-function-plan.md).

## Implementation status

- The local MoFaCTS candidate includes the shared trial model, learning-time capture, study-aware filtering, tutor and student helpers, population controls, seeded simulation, scheduling, experiment batches and OET selection modes. The [timing tests](../mofacts/scripts/learningTiming.test.cjs), [lesson tests](../mofacts/scripts/lessonSimulation.test.cjs) and [browser and batch tests](../mofacts/scripts/lessonSimulationBrowser.test.cjs) cover the core contracts. All 348 tests in the combined local run passed. Full type checking and lint passed with 19 existing email-package warnings. Schema generation changed the TDF schema only. No production rollout or historical backfill has occurred. Whole-lesson checkpoints created before the cohort and generator fields were introduced are excluded from the new batch list. Preserve those records and start a new batch for comparison.
- The [selector](../learning-components/models/adaptive-logistic/waldSelection.js) matched the earlier JavaScript benchmark on 20,000 synthetic choices. The PF2 comparison harness at `workflows/simulation/shared/tests/mofacts_selector_parity.R` verified the module checksum. All 4,000 synthetic cases matched the local native R implementation on selected item, KC and resulting random-number state. The four OET selectors and exact-logit tie function also matched the source in PF2 commit `344e97d`. This comparison leaves the PF2 runtime unchanged.
- The first Linux Meteor run exposed a [resume test](../mofacts/client/views/experiment/svelte/services/resumeRuntime.integration.test.ts) that tried to advance an unsaved trial. The corrected test saves the trial first and checks that retrying completion advances the engine only once, using the recorded learning time and response format. The full rerun on December 30, 2026 passed all 26 harness checks, 1,281 server tests and 1,319 Chromium tests. Fifteen server tests and seven Chromium tests remained pending. There were no failures. The worker verified unchanged test inputs and completed cleanup.
- Keep the paper review open. Both manifests agree on all 864 rows and 22 fields. The submitted jobs recorded LKT 2.0.0.9027 and the local workspace references 2.0.0.9056. Obtain the original job-to-artifact mapping and matched results before changing PF2 runtime identities. The specialized scorer must distinguish separate review from latency that already includes review. `Flashcard.Type` encodes content categories and cannot specify typing time. Require an explicit response format for the scorer timing calculation.
- Whole-lesson simulation uses the existing supported unit set, including Learning Preview. It assumes immediate simulated correction at submission, caps typing by available response duration and uses the first delivery variant independently of experiment-child identity. Administrator authorization, changed-condition refusal and lost acknowledgments have synthetic coverage. Long-run performance and scientific replication remain separate checks.

## Standing requirement for every step

**Preserve functional parity with the PF2 version that produced the November 18–19, 2026 Wald paper rerun.** The implementation may change. Preserve the scientific behavior and results. Before making any change that could alter them, notify the researcher, identify the affected conditions and mechanism, and explain how to check the impact. Flag uncertainty before proceeding even when no difference has yet been observed.

- Read the applicable `AGENTS.md` files in MoFaCTS, PolicyFactory2 and LKT before working in each repository. Follow their ownership, verification and artifact rules. Keep PF2's single shared simulator.
- Use only the full `paper_rerun_wald` run with 864 conditions and 500 students per condition (432,000 participant runs). The archive is `simulation_sweep_results paper_rerun_wald 500participants 20261118`. Use its `paper_analysis_conditions.csv`, saved reports and analysis records. Configurable3 and the three-student graph runs are outside the parity review.
- Check each proposed change against that reference. Pay particular attention to event timing, zero intervals, history updates, selection, stopping, latency and random draw order. The Wald design uses PPES, PFA and AFM tracers. Keep MoFaCTS-specific behavior isolated and verify that shared code changes do not reach the paper's models.
- Compare matched trials and condition-level results against the preserved outputs, including practice counts, item choices and final performance at both retention intervals. Report any unexplained difference. Record the coverage actually verified and keep original outputs intact. A passing MoFaCTS tracer test alone cannot establish paper parity.

## Agreed behavior

**One completed trial produces one learning event.** An incorrect retrieval followed by corrective feedback counts as one failure. When corrective feedback is shown, its onset determines the learning time for that failure. It creates no additional study exposure. A separately presented study trial has its own event.

| Trial | Learning time | History credit |
| --- | --- | --- |
| Correct retrieval, including assisted retrieval | First response action | One success |
| Incorrect retrieval with corrective feedback, including assisted retrieval | Feedback onset | One failure |
| Incorrect retrieval without feedback, including assisted retrieval | First response action, or trial expiry if no action occurred | One failure |
| Pure study | First presentation of the answer | One study exposure |

Assistance is a condition of the trial. Keep it available to the equation. Keep the response format and outcome on the same event. Derive counts from the ordered history for the existing shared learner and knowledge component (KC) identity across flashcard and SPARC units.

**Trial timeout.** When the response window expires, record one incorrect trial and follow the ordinary review and advancement rules. With review, use feedback onset as the learning time. Without review, use the first response action if present, otherwise the time the trial expired, consistent with existing no-input logging. The equation determines learning credit. Review adds no separate study trial.

### Prediction and recency

Predict at presentation onset, using only earlier trials. Determine whether a relevant prior event exists before computing elapsed time.

- With no prior event, the recency term is absent. Its contribution to the regression is zero. Elapsed time and recency are undefined.
- With a prior event, let `t = (currentPresentationMs - previousLearningMs) / 1000`. Evaluate `(1 + t)^(-d)` with the exponent and coefficient supplied by the equation. Preserve fractional seconds.
- At zero elapsed seconds, recency is 1. Use trial order to distinguish two events with identical timestamps. Reject negative intervals and report the affected trial.

Keep the simulation clock separate from the learning timestamp. The clock advances through the entire response and feedback periods. Browser rendering, persistence and network delays must not add simulated time. Continue using configurable timing constants. Latency estimation is deferred.

### Worked example

Consider three alternative histories for the same item. The previous presentation starts at 0 seconds, the learner starts responding at 8, submits at 10, and feedback starts at 11 and ends at 16. The next presentation starts at 30. For pure study the answer is visible at 0.

| Previous outcome | Learning time | Elapsed seconds | Recency |
| --- | ---: | ---: | --- |
| Correct | 8 | 22 | `23^(-d)` |
| Incorrect | 11 | 19 | `20^(-d)` |
| Study | 0 | 30 | `31^(-d)` |

The one-second gap between submission and feedback makes it possible to detect use of the wrong timestamp.

## What LKT establishes

LKT records CORRECT, INCORRECT and STUDY as distinct outcomes. Study has no binary correctness. LKT computes spacing from supplied times or prepared spacing columns. It does not infer feedback onset from an incorrect answer.

| Existing LKT feature | Relevant history for the same learner and component |
| --- | --- |
| `recency` | Immediately preceding exposure |
| `recencytest`, `recencystudy` | Immediately preceding exposure, conditional on retrieval or study respectively |
| `recencysuc`, `recencyfail` | Most recent scored response, skipping intervening study trials, conditional on its outcome |

A failure followed by a separate study can therefore contribute to both failure and study predictors. A failure with ordinary feedback alone cannot. See LKT's `R/lkt-feature-computation.R` and `tests/study-outcomes.R`.

The proposed timing differs from standard LKT in two respects. It measures from the previous learning event to the current presentation, and uses a shifted power function with an explicit history check. Standard LKT uses differences between supplied timestamps and returns zero for zero spacing. Reproducing the proposed predictor in a future fit would require both time references or a prepared predictor. One timestamp per row cannot generally represent both roles.

## Trial lookup and shared filtering

Add one equation-facing helper, `pFunc.getPreviousTrial()`. Use it with the existing `pFunc.recency()` and outcome indicators in the equation. The five LKT features above illustrate what equations can express. No separate recency helpers or changes to stock coefficients are needed.

### One history for lookup and counting

Use **trial** for one completed practice opportunity. Its learning event is a property of that trial. At completion, resolve `learningTime` once from observed or simulated timestamps using the outcome rules above. Persist it with the trial identity. At prediction, supply the same ordered history of earlier trials for this learner and KC to both helpers. Exclude the pending trial and keep original order when times tie. Neither helper queries the database.

Extend [practice evidence](../learning-components/runtime/practiceEvidence.ts) to distinguish correct, incorrect and study explicitly. Only scored trials have binary correctness. A pure study appears once in exposure history at answer presentation. It never increments failures, successes or total tests and never enters a binary response sequence. Keep scored-only inputs for existing response predictors. Feedback on a failed retrieval stays on the failed trial.

Implement validation and matching once alongside `countPractice`. Both helpers use the same predicate. `practiceCount` counts every match. `getPreviousTrial` scans backward and stops at the first match. Do not maintain parallel counters or separate lists by filter.

### Proposed equation syntax

Preserve the existing argument order `(outcome, format, instruction, move, unit)` and numeric codes. Combine supplied criteria with AND. Omitted criteria impose no restriction. Unknown historical formats remain eligible for unfiltered queries but cannot match a specific format. Reject invalid filters consistently.

| Selector | Example lookup | Equivalent count |
| --- | --- | --- |
| Latest exposure, including study | `pFunc.getPreviousTrial()` | `pFunc.practiceCount("any")` |
| Latest scored retrieval, skipping study | `pFunc.getPreviousTrial("scored")` | `pFunc.practiceCount("scored")` |
| Latest success | `pFunc.getPreviousTrial(1)` | `pFunc.practiceCount(1)` |
| Latest failure | `pFunc.getPreviousTrial(0)` | `pFunc.practiceCount(0)` |
| Latest pure study | `pFunc.getPreviousTrial("study")` | `pFunc.practiceCount("study")` |
| Latest multiple-choice success | `pFunc.getPreviousTrial(1, 3)` | `pFunc.practiceCount(1, 3)` |

Accept `"any"` explicitly for either helper when filtering by format alone. Keep the existing required outcome argument for `practiceCount`. The new selector names are proposed extensions.

Return a read-only view of the matched trial with outcome, format, instruction and format assistance, move, unit, learning time in milliseconds and elapsed time in seconds calculated at prediction. Expose numeric correct, incorrect and study indicators for multiplication in equations. Return `null` for no match and guard the term before accessing fields. A matching trial with unavailable timing remains the latest match. Flag its missing time separately and never substitute zero or an older trial.

Use the existing [safe expression engine](../learning-components/safe-expression/safeExpressionEngine.ts). Register the helper in the [probability expression contract](../learning-components/content/probabilityExpressionContract.ts). Permit only approved result fields at validation and execution. Keep raw history and arbitrary property access unavailable.

### Why the filter matters

For a success at 0 seconds, a failure at 30, a separate study at 50 and prediction at 60, the latest trial is study (10 seconds ago). The latest scored trial is failure (30 seconds ago). The latest success is 60 seconds old. To reproduce LKT's choice of prior response for `recencysuc`, retrieve the latest scored trial and multiply its recency by its correct indicator. That contribution is zero here. Looking up the latest success directly would answer a different question.

## Implementation sequence

The [architecture audit](learning-event-timing-audit.md) records the inspected versions, evidence and limits. Implement in independently reviewable steps. Steps 1–6 can proceed in MoFaCTS without changing PF2. Step 7 requires the paper evidence in step 0. Do not activate a new selector on paper runs until step 8 passes.

### 0. Freeze comparisons before changing behavior

- Preserve the current MoFaCTS fixtures and characterize live, replay and simulator inputs with the examples below. Capture both the old and intended values. Distinguish deliberate changes to recency and deadlines from unexpected changes to probabilities, trial order or persisted data.
- Keep three PF2 references distinct: the November paper jobs, the working tree used for the local benchmark and the eventual candidate. Match deployment records to condition indices, staged archive checksums, LKT release, prepared models, fitted parameters, seed rules and available outputs. The two 864-row manifests agree. The submitted LKT version and current working release differ. Never infer an exact paper baseline from HEAD or the six-condition benchmark.
- Report any possible change to the researcher **before** entering an affected PF2 path. If the original inputs or trial traces cannot be recovered, record the missing evidence and leave that comparison open. Preserve the original jobs, manifests, checkpoints and central release configuration.

### 1. Define a single completed-trial contract

- Extend [practice evidence](../learning-components/runtime/practiceEvidence.ts) in the pure runtime using the existing outcome vocabulary. Separate scored and study variants. Preserve trial ID, sequence, shared learner/model and KC identity, format, assistance, move and unit. Reuse existing fields wherever their meanings agree. Derive scored views from one ordered history. Preserve reset boundaries and stimulus-specific predictors.
- Resolve learning time from the completed trial facts in one pure function. It performs no lookup. Inject presentation, first action, submission or expiry, actual correction onset and study reveal as applicable. Keep elapsed calculation separate and use explicit presence checks even at timestamp 0. Validate finite times, order and required facts. A response timeout follows the ordinary incorrect path. An interrupted, uncommitted trial restores its pending state.
- Test the timing matrix and shared filter against small deterministic histories before wiring consumers. Study affects exposure lookup while preserving numeric counts, response histories and existing test-only predictors.

### 2. Make live updates and replay agree

- Trace canonical record builders, validation, writes, projections, indexes, resume, exports and caches before extending history. Preserve original transaction, action, submission, duration and latency fields. Persist the resolved learning time and exact format once with existing identity. Verify durable ordering for ties across pages and retries. Reuse an existing sequence if sufficient. Keep missing legacy facts explicit.
- [History logging](../mofacts/client/views/experiment/svelte/services/historyLogging.ts) and [engine advance](../mofacts/client/views/experiment/svelte/services/unitEngineService.ts) must consume the same completion facts. Retain pending-trial idempotency. Feed [answer updates](../learning-components/models/adaptive-logistic/answerUpdates.ts), SPARC assessment projection and [reconstruction](../mofacts/common/lib/historyReconstruction.ts) identical evidence. Preserve accepted and presented SPARC content on restore. Verify one assessment gain per opportunity.
- Compare state after each append, retry, reload and unit transition. Verify prepared selections against actual presentation time without changing a question already shown. Audit other time consumers including PPES before redirecting shared arrays. Deploy compatible readers first. On rollback stop new writes, preserve existing rows and resume only compatible checkpoints. No data rewrite.

### 3. Wire equations through the existing evaluator

- Add the shared predicate and lookup specified above. Keep [probability calculation](../learning-components/models/adaptive-logistic/probabilityCalculation.ts), [probability functions](../learning-components/models/adaptive-logistic/probabilityFunctions.ts) and [practice prediction](../learning-components/models/adaptive-logistic/practicePrediction.ts) consistent on scored views and first exposures. Inventory existing elapsed and recency expressions in app and package sources before changing zero handling. Explicitly guard first exposure in affected equations.
- Test upload validation and runtime evaluation together. Restrict field access to the typed lookup result even through local variables. Check strings, numeric filters, guarded nulls and unauthorized access. Keep coefficients inside equations. Preserve stock tutor behavior when omitted and existing simulated-student defaults when no separate equation is supplied. Test tutor and student independently across units.

### 4. Align clocks, scheduling and stopping

- Extend the [whole-lesson runner](../mofacts/client/views/experiment/svelte/services/lessonSimulation.ts) and [SPARC simulator](../learning-components/units/sparcsession/sparcStudentSimulator.ts). Inject the same simulated presentation clock into prediction, transitions and history. Advance by full duration exactly once. Reuse resolved evidence during replay. Check revealed answers, suppressed review and delayed feedback against concrete examples before selecting simulated onset rules.
- Apply lockout on entry to the configured unit, consistent with human instructions. Persist the boundary and start active timing after the gap. Keep display and instruction timing separate. Test successive gaps, adaptive insertions and pause across the transition.
- Share the budget comparison between [live](../learning-components/models/adaptive-logistic/learningUnitFinished.ts) and [simulated](../mofacts/common/lessonSimulation.ts) decisions. Preserve each clock source and display rules. Check hard limits first, then permitted mastery before selection, then the policy. Verify minimum display behavior and recheck any early selection before committing a trial. Reuse the same tutor estimates without extra draws.

### 5. Make one run reproducible before expanding batches

Implement the population and seed contracts below. Inject randomness into all decision paths including unit engines and SPARC menus. Keep persistence UUIDs separate from behavioral draws. Save a pending decision with its post-draw generator state, trial ID and intended clock advance before append. On resume reconcile by trial ID and revision, then finalize once. Compare uninterrupted runs with interruptions before append, after append and at unit completion. Check elapsed time, evidence order, content, decisions and final generator state.

### 6. Extend the existing experiment runner

- Extend [mock methods](../mofacts/server/methods/sparcMockMethods.ts) and the existing UI. Resolve authorized children server-side, freeze ordered identities and versions, and validate every unit before creating sessions. Explicitly cover current Learning Preview and adaptive insertion limits. Any unsupported unit must be identified up front. Never silently skip a unit or condition.
- Bind the existing successor and revision checks to the frozen batch, student, condition and owner. Preserve bounded history reads and indexed lookups. Keep the realized cohort once per batch. Test conflicting resumes, changed versions, access denial, the six-session example and unchanged human assignment counts. Measure a long mixed lesson for repeated full-history scans before adding caches. Require incremental state to match replay.

### 7. Isolate PF2 timing and release the shared selector separately

- First test the specialized MoFaCTS scorer against the timing matrix in seconds. Trace response latency, review presence, format and study reveal from actual PF2 records. Resolve missing inputs before changing the scorer. Keep the existing trial loop, LKT, Wald clocks and student models unchanged. Compare staged and candidate outputs independently of the selector change.
- Then implement the four policies below. Proposed source owner is the MoFaCTS learning component, with a versioned, checksum-verified release consumed by PF2. Verify packaging, line endings, worker loading and repository dependency approval before adoption. No live sibling checkout dependency or hand-maintained second implementation. Include the artifact in PF2 staging, worker exports and simulator identity. Check prepared models and checkpoint compatibility in a separate output location.
- Preserve non-paper tie behavior including exact-logit ties and random draw count. Test R/JavaScript index translation, near ties and precision through the actual bridge. Run isolated comparisons before a matched end-to-end comparison. Retain the prior release for rollback.

### 8. Verification and completion review

- Keep pedagogical rules in `learning-components/` with injected dependencies. Meteor owns UI, authorization, persistence, logging and projections. Keep the app unit engine a facade. Verify production server imports reach only server-safe modules, never models or units transitively.
- Before adding TDF keys check aliases, defaults, registries, actual packages and existing consumers in MoFaCTS and mofacts_config. Resolve overlaps first. Validate in MoFaCTS, regenerate schemas with `npm run generate:schemas` and review diffs. Update active documentation and wiki guidance for changed contracts.
- Run focused fixtures and the acceptance checks below. For runtime changes run full `npm run typecheck` and `npm run lint` from `mofacts/`. Run full Meteor integration in a supported environment with the required fresh authorization outside a release. Follow PF2 and LKT instructions for authorized R and worker checks. No dependency installation or cluster submission is implied by this plan.
- Complete the Wald review below before adoption. Record failures, exclusions and unverified comparisons. Roll back using the prior compatible release and its own checkpoints if any unexplained difference remains.

## Timing decisions and remaining edge cases

- **Simulated response initiation.** Use a fixed typing duration of 0 seconds for multiple choice and true/false and 1 second for other responses. Subtract it from submission time to estimate first action. It is part of the configured question duration. Do not add it to the trial clock or apply it to human timestamps. Cap simulated typing at the response duration.
- **Incorrect response without feedback.** Use the timing rule above, including on assessments. The equation determines its learning credit. The simulation uses immediate onset at submission for corrective feedback. Identify the corresponding events for SPARC dialogue and delayed answer reveals.
- **Existing history.** No conversion or backfill project. Leave saved records intact. Check which existing timestamps have known meaning and limit any grandfathering to explicitly documented cases. Flag unavailable timing. Never invent a feedback onset from review duration or save time.

## Student and item heterogeneity

**The simulated student equation determines how to use the student and KC values.** An equation may use them as intercepts, add them to an authored baseline, transform them or ignore them. The simulator must never automatically add them to the initial logit. Keep coefficients in the equation and keep the simulated student's private traits out of the tutor's predictions and selection policy.

### Population inputs

Support two ways to supply the same population to flashcard and SPARC simulations, including whole-TDF runs.

1. **Generate a population.** Accept a student ability mean and standard deviation, a KC easiness mean and standard deviation, and the internally derived population seed. Use separate seeded standard normal draws for each student and each KC. Compute each value as `mean + SD * draw` on the logit scale. Require finite inputs and nonnegative SDs. An SD of zero gives every member of that group the specified mean.
2. **Import a fixed population.** Accept student IDs with ability values and KC IDs with easiness values. Map PF2's `random_intercept` and `kc_intercept` to the same inputs used by generated populations. Verify identities, duplicates, coverage and finite values before starting. For exact cross-simulator comparisons, use the same tables. Identical seed numbers alone do not guarantee the same draws in R and JavaScript.

The Wald paper workflow estimates these means and SDs from fitted student and KC intercepts after excluding the outer 2.5% at each end of each distribution. It then samples from normal distributions. Apply that trimming only when deriving paper settings from fitted values. Leave PF2's existing generator, fitted models, random streams and paper configuration unchanged.

### Implementation and verification

- Use one shared MoFaCTS population builder and loader. Resolve values by stable student and KC identity before practice. A KC has the same easiness for all learners and across units. Adding students or KCs and changing execution order must preserve existing assignments.
- Save the realized tables and their source or generation settings with the run. Reuse traits on resume and across matched policy conditions. Resume restores history, while each independent condition starts with fresh practice history. Separate cohort generation from response and assignment randomness.
- Expose `p.studentIntercept` and `p.kcIntercept` to the simulated student through the existing safe equation interface. Check the standalone SPARC simulator and whole-TDF flashcard and SPARC paths. Preserve results for equations that ignore both inputs.
- Test zero SD, fixed seeds, reordered and expanded populations, invalid imports, shared KCs and resume. With identical imported values and history, compare logits and probabilities for matching equations in both simulators. Verify the tutor cannot read private traits and that no baseline is counted twice.
- Defer distributions for speed, learning rate and assistance sensitivity. Keep the current timing constants in MoFaCTS and preserve existing standalone SPARC controls.

## Within-simulator reproducibility

- Expose one simulation seed in MoFaCTS. Derive a separate population seed internally from it using a fixed, versioned rule. Exclude policy, condition order, session ID and wall-clock time from population generation. Use stable simulated learner and KC identities so matched policies receive identical abilities and item easiness.
- Use a shared seeded generator for flashcard and SPARC simulation decisions, including selection, presentation order, correctness and distractors. Population sampling must not consume behavioral draws. Different policies may produce different trial sequences. Keep human practice and PF2 randomization unchanged.
- Save the seed, generator version and current state with the simulation checkpoint. Restore pending decisions without drawing again. Verify that uninterrupted and resumed runs agree for the same seed, TDF, settings, simulator version and external content.
- Test that changing only the policy preserves the population and changing the seed changes a nonconstant population. Require reproducibility within each simulator only. Matching R and JavaScript random sequences and importing predetermined draws are out of scope.

## Shared JavaScript selection functions

**Decision.** Maintain one versioned JavaScript implementation of the four Wald paper selection policies for MoFaCTS and PF2. Authors choose a built-in policy and settings in the TDF. Developers maintain the selection code. Share only the selection step.

### Paper behavior to preserve

| Policy | Selection rule |
| --- | --- |
| OET | Minimize absolute distance from the target on the logit scale. |
| OETless | Choose the highest logit at or below the target. If all exceed it, choose the closest overall. |
| OETminN | Apply the recent-item exclusion, then OET. |
| OETlessminN | Apply the recent-item exclusion, then OETless. |

- Preserve candidate order and full numerical precision. The paper takes the first tied candidate without consuming a random draw. Preserve separately configured tie behavior for other users of these policies.
- For the paper, exclude item IDs appearing in the last five recorded trials, including tests and prior sessions. Count rows, including repeated IDs. If that excludes the entire available pool, PF2 ranks the original available pool. This is part of the existing paper rule.
- Map MoFaCTS eligibility and spacing explicitly. Existing `thresholdCeiling` uses strict inequality, and `forceSpacing` is cluster-based. Preserve existing TDF behavior unless a change is separately agreed. Test exact equality, ties, recent repeats, multiple stimuli per KC, all candidates excluded and an initially empty pool. Leave other PF2 policies and SPARC instructional move selection outside this migration.

### Integration and release checks

1. Publish one tested source with a version and checksum that both runtimes can verify. Keep probability evaluation, candidate eligibility, history and scheduling in their current owners. Pass ordered IDs, logits, target, policy and recent IDs to the selector. Return a selected index with an explicit mapping between JavaScript and R indexing.
2. Use the module directly in MoFaCTS and load it once per PF2 worker through V8. Include it in PF2 exports and checkpoint identity. Verify V8 availability and throughput on the HPC workers before adoption. Reject a missing or mismatched module explicitly.
3. Use the November Wald implementation as the reference before replacing any active PF2 selection path. Compare decisions on identical candidate lists and histories, then run matched complete simulations. Verify selected IDs, response and latency sequences, stop points, final outcomes and random-stream state. Report any potential change to the researcher before proceeding.
4. The local benchmark matched all 2,644 trial rows in six paired Wald conditions at target .80. Replaying their 2,104 practice choices estimated 0.034% incremental cost relative to native simulation time. Parallel load confounded raw wall times. Full paper parity and HPC verification remain outstanding.

## Session scheduling and retention

Use the TDF's existing `lockoutminutes` setting for retention gaps and extend its applicability to SPARC. Represent repeated practice sessions as successive units sharing KC history. Keep human lockouts on real time. For simulation, assume the learner returns at the earliest permitted time. No separate simulator schedule is planned.

- Advance the existing simulated clock by the configured interval in minutes converted to seconds. Apply the gap once at the corresponding unit boundary and checkpoint it with the transition. A pause, retry or resume must neither repeat nor omit the gap.
- Preserve learning history and include the gap in elapsed time for the next prediction. Add no trial, credit, random draw or active practice time. Zero minutes leaves the clock unchanged.
- Verify the pretest to practice gap, seven-day gaps between eight practice units, and both seven- and 182-day final gaps. Check mixed flashcard and SPARC transitions and resume at a boundary. Preserve the PF2 paper schedule.

## Practice stopping criteria

- Align live and simulated MoFaCTS flashcard practice with the PF2 time budget. Start another trial only while active practice time is strictly less than the budget. Finish a trial already underway and retain its full duration, feedback and learning credit. At exactly 600 seconds of a 600-second budget, stop. A trial started at 599 and completed at 607 is the last trial.
- Add optional mastery stopping to adaptive flashcard units with a separate TDF probability threshold. Leave it disabled when omitted. The selection target determines which item to present. The mastery threshold determines whether practice can end. Use the tutor estimates for every eligible item before recent-item exclusions. Stop when all exceed the mastery threshold. Equality does not qualify. An empty pool is not evidence of mastery.
- Check before committing the next trial, using the updated history. Preserve existing trial limits, display rules, assessment completion and SPARC completion. A hard limit ends practice even if mastery has not been reached. Record the reason for stopping. Verify how minimum display time and early selection interact with mastery before implementation.
- Test independent selection and mastery thresholds, one item at or below mastery, temporarily excluded items, missing mastery settings, exact deadlines, overrun, pause and resume. Verify equivalent decisions in live practice and simulation. Preserve the PF2 paper's time-only stopping rule and leave PF2 unchanged.

## Matched batches across experiment TDFs

**Specify the number of simulated students per condition once.** For a root experiment TDF, run every member of one cohort through every listed condition. With 100 students and four conditions, this gives 100 distinct students and 400 runs. A standalone TDF remains a single condition.

- Resolve the authored conditions using the existing root `setspec.condition` and server-resolved `conditionTdfIds` mapping. Validate the complete mapping and supported units before starting. Use the condition TDFs directly. No additional experiment file, override language or human assignment step is needed.
- Generate or import the cohort once. Preserve each student's identity and traits across conditions and the same easiness for every shared KC. Each student-condition pair starts with fresh learning history, tutor state and simulated elapsed time. Matched students can make different responses and follow different paths.
- Keep a stable cohort student ID for pairing results and a separate mock session for each run. Record batch, root, condition, student and session identities. Keep simulated records isolated from real participants, assignments, load balancing and completion counts.
- Extend the existing sequential runner, progress display and checkpointing across conditions. Resume an interrupted pair from its saved state and skip completed pairs. Preserve the resolved conditions and cohort across resume. Never merge results from changed condition definitions into a running batch.

## Deferred reporting

- **Research exports.** Defer formats and reports to a separate project. Verify that history and run metadata retain the inputs, timing, outcomes and model context required for later analyses.

## Acceptance checks

- Test trial expiry with and without review, both before any input and after partial input. Verify one incorrect history record, one failure, the expected learning timestamp and the same continuation as for a submitted wrong answer.

- Run three students across two condition TDFs. Verify six distinct sessions, the same three student identities and traits in each condition, matching shared KC values and fresh histories. Interrupt mid-run and at a condition boundary. Verify no duplicate or skipped pairs, unchanged human condition counts and correct standalone TDF behavior.

- Run the three-trial example above through live history, replay and simulation. Expect three exposures, two scored trials, one success, one failure and one study. Verify the selected outcome and elapsed time together.
- For each filter, verify that lookup returns the last of the trials counted, or no match exactly when the count is zero. Cover combined filters, unknown formats, ties, missing timing and a first trial. Preserve existing numeric count results and scored histories.
- Check authored expressions at upload and execution for both tutor and student. Test guarded no-match handling, allowed result fields, rejection of unauthorized fields and unchanged existing equations.

- For submission at 10 seconds, verify first action at 10 for choice and true/false and 9 for typed responses. Verify one failure at first action without feedback and at feedback onset with correction. Keep total trial duration unchanged.
- Reproduce the worked example, assisted variants, a first presentation and a repeated presentation at the same recorded time.
- Verify one failure after feedback, save retry and resume. Verify that only a separately presented study adds study credit.
- Include intervening items, a shared KC across unit types, an unrelated learner, fractional seconds and a session break.
- Check that a longer feedback period changes the next presentation time without moving the start of learning. Confirm identical simulated results at different browser playback speeds for the same scripted outcomes.
- Verify that original human timing fields remain available for export and that unrelated PF2 policies retain their existing behavior.

## Required final code review for Wald paper parity

Before marking the plan complete, record the evidence for each check in the completion review.

- [ ] Identify the PF2 and LKT versions, fitted parameters, configuration and random streams used for the archived run. Distinguish changes since that run from changes introduced by this plan.
- [ ] Trace the final code changes through the paper workflow. Verify that the shared simulator preserves timing, learning updates, Wald latency, selection, stopping and random draw order for PPES, PFA and AFM. Document why any isolated MoFaCTS changes cannot affect these paths.
- [ ] Check the 864-condition manifest and compare available outputs for both 7-day and 182-day retention. Record the conditions tested, comparison method, differences and any evidence gaps. Distinguish sampled checks from full reproduction.
- [ ] Verify both runtimes use the same selector version. Record the paper comparison and HPC results, including random draw order, timing and any discrepancies.
- [ ] Report the parity finding to the researcher. Keep the review open if a possible effect on the paper remains unresolved or the evidence is insufficient to establish parity.
