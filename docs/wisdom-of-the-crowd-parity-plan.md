# Wisdom of the Crowd parity in MoFaCTS and PolicyFactory2

**Implementation plan · 2026-12-31 · Cumulative estimates implemented locally · verification in progress**

Give both simulators the same answer to one question. Immediately before this trial, what have the eligible earlier responses to this item or knowledge component (KC) told us? Supply that evidence to the regression. Keep human and simulated histories completely separate. Preserve the behavior and results of the November 2026 Wald paper rerun.

## Paper protection applies at every step

**Notify the researcher before any change that could affect the paper, including an uncertain effect.** Identify the path, affected conditions, possible difference and proposed comparison. Pause that change for review. Report an observed discrepancy immediately and keep it open until explained. This also applies to changes that only appear to affect checkpoint compatibility or random draw order.

Use the [existing Wald parity requirements](learning-event-timing-plan.md#standing-requirement-for-every-step). The reference is `paper_rerun_wald`, November 18–19, 2026. Exclude Configurable3 and small graph or benchmark runs as reference results.

- **Reference design.** PPES, PFA and AFM tracers × 30, 45 or 60 items × OET, OETless, OETminN or OETlessminN × 12 targets from .40 to .95 × 7 or 182 days of retention. Each of the 864 conditions has 500 participants, totaling 432,000 participant runs.
- **Verified at planning time.** In `C:/simulation_sweep_results paper_rerun_wald 500participants 20261118`, `paper_analysis_conditions.csv` matches PF2's `workflows/simulation/paper_rerun_wald/conditions_500participants.csv` byte for byte across 864 rows and 22 columns. The archived `simulation_summary_results.csv` contains the same 864 condition indices, with 144 rows per tracer and retention interval. Both manifests have SHA-256 `812ed156e50321d17b2cff51c08d41eac4b167f1d35f361c6d0a42c1afedd4a5`.
- **Evidence still needed.** Establish which submitted jobs, runtime artifacts, prepared models, seeds and results belong together. November submission records refer to LKT 2.0.0.9027. The current release definition selects 2.0.0.9056. These are provenance observations only. Use the shared release loaders. Preserve the archive and never reinstall a retired version to force a match.
- **Three reference points.** Distinguish the archived run, the exact pre-change working tree and the candidate. MoFaCTS was at `e708f251`. PF2 had local changes on top of `feea58e`, including the simulator, runner and checkpoint code. Capture the effective source and configuration identities before implementation. A matching manifest establishes the design. Reproducing the results still requires comparison.

None of the three paper profiles uses a crowd term. Preserve their ground-truth student and KC intercepts, fitted models, cohort generation, schedules, latency, selection, stopping, student parallelism, checkpoint safeguards and random streams. A calibrated item intercept is a simulation trait. It cannot stand in for prior crowd responses.

## Current behavior and the gap

| Path | Observed behavior | Work required |
| --- | --- | --- |
| Human MoFaCTS | The [history commit](../mofacts/server/lib/historyCommitMongo.ts) updates human item totals once per eligible accepted response. [History selectors](../learning-components/runtime/historyStimulusIdentity.ts) exclude mocks. | Preserve these totals, eligibility and access controls. Keep the stock equations unchanged. |
| Simulated flashcards | [Lesson simulation](../mofacts/client/views/experiment/svelte/services/lessonSimulation.ts) replaces the learner-history reader but inherits the human crowd reader. [Answer updates](../learning-components/models/adaptive-logistic/answerUpdates.ts) then increment temporary counts. | Remove the human read entirely. Restore the same simulated evidence on initial load, unit transitions, retries and resume. |
| Assessment and SPARC | Scheduled simulation lacks prepared item counts. The [SPARC predictor](../learning-components/units/sparcsession/sparcPracticePrediction.ts) receives individual practice and assistance without a crowd input. | Supply the correct scoped predictor inputs to every supported equation, including a distinct simulated student equation. |
| PF2 and LKT | PF2's `compute_student_task` initializes one learner. Its scorer sees that learner's rows. LKT's `logitdecevol` groups by component across the rows supplied. | Supply the condition's earlier simulated evidence explicitly. Keep personal features confined to the current learner. |

**Reproduced failure.** In an in-memory flashcard diagnostic, an initial 3 correct and 1 incorrect followed by two correct responses gave a third prediction of 0.75 continuously and 0.666667 after resume. With an empty initial crowd, two misses and a separate student equation, trial three changed from 0.25 to 0.50 and the sampled answer changed. Preserve both as regression cases using simulated observations only.

## Population and ordering contract

| Predictor population | Permitted evidence | Boundary |
| --- | --- | --- |
| Human practice | Eligible accepted human history under the existing operational selector, including its handling of historical unmarked rows | Existing authorized stimulus set and item scope. Preserve existing sharing across human TDFs. |
| MoFaCTS simulation | Only server-marked `isMockUser === true` records from validated mock sessions | Owner, batch, experiment root, resolved condition and version. A standalone lesson has one condition. |
| PF2 simulation | Only generated trials belonging to the current verified simulation | Run and scientific condition identity. Exclude calibration rows, fitted model data and previous runs. |

1. Use the existing server-owned marker. The [history method](../mofacts/server/methods/analyticsMethods.ts) rejects client classification. Derive batch membership from [saved mock runs](../mofacts/server/methods/sparcMockMethods.ts). Keep the marker intact for filtering, storage and export. The isolated learner reconstruction may strip the marker from its private copies only after validation. Never infer population from a username, timing or the equation.
2. Each simulated condition starts with an empty crowd. Matched students and items keep their assigned traits across conditions. Each student starts with fresh personal history. The crowd persists across students and units within that condition. No human snapshot, mixing switch or borrowing between batches, owners, conditions or standalone runs.
3. Before predicting, include every eligible response from completed earlier students in the condition plus the current student's eligible **earlier** responses. Order by planned student position and then accepted trial order. Use `historySequence` within each MoFaCTS session and PF2's ordered trial rows. Wall clocks, database return order and worker finish order have no role.
4. Tutor prediction, student prediction, selection and mastery checks read the same pretrial evidence. Scoring candidates, displaying feedback and recomputing probabilities are read-only. Advance once after acceptance, including repeated practice. Keep this aggregate separate from the student's own learning history and from student or item random effects.
5. Missing evidence in a valid empty scope gives zero counts. A failed read, missing scope, ambiguous key, incompatible revision or broken sequence must fail explicitly. Never substitute another population or reset an interrupted crowd.

## Predictor and event rules

Use the existing [safe equation interpreter](../learning-components/safe-expression/safeExpressionEngine.ts). The equation chooses how to use the evidence. Keep its coefficients and any decay parameter in the equation or PF2 model specification. Preserve `calculateProbability`, optional `simulateProbability`, the existing student-equation omission rule and all stock models. No additional parameter panel or mandatory TDF setting.

- **Cumulative parity first.** Retain `p.crowdStimSuccessCount`, `p.crowdStimFailureCount` and `p.crowdStimTotalTests` for the exact `stimuliSetId` and `stimulusKC`. For S successes and F failures, the reference predictor is `ln((1 + S) / (1 + F))`. Smoothing belongs to this calculation. Store actual observations only. With no evidence the predictor is zero. The equation still determines the probability, including the intercept and any individual learning effects.
- **Deferred decay.** Use LKT's `R/lkt-feature-computation.R` functions `lkt_scored_history`, `logitdecevol` and `slidelogitdecfree` as the numerical reference. Start weighted masses at 1 and 1. After an eligible outcome y in {0, 1}, update them to `d × successMass + y` and `d × failureMass + (1 − y)`. Predict with their log ratio before updating. At d = 1 this agrees with the cumulative formula. Use the full ordered sequence, without the personal 60-response window. Keep distinct decays separate and verify finite, numerically stable evaluation on long streams. Historical totals alone cannot recover order. Deliver this extension separately if required and reject unsupported decay explicitly until verified.
- **Eligibility.** Preserve [current human item rules](../mofacts/server/lib/stimulusCrowdStats.ts) for original scored practice and assessments. Ignore study, instructions, feedback, administrative events, deleted history and obsolete assessment copies. Count an accepted incorrect answer once regardless of feedback. For PF2 use the equivalent scored outcomes, including eligible tests. Never create a second observation from a projection.

### Confirmed scope for this implementation

1. **One estimate per stimulus.** Keep `stimuliSetId` and `stimulusKC` as the crowd key. The cluster KC continues to identify related personal practice. SPARC uses the authored expectation's first stimulus. For a standalone page the expectation ID names that one target within the page's batch. Distinct stimuli in a shared cluster retain independent crowd counts. Preserve the current human history selector and totals. No human SPARC backfill.
2. **Preserve the timeout exclusion.** A timed-out trial remains an incorrect response for individual learning. Skip it for crowd statistics with or without review. Ignore pauses, study, feedback and duplicate assessment copies. Count an ordinary miss once.
3. **Cumulative estimates only.** MoFaCTS equations can use `p.crowdStimLogit` alongside the three raw counts. PF2 logistic models can use a single `logitdecevol` coefficient with `para = 1` on `Item.Id` or `CF..Stim.File.Index.`. A `KC..Default.` term requires one identifiable stimulus per KC. The separate MoFaCTS flashcard tracer accepts an optional `crowd_weight`. All weights stay in the model. The crowd is disabled for the paper profiles. Defer decay.

The [synthetic fixture](../mofacts/scripts/cumulativeCrowd.csv) supplies the same pretrial counts to the MoFaCTS tests and PF2's `workflows/simulation/shared/tests/verify_cumulative_crowd.R`. Pass its path and a fresh directory under `LKT-outputs` to the native R check from the PF2 root. Compare unrounded values within absolute error 1e−12. The fixture includes two stimuli in the same cluster, a second learner, a new condition, a study and a timeout.

### Pre-change PF2 source identities

These are SHA-256 hashes of the local files before cumulative estimates, including pre-existing uncommitted work. Use fresh output directories for comparisons. The shared simulator identity changes even when a profile never reads the predictor. Keep all archived results and checkpoint guards intact.

| Shared runtime file | SHA-256 |
| --- | --- |
| `lktsimulator_parallel.R` | `3de646d5939381098d1020ac08a432cb42a28a93accb10ebf340a42d79f27efa` |
| `model_roles.R` | `5ce34df55701bf5da0ecff4824484a91a0985139424e46e81551dc4960b0e43e` |
| `selection_algorithms.R` | `f0ee718325fa6d24895907dda2104cb54b738d52c2cefbfa8fbe1503db5d5e11` |
| `configurable_runner.R` | `0f160c7cf0710de4cda6520c903edb2cce590dcbf1e71213f5485a41b9488bb7` |
| `student_result_store.R` | `42016b51eec3e75d5f9e03800ce36e561a56716ca8e5b557c686387d9084cb2d` |

## Implementation sequence

### 1. Establish the baseline and shared examples

- [x] Follow [MoFaCTS AGENTS.md](../AGENTS.md), the PF2 and LKT root agent files and PF2's `docs/workspace-layout.md`. Preserve existing edits. Record the pre-change runtime identities and paper evidence above before editing shared runtime files.
- [x] Define one small, ordered synthetic fixture with explicit population, condition, student position, item, KC, outcome and expected pretrial statistics. Use the same rows for JavaScript and R. Record expected counts, feature values and predictions under a common equation. Reproduce the resume defect before changing the code.

### 2. Isolate and restore MoFaCTS evidence

- [x] Separate the pure event eligibility check from the population check without loosening the human gate. Keep persistence, authorization and scoped aggregate reads in `mofacts/`. Keep feature arithmetic, identity mapping and prediction in `learning-components/`. Reuse the existing injected deck reader interface and history commit boundary. No second trial loop or direct Meteor dependency in a model.
- [x] Replace the inherited human crowd reader on every mock path, including standalone SPARC. Compute the earlier-student aggregate from verified, completed same-condition sessions. Prefer a bounded, indexed summary at the existing mock read boundary. Return only authorized counts for relevant targets. Avoid scanning every earlier student for each trial, passing raw peer history to a browser or trusting client-supplied totals. Any cached summary must be reproducible from committed history and identify its last included position.
- [x] Rebuild current-student contributions from accepted rows after that boundary. For each prediction combine the completed students' summary with the current student's accepted prefix, including any saved answer recovered during a retry. A new student inherits only the completed summary. A new condition inherits neither. Keep the crowd independent of personal reset settings. Choose one owner for advancing counts after acknowledgement. Remove duplicate transient increments where that owner supplies the update. Use existing revision, pending trial and duplicate-write checks. A stale or lost acknowledgement must yield the same next prediction after reload.
- [ ] Supply the same evidence through flashcard preparation, scheduled assessments, SPARC instructional prediction and simulated learner prediction. Check human analytics replay and standalone SPARC separately. Resolve required inputs from validated expressions before a run. Preserve policies' control over prediction use. Update affected server authorization descriptors and verification coverage, and check TDF registry, config and wiki compatibility before changing any public contract.

### 3. Extend PF2's single shared simulator

- [ ] Work in `workflows/simulation/shared/`. Detect crowd use from the actual tracer and ground-truth model specifications. In particular, an existing student-level `logitdec` term or fitted KC intercept must never activate this path. Validate supported components and roles before dispatch. Keep LKT's cross-student term separate from learner `logitdec`. Reject unsupported combinations, including a GRU feature the current LKT release rejects. No automatic model refits.
- [ ] In `configurable_runner.R` and `lktsimulator_parallel.R`, use the existing serial participant path for crowd-enabled conditions. Run independent conditions concurrently through the existing condition scheduler. Cover both newly created and supplied worker clusters. For other conditions preserve the current worker path, seeding, draw order and outputs.
- [ ] Initialize the condition aggregate once. Feed it into existing candidate and response scoring, including any enabled MoFaCTS-specific tracer. Apply one observation per generated scored trial. Never append other students' rows to the individual's feature history. Promote a student's contributions to the next student only after the existing student checkpoint commits.
- [ ] In `student_result_store.R`, verify a contiguous prefix of completed students. Rebuild the aggregate in order from those checkpoints on restart. Reject gaps, changed configurations and mismatched identities. If a student was interrupted before commit, replay that student from the registered starting stream without retaining partial contributions. Keep runtime identity checks intact and run comparisons in fresh output directories. Retain the existing non-crowd resume rules.

## Acceptance tests

| Check | Required evidence |
| --- | --- |
| Exact arithmetic | For a single item with correct, incorrect, study, correct, the pretrial cumulative logits are 0, ln(2), 0, 0. The next student starts at ln(3/2). A different condition starts at 0. |
| Population isolation | Change only human outcomes and prove simulated predictions, sampled answers and choices stay identical. Run the reverse check against human counts and predictions. Verify zero human crowd reads in simulation, rejection of forged markers and exclusion of other owners, batches, conditions and later students. |
| Resume and retries | Compare uninterrupted runs with reloads after trials two, three and four, across a unit and student boundary, and after a lost acknowledgement. Require identical counts, selected items, clock, random state, probabilities, outcomes and stopping within each simulator. Include the two reproduced failures and a PF2 restart from a completed prefix. |
| Coverage | Include two stimuli sharing a KC, a different KC, a scheduled test, repeated errors, a study, timeout, SPARC assessment and duplicate submission. Verify no double credit, finite extremes, separate tutor and student equations and no history mutation during candidate scoring. |
| Cross-system comparison | Replay identical ordered observations with a fixed item/KC mapping. Require exact integer counts and compare unrounded logits and probabilities to a predeclared tolerance, proposed absolute error ≤ 1e−12 on the small fixture. Random streams need only reproduce within their own system. |
| Regression protection | Existing stock and non-crowd runs must retain their behavior. Repeat with the same seed under different condition execution orders. Verify unchanged matched traits, empty crowds in new conditions and independent histories. Compare PF2 with and without condition-level concurrency. |

Use focused model, history, method and browser tests, including a whole lesson on the supported localhost watcher. Run full MoFaCTS typecheck and lint for application changes. Regenerate and review schemas only if their sources change. Follow the repository's authorization rules for the supported Linux Meteor integration. Keep PF2 checks in `shared/tests/` and obtain authorization for native R checks. Use the central release loaders and named sibling `LKT-outputs` directories for generated evidence. Use synthetic inputs and retain no learner records or credentials in the plan. Job submission, refitting, deployment and data repair are separate actions.

### Local verification of cumulative estimates

- MoFaCTS typecheck and lint passed. The existing email package produced 19 lint warnings. All 809 tests in the selected model, history, server, simulation and Chromium suites passed. The two interrupted flashcard examples retained 0.75 and 0.25. A separate tutor and learner in SPARC retained their respective estimates after replay.
- The focused PF2 native R check and full Meteor integration await explicit authorization. PF2 has been reviewed at source level only. Keep the PF2 acceptance boxes open until the checks run. Existing lesson simulations without the crowd snapshot can still be read, but need a fresh run to continue with the new estimates.
- The archived and current condition manifests still match across all 864 rows and 22 columns. The new crowd code adds no random draws. Neither numerical agreement across simulators nor reproduction of the paper outcomes has been established.

## Required completion review for the Wald paper

- [ ] Review every changed PF2 path for effects on the paper. Confirm no crowd reads or updates, serial dispatch change, new configuration requirement, extra RNG draw or substituted coefficient for any paper profile. Preserve legitimate source hash changes in new receipts.
- [ ] Verify both condition manifests, original job-to-artifact mapping, calibrated parameters, 5% trimming, matched identities, item maps, random streams, full-pool tests, seven-day prepractice gap, eight 600-second practice sessions, seven intervening seven-day gaps and both final gaps.
- [ ] Compare matched trial traces where available. Check first-candidate ties, the minN exclusion of the last five recorded responses across session boundaries, predictions, item order, correctness, learning updates, Wald latency, time budgets, practice counts and stopping. Compare archived and candidate condition summaries by condition index and scientific factors, including pretest, posttest, gain and sample size. Require exact discrete results and compare numeric results at the precision available in each artifact.
- [ ] Report pre-existing differences separately from new ones. Record which profiles, protocols, gaps, participants and conditions were compared, the first divergence and any missing evidence. Keep the review open if the archived sources or results cannot establish parity. A focused check or matching manifest cannot certify all 432,000 participant runs.
- [ ] Deliver a separate conclusion for population isolation, cross-simulator predictor parity and paper preservation. Notify the researcher of any remaining risk before declaring completion.
