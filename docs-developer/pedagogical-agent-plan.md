# MoFaCTS Pedagogical Agent Plan

**Status:** Design only. No implementation, dependency changes, or rollout authorized by this plan.

## Goal and ownership

Add a conversational pedagogical agent available across the learner experience, not another SPARC unit type. It helps students choose or resume practice, provides a hint when explicitly asked during a lesson, and can pick up a multi-step intervention after navigation. SPARC continues to own instruction, question delivery, grading, and ordinary feedback. The conversation follows the learner; each intervention follows its goal, and an item-specific hint expires with its item.

## Learner experience

- Put a small, persistent agent icon in the learner shell, with an accessible label and a non-modal speech bubble. The icon opens the conversation. The bubble must not cover the question, interrupt typing, or move keyboard focus when it opens automatically. On narrow screens, reserve space rather than overlaying the practice controls.
- In Practice, the agent may offer a specific action, for example “Resume Confidence Intervals?” with **Resume lesson** and **Not now**. A learner click invokes the existing launch/resume path. **Not now** dismisses this offer; it does not disable the agent. Do not reopen the same dismissed offer on an ordinary rerender.
- During SPARC, keep the icon available but do not open or send an unsolicited hint on a pause or incorrect answer. The learner initiates hint help through the agent. Bind the request and delivery to the active run, item, and attempt; discard a result that arrives after the learner moves on. Retain the conversation, not the stale hint.
- On return to Practice, the agent can continue a pending check-in when the corresponding run status is known. Do not infer completion merely from navigation.

## Evidence, AI, and workflow

1. **MoFaCTS assembles evidence.** A meaningful learner event (Practice opened, learner message, explicit hint request, lesson completed) triggers a bounded evidence packet. Include known facts such as prior practice, current goal, lesson/run status, attempt and help events, and recent relevant responses. Distinguish new to MoFaCTS, new to the agent, and new to the lesson. Missing evidence is unknown, not proof of no prior practice. Do not poll or send the full log.
2. **OpenRouter interprets the evidence before LangGraph runs.** Call a structured interpretation prompt on the server. It returns observations or hypotheses, references to the evidence, uncertainty, and candidate pedagogical moves. Keep this output distinct from the facts; for example, “possible confusion about a confidence interval” is not a verified learner state.
3. **LangGraph receives both.** It uses the factual packet and the AI assessment to choose an allowed move and its prompt, or to stay quiet. A second OpenRouter call, when a response needs generation, returns learner-facing text plus a structured proposal for the next graph step, such as `wait_for_confirmation` or `await_student_reply`. The graph validates the response and its proposed transition. The AI cannot authorize an action or override learner controls.
4. **MoFaCTS renders and executes.** The shell renders a typed message and supported actions. The app owns permission checks, live-context checks, and navigation. A validated **Resume lesson** click uses the existing launch/resume flow; no model output launches a lesson by itself. SPARC records delivered assistance separately from unaided performance.
5. **Keep learner history and workflow progress separate.** MoFaCTS remains the source of truth for substantive learner history. Persist the graph's pending step and validated state by learner/intervention with scope and expiry. Use an isolated waiting step so resuming does not regenerate an already shown message. Treat repeated event IDs or clicks as one action, and recheck run/item context before delivering a hint. A failed model call must not block practice or trigger any action.

Reuse the existing OpenRouter JSON transport at [openRouterClient.ts](../mofacts/common/lib/openRouterClient.ts) through the server-owned provider boundary. Keep the agent's prompts, schemas, and evaluation separate from SPARC dialogue prompts. No second provider client or LangSmith service is needed. LangGraph TypeScript is the planned workflow runner; confirm the dependency and checkpoint storage approach before adding either.

## Proposed sequence for a future implementation

1. Define the evidence, interpretation, agent message/action, and workflow-event contracts using synthetic fixtures. Verify the learner-shell mount point and trace the existing Practice launch path from [home.ts](../mofacts/client/views/home/home.ts).
2. Prototype the shell icon and speech bubble with fixture responses only. Verify keyboard/mobile behavior and the **Resume lesson** and **Not now** transitions. No live AI or learner data in this step.
3. Connect the two structured OpenRouter stages and graph transitions for the Practice-to-lesson-to-Practice round trip. Exercise skip, reload, timeout, invalid JSON, and duplicate events using synthetic records. Validate scope and permissions at the server action boundary.
4. Add explicitly requested SPARC hints, freshness checks, and delivery telemetry. Replay identical pauses and wrong answers followed by a hint request, an unaided retry, or navigation away: only the request produces a hint, the retry remains unaided, and navigation suppresses any in-flight hint. Verify ordinary SPARC behavior is unchanged. Use a fresh unaided item if evaluating learning rather than workflow correctness.

Before implementation, confirm the feature exposure/default, eligible learner events and provider data limits, and the durable checkpoint retention policy. Keep this local design review separate from implementation approval.
