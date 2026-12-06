# MoFaCTS Agent Guide

MoFaCTS (Mobile Fact and Concept Training System) is a web-based adaptive learning system. Its executable application lives in `mofacts/`.

Keep critical rules self-contained in this root guide. Link longer procedures in public docs; introduce nested agent files only when explicitly requested. Use [audit.md](audit.md) for focused audits of breakages, unused code, and redundancy within the user's authorized scope.

Consult [CHATGPT_CONTEXT.md](CHATGPT_CONTEXT.md) for project background, requirements, terminology, and historical decisions. It is the maintained context; the preserved ChatGPT export is not authority for current implementation. Verify implementation claims against current code.

## Decision Priority

Resolve competing instructions in this order:

1. The user's explicit scope, intent, and permissions.
2. Data integrity, security, privacy, and repository invariants.
3. Verified runtime behavior and clear architectural ownership.
4. The narrowest coherent change that leaves no broken wiring.
5. Required verification and honest reporting.
6. Documentation, cleanup, and maintainability improvements within scope.

## Critical Invariants

- Runtime, UI, themes, transitions, state machines, and application logic belong here, primarily in `mofacts/`.
- TDF/config content and sync scripts belong in `C:\dev\mofacts_config`; use this repository for compatibility checks. That repo is passive storage: do not require manifests or run content validators/audits for storage, conversion, commits, or pushes unless explicitly requested. MoFaCTS owns upload-time validation.
- Product/developer documentation too long for public repo docs belongs in `C:\dev\MoFaCTS.wiki`.
- If set, `MOFACTS_CONFIG_REPO` and `MOFACTS_WIKI_REPO` must resolve to those exact canonical paths. Stop and report mismatches. If unset, verify and use the canonical directories without treating missing variables as a problem.
- The config and wiki repos are critical project components. Do not clone, create, copy, or substitute replacements without explicit instruction.
- For user-facing app changes, check whether the wiki needs updating. For changes to required TDF fields, configuration names, structures, schemas, payloads, interfaces, or field names, verify dependent-repository compatibility.
- Never silently substitute data, identity, repositories, configuration, runtime paths, or behavior when an invariant fails. Fail at its owning boundary. Recovery must be explicit and observable, have a named owner and contract, and preserve the invariant.
- Do not add compatibility fallback paths unless explicitly requested.
- Docker builds, pushes, deployments, and production-affecting commands require explicit requests. Local Meteor CLI workflows cannot substitute for supported Docker Compose release verification.
- The optional [CI evidence acquisition helper](deploy/security-audit/ci-evidence.md) may use the GitHub CLI and the operator's existing stored sign-in (explicitly approved). It requires the repository-pinned Node runtime and PowerShell 7; it performs read-only acquisition and cannot issue release qualification or run CI.
- Security-audit reset-mail observations use the existing connected Gmail access for exact synthetic recipients. No IMAP reader, new mail credential or unattended mailbox grant is authorized. Follow the [connected-mail procedure](deploy/security-audit/connected-mail.md); distinguish operator-assisted evidence from unattended scanner qualification.
- GitHub billing is unavailable. Run the four repository Security checks through the [standard operator Linux executor](deploy/security-audit/operator-security-checks.md); the optional GitHub Security workflow is manual-only. Keep operator, hosted CI and release-qualification evidence distinct. Do not require billing or repeatedly dispatch blocked hosted jobs.
- Align Meteor, Node/npm, CI assertions, and Docker runtime pins. Use the release's official DDP/Rspack packages; superseded local copies or dependency replacements must not shadow upstream security fixes.

## User Intent And Permissions

- Answer conceptual questions directly when the prompt already contains the answer; workspace inspection is unnecessary.
- Diagnosis, review, audit, and status requests authorize bounded searches, diffs, status checks, and non-mutating diagnostics in the named workspace, plus canonical localhost startup. They do not authorize edits, tests with side effects, external actions, production/staging startup, commits, or pushes.
- Start/restart localhost and its dependencies as needed for diagnosis, testing, or restoring access through `deploy/hotfix-local.ps1`, without separate permission. This excludes release builds and production/staging changes.
- If diagnosis depends on an unsupplied runtime value (model, reasoning level, credential source, provider route, environment, or persisted setting), ask the user before hypothesizing or patching. Do not replace that information with assumptions or external research.
- Ask before adding user-visible fields, controls, stages, output types, or behavior outside the approved specification. Recommend changes arising from a question separately and wait for explicit approval.
- Implement requested changes end to end when feasible; report the result and verification.
- Stay on the current branch unless explicitly asked to create/switch. Never create `codex/*` or other branches automatically. When on `main`, agent commits normally stay on `main`.
- Never revert user or unrelated working changes without explicit instruction.
- Commit/push only when explicitly requested; include intentional files only and state verification. For direct commit-and-push requests, use plain Git and existing credentials. Open a PR only when explicitly requested; require `gh` only for an explicitly requested PR or another operation that needs it.
- The security-audit standing authorization approved 2026-11-11 covers intentional commits/pushes and the agreed staging2 build/deploy/rollback work throughout the remaining written plan. Follow its [execution mandate](docs-developer/security-audit-durable-redesign-plan.md#standing-execution-authorization-approved-2026-11-11) and sole [run ledger](docs-developer/security-audit-durable-redesign-status.md#standing-execution-ledger-2026-11-11). Continue within that scope without per-batch approval. Preserve the explicit production, access, cost and data boundaries.
- Approved P1-D9 (2026-11-12) consolidates the phase-specific production gates into one final coordinated cutover. Continue Phase 2-4 implementation after the required source/staging gates, keeping production acceptance visibly pending. This does not authorize production actions or waive any acceptance criterion.
- The security-audit [bounded access delegation](docs-developer/security-audit-durable-redesign-plan.md#bounded-access-delegation-approved-2026-11-12), approved 2026-11-12, permits necessary new staging2 audit access when all its target, least-privilege, custody, lifetime, verification and revocation conditions hold. Record and verify eligible changes without another permission question. It does not authorize production/original-staging access, broader administrator privileges, new AWS/recovery access, spending or destructive data changes.

## Common Commands

Run app commands from `mofacts/`:

- `npm run typecheck`
- `npm run lint`
- `npm run generate:schemas`

Lint checks direct security registrations against their source owners. Changes to server methods, publications, HTTP handlers or exports require authorization review and corresponding updates to the owning registration descriptor and verification catalog. Management route policies reference the registered server surfaces that enforce their data and actions. Review those references when changing a page's server calls. Keep presentation and server authorization separate.

## Repo Map

- `mofacts/`: application source.
- `learning-components/`: unit engines, trials, adaptive models, TDF/stimulus interpretation, response normalization, and external learning adapters.
- `deploy/`: canonical Docker Compose deployment and local hotfix workflows.
- `docs/`: concise public documentation.
- `.github/`: workflows, issues, and PR metadata.
- Root `app/`, `tests/`, and `packages/`: architectural scaffolds unless local README and build/test wiring establish an active implementation or runner.

## Architecture Boundaries

- Keep Meteor routing, collections, publications, methods, app shell, persistence, logging, and migrations in `mofacts/`; unit engines and pedagogical extensions in `learning-components/`.
- New unit types should use the unit-engine registry with explicit lifecycle methods. Keep `mofacts/client/views/experiment/unitEngine.ts` an app dependency facade, without duplicating legacy behavior.
- Learning components use explicit runtime dependency/context interfaces. Avoid deep Meteor imports unless a documented, behavior-preserving temporary facade already exists.
- SPARC can reuse saved instructional content across independent lesson runs. Within a run, skip components already accepted or presented, including embedded support. Restoring a saved turn preserves its accepted output. See `docs/sparc-instructional-cycle.md`.
- SPARC retrieval and embedding caches belong to the browser. Search uses the highest cosine similarity among usable content in the requested category; images/videos compete in one local search at 0.95. Independent generation calls must not coordinate through locks, polling, or shared in-flight work.
- Server image/library services own persistence, exact-ID reads, authorization, and secret-bearing provider calls. Administrative deletion preserves learner decisions and model/history records, removes catalog content/media, and leaves content-free receipts that render "Administrative removal" on reload. See `docs/sparc-instructional-cycle.md`.
- Name intentional alternate runtime paths by their domain behavior; do not call them fallbacks. Recovery must obey Critical Invariants.

## Legacy And Alternative Paths

- Prefer coherent, maintainable code over preserving obsolete behavior by default; MoFaCTS does not yet have a large user base requiring every historical path.
- "Legacy" means retained solely for past approaches outside the intended final system. Age, unfamiliarity, or difference alone does not establish it; name current alternatives by their domain behavior.
- Before building on, changing, deleting, or adding compatibility around apparently unnecessary legacy code, ask whether it is needed. Explain dependencies and recommend removal, replacement, or preservation. Incidental legacy code outside the task can wait for handoff.
- Usually delete/collapse confirmed legacy paths. If preservation is explicitly chosen, document the invariant, owner, expected lifetime, and required verification.

## Change Discipline

- Inspect surrounding code and existing patterns before editing; filenames alone do not establish architecture. Analyze the whole affected flow and its invariants so repairs leave coherent wiring.
- Reuse existing helpers and conventions. Stay within the requested behavior and owning module; explain broad refactors before expanding scope.
- Before adding variables, fields, IDs, schema properties, fact slots, config keys, or similar concepts, search relevant/adjacent modules for concepts to reuse, rename, or collapse. For TDF fields, config keys, schemas, and unit identifiers, search both `mofacts/` and `C:\dev\mofacts_config`.
- Avoid parallel names/representations unless their distinction is necessary, explicit, and documented. If existing redundancy appears, stop before building on it; tell the user the concepts, locations, and whether resolution is needed for this task.
- Preserve intentional working paths, especially identified reference implementations, unless redesign is requested. Do not preserve obsolete paths by default.
- Make the smallest coherent change consistent with the plan and invariants, verify its effect, and continue.
- New npm, Meteor, Docker, or system dependencies require explicit approval. First search existing packages/helpers and explain why they are insufficient.
- Edit source rather than generated, bundled, cached, or compiled files; verify uncertain provenance before editing.

## Verification Matrix

Use the path matching the change:

| Change type | Required verification |
| --- | --- |
| TypeScript-bearing app changes | Full `npm run typecheck` from `mofacts/`; never substitute per-file checks or targeted `tsc`. |
| Lintable TypeScript, JavaScript, or Svelte | `npm run lint` from `mofacts/`. |
| TDF field registry or schema | `npm run generate:schemas` from `mofacts/`; inspect generated diffs. |
| Meteor integration or client contracts | CI or another supported Meteor environment; do not routinely run `npm run test:ci` on local Windows. |
| Docker build, push, deploy, or release confidence | Only when explicitly requested. |

An explicitly authorized end-to-end release uses **one authorization at the beginning**, covering its required verification (including full Meteor CI), routine candidate corrections and necessary retries, image publication, staging2 qualification and the requested production promotion/verification. Do not interrupt that release with per-step or per-invocation approval questions. This rule was explicitly approved on 2026-12-05. Reserve and reconcile each Meteor invocation in the release ledger; preserve failed evidence and rerun only checks invalidated by changed inputs or a failure. This permission is scoped to that release and the already approved infrastructure, access, cost and data boundaries.

For this procedure, **autonomous means the agent runs and supervises the authorized release end to end**, resolves routine problems and reports the outcome. It does not request a new unattended service, scheduler, credential system or infrastructure redesign. This meaning was explicitly clarified on 2026-12-05. Distinguish a concrete authentication/access blocker from a request for another release approval.

Production learner acceptance uses the [dedicated student browser procedure](deploy/functional-tests/production.md), authorized on 2026-12-06 with its synthetic setup and personal-history downloads. Run the existing account sequentially in an isolated browser; normal login revokes other sessions. Check access before starting a new timer. Do not require a personal SSO session, Windows unlocking or a new background service. Keep credentials, account bindings, screenshots and raw exports private; retain content-free evidence and let the existing release owner verify final acceptance and protected receipts.

Outside an authorized end-to-end release, each `npm run test:ci` invocation requires fresh, explicit, single-use authorization unless another explicit bounded allowance applies. The historical security-audit authorization of 2026-11-11 supplied ten invocations on the existing isolated 6 GiB/two-CPU Linux worker; its sole run ledger remains the authority for that allowance.

The CI runner cleans transient test-generated `meteortesting:*` resolutions from `.meteor/versions`. Lint and pre-commit checks must reject their persistence in the application manifest.

- Report failed required commands, relevant errors, and whether they appear related to the change. If a check cannot run locally, explain why and name the next supported verification path.
- Required verification failures block staging, commit, and push until the user explicitly accepts the identified failure and its relevance/risk.
- Under the security-audit standing mandate, diagnose and repair routine failures without another approval. When clean committed source is required for the supported retest, publish the locally verified correction and record the failed result honestly. Staging deployment and acceptance still require the applicable checks to pass; this exception does not authorize waiving a failure.

## Release Promotion Standard

- Use the [maintained release operations](deploy/release/README.md) for
  operation-specific preflight, recovery, deployment and acceptance. The existing
  service manifest and release-record owner remain authoritative. Preflight must
  finish before settings, registry or host mutation. Resume only after verifying
  retained inputs and actual host state; never blindly replay a lost connection.
  Persistent snapshots must not overwrite possible newer learner writes.

- Staging2 is the agent's testing and qualification server. Regular staging is
  the user's preview/testing server: update it only when the user explicitly
  requests a regular-staging deployment, and do not use it for agent testing
  without an explicit request. Production authorization does not authorize a
  regular-staging deployment or test run. The production path is qualified
  staging2 directly to production; regular staging is not a prerequisite or gate.
  This server-role clarification was approved on 2026-12-04 and supersedes
  earlier procedures that required both staging servers.
- A production security release covers every deployed container and host
  security dependency, including MongoDB, its initialization job, Redis and
  enabled MCP services. Follow the [complete-system release procedure](docs/deployment/complete-system-release.md).
  An application-image scan and the 70-control report alone do not close
  findings in other running images. Reconcile the live inventory with the
  release evidence before declaring completion.
- For a supporting-service-only release, retain the qualified application
  digest and its exact source/CI evidence. Freeze the changed deployment and
  service source separately, then qualify the complete service image set on
  staging2. Changes to supporting services still require
  their security, persistence, compatibility and production acceptance checks.

- Batch coherent changes and freeze one exact clean release-candidate commit. Run
  required focused checks throughout development, but reserve full Meteor
  integration for the final candidate unless an earlier run is needed to
  diagnose a material failure.
- Build the canonical Docker image once from that exact candidate. Record the
  immutable image digest, source identity and required verification evidence.
- Deploy that exact immutable image to staging2 first. Preserve the prior
  staging2 image/configuration and perform the applicable technical and functional
  checks there: health, readiness, HTTPS, authentication, ordinary learner
  operation, changed features, exact image identity and embedded source proof.
  A rebuild or source change returns the candidate to the staging2 gate.
- When the user explicitly requests a regular-staging update, deploy the
  identical qualified image there, preserve its prior image/configuration and
  verify deployment health and identity. Leave the preview available for the
  user's testing; additional agent functional testing requires their request.
- After each successful staging deployment, retain only the running MoFaCTS app
  image and one local rollback image: the immediately preceding release. Keep
  older release digests, receipts and rollback configuration so those images can
  be pulled from the registry if needed. Verify registry recovery and zero
  container references before removing any older local image copy. Check free
  disk space before pulling a candidate.
- Promote the identical tested image digest to production only with explicit
  production-release authorization. Never rebuild a separate production image,
  patch the live server or substitute a newer unqualified commit.
- Before registry promotion, compare the candidate with the live staging2
  container, its embedded source, the protected staging2 receipt and
  the published platform manifest. A mismatch stops promotion. For a release
  requiring the full audit, verify the exact staging2 receiver readback and
  the image scan for this qualification window. The operator procedure reads
  the staging2 release owner's record and tag-specific evidence directory.
- Before production promotion, retain the current production image,
  configuration and release receipt as one rollback unit. After promotion,
  verify readiness, HTTPS, login, ordinary learner operation, changed features,
  exact running-image identity and the protected release receipt. Roll back the
  complete unit if a required gate fails; repair source and repeat the pipeline.
- Keep source-test, Meteor, image, staging2, production and full-audit evidence
  distinct. A result from one boundary cannot be relabeled as another.
- Select a finite set of checks before execution. Each check needs a security,
  stability or functionality purpose and an explicit evidence-invalidation
  condition. Reuse valid completed evidence; repeat only for changed inputs,
  a failed check or required boundary freshness. Use the maintained release
  controller's change-derived acceptance coverage. Complete procedure/fixture
  setup before a timed run, then include waits and retries through production
  acceptance; timing cannot qualify or waive a gate.
- Routine staging2 releases require the applicable source
  checks, authorized Meteor CI, the four repository Security checks, and targeted
  deployed checks for changed behavior. They do not require a complete 70-control
  audit on each release. An explicitly requested regular-staging preview reuses
  that qualification. This retains the 2026-11-29 audit-scope policy under the
  server roles clarified on 2026-12-04.
- Reserve the complete 70-control audit for explicitly requested audit runs and
  production security qualification. Before production promotion, require it
  for changes to authentication, authorization,
  sessions, server methods/publications/routes, uploads/downloads, sensitive
  dependencies, Docker/network/database/proxy/host configuration, or audit
  catalog/receiver/scanner/receipt/evidence handling, and for periodic production
  qualification. Documentation-only, presentation-only and other changes that
  cannot affect a security boundary use their normal required checks instead.
- Staging2 remains the continuing qualification server after promotion; it is
  not replaced by or converted into production. See
  [the staging2 operating record](deploy/security-audit/staging2-v2-operations.md)
  and [production audit guide](docs/deployment/security-audit.md).

## Persistence And Migration Safety

- Learner histories, model state, course assignments, TDF content, and resume identity are durable contracts.
- Destructive/irreversible migrations require explicit approval. Migrations must be restartable or idempotent, bounded for production scale, and observable through progress/failure logs.
- Before implementation, define the transformation, validation, recovery/rollback, and affected readers/writers. Before reinterpreting a stored field, trace all writers, readers, indexes, publications, methods, analytics, and dependent repos.
- Verify representative existing records and newly created data; clean-install tests alone are insufficient.

## Security And Privacy

- Never expose credentials, tokens, connection strings, local settings, learner data, or raw database records in logs, screenshots, artifacts, commits, or handoffs. Keep secrets in approved ignored settings/environment mechanisms, never tracked defaults/examples.
- Learner histories and usage exports are sensitive. Minimize diagnostic fields/records and redact identifiers in retained evidence.
- The operator authorized downloading the designated functional test student's own history for export verification on 2026-12-05, including future repetitions. Use that test account's normal personal-history export, retain downloads privately, and keep identifiers and raw rows out of logs and public evidence. This does not authorize exporting other learners' histories or broader database access.
- Enforce authentication/authorization at Meteor method, publication, route, and server boundaries; client visibility is not authorization.
- Production-data copies and broader database access require explicit approval. Prefer synthetic or minimized records.

## UI, Logging, And Client Behavior

- The central theme owns appearance, including authored/LLM markup and SPARC. Reuse shared theme properties/presentation rules, including table padding and figure/table rounding. See `docs/theme-presentation.md`.
- For routine client logging, use `mofacts/client/lib/clientLogger.ts` instead of raw `console.*`. Preserve admin-controlled verbosity.
- Use inline UI instead of modal popups unless explicitly requested.
- Preserve keyboard operation, visible focus, semantic labels, screen-reader announcements, contrast, and reduced-motion support where applicable.
- Keep interface locale, authored content language, learner response language, speech-recognition language, and text-to-speech language distinct; never silently infer one from another.

## Local Hotfix Watch Loop

Helper ownership is documented in `deploy/hotfix/README.md`.

- Exactly one localhost app server is permitted: the Linux Docker Meteor/Rspack watcher at `http://localhost:3200`, owned by `deploy/hotfix-local.ps1` and `deploy/docker-compose.local.yml`.
- Compose owns the watcher, MongoDB, and replica-set initialization. Never run Meteor on the Windows host. Linux dependencies/caches stay in Docker volumes, separate from host installations.
- Source edits must rebuild/reload automatically. Do not substitute manual generated-bundle loops or patch compiled output.
- `hotfix-local.ps1` validates Linux Docker/Compose and manages start, restart, stop, status, and logs; the container validates pinned Meteor/Node/npm. Readiness requires app health, browser bundle, HMR, and active Change Streams.
- This loop verifies local behavior; canonical Docker Compose image builds establish release confidence.

## Server Method Design

- Minimize server work. Add methods only for database access, authentication/authorization, encryption, secrets, or external API calls unsafe for the client. Keep pure computation client-side where safe, and avoid server reshaping of data the client already holds.
- SPARC explanation and requested support form one matched instruction. Persist composition before media resolution; accept both display nodes before generating the question.
- Practice history saves must not rebuild dashboard/course summaries. On dashboard entry, apply newly committed history to changed lessons; reconstruct fully only at initialization or explicit repair. Persist last-used unit and resume state during practice. See `docs/architecture.md`.
- Lint enforces that production server modules cannot directly/transitively import learner-executable `learning-components/models/` or `learning-components/units/` code; type-only server-interface imports are excluded.
- Keep pure-compute methods out of server method modules. Prefer batched queries/aggregations over N+1 round-trips. Do not return full collection scans. Rate-limit public/unauthenticated methods.
- Extract large method helpers into `server/lib/` or `common/`; the active method modules are under `mofacts/server/methods/`.

## Scalability-Sensitive Surfaces

- Do not reactively publish broad full TDF documents. Limit listing fields; reserve full content for exact-ID runtime, launch, or edit publications.
- Avoid full scans, unbounded `find({})` publications, and full-document payloads on dashboard, admin, or learner startup paths.
- Cache rebuilds, admin refreshes, and migration-style jobs touching many users/history rows require supporting indexes, bounded concurrency, and progress logs.
- Prefer child-to-root or explicit reference indexes over scanning every TDF/root to reconstruct families.
- If retaining a broad/expensive compatibility path, document its invariant and expected lifetime, limit returned fields, and verify its supporting index or bound in the same change.

## Generated Files And Public Repo Hygiene

- Never commit root `outputs/`, root `tmp/`, one-off inventories, working notes, generated decks, screenshots, local dumps, or ad hoc artifacts. Keep local-only artifacts ignored; update `.gitignore` for repeatable tools producing new local output.
- Put curated examples in intentional public paths (`examples/`, `docs/`, or documented asset folders) with provenance sufficient for license/source review.
- Update concise public docs with changes to setup, local run, admin bootstrap, testing, deployment, TDF schema, or unit extension. Purely internal refactors need docs only when behavior, setup, schema, workflow, or contributor expectations change.
- Explain when user-facing changes need no docs update. Keep working procedures publicly documented rather than only in private/local knowledge.
- Point contributors to active implementation roots, not scaffolds; unit behavior belongs in `learning-components/` unless a scaffold has become the active contract.
- Do not generate, edit, or retain emitted `.js` twins beside `.ts` sources in `mofacts/client/`, `mofacts/server/`, or `mofacts/common/`. Treat untracked twins as build spill unless proven otherwise.

## Maintenance Rule

- Maintain this guide or appropriate public docs alongside changes to build, test, development, deployment, documentation, architecture, or verification workflows.
- Keep essential decision rules visible here. Move long, procedural, or rare details to linked public docs without losing critical root-level guidance.

## Required Handoff

Report concisely:

- Changes/conclusions and supporting evidence.
- Verification results, and required checks omitted with reasons.
- Unrelated working changes preserved.
- Relevant compatibility, migration, security, privacy, accessibility, localization, and documentation impact.
- Remaining risks or user decisions.
