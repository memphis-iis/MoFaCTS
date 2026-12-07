# SPARC learning preview widget project plan

Status: ready for implementation. Behavioral decisions are settled; this document does not itself authorize application edits or release actions.

Prepared December 6, 2026. Source review baseline: application commit `cd211cdc` on `main`. Implementation claims below describe inspected source, not deployed or browser-verified behavior. Recheck affected code before implementation.

## Purpose and agreed direction

Add a widget to SPARC that displays the learner's current expected knowledge and a preview associated with the learner's selected instructional move and question format.

The user clarified that “current learning expectation” means current expected knowledge from the SPARC model. It does not mean the probability of answering the selected question correctly. The widget should respond to the student's choices of move and question; the existing Same/Next KC selection determines the target to which the display applies.

The compact widget labels the assisted probability of a correct answer as **Mastery**. Its solid bar starts at `logistic(evaluatedAbilityLogit + assistanceLogit)`; the selected Best Case or Worst Case adds the format's fixed gain to that same logit. Changing target, move, or format updates mastery. The baseline, probability gain/loss, and projected percentage appear on the bar, with a crown at the unchanged 0.8 criterion. No separate current-knowledge or success-chance text appears. Best Case / Worst Case sit immediately before Confirm.

**Exactly one bar is displayed.** It corresponds to the currently selected instructional choices and the Best Case or Worst Case button. Switching cases updates that same bar; do not show a separate bar per case, question format, or KC. The multiple bars in the paper are reference context only.

## Agreed TDF option and fixed-logit model

On December 6, 2026, the user specified an optional boolean in the TDF unit configuration. It applies only to student-selected SPARC. When true, the control appears and the unit uses an alternative model with the same evaluation configuration as the current system, modified so that the knowledge-component increase is a set parameter determined by question type. The user explicitly confirmed that the gains are **logit increments**.

| Question type | Correct-response logit gain | Incorrect-response logit gain |
| --- | ---: | ---: |
| Text answer (`text`) | 2.8 | 1.4 |
| Cloze / fill in the blank (`cloze`) | 2.1 | 1.05 |
| Multiple choice (`multiple-choice`) | 1.4 | 0.7 |
| True/false (`true-false`) | 0.7 | 0.35 |

Preserve these eight initial values exactly as independent model parameters. The incorrect gains start at 50% of the correct gains for this test version, but the runtime must not derive one from the other or enforce a 2:1 ratio. Either parameter must be independently changeable later. This is the user's performance-factors-analysis-style formulation: correct and incorrect responses each add their own fixed amount.

The initial logit is `logit(0.2)`, using the existing initial-expectation parameter. The awarded increment depends only on question format and response correctness, not prior/current records or instructional composition. Changing only the move while retaining the same target and question format leaves the two conditional gains unchanged. Prior awarded increments contribute to accumulated knowledge; they do not determine the size of the next award.

The AI evaluates the response as **right or wrong**, using the existing evaluation configuration. That binary result selects the format's correct or incorrect fixed increment. Do not infer correctness from an increase in coverage, substitute response-coloring logic, or add an assessed coverage change to the fixed increment. The change is binary AI evaluation followed by fixed scoring, not a new evaluator architecture.

The KC completion criterion remains **0.8**. For the enabled alternative model, compare accumulated modeled knowledge against that criterion. Wire the existing progress, candidate eligibility, and completion readers to that model result; do not introduce a second coverage criterion or require separate coverage approval. Student control over Same/Next KC is retained.

For accumulated knowledge logit `theta`, assisted mastery logit `m = evaluatedAbilityLogit + assistanceLogit`, question format `f`, and independent gains:

```text
masteryBefore = logistic(m)
masteryIfCorrect = logistic(m + gCorrect[f])
masteryIfIncorrect = logistic(m + gIncorrect[f])

thetaAfter = theta + (correct ? gCorrect[f] : gIncorrect[f])
```

Both outcomes award a positive gain with the initial parameters. A fixed increment in logits produces a baseline-dependent increase on the probability scale. Preview and committed model update use the same independent gain parameters, applied to their respective assisted mastery and accumulated knowledge logits. Label the two cases explicitly as correct and incorrect responses. Do not replace them with a single probability-weighted average or add the paper's third usual-case control.

The user defines displayed mastery as `logistic(evaluatedAbilityLogit + assistanceLogit)`. Assistance comes from the canonical move/question combination. It changes the displayed baseline and projections but never scales the fixed award or changes stored model identity. Accumulated knowledge still owns completion and progress. Until a move and format are selected, the empty bar displays Mastery —; Confirm stays disabled.

**Confirmed mapping:** The original 2.8, 2.1, 1.4, and 0.7 values are the correct-response gains. Cloze and fill in the blank are synonyms. These are the existing four formats, with no additional question type.

**Confirmed scope:** This feature is not a data-migration project. The user states that existing saved data need not be preserved for this change. Do not plan conversions, compatibility with old model records, or migration machinery. Reuse the existing numeric tracking and event-identity architecture for new attempts; verifying that a response is not awarded twice is ordinary runtime correctness, not a new persistence project.

Configuration contract:

- Place the optional boolean in the existing `unit[].sparcsession` configuration, using its field registry and established validation/delivery path. Final field spelling remains to be selected after checking adjacent names; no new field is created by this plan.
- True selects both the widget and the fixed-logit-gain model for student-selected SPARC. Resolve this once at the unit boundary so presentation and model behavior cannot disagree.
- False or omitted preserves existing behavior and hides the widget. This is the explicit opt-in contract, not error recovery.
- Reject true for an unsupported instructional policy at the owning validation boundary; do not silently switch an agent unit to student control.
- Keep all eight independent gain parameters in one model-owned definition keyed by existing question formats and response outcomes. The user has requested one TDF boolean and eight system model parameters, not eight additional author-facing controls.
- Keep evaluation configuration shared. Do not duplicate evaluation prompts, provider configuration, scoring pipelines, or content generation merely to support the new update rule.

## Research reference

Borchers, Ooge, Peng, and Aleven (2025), *How Learner Control and Explainable Learning Analytics About Skill Mastery Shape Student Desires to Finish and Avoid Loss in Tutored Practice*, LAK 2025, pp. 810–816.

- [Publisher DOI](https://doi.org/10.1145/3706468.3706484)
- [Publisher-version PDF in Utrecht's repository](https://research-portal.uu.nl/ws/portalfiles/portal/261066169/3706468.3706484.pdf)
- Relevant illustration: Figure 2, Design 6, bottom right of printed page 812, PDF page 4 in the repository copy.

The illustrated interface lets students choose an exercise, inspect mastery of its skills, and preview changes under worst, usual, and best performance cases. The exercise-level summary averages mastery across involved skills. The underlying estimates use Bayesian Knowledge Tracing. The study explored mock-ups through interviews with six middle-school students; it did not establish a learning improvement from the widget.

The transferable idea is showing the implications of a practice choice before execution. The user has selected the paper's bar design as the visual reference and approved Best Case / Worst Case controls. The paper's usual-case control and 0.95 threshold do not carry over: SPARC has two cases and retains its 0.8 criterion.

### Bar design reference: Figure 2, Design 6

![Original Design 6 from Borchers et al., Figure 2: current mastery bars, projected changes, and a marked mastery criterion.](../docs/images/sparc-learning-preview/borchers-2025-figure2-design6.png)

Source: Conrad Borchers, Jeroen Ooge, Cindy Peng, and Vincent Aleven (2025), Figure 2, Design 6, printed page 812. [Original PDF](https://research-portal.uu.nl/ws/portalfiles/portal/261066169/3706468.3706484.pdf#page=4), DOI 10.1145/3706468.3706484. Copyright 2025 the authors, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This reference is a cropped raster extraction of the original figure, not a redraw; no figure content was altered. The source shows the usual case selected, but SPARC will implement only the two approved cases.

The December 7 approved mockup supersedes the paper's presentation: a compact card with three labeled choice columns, one mastery bar, and right-aligned case buttons immediately before Confirm. The solid themed primary fill ends at assisted mastery; a hatched extension shows positive gain. For negative gain, alert-colored hatching overlays the solid fill backward from baseline to the projected endpoint. A crown marks 0.8 without a visible numeric criterion caption. All prediction values sit on the bar; its accessible description also names the selected case and criterion. Use central theme properties, keyboard focus, logical RTL positioning, and localized text. The illustrative loss state is not a second runtime bar or a change to the eight positive parameters.

Adapt only one of those bars: SPARC displays a single current-knowledge-plus-projection bar for the selected case and instructional choices, not the figure's multi-skill stack.

## Existing model context and settled replacement behavior

Early discussion described a predicted learning-gain value as though it were already available. Source review did not establish that capability. The reviewed implementation provides:

1. Current knowledge estimates.
2. Assistance values for each move/question-format combination.
3. Observed changes after assessment.

No forecast of lasting learning gain was found in the inspected SPARC selection, assessment, model-query, and replay paths.

The existing agent selection calculation uses:

```text
utility = -abs(expectancyLogit + assistance - targetLogit)
assistedExpectation = logistic(expectancyLogit + assistance)
```

The difference between assisted expectation and baseline expectation expresses the effect of assistance in this calculation. It does not establish how much knowledge will persist after the activity. Existing `instructional.progress.gain` and model-observation gains are retrospective changes, not forecasts.

The subsequent user specification resolves model direction, format mapping, gain sizes, initialization, incorrect-answer scoring, and the unchanged 0.8 criterion. The enabled option introduces independent correct/incorrect gains by question type from `logit(0.2)`. The AI supplies the binary outcome using existing evaluation configuration; it does not calculate award magnitude from changes in assessed coverage. Wire that outcome directly to the fixed-gain update rather than reusing progress-based response-coloring logic. Do not invent partial-credit interpolation.

## Current system and reusable owners

| Responsibility | Source owner | Integration consequence |
| --- | --- | --- |
| Move definitions and assistance | [`sparcMoveDefinitions.ts`](../learning-components/units/sparcsession/sparcMoveDefinitions.ts) | Reuse the sixteen canonical composition/format definitions; no second assistance table. |
| Policy identities | [`sparcInstructionalPolicies.ts`](../learning-components/runtime/sparcInstructionalPolicies.ts) | Preserve policy-specific behavior and saved policy identity. |
| Agent expectancy and competition | [`sparcCompetitiveSelection.ts`](../learning-components/units/sparcsession/sparcCompetitiveSelection.ts) | Reuse existing model semantics; selection utility is not a learning-gain forecast. |
| Runtime estimate projection | [`sparcRuntimeState.ts`](../mofacts/client/views/experiment/svelte/services/sparcRuntimeState.ts) | `snapshotProbabilities` supplies `expectationProbabilities`; extract calculation behind a reusable pure boundary. |
| Candidate eligibility and ranking | [`sparcInstructionalCandidates.ts`](../learning-components/units/sparcsession/sparcInstructionalCandidates.ts) | Use the already offered target; do not independently choose another target for preview. |
| Student and agent productions | [`sparcDynamicInstructionRules.ts`](../learning-components/units/sparcsession/sparcDynamicInstructionRules.ts) | Preserve existing action and option identities. |
| Menu, decision checkpoints, and cycle execution | [`sparcInstructionalCycle.ts`](../learning-components/units/sparcsession/sparcInstructionalCycle.ts) | Preserve pending, selected, and consumed menu semantics and accepted-decision recovery. |
| Submission binding | [`sparcTrialDisplayRuntimeBridge.ts`](../learning-components/units/sparcsession/sparcTrialDisplayRuntimeBridge.ts) | Retain the existing combined move/Next KC event and stale-choice validation. |
| Learner menu presentation | [`SparcStudentMoveMenu.svelte`](../mofacts/client/views/experiment/svelte/components/SparcStudentMoveMenu.svelte) | Natural location for provisional choices and an adjacent preview. |
| Node and session rendering | [`SparcNode.svelte`](../mofacts/client/views/experiment/svelte/components/SparcNode.svelte), [`SparcSessionSurface.svelte`](../mofacts/client/views/experiment/svelte/components/SparcSessionSurface.svelte) | Pass a small display contract through the existing presentation boundary. |
| Assessed progress | [`sparcInstructionalControl.ts`](../learning-components/units/sparcsession/sparcInstructionalControl.ts), [`sparcLearnerResponseScoring.ts`](../learning-components/units/sparcsession/sparcLearnerResponseScoring.ts) | Retain the evaluation owner; enabled units use AI correctness and fixed gains instead of coverage-derived gain amounts. Disabled units retain existing behavior. |
| Existing progress display | [`sparcAutoTutorProgress.ts`](../mofacts/client/views/experiment/svelte/services/sparcAutoTutorProgress.ts), [`sparcDialogueRuntimeValues.ts`](../mofacts/client/views/experiment/svelte/services/sparcDialogueRuntimeValues.ts) | Enabled-unit progress and completion read accumulated modeled knowledge with criterion 0.8; the preview shows a hypothetical next update without committing it. |
| Central appearance | [`instructional-content.css`](../mofacts/public/styles/instructional-content.css) | Extend shared theme presentation; avoid widget-local theme duplication. |

## Modularity findings

### 1. Share the estimate reader and preserve disabled-unit behavior

The categorized student policy currently derives expectation probabilities from coverage with a 0.2 floor. The categorized agent reconstructs expectancy from durable model observations and applies its floor through `targetExpectancy`. Both are exposed by the app replay snapshot, but their calculation paths differ.

Student assessments do not write the same model-observation facts as agent assessments. Calling the agent helper directly on student history could therefore yield the initial estimate instead of the student's assessed state.

These are existing policy-specific representations, not confirmed unnecessary duplication. Extract a pure, policy-aware reader into `learning-components`, and have the replay snapshot and preview use it. Preserve existing calculations for disabled units and agent policies. Add the enabled model through an explicit model boundary rather than scattered UI conditionals. Reuse numeric tracking for the new model; old model records are outside this feature's scope.

### 2. Add a typed read-only preview projection

Durable offered menu options contain action and target identities. Rendered buttons currently expose IDs, labels, selection, and read-only state, without a model preview. The widget should not traverse working-memory facts or duplicate target-selection logic inside Svelte.

Project the exact offered target, selected canonical move, assisted mastery, both outcome projections, and their exact signed logit gains into a small typed result. Reuse existing identities and concepts before introducing fields. The precise TypeScript shape and internal names are implementation responsibilities, not unresolved product decisions.

The projection must cover both expectation and misconception targets. Misconception support has the opposite direction from expectation coverage. The existing `expectationProbabilities` snapshot enumerates expectations only; it cannot simply be treated as a complete target preview API. Preserve the appropriate policy semantics and make the meaning of the displayed quantity explicit.

### 3. Separate provisional selection from commitment

`SparcStudentMoveMenu.choose()` currently submits immediately when both move and question format are present. This behavior is intentional, documented, and tested. It leaves no stable opportunity to inspect and revise a fully specified choice.

**Confirmed interaction:** For enabled units, keep the selections provisional and provide a button labeled **Confirm**. Selection changes update the preview locally. Confirm invokes the current activation/commit path with the selected offered option and optional Next KC option. Existing retry behavior begins only after commitment. Disabled units retain their current immediate-submission behavior.

The user approved the confirmation button and the following prediction selector on December 6, 2026. These are part of the feature specification.

#### Prediction selector and layout

Use a mutually exclusive button pair labeled **Best Case** and **Worst Case**, accessibly grouped as **Prediction** (no visible group heading), immediately to the left of **Confirm** in the standard left-to-right layout:

```text
[ Best Case ] [ Worst Case ]    [ Confirm ]
```

- Best Case selects the correct-response projection for the current target and question format.
- Worst Case selects the incorrect-response projection. With the initial parameters this is still a positive gain; it does not represent a loss or zero gain.
- Switching cases changes only the displayed prediction. It does not change the instructional move, question format, target, success probability, evaluation, or eventual awarded increment.
- Confirm starts the chosen instruction regardless of the displayed case. The actual evaluated response selects the correct or incorrect gain parameter later; selecting Best Case is not a claim that the learner will answer correctly.
- Keep the selected case visually explicit and expose it through accessible pressed-state semantics. Support keyboard activation, visible focus, and localized Prediction, Best Case, Worst Case, and Confirm labels through existing UI conventions.
- Preserve logical grouping and reading order when the row wraps on narrow screens; follow existing RTL conventions for mirrored layouts. Central theme rules own spacing, appearance, and focus styling.
- Use Best Case as the initial presentation default and retain the selected case while the learner compares choices in the same menu. This is a routine presentation choice, not an additional model parameter. Do not add a third usual-case option or display both cases as unrelated controls.

#### Modular ownership of case selection

The model-owned preview projection supplies both conditional results using the same independent gain parameters as the actual update. The dedicated widget owns only the transient selected-case state and renders the selected result. The student menu owns provisional instructional choices and Confirm's existing activation callback. Case selection does not become a TDF parameter, learner response, durable model fact, or input to the award calculation. This keeps prediction presentation separate from instructional commitment and model updates.

### 4. Keep preview computation separate from execution

Previewing must not invoke content generation, retrieve or accept instructional content, assess an answer, write model observations, consume a menu, or advance the active target. It should read the current saved state and canonical definitions.

On reload, reconstruct the live preview from the restored pending menu. Preserve the existing accepted-choice and interrupted-generation recovery path. Provisional choices need not become durable learner events merely to support the widget; persistence of drafts is an unapproved extension.

If historical widgets are later desired, define a saved-preview contract explicitly. Recomputing a past forecast using a changed model would not preserve what the learner originally saw. Historical preview storage is outside the current agreed direction.

### 5. Avoid a broad refactor

Move definitions, target selection, assessment, replay, and presentation already have separate owners. The cycle and session-surface modules coordinate substantial work, but size alone does not establish a defect or justify rewriting them.

Recommendation: perform the estimate-reader extraction, shared fixed-gain calculation, and preview projection as narrow implementation work. No demonstrated need exists for a new prediction service, server method, database collection, dependency, general plugin framework, or instructional-library redesign. Persistence must be traced for the new model before implementation; reuse the canonical event/history owner rather than maintaining a second independent knowledge total.

### 6. Agent-guide alignment and model ownership

The current root AGENTS.md was re-read for this revision. This design follows its architecture and maintenance rules when implemented with these boundaries:

- Learning-component code owns the model strategy, gain parameters, pure estimate/update functions, and preview projection. The Svelte widget renders supplied data and collects choices; it does not calculate or persist knowledge.
- The existing TDF registry owns the boolean and its schema/authoring documentation. App runtime wiring delivers validated configuration through explicit interfaces. Shared declarations needed by validation must not cause server modules to import executable learner-model code.
- Existing evaluation remains the shared evaluation owner. The alternative model selects the independent gain for the evaluated correct/incorrect outcome and question format.
- Preview and commit call the same fixed-gain function. Canonical history commits an eligible update exactly once under the accepted response/event identity; reload and retries cannot award it again.
- Preserve evaluation evidence separately from accumulated fixed-gain knowledge. Reuse existing numeric tracking and event identity; do not derive award magnitude from assessment changes or add those changes to the fixed award.
- Verify normal reload/retry for new attempts through the existing architecture. Do not introduce old-record conversion or configuration-change migration requirements.
- Maintain one intentional alternative model, with a named owner and defined behavior; do not create a duplicate evaluator, speculative compatibility path, or general-purpose framework.

No AGENTS.md change is needed for this design. This plan adds the necessary implementation obligations; it does not relax the guide.

## Implementation sequence

1. Recheck the source baseline and preserve unrelated working changes.
2. Trace the existing evaluation, model tracking, target, and display owners against the settled contract: binary AI evaluation, eight independent fixed gains, initial logit(0.2), criterion 0.8, one bar with selectable conditional predictions, success-chance formula, and Confirm.
3. Extract the pure policy-aware knowledge-estimate reader, preserving disabled-unit and agent behavior.
4. Add the optional unit flag through the existing TDF registry and runtime configuration path. Reuse existing numeric tracking for the alternative model and wire modeled knowledge to the unchanged 0.8 completion criterion.
5. Implement one model-owned fixed-gain calculation and use it for both preview and eligible committed updates. Define the pure preview projection using offered options, target identity, and canonical question formats.
6. Deliver that projection through the existing app runtime/display boundary.
7. Add a dedicated presentation component beside the student menu, gated by the resolved unit option, with the Prediction button pair, central theme styling, and localized labels. Keep selected-case state local to presentation.
8. Implement provisional instructional selection and Confirm, positioned after the prediction pair. Preserve the existing submission payload, validation, accepted decision, and retry contracts.
9. Complete focused verification, required application checks, and documentation updates.

The core behavioral contract is settled. This discussion updates the plan, not application implementation, commits, pushes, CI invocations, or deployment.

## Required behavioral invariants

- The preview target is the exact Same/Next target that would be committed.
- Offering or previewing Next KC does not change the active target.
- Move assistance comes from canonical move definitions.
- Current knowledge and the preview use consistent units; logits are not directly drawn as probabilities or added to probability bars.
- Initial-state and flooring semantics match the owning model policy.
- Missing or invalid required data fails explicitly at its owner; do not invent a zero, substitute another target, or silently change model paths.
- Assessment evidence and observed gains remain unchanged by preview activity.
- Accepted choices and generated output retain their existing resume identity.
- Pure computation remains client-side through learning-component ownership.
- The widget must not expose raw learner evidence, internal rule traces, or provider credentials.

## Verification plan

The source review inspected existing tests but did not execute them or start services. Future implementation should use meaningful checks of the new contract and its interactions:

| Area | Required evidence |
| --- | --- |
| Model projection | Disabled student units and agent units preserve previous estimates; enabled student units use logit(0.2) plus their accepted format/outcome gains. |
| Configuration | True enables the widget and alternative model together only for student-selected SPARC; false/omitted preserves existing behavior; unsupported combinations fail explicitly. |
| Fixed gains | Verify all eight table entries and both conditional projections across starting knowledge values; committed updates match the observed outcome's preview. |
| Parameter independence | Change one incorrect gain independently in a test fixture and verify its correct counterpart is unchanged; no ratio or multiplication by 0.5 is enforced. |
| Assessment/update separation | Existing evaluation configuration is reused; the AI's binary result selects one fixed increment without also adding coverage-derived changes. |
| AI correctness | The AI's right/wrong result selects the corresponding fixed parameter; lack of coverage increase is not used to mark a correct response wrong. |
| Completion criterion | Modeled knowledge at or above 0.8 meets the KC criterion; progress, remaining-target selection, and completion agree without a second coverage gate. |
| Durable model state | Initialize new attempts at logit(0.2); use existing numeric tracking to award each eligible response once; reload/retry does not repeat it. |
| Move independence | Changing only instructional composition leaves both conditional gains unchanged for the same KC and format, while success chance uses the changed assistance. |
| Target semantics | Same/Next KC, completed-current-target practice, unavailable Next KC, and misconception repair resolve the exact offered target. |
| Move mapping | All sixteen composition/format pairs use the canonical assistance values. |
| Preview purity | Repeated selection changes cause no history writes, model updates, generation, or target advancement. |
| Prediction selector | Best Case displays the correct projection and Worst Case the incorrect projection; exactly one case is active after initialization. Switching cases preserves instructional choices and success probability and cannot affect the actual award. |
| Single bar | Exactly one prediction bar is rendered; changing Best/Worst Case or instructional choices updates it without adding another bar. |
| Commit boundary | Only confirmation commits the selected instruction; duplicate activation, stale options, and invalid target combinations retain current protections. |
| Control layout | Prediction pair appears directly before Confirm, to its left in the standard layout; narrow/RTL layouts preserve grouping, accessible names, focus, and selected-state visibility. |
| Recovery | Pending-menu reload and accepted-choice retry preserve identity and do not regenerate accepted output. |
| Presentation | Keyboard use, focus, screen-reader descriptions, non-color distinctions, narrow layouts, localization/RTL, central themes, and reduced motion where animation is used. |

Relevant existing suites include [`sparcStudentMoveMenu.test.cjs`](../mofacts/scripts/sparcStudentMoveMenu.test.cjs), [`sparcCompetitiveSelection.test.ts`](../learning-components/units/sparcsession/sparcCompetitiveSelection.test.ts), and the instructional cycle/runtime tests.

Run full `npm run typecheck` and `npm run lint` from `mofacts/` for implementation changes. Adding the TDF field requires `npm run generate:schemas` and inspection of generated diffs. Client-contract integration requires a supported Meteor environment. Follow current AGENTS.md authorization rules for any `npm run test:ci` invocation. No build, release, or deployment is part of this planning task.

## Compatibility and documentation

Canonical companion repositories were verified as `C:\dev\mofacts_config` and `C:\dev\MoFaCTS.wiki`, with matching environment variables. Targeted config inspection confirmed existing categorized student-policy content, including SPARC Confidence Interval.

The user has now requested an optional TDF unit boolean. Existing packages that omit it retain current behavior. Implement it through `SPARC_SESSION_FIELD_REGISTRY` in `mofacts/common/tdfFieldRegistries.ts`, including the established schema, authoring, validation, normalization, and runtime-delivery consumers. Targeted searches of application, learning-component, and config sources found no matching existing preview/gain flag under the searched names; verify the final name before adding it. Check dependent-repository compatibility without running blanket content validators on passive config storage. Existing saved data are outside this feature scope; no migration or old-record compatibility work is planned.

Update [`docs/sparc-instructional-cycle.md`](../docs/sparc-instructional-cycle.md) and the wiki's `SPARC-Instructional-Cycle-Specification.md` for the widget's meaning and any changed selection timing. Describe displayed mastery as assisted probability, while accumulated knowledge continues to own progress/completion. The wiki should describe current behavior rather than reproduce this development plan.

## Implementation readiness

No further question about gain magnitude, binary outcome scoring, initialization, completion threshold, or confirmation is open. The model rule is: initialize at logit(0.2), obtain the AI's right/wrong judgment, add the independently configured format/outcome increment, and compare resulting knowledge with 0.8. Best/Worst prediction uses the same two increments without writing state.

Final reconciliation against the conversation: student-selected units opt in through one optional boolean; false/omitted retains existing behavior; eight parameters remain independent; incorrect gains initially equal half the correct gains; gain depends on format and outcome only; AI evaluation supplies right/wrong; initialization and criterion remain 0.2 and 0.8; success chance uses evaluated ability plus assistance in logits; exactly one bar follows the embedded paper reference; Best Case / Worst Case sit immediately to the left of Confirm; prediction changes are read-only; existing tracking is reused without migration work. No resolved issue remains listed as an open question.

Engineering follow-through: resolve the existing offered target for an award, wire the existing evaluation result and numeric tracking, render an empty Mastery — bar until move and question format are selected, keep Confirm disabled until the required selections are complete, and implement the referenced bar using central theme conventions. Do not turn these implementation responsibilities into repeated requests to redefine the model. Raise only a concrete contradiction discovered in the affected runtime flow.

## Review boundary and preserved work

The review was bounded to SPARC model/assessment/selection/replay/rendering integration, relevant shared model interfaces, existing tests, and targeted companion documentation/content. It was not a whole-repository audit or runtime certification. No existing breakage or unused-code removal was established as necessary for this feature.

At review completion, application, config, and wiki branches were even with their locally recorded upstream refs; no fetch was performed. Config and wiki working trees were clean. The application had these pre-existing changes, preserved without edits:

- Modified `docs-developer/release-automation-status.md`.
- Untracked `deploy/functional-tests/production-student.mjs`.
- Untracked `deploy/functional-tests/production-student.ps1`.
- Untracked `docs-developer/canvas-lti-integration-plan.md`.
- Untracked `docs-developer/pedagogical-agent-plan.md`.

The planning-document request authorizes recording the agreed design and its review. It does not authorize application changes.

The preview label displays **Gain** or **Loss** followed by the absolute probability difference as a percentage (projected probability minus baseline, i.e. percentage points, not relative percent change). The sign of that difference determines the word and hatching direction, independently of the selected case. Logit increments remain internal model parameters.
