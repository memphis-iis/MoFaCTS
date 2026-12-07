# SPARC dictionary and calculator tools implementation plan

Status: implemented locally on 2026-12-07 following the readiness review. Local source/browser verification is recorded below; no commit, deployment or release qualification has been performed.

Prepared 2026-12-06 against application source `cd211cdc`. This is the development plan; completed learner-facing guidance belongs in the canonical wiki. It does not assert that the feature is available, deployed, or verified in MoFaCTS.

## 1. Approved outcome and boundaries

Add a tools pop-up during SPARC lessons containing an Open English WordNet dictionary and a calculator using MathLive plus the full Cortex Compute Engine. Load resources on first use, cache public files across visits, and retain the initialized calculator when the pop-up closes.

The user requested this plan before implementation and subsequently authorized local implementation, starting with the worker, lazy loading and stable Progress/Tools layout. The selected libraries are installed at their planned pins. Implementation, verification, and any later release remain distinct stages. No commits, pushes, full Meteor CI invocations or deployment are authorized by this local implementation request.

Proposed implementation defaults below make the design concrete. They are identified as proposals where they resolve details the user has not explicitly specified. Do not treat the plan as permission for unrelated features.

### Scope

- One nonmodal Tools pop-up, with Calculator and English dictionary tabs, available in learner SPARC dialogue, authored SPARC, and SPARC worksheet surfaces when the unit opts in with `"sparcTools": true`. Omitted or false disables Tools without hiding Progress.
- MathLive mathematical input and virtual keyboard; full Cortex browser engine for evaluation. Do not substitute a smaller arithmetic engine or switch to Math.js after a failure.
- Self-hosted, versioned Open English WordNet data. No external dictionary API, model-generated definitions, or live CDN dependencies during use.
- Lazy resources, persistent browser HTTP caching, and retained in-memory calculator state within a lesson visit.
- Existing theme, interface localization, keyboard accessibility, and learner-state contracts.

### Outside this implementation

Graphing, step-by-step tutoring, a separate equation-solver interface, dictionary translation/audio, personalized dictionary data, saved calculation notebooks, synchronization across devices, and tool-use analytics are not included. The user subsequently requested the unit-level boolean `sparcTools` and a separate Species and Speciation (agent selected with tool) variant; these are included. No new stimulus fields are proposed. Availability outside SPARC, or restrictions for particular assessments, require a separate specification.

## 2. Current implementation and ownership

These observations are source-grounded, not runtime acceptance:

| Existing owner | Relevant behavior and consequence |
| --- | --- |
| [ContentSurface.svelte](../mofacts/client/views/experiment/svelte/components/ContentSurface.svelte) | Selects the SPARC branch and mounts either `SparcSessionSurface` or a keyed `SparcWorksheetSurface`. A tools host placed only in the former would omit worksheets; a host inside the worksheet page key would reset on page changes. |
| [SparcSessionSurface.svelte](../mofacts/client/views/experiment/svelte/components/SparcSessionSurface.svelte) | Owns dialogue/ordinary SPARC presentation and connects active-learning timing. Tools must not submit through its response events or alter accepted instructional content. |
| [SparcAutoTutorProgress.svelte](../mofacts/client/views/experiment/svelte/components/SparcAutoTutorProgress.svelte) | The user-selected interaction reference: upper-right native disclosure with themed summary/chevron. Tools sits immediately beneath it, retaining its lazily mounted content on close. |
| [sparcActiveLearning.ts](../mofacts/client/views/experiment/svelte/services/sparcActiveLearning.ts) | Activity depends on content readability, document visibility, and focus. Do not create a second learning clock. |
| [poseTracking.ts](../mofacts/client/views/experiment/svelte/services/poseTracking.ts) and [poseTrackingWorker.ts](../mofacts/client/views/experiment/svelte/services/poseTrackingWorker.ts) | Establish an existing `new Worker(new URL(..., import.meta.url))` build pattern, generation checks, and explicit disposal. Reuse those architectural conventions without coupling calculator work to pose tracking. |
| [rspack.config.js](../mofacts/rspack.config.js) | Owns client bundle splitting. Dynamic imports must remain outside startup/vendor chunks that the lesson fetches eagerly. Inspect actual output and network requests. |
| [prepareMediaPipeAssets.cjs](../mofacts/scripts/prepareMediaPipeAssets.cjs) and [package.json](../mofacts/package.json) | Establish reproducible copying of pinned dependency assets during preparation. Extend the existing lifecycle rather than replacing its steps. |
| [theme-presentation.md](../docs/theme-presentation.md) | Central theme properties and shared application CSS own appearance. Bridge these into MathLive's supported styling hooks. |
| [interfaceI18nResources.ts](../mofacts/client/lib/interfaceI18nResources.ts) | Owns platform labels and translations. Dictionary content remains English independently of interface locale. |
| [dynamicAssetsRoute.ts](../mofacts/server/runtime/dynamicAssetsRoute.ts) | Already uses immutable caching for its own authored asset contract. This is not automatic authority to put dictionary data in learner-upload storage or reuse its routes. |

Bounded searches found no existing tools configuration, dictionary lookup implementation, or MathLive/Cortex application dependency. Config content mentions calculators in instructional text; that is not an implemented calculator contract. Both canonical companion repositories exist and their environment mappings match. No content migration is needed: existing TDFs remain tools-disabled, and a separate opt-in variant is stored in the canonical config repository.

Application UI, static resource preparation, worker integration, and lifecycle ownership remain in `mofacts/`. The tools perform no pedagogical inference; do not add a unit engine or move general calculator UI into `learning-components/`.

## 3. Learner interaction contract

Proposed defaults:

1. Show a second disclosure widget immediately beneath the upper-right SPARC Progress widget, as requested on 2026-12-07. Use `SparcAutoTutorProgress.svelte`'s native `details`/`summary`, chevron, spacing, theme, and click-to-expand conventions, not the general learning-progress sidebar. Keep the two disclosures in one stable, CSS-laid-out upper-right stack so expanding Progress moves Tools beneath it rather than overlapping it. On SPARC surfaces without Progress, Tools occupies the same upper-right stack alone. Do not expose it in authoring previews or unrelated unit types.
2. On first opening, select Calculator. Fetch the calculator editor, fonts, and engine only then. Fetch dictionary resources when the English dictionary tab is first selected, and lookup data only when needed. The small panel shell may be part of normal application code.
3. The disclosure is nonmodal: students can refer to the lesson and return to its answer field. Use native disclosure semantics with a labelled inner region, a Close button, and appropriate controls relationships; no modal dialog role or focus trap. After first activation, keep its contents mounted while the disclosure is closed. Both widgets may remain expanded; cap their combined height and allow the content areas to scroll on narrow screens.
4. Remember the selected tab, dictionary query/results, expression, and result while closing/reopening or switching tabs within the lesson visit. Closing hides the panel and virtual keyboard; it does not destroy the editor, worker, or loaded dictionary data.
5. Escape first closes an active MathLive menu/keyboard according to its supported interaction contract; otherwise it closes Tools. Restore focus to the opener on close. Hidden content must not remain keyboard-focusable or exposed as active controls to assistive technology.
6. Handle Enter inside dictionary/calculator input locally. Tool typing, calculator keyboard clicks, and evaluation must never submit a learner answer, increment a trial, start answer-response timing, or advance a lesson. Trace global listeners as well as Svelte event handlers.
7. Use a compact floating panel on desktop and a viewport-fitting panel on narrow screens. Ensure the MathLive keyboard is above the panel/background in the intended layer, does not trigger outside-click closure, and leaves the editor/result visible. No dragging or resizing controls are required.
8. Each tool has its own loading and error state. A dictionary outage must not disable a ready calculator or the lesson. Announce readiness/errors accessibly; do not move focus when a background import finishes after the panel was closed.

No automatic transfer of calculated values into the learner response is planned. A student may select/copy text using normal browser behavior.

## 4. Lifetime and identity

Place the tools lifetime owner in `ContentRouteSurface.svelte`, outside both its `$contentSurfaceRevision` key and its unit/calibration conditional branches. `contentRoute.ts` mounts this route surface for the content visit; `unitProgression.ts` deliberately restarts its child `ContentSurface` when moving between units on `/content`. Do not put the retained editor or worker inside that keyed child.

The route owner owns one stable shared upper-right widget stack outside the keyed/conditional lesson content. Render Progress above Tools in this container, using ordinary CSS layout between the disclosures. The stack is positioned relative to the shared lesson layout; do not introduce a portal, DOM reparenting action, per-renderer placement anchors, or a JavaScript overlay-positioning loop. Once initialized, the MathLive element remains connected in this container until the lesson owner is disposed or its identity changes. Hide/inert the container during non-SPARC content; do not detach it. MathLive 0.111.4 disposes its internal editor in `disconnectedCallback()` and reconstructs it on connection, so preserving only the DOM element or its value would not meet the initialized-editor retention contract.

### Verified Progress data flow and planned presentation boundary

Source inspection on 2026-12-07 confirmed that `SparcSessionSurface.svelte` merges authored/initial node values with runtime values, builds `currentAutoTutorProgressSnapshot` through `buildSparcAutoTutorProgressSnapshot()`, then selects `autoTutorProgressSnapshot` through `selectSparcAutoTutorProgressSnapshotForRender()`. The selector preserves `pendingAutoTutorProgressSnapshot` while `dialogueSubmitPending` is true. The existing `SparcAutoTutorProgress.svelte` receives only that selected snapshot; it has no learner-action callbacks or engine access, and owns only local disclosure state plus formatting/localization. It currently renders only in AutoTutor dialogue mode. Keep snapshot derivation, submission handling, completion decisions and pending-snapshot selection in their existing owners; move only the learner-route presentation.

Use a route-scoped Svelte context with a small typed registration/update/unregister contract. Publish SPARC availability, existing presentation identity, and the already selected `SparcAutoTutorProgressSnapshot` (or an explicit absence of Progress for authored/worksheet surfaces). Do not pass engines, mutable node maps or calculation callbacks to the stack, duplicate progress calculations there, or introduce a global store. The route supplies the provider; learner surfaces explicitly participate in that presentation mode. Preserve existing standalone/preview Progress presentation where applicable, with no Tools registration in authoring previews; this is an explicit rendering context, not a missing-provider recovery path.

Only the current registration may update or unregister the stack: give each registration an owner token so teardown or asynchronous work from an old keyed child cannot clear a newer surface. Unregistering clears displayed Progress and hides the stack while retaining Tools. A new active surface publishes its own snapshot; never show the previous page's Progress during the gap. Key/reset Progress's disclosure state at its existing surface lifetime boundary, independently of the retained calculator. Use existing user/lesson/attempt and surface identities rather than inventing another persisted identity.

The current `keepHistoryClearOfProgress` action queries a sibling summary through `viewport.parentElement`, then uses ResizeObserver/MutationObserver measurements to keep the first heading and student controls clear. Moving Progress invalidates that query. Replace that specific DOM lookup with the route-owned stack's explicit element reference and adapt the existing clearance logic to both disclosures and their occupied bounds, including toggle/resize and unregister cleanup. Measurement may adjust lesson-content clearance; it must not reposition or reparent widgets. CSS owns stack position, ordering, width and scrolling. Verify long headings, first student controls, expanded panels and narrow screens without changing chat scroll/reveal behavior. The route owner's destruction disposes all tools and registration/measurement listeners.

Use the route's existing root lesson identity, authenticated user, and canonical learning-attempt identity (`attemptIdentity.ts`) for reset decisions. A brief child-unregistered interval during unit advancement is not an attempt change. Register only after the existing attempt identity is available; do not invent IDs or use a transient missing value as a new scope. An actual identity change clears tools immediately. Add a focused test covering child unregistration/remount and account/attempt changes.

| Transition | Required behavior |
| --- | --- |
| Tools never opened | No MathLive, Cortex, math-font, or WordNet resource requests. |
| First Calculator opening | Create one editor and one worker-owned engine after lazy imports; report loading until genuinely ready. |
| Close or switch tabs | Preserve initialized components and draft values; hide keyboard and remove hidden interaction. No new evaluation starts while hidden. |
| Reopen | Reuse the same editor/worker identities and expression/result. No repeat initialization or asset requests. |
| Change SPARC question/page within the same lesson visit | Preserve tools state. Do not place the host under the per-page worksheet key. |
| Temporarily show non-SPARC content in the same lesson visit | Hide Tools and keyboard; do not expand availability to that unit. Keep the owner until the lesson visit ends. |
| Navigate away from the lesson, finish the visit, log out, or change learner/lesson/attempt | Dispose editor/listeners, terminate worker, and clear private in-memory query/expression state. Browser-cached public assets remain. |
| Reload, close browser, or restart computer | Initialize fresh in-memory tool state on next use; reuse cached public files when present. No promise to restore the prior expression. |

Async completions must check their owning lifetime before updating UI. An import that finishes after close may complete initialization without reopening or stealing focus. An import/evaluation that finishes after disposal must not update the next learner's state. Use the owner's lifecycle and bounded request identifiers, not shared global learner data.

## 5. Calculator design

### Dependencies and presentation

Start from the measured pins: `mathlive@0.111.4` and `@cortex-js/compute-engine@0.212.0`, with lockfile integrity and transitive-license review. Recheck advisories and exact compatibility at implementation time; a version change invalidates the corresponding size/startup measurements. No other math dependency is planned. Existing KaTeX renders math but does not supply the requested editor/evaluator.

Use a small Svelte adapter around the documented MathLive web component. Read the expression as LaTeX. Serve the package's own fonts at an explicit same-origin, versioned URL; do not assume existing KaTeX fonts are interchangeable. Keep sounds disabled, as in the benchmark. Avoid implicit CDN resolution or a second automatic Compute Engine instance from MathLive's expression helpers; test network behavior and use the supported editor configuration plus its text value.

The user selected these behaviors on 2026-12-07: **exact result plus decimal approximation**, a **Degrees/Radians switch initially set to Degrees**, and **complex-number support**. Controls are the expression field, MathLive virtual keyboard, angle switch, Calculate, Clear, and labelled Exact/Approximate result lines. No separate graphing, solve, or step-by-step controls are included.

Use the engine's supported angular-unit configuration, not string substitution of trigonometric names. Preserve the angle setting across hide/reopen; Clear removes the expression/results but keeps the selected angle mode. A mode change invalidates the displayed result until Calculate is pressed again. Explicit angular quantities must follow documented engine semantics and be covered in tests; do not apply conversion twice.

Use 20 decimal digits of engine precision and display approximations rounded to 12 significant digits, trimming trailing zeros. Apply the same rule independently to real and imaginary components. Display exact integers without an approximation marker; other finite approximations use the approximate label. Exact means an engine-produced exact representation: if the engine cannot establish one for an approximate input/result, show “Exact result unavailable” rather than labelling a rounded decimal exact. Use scientific notation for nonzero magnitudes below 1e-6 or at least 1e12. Unbound symbols return the symbolic result with “No numerical value”; invalid syntax produces an input error. Undefined/nonfinite arithmetic receives an explicit “Undefined or non-finite result” message, not an ordinary numeric answer. Do not evaluate on every keystroke.

| Expression and mode | Exact result | Approximate/result behavior |
| --- | --- | --- |
| `1/3` | `1/3` | `0.333333333333` |
| `sqrt(2)` | `sqrt(2)` | `1.41421356237` |
| `sqrt(-1)` | `i` | Complex result `i` (zero real component omitted) |
| `1/0` or `0/0` | No finite exact result | Explicit undefined/nonfinite message |
| `x+1` with no binding | `x+1` | No numerical value |
| `sin(30)`, Degrees | `1/2` | `0.5` |
| `sin(pi/2)`, Radians | `1` | `1` |

Equivalent canonical exact expressions are acceptable; exact string spelling is not a mathematical correctness test. These examples are implementation acceptance requirements, not claims that all have been exercised in the isolated CSP check.

### Worker and resource bounds

Use the full public Compute Engine entry inside a dedicated client worker. Keep one initialized engine for the lesson visit; do not import the full engine again into the UI thread. Send LaTeX and a request identifier to the worker, and return bounded display data or a typed error. Use the library parser/evaluator, not JavaScript `eval`, `new Function`, or compiled expressions. The first-version calculator accepts mathematical expressions, not persistent assignments, user-defined programs, or arbitrary loops; reject those constructs explicitly before evaluation. Do not add a server computation method.

Proposed initial limits, to verify with representative expressions: 4,096 input characters, 20,000 output characters, one evaluation at a time, and a two-second evaluation deadline after engine readiness. Initialization has a distinct loading deadline; it must not consume the calculation deadline. These are implementation constants, not new author-facing settings. Use supported engine execution limits as well as a main-thread deadline that can terminate a stuck worker.

On timeout, preserve the typed expression, terminate the affected worker, show an explicit calculation-limit error, and offer deliberate reinitialization/retry of this same engine. Never switch to server evaluation or another math library. A routine panel close retains a healthy worker; a crash/timeout is an explicit recovery boundary. Changing an expression or disposing the owner invalidates stale results. Clear resets any engine bindings as well as the visible expression/result, so hidden variables cannot affect later calculations.

Retaining a worker changes startup relative to the earlier main-thread prototype. Re-measure the integrated design; the previous timings are a baseline, not a worker performance guarantee.

## 6. Open English WordNet delivery

### Source and licensing

Initial dataset: the standard **Open English WordNet 2025 edition**, excluding Plus/Namenet. The archive was downloaded and inspected on 2026-12-07: `https://en-word.net/static/english-wordnet-2025-json.zip`, 9,986,555 bytes, SHA-256 `7d749f6e2c39e6970e4997839dcf6e42fd281f3c2fae0171d2192bae8cfa4b51`. Never fetch `latest` during build/startup. Preserve both Open English WordNet CC BY 4.0 and underlying Princeton WordNet notices. Display a concise source/license link in the dictionary and identify that MoFaCTS has reorganized the data for lookup.

The conversion retains upstream definitions and senses. It does not rewrite definitions using an LLM, merge distinct senses, imply frequency ranking absent source evidence, or promise exhaustive specialist coverage. WordNet is a general English lexical resource, not an authored lesson glossary.

### Deterministic public data pipeline

Track the exact source archive at `mofacts/vendor-data/open-english-wordnet/2025/english-wordnet-2025-json.zip`, together with its provenance JSON and upstream license notices. This intentional approximately 10 MB licensed build input is not a learner upload or a generated dump. Add a narrowly scoped ignore exception if required. A normal clean checkout then contains its input without a new artifact service or credential. Use existing JSZip plus Node built-ins in `mofacts/scripts/prepareSparcToolsAssets.cjs`; expose `npm run prepare:sparc-tools-assets` and append it to existing postinstall preparation, preserving WebGazer/MediaPipe steps. Verify the source checksum before conversion. Application startup performs no acquisition or conversion.

Generate fonts, dictionary manifest/shards and precompressed variants into ignored `mofacts/private/sparc-tools-assets/`, with a generated URL-to-file inventory; include them in Meteor's build. The current Docker build invokes `meteor npm ci`, so its normal postinstall must produce the same files as local preparation. Checks that deliberately disable lifecycle scripts must invoke the named preparation command explicitly before bundling. Validate both paths during implementation. Package locks, preparation source, source provenance, licenses and the pinned archive are tracked; generated assets are not manually edited.

The same preparation step generates a small client-importable TypeScript asset descriptor at `mofacts/client/generated/sparcToolsAssets.ts` (ignored generated source, not an emitted JavaScript twin). Its public contract contains only the dictionary manifest URL and MathLive font-directory URL. The dictionary manifest owns shard URLs; the server inventory owns file paths, MIME types and encoding variants. Derive all three outputs from one in-memory preparation inventory; never hand-maintain parallel URL lists or discover asset versions through a runtime API. Publish outputs only after input/hash/reference validation succeeds, and validate descriptor-to-inventory consistency before bundling. Missing or inconsistent outputs fail preparation/build. Include this output in clean-checkout, lifecycle-disabled preparation and determinism checks. Reading/importing the descriptor performs no network requests and imports no tool runtime; each tool consumes its URL only at its approved lazy-loading boundary.

Copy the pinned MathLive package's font assets without maintaining a second hard-coded filename list. Preserve upstream basenames under a directory identified by a deterministic hash of the sorted relative paths and file contents, for example `/sparc-tools-assets/mathlive-fonts/<content-hash>/KaTeX_Main-Regular.woff2`. Set the supported `MathfieldElement.fontsDirectory` to that generated directory before editor initialization. MathLive constructs fixed font basenames internally, so do not independently hash/rename font filenames or patch its loader. Package upgrades regenerate the directory identity whenever the font set or bytes change. Retain applicable font notices with the prepared assets.

Integration finding: MoFaCTS already registers all KaTeX font families, so MathLive's supported loader detects and reuses them instead of fetching its configured directory. All 20 pinned MathLive WOFF2 files were compared byte-for-byte with the application's KaTeX files and are identical. Preparation now enforces that equality and fails if an upgrade breaks it. Calculator readiness explicitly loads the registered faces through FontFace.load(), rather than assuming document.fonts.ready loads unused faces. This is verified asset reuse, with no vendor patch or CSP relaxation. The versioned self-hosted MathLive font directory remains configured.

The inspected archive has 73 JSON files: `entries-*.json` map headwords to part-of-speech objects containing `sense` references and optional string-array `form`/pronunciation data; the other files contain synsets with definition arrays, examples and member lists. Inspection counted 128,009 distinct headword keys, 135,969 headword/POS entries, 185,129 sense references, and 107,558 synset records, with zero unresolved referenced synsets. Do not replace archive-derived counts with the website's summary statistics, which differ in synset count.

The script creates static browser-readable lookup shards and a small manifest. Proposed scheme: normalize lookup keys deterministically, hash each UTF-8 key with SHA-256, and use its first byte to select one of 256 shards. Bundle each key's display entries with the needed definitions/examples/synonyms so a lookup does not walk a remote graph. The manifest identifies the dataset and exact hashed asset names. Do not fetch the entire dictionary on Tools opening.

Normalize Unicode to NFC, trim/collapse whitespace, apply consistent English case folding, and reconcile source underscore-separated phrases with spaces. Preserve accents and meaningful hyphens. Index explicit inflected forms present in the chosen upstream release. The inspected archive contains `form` arrays for 3,084 headword/POS entries: these handle cases such as children/child and went/go, but do not list every regular inflection (dogs has no direct key).

The user approved regular-inflection support on 2026-12-07. Implement WordNet's documented Morphy lookup contract: exact matches, explicit exception forms, then POS-specific detachment candidates checked against actual dataset entries. Preserve all valid ambiguous matches rather than silently choosing one; display the matched headword alongside the student's query. Treat phrase morphology according to the documented collocation rules, with bounded candidate generation and tests for unsupported phrases. This is named morphological lookup, not an error-recovery substitute or fuzzy spelling correction. Unknown words remain unknown. Cite the official Morphy rules and retain them as tested source-owned logic; no new stemming dependency is necessary.

Inspect collisions after normalization and combine their genuine source entries deterministically; never overwrite one entry with another. Validate that every retained sense reference resolves and that no definitions are silently dropped. The exact source form fields and example availability must be established from the downloaded archive.

Retain 256 hash shards: a temporary full-archive projection with headword/POS, sense IDs, definitions, examples, synonyms and explicit forms produced 131,094 normalized lookup keys; its largest shard was 225,828 raw bytes, 64,532 gzip bytes, or 60,374 Brotli bytes. Totals were 14,135,359 gzip bytes and 13,285,224 Brotli bytes, fetched incrementally rather than on opening. These are measured projection sizes, not finalized production artifacts. The 256 KiB compressed per-shard ceiling has substantial headroom; recheck it after final serialization and morphology integration. Do not silently truncate vocabulary.

Bound the client LRU to at most eight parsed shards and at most 4 MiB of their decoded JSON source bytes, evicting until both limits hold. Parsed JavaScript heap size is not equal to JSON bytes and must be measured separately. HTTP cache retains evicted public files for later visits. Coalesce requests within the dictionary owner, process morphology candidates with at most two concurrent shard requests, and cap each query at 32 distinct shard fetches. If phrase candidates exceed the bound, report that the query needs a base form rather than silently returning an incomplete set. Validate this bound against the final documented algorithm.

Generated output belongs to the documented asset build path and is ignored where appropriate. Keep converter source, provenance, and license files in intentional tracked locations; do not edit generated shards by hand. Missing source inputs, checksum mismatches, or unresolved sense references fail the preparation step explicitly. Extend the owning build/preparation workflow and its documentation; preserve existing asset preparation commands.

### Lookup UI

On first Dictionary tab opening, load its UI/client and manifest. Search on explicit submission, with a bounded query length (proposed 256 characters). Retrieve the required public shard and reuse it in memory; HTTP caching covers later visits. Render headword, part of speech, separate senses, definitions, and available examples/synonyms as text. Preserve source ordering where meaningful; otherwise use deterministic ordering without claiming relevance ranking.

Distinguish blank input, no matching entry, loading, unavailable data, and corrupt/incompatible data. A failed request offers an explicit retry for the same dataset. Guard against an old query completing after a newer query. No external service substitution. Bound rendered results with an accessible way to reveal remaining genuine entries rather than dropping senses.

Keep query text out of server methods, analytics, and diagnostics. Static hash-shard requests need no learner identifier or raw query; normal access logs may reveal shard access, so do not claim that requests disclose nothing. Cache only public definitions/assets, never personalized queries/results keyed by learner.

## 7. Lazy loading and persistent caching

Use dynamic imports for each tool's runtime and a worker chunk for Cortex. Browser module caching and a single tools owner prevent repeated initialization; avoid additional cross-session singleton state. Verify that type imports stay type-only and no static import pulls the math engine into the initial lesson bundle.

Use content-addressed URLs: content-hashed filenames for generated JavaScript, dictionary manifest and shards, and a content-hashed directory with upstream filenames for MathLive fonts. Serve immutable public assets with `Cache-Control: public, max-age=31536000, immutable`, correct MIME types, and supported Brotli/gzip compression with correct content negotiation. A release references new URLs for changed content through its generated descriptor and normal JavaScript build; never overwrite bytes behind an immutable URL. The HTML/app bootstrap must continue to discover the current release normally.

Delivery decision: retain Meteor/Rspack's owning paths for JavaScript and worker chunks. Serve generated font/dictionary files through one narrowly registered app-owned public static mount, `/sparc-tools-assets/`, implemented in `mofacts/server/runtime/sparcToolsAssetsRoute.ts`. This is file delivery, not a dictionary query API: only exact manifest-inventoried URLs, no raw word parameters, no authentication or learner data, and no directory traversal. Use the existing HTTP registration and verification catalog conventions. The handler reads build-owned private assets, permits GET/HEAD, sets correct MIME, `nosniff`, immutable caching for successful content-addressed responses, and `Vary: Accept-Encoding`; select precomputed br/gzip/identity according to accepted encodings, with correct Content-Length and HEAD semantics. Unknown files/methods receive explicit non-cacheable errors. Do not use the uploaded-content CDN route or rely on proxy behavior to establish this contract.

The self-hosted Caddy example currently enables zstd/gzip, not Brotli; precompressed app asset responses avoid requiring a proxy module change. Do not relabel the prototype's Brotli JavaScript measurements as guaranteed deployed chunk transfer sizes: measure Meteor/Rspack chunk headers and actual compression during integration. No live proxy edits or infrastructure additions are part of this planning work.

Do not add a service worker, Cache Storage layer, or IndexedDB mirror just to duplicate HTTP caching. Disk-cache retention usually survives browser/computer restarts but is best effort: private browsing, eviction, user clearing, and version changes can require another download. No full-offline lesson guarantee is added. Persistent asset cache and retained live calculator instance are different contracts.

Old-version decision: the running image serves only its packaged asset inventory; this feature adds no cross-release retention service. An old tab may continue using already loaded/cached tools, but an unavailable old chunk, manifest or shard produces an explicit tool-version-unavailable message. Never substitute new data under an old manifest or auto-reload the lesson. Tell the learner to finish or save the current response before deliberately reloading; the error itself leaves the lesson and draft untouched. Use the app's existing deliberate reload behavior, without inventing durable draft storage. Missing generated assets in the current build fail preparation/integration acceptance rather than being treated as an acceptable old-tab condition.

## 8. Security, timing, and presentation gates

### CSP and asset behavior: early implementation gate

MathLive documents dynamic-style requirements. MoFaCTS deployment examples distinguish `style-src` from `style-src-attr`; allowing inline style attributes does not automatically allow dynamically inserted stylesheet elements. A focused check on 2026-12-07 used the exact CSP from `deploy/Caddyfile.self-hosted.example` as an HTTP response header, with external same-origin harness scripts and no extra allowances. Chromium 148.0.7778.96 loaded MathLive 0.111.4 and Cortex 0.212.0, all 20 fonts, displayed the virtual keyboard, and evaluated `1/3+2` correctly, with zero security-policy violations or page errors. The mathfield used five adopted stylesheets. The screenshot was inspected and the editor/keyboard were visible.

Decision: use the package's supported constructed/adopted stylesheet path and normal supported CSS hooks, with no CSP relaxation or package patch. This resolves the demonstrated Chromium feasibility question; it is not deployed acceptance or proof for every supported browser. Integrated tests still cover the worker, all supported browsers, actual app/proxy headers, theme customization, keyboard menus and reopening. If those fail, report the concrete unsupported path; do not silently broaden policy or insert a custom renderer.

Use supported library facilities for compliant style delivery and existing application sanitization where applicable. Do not silently add broad `unsafe-inline`, `unsafe-eval`, external CDN hosts, or permissive worker policies. If compatibility requires a policy change, identify the exact requirement, owning policy, security implications, and supported solution for review. Failure of this gate is a visible design blocker, not permission for an ad hoc renderer or policy bypass.

Render dictionary text safely and sanitize any formatted result through the existing appropriate math-rendering boundary. Restrict unnecessary HTML/link-capable MathLive commands. Keep worker inputs/outputs bounded. New dependencies require the normal advisory/license checks; the selected-package approval does not extend to unrelated packages.

### Timing and histories

Proposed default: preserve the existing active-learning clock behavior. Tool use while the lesson remains readable, visible, and focused continues within the same lesson interval. Do not pause the clock merely because the pop-up opens; do not count tools as a separate learning interval or generate answer/history records. Existing timeout deadlines remain in force; opening Tools does not reset or extend them.

Verify that tool keystrokes do not trigger the learner response-duration start or answer submission listeners. If an existing question deadline expires with Tools open, normal lesson behavior must still run coherently. Tool-use tracking or a different timing definition is a separate research decision, not an implicit part of this change.

### Accessibility and localization

**Required theme integration, reiterated by the user on 2026-12-07:** the active MoFaCTS theme owns the entire Tools experience. Follow the existing Progress widget, SPARC controls, and shared page presentation patterns. Do not introduce a separate tools theme, hard-coded light/dark palette, theme selector, or copied theme definitions.

`mofacts/client/lib/themeRuntime.ts` remains the runtime owner. Reuse shared roles in `mofacts/public/styles/classic.css` and put the SPARC tools presentation rules in the existing `mofacts/public/styles/instructional-content.css`; learner components supply semantic markup rather than independent component stylesheets. Reuse existing properties before considering any new theme property.

Cover the disclosure header/chevron, tabs, dictionary search and results, source attribution, calculator input and exact/approximate results, buttons, angle switch, loading/error/disabled states, borders, rounding, spacing, typography, shadows, selection, hover, and visible focus. Examples of existing roles to reuse are `--app-text-color`, `--learning-card-surface-color`, `--border-color`, `--app-primary-action-surface-color`, `--app-primary-action-text-color`, `--app-state-focus-ring-color`, and the shared spacing/radius properties. Match foreground/background pairs as existing pages do.

Map MathLive's supported CSS custom properties and exposed styling hooks to those same live MoFaCTS variables. This includes its shadow-DOM editor, virtual keyboard, keycaps, menus, selected keys, and focus/selection states. Its keyboard may be mounted outside the Tools subtree, so place the theme bridge at its actual documented host as well. Do not patch vendor CSS or assume that theming only the outer panel is sufficient. Math glyph fonts may remain the pinned MathLive assets required for correct notation; surrounding text, sizing, colors, and controls follow MoFaCTS. Theme changes must update an already initialized or hidden calculator without destroying its instance or losing the expression.

Verify Default, Dark Industrial, Whimsical Refined, Imperial Dark, and one custom-property variation. Test a theme change while Tools is open and while it is closed followed by reopening, including the virtual keyboard/menu. Also check narrow viewport, zoom, contrast, reduced motion, keyboard-only operation, and screen-reader labels/announcements. Maintain visible focus and accessible tab semantics without trapping users in a nonmodal panel.

Translate platform labels/errors through the existing locale resources. Keep the dictionary visibly identified as English. Do not infer its language from UI locale, authored content language, answer language, speech recognition, or text-to-speech. Verify mathematical input/output conventions explicitly; no silent locale-dependent reinterpretation of decimal separators.

## 9. Implementation sequence and proposed files

Names below are proposed owners, not pre-existing files. Repeat adjacent-concept searches before adding them and consolidate with a genuinely equivalent owner if found.

| Phase | Work and deliverable | Exit condition |
| --- | --- | --- |
| 1. Verify integration contracts | Reuse the resolved source, CSP, asset-delivery, and output decisions. Verify exact dependency availability, full-engine worker bundling, MathLive editor-only behavior, and the route-level ownership contract in the application. | No unresolved policy bypass, source ambiguity, or unsupported runtime requirement. |
| 2. Prepare licensed assets | Add exact dependency pins and lockfile changes; deterministic font/WordNet preparation and notices; ignored generated paths; integrate preparation in existing development/CI/build owners. | Repeat preparation produces identical hashes; missing/corrupt inputs fail; source/sense validation and size measurements recorded. |
| 3. Build tool components | Add `SparcToolsPanel.svelte`, `SparcCalculator.svelte`, `SparcDictionary.svelte` under the existing experiment Svelte components; a small MathLive adapter if it improves ownership. | Each tool loads independently, has explicit readiness/errors, and keeps state on hide/tab switch. |
| 4. Add client services | Add `sparcCalculator.ts` / `sparcCalculatorWorker.ts` and `sparcDictionary.ts` under experiment services, with a small tools lifecycle owner only if needed. | Bounded messages/evaluation, deterministic lookup, correct identity/disposal, no server computation or learner data persistence. |
| 5. Wire SPARC surfaces | Own the stable Progress/Tools stack in `ContentRouteSurface.svelte` outside the content revision key; publish selected Progress snapshots and availability through route-scoped registration. Adapt existing content clearance to the explicit stack reference. Add shared theme CSS and platform strings. | Dialogue, authored SPARC, and worksheets work without changes to answer, timing, page, or resume semantics; unit transitions retain the connected editor and worker. |
| 6. Verify and document | Focused tests, full required app checks, supported browser integration, integrated performance/cache measurements, and wiki behavior guidance. | Acceptance matrix below passes; unavailable verification boundaries remain explicit. |

Expected additional source owners: a dedicated asset-preparation script in `mofacts/scripts/`, intentional vendor-data/provenance and public license files, `.gitignore`, package scripts, and narrowly scoped static-serving/build configuration if required. The approved `sparcTools` TDF unit key belongs in the field registry and generated schema; the requested lesson variant belongs in the canonical config repository. No collections or migrations are needed.

## 10. Verification and acceptance

Select this finite set before implementation. Repeat a completed check only when relevant inputs change, it fails, or a later boundary requires fresh evidence.

| Check | Required evidence | Invalidated by |
| --- | --- | --- |
| Dependency/data provenance | Exact package pins, lockfile integrity, licenses, OEWN archive checksum, conversion inventory and reference validation. | Package/source/converter changes. |
| Preparation determinism | Two preparations yield identical asset hashes, client descriptor and server inventory; descriptor URLs resolve to that inventory; upstream font basenames survive under the hashed directory. Clean-checkout and lifecycle-disabled build paths prepare required outputs; no startup upstream downloads. | Preparation or source changes. |
| Lookup correctness | Ordinary words, multiple senses, explicit forms, regular inflections, ambiguous base forms, phrases, normalization collisions, scientific lesson terms, genuine no-entry cases, cache eviction, and candidate-limit errors. Retain source examples as fixtures. | Converter, morphology, normalization, lookup, or dataset changes. |
| Calculator correctness and limits | Exact/decimal acceptance examples, complex values, degrees/radians and mode changes, fractions, precedence, powers, roots, logs/trig, invalid input, unevaluated/nonfinite results, output limits, timeout, Clear, and stale-result suppression. | Engine, adapter, formatting, limits, or worker changes. |
| Lazy boundary | Fresh browser trace shows no tool engine/fonts/data before opening; Calculator does not fetch WordNet; the dictionary client has no dependency on calculator initialization; repeat actions create no duplicate workers. | Imports, chunks, host lifecycle, or build changes. |
| Retention and privacy | Actual editor initialization and worker identity, not only element identity or restored values, survive close/reopen, tab/page transitions, child unregistration/remount and temporary non-SPARC content. Exit/logout/account/attempt switch clears live state. Hidden controls cannot receive focus; stale registrations cannot clear a new surface. | Lifecycle, identity, visibility, or routing changes. |
| Lesson regression | Dialogue, ordinary SPARC, and worksheet typing/submission, progress, page navigation, timeout, learning clock, and saved lesson resume remain correct. Progress retains pending-submission snapshot behavior, clears on surface unregister, and resets its disclosure at the existing surface boundary. Stack clearance protects long headings/student controls; standalone previews retain existing Progress and never gain Tools. | Host wiring, events, timing, or response changes. |
| CSP/security | Actual supported browser CSP permits intended code/fonts/styles/workers with no new violations or unexpected external requests; query/expression not leaked into application logs. | Dependencies, rendering, worker, routes, or policy changes. |
| Accessibility/UI/theme | Keyboard, focus/Escape, virtual-keyboard layering, narrow viewport, zoom, all four bundled themes and a custom-property variation, live theme changes with Tools open/closed, translations and announcements. Verify MathLive editor/keyboard/menus as well as the panel, without recreating the retained calculator. | Markup, shared CSS, theme bridge/runtime, localization, MathLive changes. |
| Cache behavior | Verify response headers/compressed bytes and zero asset-body transfer on a cached new page. Repeat with a persistent browser profile after fully exiting/relaunching the browser. Test changed-version URLs and deliberate cache clearing. | Asset URL/header/build/proxy changes. |
| Integrated performance | Five cold and five warm runs on desktop and the same 4x CPU/10 Mbps/80 ms simulation; measure first result plus fonts/keyboard readiness, same-page reopen, worker memory/lifetime, and dictionary manifest/shard cost separately. | Relevant code, data, worker architecture, build, or serving changes. |

Proposed performance acceptance targets: no tool payload before use; no extra tool asset downloads or engine reinitialization on same-page reopen; median same-page reopen at most 200 ms on the benchmark desktop; integrated cold startup no more than 25% slower than the recorded 0.52 s desktop / 3.24 s simulated baseline under matching conditions, unless a measured explanation is reviewed. These are targets for review, not claims that the unimplemented worker design already meets them. Measure actual mobile hardware before making phone performance claims.

Required commands after implementation: full `npm run typecheck` and `npm run lint` from `mofacts/`, using the repository-pinned runtime; focused tests appropriate to the contracts above; supported Meteor/browser integration. Do not substitute targeted TypeScript compilation. Schema generation is not required unless the approved scope changes to touch a registry/schema. Do not run `npm run test:ci` on local Windows; any such invocation requires its applicable explicit authorization. Local browser checks use only the canonical hotfix watcher at `http://localhost:3200` through `deploy/hotfix-local.ps1`.

No Docker release, staging deployment, production change, or security-audit execution is authorized by this plan. A later requested release must follow the maintained release operations and all applicable security gates, particularly if CSP/server asset handling or dependencies change. Report local source checks, Meteor integration, deployed caching, and production acceptance separately.

## 11. Existing performance evidence

The isolated benchmark used production Rspack bundles retaining the full public Compute Engine export namespace, MathLive, all 20 fonts, and no sounds. It did not include the CLI or every optional package entry. It ran in Chromium 148 on an Intel Core Ultra 7 155H; the slower case used CDP simulation, not a physical phone.

| Assets | Brotli quality 5 | Gzip level 6 |
| --- | ---: | ---: |
| MathLive JavaScript | 207,970 bytes | 226,836 bytes |
| Full Cortex JavaScript | 1,570,115 bytes | 1,721,466 bytes |
| Fonts | 259,819 bytes | 260,282 bytes |
| Total | 2,037,904 bytes | 2,208,584 bytes |

| Scenario, five runs each | Median first-ready time | Range |
| --- | ---: | ---: |
| Desktop, cold browser cache, loopback network | 0.518 s | 0.431–0.533 s |
| Desktop, cached assets, fresh page | 0.419 s | 0.415–0.500 s |
| 4x CPU slowdown, 10 Mbps / 80 ms, cold cache | 3.241 s | 3.188–3.478 s |
| Same simulation, cached assets, fresh page | 1.412 s | 1.272–1.436 s |

Readiness included library execution, engine construction, a first correct result, all 20 registered/loaded fonts, visible virtual keyboard, and two animation frames. All warm runs transferred zero library/font body bytes. An initial run using only `document.fonts.ready` was invalidated because MathLive registers fonts asynchronously; it is excluded from these values. Integrated tests must preserve the corrected readiness boundary.

The benchmark used Node 24.15.0 only for preparation/orchestration and emitted the package engine-version warning; Cortex ran in Chromium. Application implementation must use MoFaCTS' pinned runtime (currently Node 26.13.1). These data do not establish application, production CSP, browser-restart cache, worker, or WordNet acceptance. Raw benchmark artifacts remain local-only; do not commit screenshots, dumps, or ad hoc benchmark outputs into this repository.

## 12. Documentation, completion, and unresolved choices

At implementation completion, integrate learner guidance into the canonical wiki's existing SPARC/learner practice topics and developer asset/caching guidance into its appropriate topic. Describe availability, English-only dictionary scope, numeric conventions, retained state lifetime, and cache limitations. Keep this file as a development plan, not a substitute for current behavior documentation. Update concise app setup/theme/build guidance where the implementation changes it. Existing config content remains compatible and unchanged; the separate requested tools-enabled lesson variant opts in through the new unit setting. No storage validators are needed there.

The review issues now have named decisions: a stable route-owned Progress/Tools stack with selected snapshots supplied by the existing SPARC owner, connected-editor retention and explicit content clearance; content-addressed font directories preserving vendor filenames and one preparation-owned client descriptor/server inventory; tracked pinned dataset and reproducible preparation; an explicit public static-file owner and old-tab error policy; demonstrated Chromium CSP compatibility without relaxation; exact/decimal, angle-mode and complex-result behavior selected by the user; and measured shards with bounded caching and approved morphological lookup. Remaining work is implementation and the stated integration checks, not another general design-approval round. Calculator-first opening and existing timing semantics remain documented defaults. Ask only if verification exposes a concrete need to change scope, policy, infrastructure, or user-visible behavior beyond this specification.

Completion means the approved behavior and applicable acceptance checks are implemented and reported, not merely that the panel appears. No persistent learner-data migration is planned. Reverting an undeployed implementation should remove its imports/host/dependencies/build wiring coherently; never delete unrelated assets or use cache-clearing as the repair. Any later deployed rollback follows the release owner's complete image/configuration procedure.

## Local implementation verification (2026-12-07)

The route-owned host, calculator worker/adapter, dictionary client, deterministic preparation, public static-file boundary, theme bridge and locale strings are implemented. The canonical route's existing reactive props now carry the existing attempt identity to the host; no second session/identity store was introduced. Documentation is in [SPARC learner tools](../docs/sparc-tools.md) and the canonical local SPARC wiki page.

- Final full application typecheck and lint passed; lint reports only 19 pre-existing email-package warnings. The server algorithm dependency boundary, Meteor application manifest, and application registration ownership checks also passed.
- Six focused source tests passed for calculator results/rejections, morphology rules and stale presentation registrations. The real generated dataset also resolved children/child, went/go, dogs/dog, ambiguous axes, attorneys general, asking for it, boxesful and a genuine no-match query.
- The local app browser check passed lazy loading, one worker, exact/complex/angle results, dictionary lookup, same internal editor/worker on close/reopen and tab changes, four theme-property sets, a closed-panel custom-property change, and a 390-pixel viewport, with zero browser errors. Cropped Tools screenshots were inspected.
- GET/HEAD and rejected query/traversal/method requests produced the expected status and cache headers. A complete Chromium restart with a persistent profile reused the dictionary manifest/shards from disk cache. Development-served font/JavaScript caching is not relabelled as production caching evidence.
- `scripts/sparcTools.test.cjs` builds the real production components with Rspack and runs a synthetic browser fixture under the repository Caddy CSP. It passed editor/worker retention across unregister/register, attempt-change disposal, owner teardown and zero CSP violations. `--build-only` and `--browser-only` separate pinned Linux compilation from workstation Chromium; neither starts a second app server or uses learner records.
- Two asset preparations produced the same inventory hash; the complete existing postinstall chain passed. Generated data contains 131,094 normalized keys, 185,129 sense references and 20 fonts. The archive and references are validated before output publication.

Still separate from these local results: full authorized Meteor CI, optimized application five-run performance comparisons, other supported browsers/physical devices, effective deployed proxy headers and deployment acceptance. The observed development startup sample is not comparable to the earlier isolated optimized benchmark. No release confidence is claimed from the local watcher or synthetic fixture.

## References

- [Open English WordNet releases and formats](https://github.com/globalwordnet/english-wordnet)
- [Open English WordNet license and Princeton attribution](https://github.com/globalwordnet/english-wordnet/blob/main/LICENSE.md)
- [Princeton WordNet notice](https://github.com/globalwordnet/english-wordnet/blob/main/WNDB_License.txt)
- [MathLive Svelte integration](https://mathlive.io/mathfield/guides/svelte/)
- [MathLive asset packaging](https://mathlive.io/mathfield/guides/integration/)
- [MathLive security/CSP guidance](https://mathlive.io/mathfield/guides/security/)
- [Compute Engine and LaTeX integration](https://epsil.dev/compute-engine/guides/latex-syntax/)
- [WordNet Morphy inflection and collocation rules](https://wordnet.princeton.edu/documentation/morphy7wn)
- [MoFaCTS maintained release operations](../deploy/release/README.md)
