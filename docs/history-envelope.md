# Canonical History Envelope

MoFaCTS history rows share one canonical envelope across standard cards, instructions, video sessions, and AutoTutor turns. Components may add bounded extension fields, but they must write through the app-owned history path so persistence, authorization, compression, and export behavior stay integrated.

Obsolete extension fields can remain in raw historical database records and exports so durable learner data is not destructively rewritten. They are not accepted by the current canonical history writer.

## Schema Version

Current envelope version: `historySchemaVersion = 1`.

The shared client helper stamps this field before compression. The server validates it before persistence. A future incompatible envelope change must increment this value, preserve or migrate exported analytics fields, and document the migration in this file.

## Core Fields

Every persisted history row must include:

- `historySchemaVersion`
- `TDFId`
- `sessionID`
- `levelUnit`
- `levelUnitType`
- `time`
- `problemStartTime`
- `selection`
- `action`
- `outcome`
- `typeOfResponse`
- `responseValue`
- `input`
- `displayedStimulus`
- `eventType`

The row must also include either `userId` or `anonStudentId`.

History exports resolve an ordinary account's username for rows that carry only
`userId`, using the existing bounded export batch. Existing recorded labels are
preserved. Study and Prolific pseudonyms take precedence; study-only accounts
never acquire an identifying username through this resolution. Exporting does
not rewrite stored histories or change the TSV schema.

`sessionID` identifies the research/history attempt that produced a row. It is
not the durable continuation identity. SPARC continuation is scoped by the
authenticated `userId`, `TDFId`, `levelUnit`, and the canonical page identity,
so state can replay across multiple attempts.

## Event Types

Current event-type vocabulary:

- `''`: standard card response rows.
- `instruct`: instruction-continue rows.
- `video`: video-session interaction rows.
- `autotutor-turn`: AutoTutor learner/tutor turn rows.
- `sparc`: SPARC document events, practice observations, replayable state
  transitions, and model-trace steps.

New event types must be stable, documented here, added to `HISTORY_EVENT_TYPES` in `learning-components/runtime/historyEnvelope.ts`, and covered by envelope or component contract tests before use.

## Deleted systems

System deletion marks retained histories and experiment states with server-owned `tdfDeletedAt`. Operational reads and model reconstruction exclude those records; raw database backups retain them. Uploading an absent TDF creates a fresh installation identity, while overwriting an existing TDF preserves its identity. No existing learner rows are migrated by deploying this change.

SPARC instruction checkpoints retain the composed content and publication query without duplicating the earlier questions or embedding. Publication reconstructs the question list from saved dialogue and obtains the vector through the browser embedding cache. A reload can resume publication without regenerating the instruction or repeating retrieval. The 16 KiB extension and 32 KiB wire limits remain enforced.

## Extension Fields

Known component extension fields:

- `CFNote`: compact component note payload, currently used by AutoTutor saved state.
- `sparc`: compact SPARC event payload for document addresses, practice
  observations, state transitions, and runtime trace steps.

SPARC authors declare one identity at `sparcPages[].pageId`. Runtime derives
`sparc.pageKey` and every nested state address from that page id. Authored
`display.pageKey` is invalid. Existing history rows that used
`sparc.documentId` are explicitly migrated to `pageKey` at server startup
before resume reads are served.

Extension fields are bounded independently from the total wire payload budget. They must contain compact identifiers, outcomes, timestamps, scores, or resume checkpoints. They must not contain full runtime snapshots, global session state, full experiment state, or unbounded dialogue/history dumps.

## Shared Model Practice Rows

Model-linked practice rows use `levelUnitType: "model"` even when the event came
from SPARC. Standard card history rows and model-linked SPARC rows must share the
same model identity fields (`stimuliSetId`, `stimulusKC`, `clusterKC`, `KCId`,
`KCDefault`, `KCCluster`, and optional `responseKey`/`responseKC`) so card
practice, SPARC rules, and adaptive-model queries can read the same database
records. SPARC-specific addresses, observations, and replay data belong in the
bounded `sparc` extension; they must not replace the shared model fields.

Learning-session reconstruction accepts the legacy card replay fields
(`CFCorrectAnswer`, `CFEndLatency`, `CFFeedbackLatency`) and the shared
model-practice fields (`responseKey`, `responseDuration` or
`practiceDurationMs`). When both forms are present, their shared meanings must
agree.

## Write Path

Components must not call `insertHistory` directly. They emit canonical history through the app-owned helper/runtime capability:

- Standard cards: `historyLogging.ts`.
- Instructions: instruction history writer.
- Video-session events: shared compressed-history client helper.
- AutoTutor: `AutoTutorHistoryRuntime.writeCanonicalHistory`.

The shared helper validates the canonical envelope, enforces payload budgets, compresses stable fields, and then calls the server method. The server repeats validation before authorization and persistence.

## Compression Map

`HISTORY_KEY_MAP` in `mofacts/common/Definitions.ts` is the wire compression map for stable history fields. Codes are two-digit, contiguous, and append-only. Do not reuse or remap an existing code for a different field. Add new stable fields by appending the next code and updating compatibility tests.
