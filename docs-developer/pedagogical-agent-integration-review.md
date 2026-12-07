# Pedagogical assistant integration review

This document records the initial source-level assessment of the [pedagogical agent plan](pedagogical-agent-plan.md). It supplements that plan with integration findings, open decisions, and recommended preparation. It is planning material. Implementation, dependency installation, and rollout require authorization.

## Initial assessment

The assistant needs a few focused interfaces before it connects to live learning. The inspected source does not establish a need for broad modularization first. Existing routing, lesson launch, resume, structured AI transport, and SPARC history replay provide useful integration points.

The largest preparation tasks concern bounded learner evidence, lesson-context identity, and recording delivered hints. These should be addressed as part of the first implementation phase.

## Intended learner experience

The assistant follows the learner across Practice and lesson screens. A persistent icon opens a conversation in a non-modal speech bubble. Presentation must preserve keyboard focus and leave lesson questions and controls accessible, including on small screens.

On Practice, it may suggest a concrete action such as resuming a lesson. The learner chooses **Resume lesson** or **Not now**. Dismissal persists through ordinary rerenders. When the learner returns from a lesson, the assistant can continue a pending check-in once the relevant lesson status is known. Navigation alone does not establish completion.

During SPARC, hints require an explicit learner request. Pauses and incorrect answers alone do not trigger hints. Each request and delivery belongs to the active run, item, and attempt. If the learner moves on before generation finishes, the app suppresses delivery. The conversation persists while item-specific assistance expires with its context.

SPARC retains ownership of instruction, question delivery, grading, and ordinary feedback.

## Processing sequence

1. MoFaCTS assembles a bounded evidence packet following a meaningful event. Potential evidence includes current lesson status, prior practice, relevant responses, learner goals, and help events. Missing information remains unknown. Being new to MoFaCTS, the assistant, or a lesson are distinct conditions. The design calls for event-driven collection without polling or full-log transmission.
2. A server-side OpenRouter call interprets that evidence. Its structured output contains evidence-linked observations or hypotheses, uncertainty, and possible pedagogical moves. Facts and interpretations retain separate representations.
3. LangGraph receives the facts and interpretation. It chooses an allowed move or stays quiet. When a response is needed, a second OpenRouter call generates learner-facing text and proposes a next workflow step. The graph validates the proposal and transition.
4. MoFaCTS renders the typed message and supported actions. Permission checks, live-context checks, and navigation remain application responsibilities. A learner click invokes the existing launch/resume machinery. SPARC records delivered assistance distinctly from unaided performance.
5. Workflow progress is persisted by learner and intervention, with scope and expiry. A resumed waiting step preserves the message already shown. Duplicate events or clicks have one effect. Model failures must leave practice usable and must not trigger an action.

For example, a learner can accept a resume suggestion, request a hint during practice, and later return to a pending check-in. The conversation spans those transitions, while the hint remains bound to its original item and attempt.

## Decisions explicitly open in the original plan

- Feature exposure and defaults, including which learners receive the assistant and where it is enabled.
- Eligible learner events and provider data limits, including which events invoke AI and how much learner information requests may contain.
- Durable checkpoint storage, retention, and expiry.
- Approval of the proposed TypeScript LangGraph dependency and checkpoint approach.

## Additional details requiring specification

The following are inferred implementation and product decisions. The original plan does not settle them.

- The initial pedagogical moves, selection rules, and conditions for remaining quiet.
- Model and reasoning configuration for each AI stage and ownership of those settings.
- Conversation retention and the relationship between an ongoing conversation and multiple interventions.
- The exact identities used to establish run, item, and attempt freshness.
- Treatment of delivered assistance in history, scoring interpretation, analytics, and learning evaluation.
- Coordination of simultaneous tabs and overlapping events affecting one intervention.

## Current integration points

| Area | Inspected source evidence | Integration implication |
| --- | --- | --- |
| Learner shell | The router renders `DefaultLayout`, which contains dynamic page content. | A plausible shared mount point exists. Assistant state must survive page transitions and clear appropriately on account changes. Mount lifecycle still needs verification. |
| Lesson launch | Start and Continue handlers in `learningDashboard.ts` call `safeSelectTdf`. The click handlers unlock mobile audio. | Reuse the launch path and preserve user-gesture behavior. The original plan points to `home.ts`, while the actual lesson button handlers are in the dashboard. |
| Resume | `resumeService.ts` coordinates persisted progress, launch-ready content, assignment context, and runtime restoration. | Expose existing resume behavior through a narrow action interface. |
| AI transport | `openRouterClient.ts` supports structured schemas, parsing, usage, and telemetry. Server methods resolve configuration and enforce access. | Reuse this transport. Define an authorized assistant provider operation because current learner-facing access includes SPARC lesson checks. |
| SPARC state | `sparcRuntimeState.ts` exposes resume snapshots and history replay scoped by learner, TDF, unit, and page. | Use these as a starting point for evidence. Trace and define the complete run/item/attempt freshness contract. |

Relevant source owners are listed below.

- [Learner layout](../mofacts/client/index.html)
- [Router](../mofacts/client/lib/router.ts)
- [Home shell](../mofacts/client/views/home/home.ts)
- [Dashboard actions](../mofacts/client/views/home/learningDashboard.ts)
- [Resume service](../mofacts/client/views/experiment/svelte/services/resumeService.ts)
- [Structured OpenRouter transport](../mofacts/common/lib/openRouterClient.ts)
- [OpenRouter server methods and authorization](../mofacts/server/methods/openRouterMethods.ts)
- [SPARC runtime state and replay](../mofacts/client/views/experiment/svelte/services/sparcRuntimeState.ts)

## Recommended modularity preparation

### Learner evidence interface

Assemble bounded snapshots from existing history and runtime owners. Define freshness, provenance, and unknown values so assistant logic can consume a clear contract without independently interpreting scattered application state. Search existing representations before introducing fields or identities.

### Lesson action interface

Expose the existing launch/resume operation to dashboard and assistant callers. Preserve assignment context, condition selection, authorization, and mobile audio behavior. Trace the full launch flow before choosing whether a small extraction is necessary.

### SPARC assistance interface

Supply current hint context, check freshness at delivery, and record actual delivered assistance. Trace the history representation through persistence, replay, scoring, and analytics before choosing additional fields. Distinguish a requested hint, a generated hint, and a hint actually delivered to the learner.

### Assistant workflow module

Own interventions, validated transitions, and checkpoint persistence through explicit application dependencies. Follow repository ownership rules by placing pedagogical logic in `learning-components/` and Meteor authorization, persistence, routing, and provider access in `mofacts/`. Resolve execution placement with the existing restriction against server imports of learner-executable model and unit modules.

## Proposed implementation sequence

1. Define evidence, interpretation, message/action, and workflow-event contracts using synthetic fixtures. Trace launch ownership, shell lifecycle, and existing state identities. Resolve exposure, provider data limits, and retention decisions.
2. Prototype the shell icon and speech bubble using fixture responses. Exercise Resume lesson and Not now through the existing action path, including keyboard and mobile behavior.
3. Establish checkpoint persistence and server authorization, then connect the two structured AI stages and graph transitions for the Practice-to-lesson-to-Practice round trip. Verify reload, dismissal, timeout, invalid JSON, and duplicate-event behavior with synthetic records.
4. Settle the SPARC assistance contract before enabling live hints. Verify that only an explicit request produces a hint, an unaided retry remains unaided, and navigation suppresses in-flight delivery. Use fresh unaided items when evaluating learning effects.

The first two interfaces support the fixture-driven prototype. The assistance interface and delivery telemetry are prerequisites for live hints. The current assessment supports this bounded preparation within feature implementation.

## Repository constraints and verification limits

The review consulted the current root [agent guide](../AGENTS.md), [maintained project context](../CHATGPT_CONTEXT.md), and [audit guidance](../audit.md). The original assessment used source inspection and bounded searches. It did not run runtime tests, change application code, install dependencies, or deploy anything. Existing working changes were preserved.

The full history and analytics treatment of assistance and the exact lifecycle identity for rejecting stale hints remain unverified. These need deeper tracing during contract design. Source structure alone does not establish working runtime integration.

Future implementation must follow required typecheck, lint, supported Meteor verification, authorization registration, and dependent-repository compatibility rules as applicable. User-facing assistant behavior will also require documentation review, accessibility checks, and explicit treatment of interface, content, and response languages. New dependencies require approval under the agent guide.
