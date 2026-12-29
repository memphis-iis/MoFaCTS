# SPARC learner tools

The local implementation adds an opt-in nonmodal Tools disclosure beneath Progress in learner SPARC lessons. Set `"sparcTools": true` on the TDF unit (beside `sparcsession`) to enable Calculator and Dictionary. Omitting the setting or setting it to false disables both tools and leaves Progress unchanged. Administrators with diagnostics enabled can still open **Tools → Student simulator** in categorized Learning Preview units. Authored SPARC and worksheets can show Tools without an AutoTutor progress meter. Authoring previews and other unit types do not gain Tools. The setting is a JSON boolean, not a string.

## Learner behavior

- Calculator opens first. MathLive, its fonts and the full Cortex Compute Engine worker load only when Calculator is first opened. Calculate shows exact and approximate results, supports complex numbers, and offers Degrees/Radians with Degrees initially selected. Clear preserves the angle mode. Expressions are not copied into lesson answers automatically.
- English dictionary loads independently on first selection. Open English WordNet 2025 definitions include separate senses, available examples and synonyms. Lookup supports explicit forms and WordNet inflection rules; the displayed headword identifies the match. It is an English lexical dictionary, not a lesson-specific glossary.
- Closing Tools or switching tabs preserves initialized tools and current values. Moving within the same lesson visit retains them. Leaving the lesson, changing learner/attempt, or reloading clears private in-memory state. Public asset files may remain in the browser's HTTP disk cache across restarts; browser eviction and clearing can require another download.
- Tool input does not submit an answer or create a practice trial. Existing lesson clocks and deadlines continue. A calculation that exceeds its limit reports an error and permits explicit reinitialization of the same engine.
- The active MoFaCTS theme controls the panel, editor and virtual keyboard through shared CSS properties. No separate Tools theme is introduced.

## Preparation and delivery

Run application commands from `mofacts/` with the repository-pinned runtime. Normal `npm ci` runs the existing asset preparation plus `npm run prepare:sparc-tools-assets`. Workflows that disable lifecycle scripts must run that preparation command before typechecking or bundling.

The script reads the tracked, checksum-pinned archive and notices in `vendor-data/open-english-wordnet/2025/`, plus locked MathLive/Cortex dependencies. It validates source references and generates 256 lookup shards, a manifest, MathLive fonts, license notices, precompressed representations, a server inventory, and `client/generated/sparcToolsAssets.ts`. Generated outputs are ignored in Git and excluded from Docker source capture; the canonical build regenerates them. Application startup does not download or convert upstream data.

The client descriptor and server inventory are produced together. Font basenames remain unchanged inside a content-hashed directory. Dictionary files have content-hashed names. The public `/sparc-tools-assets/` mount serves only exact inventory entries with GET/HEAD, MIME types, `nosniff`, compression negotiation and immutable caching. Errors are not cached. This mount does not accept dictionary queries or learner identifiers. JavaScript and worker chunk delivery remains owned by Meteor/Rspack.

MathLive detects the KaTeX font families already registered by the application's stylesheet. Preparation verifies all 20 MathLive WOFF2 files are byte-identical to the pinned application's KaTeX files, and fails on any mismatch. Calculator readiness explicitly loads those registered faces through the browser FontFace API. This avoids a second download of identical fonts without assuming compatibility; changing either package requires the same check. The configured self-hosted MathLive font directory remains versioned, and no CDN is used.

MathLive 0.111.4 and Cortex 0.212.0 declare MIT licenses. Their added dependencies `complex.js` and `@arnog/colors` also declare MIT. The `@arnog/colors` package ships its license declaration in package metadata without a standalone LICENSE file; preparation retains that upstream metadata. Dictionary attribution retains CC BY 4.0 and Princeton WordNet notices and identifies the data reorganization.

## Ownership and verification

`ContentRouteSurface` owns the connected Progress/Tools stack outside its content revision key. Learner surfaces register their availability and already selected Progress snapshot through `sparcToolsContext`; they retain ownership of pedagogy, submission and pending-snapshot behavior. The route receives canonical attempt identity through the existing Blaze reactive props. Stale registrations cannot clear a newer surface. The editor is hidden rather than disconnected, because MathLive disposes its internal editor on disconnect.

The calculator accepts bounded mathematical expressions and rejects assignments/programs. A dedicated worker owns its engine, with an initialization deadline and independent evaluation deadline. The dictionary verifies content hashes, bounds concurrent reads and the parsed-shard LRU, and rejects excessive morphology expansion instead of returning incomplete results. Neither tool persists or logs the student's queries or expressions.

Required source checks are full `npm run typecheck` and `npm run lint`. Calculator, morphology and registration tests live beside their services; HTTP boundary tests live beside the route. Supported Meteor integration remains governed by AGENTS.md. Local browser checks use only the existing Docker watcher through `deploy/hotfix-local.ps1`; they do not qualify a release. Verify lazy network boundaries, actual editor/worker retention, Progress transitions, themes, narrow layouts, asset negotiation and browser-restart caching. Optimized deployment performance and effective deployed CSP must be checked at their own boundaries.

`node scripts/sparcTools.test.cjs` runs a synthetic real-component lifecycle/CSP
check with the existing Rspack and Playwright dependencies. It intercepts its
fixture requests without starting another application server, using no learner
records or provider calls. For the local Docker watcher/workstation split, run
`node scripts/sparcTools.test.cjs --build-only` in the pinned Linux runtime, then
`node mofacts/scripts/sparcTools.test.cjs --browser-only` from the repository root
on the workstation with its installed Chromium. Keep build-only evidence distinct
from the executed browser test. Generated fixture files stay under ignored `tmp/`.

See the [implementation plan](../docs-developer/sparc-tools-implementation-plan.md) for the complete acceptance matrix and the [theme presentation contract](theme-presentation.md) for shared presentation ownership.

## Local opt-in acceptance (2026-12-07)

The separate Species and Speciation (agent selected with tool) variant was uploaded through the localhost application and rendered with Progress, calculator exact/decimal results, and dictionary lookup. The existing student-assisted variant kept Progress with Tools hidden and no calculator worker. The generated schema accepts omitted/boolean sparcTools and rejects string, numeric and null values. The component fixture verifies activation, disabling/re-enabling, and retained state. Full typecheck and lint passed (19 existing email-package warnings); no deployment or full Meteor CI was performed.

## Whole lesson simulator

With administrator diagnostics enabled, open **Whole lesson simulator** on the lesson surface. Choose a new mock student, set the number of students and durations in seconds, then start. Each student starts at the beginning of the TDF. The browser runs the batch sequentially and can use the administrator's provider access for SPARC content. Keep the tab open while running.

Supported activities are instructions, scheduled assessments, adaptive flashcards and categorized Learning Preview. The simulator checks the lesson and referenced assessment templates before starting. Video, gaze calibration, skeleton demos and other SPARC modes are unsupported. An introductory instruction precedes its activity. Standalone instructions advance to the next unit.

The defaults are 10 seconds each for reading instruction, study, answering a question, visual support and review after an error. Correct feedback adds zero seconds. Open-ended practice defaults to 600 seconds per unit. Study consumes time without advancing the answered-trial count. Authored limits still apply. Durations are constants and do not estimate response latency.

Pause or close the panel to stop at a checkpoint. Reopen the same lesson, select the saved student and resume. Timing settings are fixed for the batch. The run preserves the randomized schedule, accepted answers, pending submission, unit cursor and elapsed time. A changed lesson or stimulus order can block resume. Download saves the selected run as JSON. The unit-specific **Tools → Student simulator** remains available for inspecting one Preview. Legacy model adjustments there apply only to runs without authored equations.
