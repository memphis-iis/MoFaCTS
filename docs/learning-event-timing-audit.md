# Learning time and simulator architecture audit

This review supports the [implementation plan](learning-event-timing-plan.md). It distinguishes observed behavior from proposed scientific changes. Source references use the inspected working trees. MoFaCTS service paths below are relative to `mofacts/client/views/experiment/svelte/services/`, model paths to `learning-components/models/adaptive-logistic/`, and PF2 paths to `workflows/simulation/shared/`.

## Breakage against the agreed behavior

### High — live advance and replay use different clocks

Follow a retrieval with first action at 8 s, submission at 10 s, corrective feedback at 11 s and advance at 16 s. One failure should be learned at 11 s. The human writer uses first action or trial end for retrieval time (`historyLogging.ts:817–832`). Advance supplies its own wall time (`pendingTrial.ts:49–52`, `unitEngineService.ts:696–701`). The model writes that time into last seen and time history (`answerUpdates.ts:69–80`). Replay orders by row time and input order and uses row time for aggregates (`mofacts/common/lib/historyReconstruction.ts:366–371,386–419`). The flashcard simulator writes the end of the entire trial including review (`lessonSimulation.ts:236–255`).

These sources differ by construction. The example is a source trace, not an observed learner session. Resolve learning time once at completion and carry it through advance and replay. Preserve original measurements. Compare the next prediction at 30 s across paths, expecting 19 s elapsed even if persistence is delayed. Repeat after a failed save and on a no-review timeout.

### High — simultaneous exposure and unseen item collapse to the same effect

With a prior exposure at the current recorded instant, the planned shifted power contributes 1. With no exposure it contributes nothing. See `probabilityCalculation.ts:43–54` and the explicit zero return in `probabilityFunctions.ts:137–143`. PF2's MoFaCTS scorer already identifies seen items but sets recency to zero for age zero and measures study through completion (`selection_algorithms.R:30–49`). Both branches are confirmed by source. This is an intentional change to predictor semantics. It does not establish a defect in standard LKT or the Wald analysis.

Check history presence at the call site, including authored equations using elapsed time directly. Compare no history, same-time history, fractional age, missing time and reversed time. Isolate PF2 work to the specialized scorer and retain the paper gate below.

## Confirmed unused code

None established. The existing selectors, SPARC simulator, experiment resolver and batch runner have distinct consumers. No removal proposed.

## Unnecessary redundancy

### Medium — two implementations of the practice budget

For a 600 s budget without display limits, Node 24.15.0 invoked `learningUnitFinished` with unit start 0 and elapsed milliseconds 599000, 600000 and 600001. It returned false, false and true. The equivalent simulator branch also uses strict greater-than (`learningUnitFinished.ts:26–40`, `mofacts/common/lessonSimulation.ts:64–72`). PF2's time budget ends at equality (`massed_practice.R:57`). The two MoFaCTS branches agree today but independently encode the boundary that must change.

Share the pure budget comparison using elapsed time supplied by each owner. Keep UI display gates, clock choice and simulated open-practice duration in their current owners. Verify both clocks at equality and a trial crossing the deadline. The probe exercised the live predicate only.

## Compatibility risks and open evidence

- **Study and format.** `learning-components/runtime/practiceEvidence.ts:1–41` requires binary correctness. `practicePrediction.ts:23–38` builds numeric responses from every entry. Replay currently appends scored flashcards only and projects SPARC assessment gains. Adding study directly would contaminate binary features. Live advance labels buttons and text broadly, while simulation computes a format and saves a coarse selection label. Verify exact cloze and true/false round trips before relying on format counts.
- **Selection.** In Node, one eligible cluster with estimates [.8, .7], both targets .8 and forceSpacing enabled returned no candidate at distance 1 and index 1 at distance 2. See `selectionPolicy.ts:47–75,93–118`, `answerUpdates.ts:81–86`, `learningSessionSelection.ts:25–72` and `mofacts/common/fieldRegistry.ts:158–165`. The tooltip alone cannot establish the full retry behavior. PF2 includes equality and uses recent trial rows (`lktsimulator_parallel.R:55–122,546–600`). Preserve the distinct authored behavior. Test the complete selection and retry path before changing adapters.
- **Clock and resume.** Human lockout initializes on instructions (`mofacts/client/views/experiment/instructions.ts:290–320`). The runner uses elapsed time, reconstructs history and samples via ambient randomness (`lessonSimulation.ts:67–89,109–132,184–259`). SPARC replay uses transition time (`learning-components/units/sparcsession/sparcStudentSimulator.ts:124–150`). Trace the actual reveal and checkpoint boundaries with fixtures before equating transitions with learning. Repeated history filtering is a potential cost, with no measured regression.
- **Whole TDF.** `mofacts/common/lessonSimulation.ts:24–57` admits Learning Preview SPARC and limited adaptive insertions. The server validates successors in the current scope (`mofacts/server/methods/sparcMockMethods.ts:162–232`). Delivery variation and experiment child identity are distinct. Test server authorization and predecessor validation across children before widening the runner.
- **Wald provenance.** Compared all 22 parsed fields in order across 864 rows of archived `paper_analysis_conditions.csv` and local `paper_rerun_wald/conditions_500participants.csv`. No differences. Each retention interval has 432 conditions of 500 students. November 18 submission records under deployment prefixes `3f042edc` and `28725ced` report LKT 2.0.0.9027. The working `lkt-release.env` specifies 2.0.0.9056. Matching manifests cannot identify the staged code, fitted models or outputs for each job. PF2 hashes enumerated simulator files (`model_roles.R:66–75`). Changing even an isolated scorer may invalidate checkpoints. A shared selector could affect every condition. Preserve the archive and resolve provenance before PF2 adoption.

## Review scope and limits

MoFaCTS main 94d358a7 began with the untracked plan. PF2 main 344e97d had local changes including the simulator, release manifest and untracked paper inputs. LKT main 0f0b559 also had local changes. Config master fec4b6c and wiki master bdabd0e were clean. Reviewed repository instructions, source paths above, targeted configuration references, local manifests and submission records. No matching exact JSON keys for masteryThreshold, masteryProbability, masteryStop or selectionPolicy surfaced in the config search. This does not rule out aliases or packaged content.

The first synthetic selector input omitted the required parameter array. The corrected probe supplied it for both stimuli. Git reported line-ending warnings in PF2. No files there were rewritten. No browser sessions, database writes, Meteor suite, R execution, cluster jobs or archived outcome reproduction were part of this source audit. End-to-end behavior and scientific parity remain open. No fixtures, processes or temporary settings remain. Only the audit and plan were written. Existing changes were preserved.
