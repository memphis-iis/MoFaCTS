# SPARC instructional cycle

## Text-response submission

Submit and Enter use the same empty-response guard. An empty or whitespace-only
answer leaves the current question and draft unchanged, returns focus through the
existing desktop/touch response-focus policy, and does not start assessment,
generation, history writes, or progress changes. Nonempty answers are captured
before the input clears; failures before acceptance restore the draft. Accepted
turns retain the existing durable recovery contract. Menu and
multiple-choice bindings remain separate, and controller validation still rejects
malformed submissions.

## Personas and embedding-based descriptive matching, November 9, 2026

Student and teacher personas guide instructional generation, never target/move
selection or assessment. Student categories are traits, abilities, experiences,
and personalInterests; teacher categories are traits, abilities, experiences,
and teachingStyle. Each category contains up to eight nonempty descriptions of
at most 240 characters. Omitted categories are unknown (empty arrays), not inferred.
Reported student abilities are not mastery observations; teacher descriptions are
intended tutor behavior, not verified credentials. The selected target, category,
move, assistance, response format, and component restrictions remain authoritative.

The learner record is profile.sparcPersona, edited in the optional **Learning profile**
section at the bottom of the profile page and written only by the authenticated-self
updateOwnSparcPersona method. Its four fields collect explanation preferences,
self-reported knowledge and skills, relevant experience, and interests, one description
per line. Saving an empty field clears that category. It has a separate save button,
inline validation/status, and unsaved-change protection; saving either profile section
preserves the other's unsaved edits. The page explains that descriptions go to the AI
tutor and are retained with shared instructional-library records, and asks learners to
avoid sensitive information. Changes apply to newly generated instruction, not accepted
saved content. The teacher record is unit.sparcsession.teacherPersona in the TDF.
No automatic persona learning is introduced.
Direct client updates to user documents are denied at server startup; account and
persona edits use authenticated server methods. This includes whole-profile replacement
and nested modifiers, so Meteor's default self-profile rule cannot bypass validation.
The navigation guard keeps the editor mounted until save or explicit discard, including
browser Back. These boundaries do not rewrite existing profiles or accepted turns.
The adapter receives both on document load and submit, then supplies their descriptions
to generation, including questions, support/visual briefs, feedback, and orientation.
Scoring and instructional competition receive no persona descriptions.

Library context retains requested reading level, language, support kind, components,
and persona descriptions for inspection. These are generation context, not measurements
of the output. Image entries retain requestedLanguage; video.language remains the
cataloged language. Persona descriptions also enter the canonical instructional-need
embedding input for text and visuals. Optional personas extend the existing
representation without changing historical serialized inputs: old vectors remain
compatible and old records acquire no invented persona attributes. The existing
explicit reindex workflow accepts the extended representation. No live library rewrite
or automatic reindex is needed solely to add this optional context.

Reading level, language, support/composition labels, and personas never partition
browser indexes, filter database candidates, rerank results, or independently reject
the selected result. Keep the approved component-type and question-response-format
boundaries, compatible vectors, lesson authorization, and asset availability.
For a new instruction the browser ranks matching candidates by cosine similarity, with a
minimum of 0.95. Feedback and evaluation never use library retrieval or publication.
The server checks the actual content and required
medium in score order. A removed, incomplete, or incompatible candidate gives the next
qualifying candidate a chance. Generation starts after all qualifying candidates are
exhausted. A service failure interrupts the turn. Saved turns restore their accepted content.

This section supersedes historical descriptive retrieval restrictions below.
Implementation and automated checks do not establish deployed behavior or live
provider quality.

## Turn orientation and transitions, November 9, 2026

Categorized instructional cycles run a separate orientation production phase after
the accepted instructional selection. The phase reads that decision and assessed
progress; it cannot select a target, change scores, or award mastery. It applies
to every composition, including question-only turns, according to the lesson's
`sparcsession.orientationMode`. Reference policies retain their existing behavior.

Set `orientationMode` in the `sparcsession` object of the lesson's `tutor.unit`
entry. Omission selects `full`; other values are rejected.

```json
{
  "sparcsession": {
    "orientationMode": "headings"
  }
}
```

| Mode | New instructional turns |
| --- | --- |
| `full` (default) | Stable KC/progress headings and generated bridges at meaningful changes. |
| `headings` | Stable KC/progress headings; no generated bridge, including at completion. |
| `off` | Original turn-number headings and original component prompt/retrieval contract, without added KC/progress headings or bridges. |

The mode is saved with the turn's realization contract. Changing the TDF affects
new turns only: accepted output, historical progress snapshots, and an interrupted
turn's saved mode remain unchanged on retry or reload. Saved turns without
orientation snapshots retain their original presentation. No learner history is
rewritten when this setting changes.
Upload and editor-save validation reject any supplied value outside `full`,
`headings`, and `off`, including in unit templates; omission remains valid.

In `full` and `headings`, each new instructional turn shows its stable authored KC
wording beside the localized turn number, followed by goals met and remaining.
Count distinct required expectation KCs at the existing lesson criterion. Remaining includes the active KC
when it has not met that criterion; turns, misconception repairs, and position in
the generated chain are not progress counts. Snapshot these facts with the turn so
later assessments do not recolor or relabel historical progress.

In `full`, a dedicated generation prompt writes a one- or two-sentence bridge for
introduction, KC changes, repair, return, lesson completion, and newly earned
incidental goals while the active KC stays unchanged. Continuation without new gains
retains only the heading and progress line. A target change without criterion achievement
receives neutral wording. When a goal is met, vary qualified milestone language
such as initial mastery, meeting the current goal, or readiness to move on without
claiming durable mastery. State the remaining count in prose at startup, when it
decreases, and at completion. Connect to the lesson purpose when the authored
content supports the connection rather than repeating a generic mastery slogan.

The prompt receives the last five accepted bridges and adjacent feedback to vary
its openings, sentence patterns, and acknowledgements. Generated bridges are saved with the turn. Stable KC labels and numerical progress are navigation
metadata rather than repeated instructional components. Bridges are saved with
the learner's turn, separately from reusable library instructions.

Presentation order is previous-answer feedback, new turn heading/progress, bridge,
and then the selected explanation/support/question. Feedback owns evaluation of the
preceding answer; the bridge owns navigation and milestone announcements; instruction
prompts begin their substantive work without duplicating either. Student menus do
not establish a destination: realize its bridge only after the choice is accepted,
and retain one heading for the menu and resulting instruction. Completion closes
the sequence with its accepted final progress count in both enabled modes, without
an empty extra instructional turn. `headings` completion makes no bridge call.

Orientation mode controls how new text is composed. All modes share the same library
of saved instructions, questions, feedback and visual assets. Earlier text may include
its own introduction. Accepted decisions and saved conversations retain their original output.
An older interrupted event without mode or orientation-ownership markers finishes
under its original realization contract, including interruptions at submission,
assessment, or feedback before selection. Its retry does not add
a bridge or change the component prompt contract; subsequent new selections use
the then-configured mode.

Accepted orientation output resumes unchanged after retry or reload. Failures use
the existing explicit recovery UI; no canned transition or silent omission is
substituted. Navigation prose and metadata are excluded from learner-evidence
scoring. The optional mode setting adds no new advancement criterion. Local source
changes, automated verification, and production deployment are separate states.

## Library reuse within a lesson run

Each new turn skips content already accepted or shown in the learner’s current lesson run.
The browser tries matching candidates in similarity order, including visual candidates.
A different question does not make a previously shown explanation or embedded figure eligible.
Save and resume continues the same history session. Restarting from the beginning opens a fresh run.
The browser receives catalog IDs and compatible vectors after lesson authorization.
Transactions record each new decision and presentation under its own event. A retry
restores the accepted decision and preserves the identity and content of saved output.


## Authored content for a target

An expectation or misconception in `display.autoTutorTargets` may carry `content`: a list of
explanations and questions written or approved by the lesson author. SPARC uses them before
its library and before generation. The field is optional and requires a category-aware policy.

```json
{
  "clusterKC": "photosynthesis.carbon-source",
  "text": "The carbon in glucose comes from carbon dioxide in the air.",
  "category": "fact",
  "content": [
    {
      "kind": "instruction",
      "text": "A plant builds glucose from carbon dioxide and water. The carbon atoms come from the carbon dioxide.",
      "sources": [
        { "label": "Unit 3 reader, page 12", "text": "Carbon dioxide enters the leaf and supplies the carbon in glucose." }
      ]
    },
    {
      "kind": "instruction",
      "text": "Labeled carbon shows where the carbon in glucose comes from.",
      "support": {
        "supportHeading": "Worked Example",
        "text": "Give a leaf carbon dioxide made with carbon-14. The glucose it makes contains carbon-14."
      }
    },
    {
      "kind": "question",
      "responseFormat": "cloze",
      "text": "The carbon in glucose comes from _____ in the air.",
      "referenceAnswer": "carbon dioxide"
    }
  ]
}
```

- An `instruction` is an explanation, optionally with written `support`. With `support` it serves
  only moves that ask for written support; without it, only moves that ask for an explanation alone.
- A `question` has a `responseFormat`: `text`, `cloze`, `multiple-choice` or `true-false`. Text and
  cloze questions need `referenceAnswer`. The other two need `choices`, a list of `id`, `label` and
  `correct`.
- `sources` lists quoted passages. Those of an explanation or its support appear below it in a closed
  **Source** disclosure. Those of a question appear only in the Content library, because they could give
  a learner the answer. Sources never enter a prompt.

SPARC selects the target, move and response format as usual. The server then takes the first piece, in
authored order, that belongs to that target on the current page, fits the move, and has not been used
in the learner's run. If there is none, SPARC tries its library, then generates. Visual support,
feedback, orientation and evaluation are never authored. A shown explanation is not repeated in a run,
even with different support, so a target that needs several turns needs several explanations.

`sparcMoveLibraryService.ts` remains the owner of accepted content. The first time SPARC tries a piece, it
creates a catalog entry scoped to that lesson. Learners in the lesson share it. Shared vector search
and direct library selection exclude authored entries. Identical pieces in different lessons have
independent revisions and removals. Editing a piece creates a new entry and retains the old one for resume. History and exports record the source as `authored`, with no similarity.

Learners' copies of a lesson omit `content`, which holds the answers. The lesson owner's copy keeps it,
so opening a lesson and then editing it cannot drop the field.

Upload validation names the target and piece of each error, for example
`expectations[0] (photosynthesis.carbon-source).content[2]: Cloze question requires exactly one _____ blank in a meaningful statement`.
A piece may hold 3 KiB with its sources, because history stores an accepted instruction twice in one 16 KiB
field, beside the learner's answer. A very long answer or page ID can still exceed that field.

## Joint instruction composition and durable stages, October 24, 2026

### Assessment context and prompt-cache reuse

Assessment uses its own projection of questions, learner answers, and conversational
feedback. Composite explanation and rich-support nodes, media descriptions, library
references, and the lesson background statement are excluded. Each question needs its
own necessary givens. KC/misconception context contains only identities and proposition
text for the existing selected subset; question history carries its target identity and
response format. Matching accumulated descriptive evidence is still supplied.
This projection does not alter saved dialogue, lesson rendering, or resume records.
Citation indexes refer to the projected assessment history; the local projection retains
the original learner response identities for durable source-span citations, without
sending those identities to the model.

The assessment system instructions and response schema are fixed across KCs and
response formats. The schema permits up to four evaluations per target kind; the
existing evidence reducer rejects unknown or duplicate identities against the actual
selected subset before accepting scores. In the user message, append-only assessment
dialogue precedes changing target/evidence data so new KCs do not invalidate the
earlier conversation prefix.

The existing prefix-caching setting controls OpenRouter session routing affinity.
It does not guarantee a cache hit. The application continues to record provider-reported
cache reads, writes and prompt-token counts. Model/provider-specific cache enablement,
minimum prefix size and expiry still apply; no provider is silently substituted and
no automatic prompt-cache speedup is claimed without measured cache usage. See
[OpenRouter prompt caching](https://openrouter.ai/docs/guides/best-practices/prompt-caching).

### Instruction composition

Explanation and requested support are composed together in one structured AI
response. Written support is finished in that response; visual support supplies
the matching brief and description for the existing combined image/video search
or image generation. The practice question remains a separate call using the
completed explanation and actual support. This supersedes the separate support-
then-explanation generation sequence described in older sections below.

The existing library stores an `instruction` entry as one matched unit: `text`
is its explanation and optional `support` contains the companion text, heading,
and media reference. Browser indexes distinguish instruction support types and
use 0.95 for instruction and question reuse. Feedback is generated fresh; visual retrieval
remains one local maximum at 0.95. Browser search and server acceptance use the
same category-specific threshold. Old separate entries are not combined into pairs,
migrated, or deleted.

Checkpoint publication tickets retain the query but never its embedding vector.
Publication reads the browser embedding cache, recomputing the vector from the
saved query after reload. Existing history size limits remain enforced.

The canonical event journals `instruction:composed` before media resolution,
`instruction:resolved` after a requested visual succeeds, and
`instruction:accepted` after library acceptance. The composed checkpoint holds
the brief; resolved checkpoints hold the media; the accepted checkpoint appends
both display nodes together and immediately refreshes the visible instruction,
while the question is still generating and response controls remain disabled.
Written instructions advance directly from composed
to accepted. Each save is awaited before the next operation. Question persistence
and cycle completion precede enabling learner input. The existing history owner
provides idempotent writes; no new lock, polling, or automatic retry is added.

Retries and reloads use the last durable checkpoint, preserving the explanation
and its brief instead of regenerating completed work. Lost publication
acknowledgements use the existing accepted library decision. Old incomplete
unpaired moves are not resumed as matched instructions. Historical completed
nodes remain readable. The SPARC surface owns an abort signal for each mounted
dialogue scope. Navigation or a scope change cancels that controller's continuation:
provider results and new history writes check the signal before acceptance. A write
already sent retains its durable checkpoint, but cannot trigger further generation
or UI publication after cancellation. Reopening resumes accepted checkpoints;
abandoned startup work cannot keep writing into the resumed turn. This lifecycle
does not introduce retries or weaken the server's conflicting-write rejection.
Loading messages are Preparing instruction, optional Preparing visual
support, and Preparing question; display order remains explanation, support,
question. Client and server must be released together for the new instruction
payload and checkpoint contract. No TDF authoring fields change.

## Practice history and initialization lifecycle, October 23, 2026

Practice history saves do not rebuild dashboard or course summaries. Dashboard
entry refreshes its history cache before reading dashboard or course snapshots;
last-used unit and resume state still save during practice. Dashboard cache
version 8 counts one assessed SPARC response, excluding intermediate checkpoints
and per-KC evidence copies. Older cache totals rebuild on dashboard access.

Failed browser retrieval attempts stop their subscription and observer, clear
partial vectors, and leave the category cache. A failed categorized-dialogue
initialization exposes the existing localized Try again action. Each explicit
attempt reinitializes the failed work; there is no automatic retry loop or
substitution for invalid data. The learner cannot submit before initialization
succeeds. Retired exposure and manifest records are not migrated or deleted by
these changes; the existing user-deletion owner retains access to retired
user-specific exposure records.

## Practice round-trip reduction, October 23, 2026

A local cache miss asks the existing exact-event lookup whether a decision was
already accepted before generating. It creates no pending-request write. Publication
validates the generated request under the authenticated account and saves its
accepted decision. A hit still fetches and accepts the exact selected ID.
Publication returns the already-held content when its decision wins; a concurrently
accepted decision remains authoritative.
Persisted history restores presented components. If publication succeeded but
history did not, a repeated generation may produce a draft; publication returns
the existing accepted content before that content is journaled.

Canonical history is the sole record of presented components. Obsolete exposure
and move-manifest projections and the separate `presentSparcPrimitive` method
have been removed. Assessment batches retain atomic, idempotent persistence.
Component persistence is still awaited and failures propagate. Excluding provider
calls, a generated library component uses exact-event lookup, publication and
history persistence; a retrieved component uses selected-ID lookup and history
persistence. Exact-event lookup is necessary even when previously accepted content
has been removed from the browser's eligible vectors.

Visual primitives skip primitive search and query embedding before their brief
is generated, while retaining exact-event decision lookup. The later combined image/video search remains the only visual
search. When storing the visual component, the server reuses the selected media's
existing vector for catalog browsing; it never stores an empty placeholder vector.
Authored assessment target vectors, when more than four misconceptions require
selection, are prepared alongside library caches during initialization. Scoring
uses the same completed-vector cache. Component generation order, provider retry
policy, and cache retention policy are unchanged. No stored learner data is
rewritten, and no TDF fields change. Client and server must use the updated
structured publication-ticket contract together.

## Browser-owned practice retrieval, October 23, 2026

This contract supersedes server candidate searches, question novelty rejection,
video-first/image-second selection, and coordinated practice generation described below.
The browser prepares each live category index when an actual component request
first needs it, using that request's saved orientation ownership and response format.
Startup does not preload an owned text pool for an `off` turn or subscribe to
unused question formats. Later requests reuse the category cache. The
authenticated lesson-authorized `sparcRetrievalEmbeddings` publication projects only IDs and
embedding vectors from indexed category selectors. These are DDP cache documents,
not another stored library. Additions, vector changes and removals update the local
index. Account changes stop subscriptions and clear their normalized vectors.

Each row is normalized once on cache insertion/update. Each lookup normalizes its
query once and scores the compatible vectors. For instructions it orders qualifying
entries by descending score and breaks ties by entry ID. The browser tries each
entry at most once until the server accepts a usable result or the list is exhausted.
Reusable text components use 0.95; feedback and evaluation are excluded, retaining
the approved component-type/question-response-format categories. Images and videos across languages compete in a single
visual index with one query and a shared **0.95** threshold. An absent authored
content language is retained as descriptive metadata and does not exclude videos.
Each candidate is fetched by ID only when needed. A removed instruction is skipped.

Completed query embeddings are cached in browser memory, scoped to account, lesson,
model and exact input text. Missing embeddings use the existing authenticated API
proxy so provider keys remain server-side. Concurrent cache misses and generation
requests are independent: no shared in-flight promise, generation lease, polling,
global image lock, second visual search, or duplicate-generation suppression.
Two misses may create two copies, each with its own content identity.
The authenticated embedding proxy releases the connection's DDP method queue after
its access/credential checks so independent provider calls can overlap as well.

The server validates category membership on the selected record and persists
content, accepted decisions, presentation history and removal receipts. Saved
decisions resume the same presented content without changing historical ownership.
Administrative curation/browse rebuild locks are outside the practice path and
remain owned by those maintenance operations. No learner-history rewrite or TDF
schema change is required. Existing indexes are supplemented for vector-only cache
initialization. Cache loading intentionally covers the complete requested category,
with Mongo transport batches and no content, media, or private history payloads.

## Durable learner submission, October 23, 2026

Categorized instructional cycles save the existing `response-submitted` event as a
`:submission` transition before calling the assessor. This checkpoint owns the
learner utterance and disables its input controls; the event retains the existing
question/choice identity and canonical lesson, page, attempt, and course scope.
The app publishes the answer only after the history writer acknowledges it.
Submission alone awards no score, model update, assessed turn, or completion.

Document startup resumes a saved submission whose assessment is unfinished using
the saved answer and the pre-response scoring context. Accepted assessment, feedback,
decisions, and instructional components continue through their existing checkpoints.
Retries use the original event and transition identities. Concurrent differing writes
remain explicit conflicts rather than replacing accepted work.

Existing histories whose learner utterance is owned by the assessment remain readable
without migration or rewriting. New assessments do not append a second learner node.
No TDF fields, provider settings, or server endpoints change. An answer that never
reaches the server cannot be restored after a browser closes; failed saves must not
start assessment or present successful acceptance. Unsubmitted drafts are outside
this contract.

## Content-removal lookup diagnostics

Content-removal receipt lookup failures are retained in the existing recoverable-warning
log as `sparc.contentRemovalCheckFailed`, with bounded, credential-redacted error name,
code and message plus the lesson and reference count. Reporter identity and time are
server-owned; reads remain admin-only. Successful lookups and confirmed removal markers
are unchanged. Reporting failure preserves the original lookup rejection and logs both
causes through the admin-controlled client logger. No learner answers, content, stacks,
or provider payloads are included.

## Sparse assessment output, October 22, 2026

The evaluator returns entries only for selected targets supported or contradicted by
learner evidence. Unaddressed targets are omitted; omitted scores and retained evidence
carry forward without synthetic evaluations or history records. Unknown and duplicate
target identities remain errors. The four-KC/four-misconception selection is unchanged.
KC summaries contain demonstrated and unresolved requirements. Incorrect claims appear
only in misconception summaries, including in subsequent scoring and teaching context.
Existing saved evidence retains its established storage shape; new KC summaries store
an empty incorrect-claims list at that boundary, without rewriting prior learner history.
Learner quotations remain required for returned evaluations: they validate source
attribution and are saved as response IDs and character spans when a summary changes.
Instructional content uses descriptive summaries rather than those quotation spans.

## Turn efficiency, October 20, 2026

Evaluation follows the selected production rule set; these limits are not a
framework-wide SPARC contract. The agent and student instructional-cycle rule sets
evaluate at most four expectation KCs: the current KC and its three
strongest graph neighbors, with deterministic identity ordering for tied strengths.
It separately evaluates at most four misconceptions ranked by embedding similarity
to the current KC, always retaining an active misconception within that four-item
budget. For larger misconception sets, the dialogue provider embeds authored target
and misconception texts and caches up to four target sets in memory, keyed by account,
lesson, model, and exact authored text. These vectors contain no learner answers. Existing scores and
evidence for unassessed targets carry forward. This deliberately trades detection of
distant transfer on a given turn for a smaller assessment; it does not reset those KCs.

AutoTutor's progressive-scaffolding production rules retain evaluation of the complete
authored expectation and misconception rubric in one assessment request. They do not
require a current KC, graph-neighbor selection, or assessment embeddings. The shared
provider adapter follows the same runtime selection as the dialogue bridge.

The agent condition starts feedback and instruction generation concurrently after
durable assessment. Authorized SPARC provider methods release the connection's DDP
method queue before awaiting provider output so the requests can overlap on the server.
Its transient `instructional.feedbackStarted` fact allows move
selection; the cycle owner waits for saved feedback before saving or displaying any
new instructional component and before completing the turn. Accepted decisions and
components still resume without reselection. Failures drain the feedback operation
before returning. The student condition still displays feedback before offering choices.
This supersedes the earlier feedback-before-selection ordering described below.

Model history omits untouched initial expectations, numerically unchanged gains, and
unchanged OET values. The comparison uses durable model observations so an assessment
saved before an interrupted model write can still finish on resume. Existing history
requires no rewrite. Score and descriptive-evidence writes already omit unchanged values.

Library search reads bounded pages of vectors and necessary metadata, ranks qualifying
candidates by cosine similarity, then loads content and checks availability and question
repetition in descending similarity order. It stops at the first acceptable candidate.
The relevance and repetition cutoffs remain separate; no semantic suitability judge
or additional relevance filter has been added. Exposure/manifest ownership is unchanged.

Video queries use teaching-target prose against transcript vectors at a provisional
0.80 cutoff. Image queries retain the complete instructional need at 0.95. One
controlled biological-species case supported this separation; broader retrieval
precision has not been established. Existing catalog vectors and decisions are unchanged.

Joint explanation/question generation is not enabled: question retrieval depends on
the realized explanation, so both misses cannot be known in advance under the current
reuse-first contract. Model comparisons do not change saved model/provider settings.

Accepted learner answers retain their review colors during practice and after reload.
Only the selected multiple-choice or true/false option is green for a keyed correct
answer or pink-red for an incorrect one. Text and cloze responses are green if that
response's saved assessment increased any expectation coverage or reduced any
misconception support; otherwise they are pink-red. Any positive gain qualifies,
independently of the controller's meaningful-gain threshold. Pending or unassessed
answers remain neutral. Colors come from each response's own saved assessment;
later progress does not recolor earlier answers, and review never rescores history.


Text-response controls appear inline after the current tutor content only when the
active move requires a typed answer, including cloze. Multiple-choice and true/false
questions end with their answer options. The text field and Submit are hidden during
initialization, generation, instructional menus, recovery, and completion. A newly
active text field receives keyboard focus while the learner is following the latest
content; completion Continue
and recovery controls remain within the conversation. The Progress caption includes
the localized turn count, followed by the expectation and misconception meter rows.

Instructional moves reveal only the available prefix of their prescribed component
order: explanation, support, question, omitting components the move does not request.
Support may be generated and saved first, but waits for its explanation before
appearing. Ready pieces appear together without timed pauses. Administrative-removal
checks apply per component, so checking a new component does not hide earlier content.
Removal receipts and references to earlier content retain their ordered positions.
A figure's loading status may appear after the explanation, but the question and its
response controls wait for the actual image to load and decode. Figure or content-check
failures remain inline and block later pieces. Video support requires its checked
player shell to render, not playback or completion. These are presentation rules;
generation, saved identities, assessment, and resume checkpoints are unchanged.

The conversation owns one scroll-following controller. New content and media resizing
follow the bottom while the learner remains within 48 CSS pixels of it. Scrolling
farther up preserves reading position and keyboard focus until the learner returns
to the bottom. Resize observers and queued scroll updates are released on unmount.

Categorized SPARC conversations display localized **Turn 1**, **Turn 2**, and later
headings. Feedback ends the preceding turn; the next instruction or student choice
starts the next turn. These headings are derived from the displayed sequence and
do not change stored events or assessment counts. Completed feedback does not create
an empty trailing turn. Scrollbar space is reserved to avoid width changes, and
resize-driven following and Progress clearance are applied before paint rather than
deferred to another animation frame.

On resume, the retained-history snapshot marks the initial conversation as restoring.
The surface mounts it hidden and inert while administrative content checks and saved
image decoding settle, then reveals the same mounted nodes after layout. This avoids
flashing unchecked answers and repeatedly expanding old figures. The existing loading
status remains visible during preparation; check and initialization errors are exposed
inline, and failed figures settle as inline errors without releasing their questions.
This gate applies only to the initial restore, not progressive tutor output. Desktop
and mobile delayed-check/image coverage is in `scripts/sparcRestoreLayoutBrowser.test.cjs`.

Local regression commands from `mofacts/`: `node --test scripts/sparcDialogueScroll.test.cjs`,
`node --conditions=browser --test scripts/sparcOutputLimitSurface.test.cjs`, and
`node --test scripts/sparcReadingOrderBrowser.test.cjs`. The browser test requires the
supported watcher at localhost:3200 and installed Chrome. It mounts the production
surface, nodes, and figure components in a synthetic page on that origin, with service
boundaries injected and video playback replaced by a player-shell fixture. It uses
no account, saved learner data, provider calls, or submissions; generated fixture
files and screenshots stay under ignored root `tmp/`. This does not replace full
Meteor integration coverage.

SPARC AutoTutor displays select one runtime-owned production set through
`instructionalController` (`adapterId: "sparc-autotutor-v1"`, `policyVersion: 1`):

| `policyId` | Role |
| --- | --- |
| `progressive-scaffolding-v1` | Conditional Pump, Prompt, Hint, Assertion scaffolding with meaningful progress, expectation coverage, misconception interruption/repair, and completion; no category-specific compositions. |
| `dynamic-instruction-agent-v2` | Category-aware compositions and text/MC formats with Boltzmann selection and fixed OET. |
| `dynamic-instruction-student-v2` | The same category-aware instructional alternatives with learner move selection. |

Each session uses one effective policy. Legacy lessons retain their authored progressive
policy for admins and non-admins. Categorized policies use server-verified lesson access for enrolled learners and demo participants. Administrative editing, curation, browsing and deletion remain admin-only. Display
resolution and submission share the same access check without substituting a policy.
Retired and unknown identifiers fail explicitly. Upload and runtime use the same
supported-policy contract and `sparc-autotutor-v1` adapter, at policy version 1.

Assessment receives the retained demonstrated and unresolved requirements in
`priorEvidence`. Outside Learning Preview, those lists also guide question generation.
The evaluator reassesses that existing KC
requirement decomposition, carries earlier demonstrations forward, and combines them
with newly resolved requirements when calculating cumulative coverage. A later answer
need not repeat earlier demonstrations; absence alone cannot make them unresolved again.
The evaluator infers a decomposition only when none exists yet, rather than inventing
a new set on each turn. This changes assessment instructions, without a new scoring
pass, question validator, TDF field, or history migration.

Assessment infers the authored requirements elicited by the actual question and credits
the meaning demonstrated by a correct contextual answer, respecting response format.
It does not demand an unrequested justification or infer untested parts of the KC.
Retained unresolved evidence identifies specific remaining authored meaning a follow-up
could elicit; this uses the existing evidence fields and whole-KC coverage rubric.
The prompt groups this work into five responsibilities: contextual interpretation,
cumulative evidence, separation of student evidence from supplied information, direction
and coverage, and citations with remaining requirements. Coverage uses the minimum
distinct substantive authored requirements, weighted equally; relations retain their
participants, roles, and direction together. An unresolved defining connection earns
no partial credit for merely naming a participant. Strength 0 means none, 0.5 half,
and 1 all; intermediate fractions remain available. Examples and repeated explanations
do not create requirements. Format-specific instructions appear only for formats in
the current response or retained dialogue. These are model-inferred judgments, not
an empirically calibrated proficiency measure.

## Dynamic instruction

For units without a configured `sparcsession.startingKC`, target ranking derives its anchor from the saved current expectation cycle,
including when that KC has just reached coverage and selection advances. During
a misconception cycle, the most recent saved tutor instruction on a KC retains
the anchor. Learner text, feedback, and misconception identifiers do not become
graph nodes. The shared projection applies the configured frontier/coherence/
centrality weights and remaining-need penalty; fresh lessons with no prior KC
retain centrality-based startup. Resume reconstructs the same anchor from existing
cycle and dialogue history, with no new persisted fields or migration. Accepted
decisions still resume unchanged. Explicit caller-supplied anchor options remain
supported for existing callers.

### Instructional formatting and theme

Generated instructional text uses Markdown with GFM tables. The client parses and
sanitizes it on display, including when restoring saved conversations; learner text
and multiple-choice option labels remain plain text. Whole-document `md` or
`markdown` fences are accepted as Markdown envelopes, while other code fences retain
their code-block meaning. Text cannot embed executable HTML, remote media, or form
controls; generated figures retain their separate saved-asset path. Existing semantic
HTML in rich instructional history is sanitized by the same renderer.

Tutor explanations, support, question stems, feedback and library previews support
KaTeX math: use `\( ... \)` inline and `\[ ... \]` for displayed equations.
JSON strings must escape each backslash (`"\\(x^2\\)"`). In Markdown tables,
write `\vert` instead of a literal pipe inside a formula. Code spans and fences
stay literal; dollar amounts are not math delimiters. Learner answers and option
labels remain plain text, with Unicode notation available for options.

The client recognizes math before Markdown consumes backslashes, sanitizes authored
HTML using the existing restrictions, then inserts separately sanitized KaTeX
output into text nodes. Only renderer-produced markup receives the MathML, SVG and
layout permissions needed for typesetting. KaTeX and its fonts/CSS are bundled
locally; untrusted commands cannot load remote images or add HTML attributes.
Macro expansion and size are bounded, and macros do not persist between formulas.
MathML provides accessible notation alongside the visual HTML. Invalid expressions
show a localized rendering error with escaped source; they do not interrupt the
conversation or silently substitute a different formula. Saved source and exports
remain unchanged, so intact stored formulas render on reload without migration.

The pinned KaTeX package's MIT notice is distributed at
`/licenses/katex-LICENSE.txt`. Focused formatting, sanitizer, accessibility and
saved-text regressions run from `mofacts/` with
`node --test scripts/sparcInstructionMarkdown.test.cjs`; the same TypeScript
suite is discovered by the full Meteor client runner.

Conversation content shares the theme-based rich-text styles for tables, headings,
lists, and code, without adding a control border around each paragraph. SPARC buttons
use the theme's button height, line height, action border/hover colors, and disabled
colors. Submit uses the primary action colors. Focus has a visible accent ring and
selected answers retain a separate accent outline. Rendering does not rewrite history
or recalculate learner scores.

Tutor outputs can use the conversation width for comparisons and tables; prose and
answer lists retain a 70-character reading measure. Tables keep a 36rem minimum
width inside their own horizontal scroll container on small screens. Answer options
use normal-weight, start-aligned text with 1.5 line spacing. Subtle support surfaces
and spacing replace nested conversation/support borders.

Consecutive outputs from the same speaker share one Tutor or Learner label. Each
administrator production output has a small asterisk inside its lower trailing edge,
using the bubble's existing inset without a separate metadata row or added vertical
padding. Hovering, focusing, or tapping the asterisk shows its production and selection
metadata in an overlay. Escape or clicking outside dismisses it. The existing
administrator gate controls whether diagnostics are rendered at all; this presentation
does not modify learner history.

Rejected stale choice submissions report `sparc.staleQuestion` through the existing
administrator Recoverable Warning Log. Reports contain lesson/page and question/node/
cycle identifiers, replay guard flags, transition count, and a presentation snapshot
captured before pending disables the clicked control. They contain no question,
answer, generated content, or provider payload. The existing authenticated reporting,
rate limit, exact field validation, server-owned reporter/time, and admin-only reads
apply. Reporting is best effort and cannot replace the original rejection or alter
learning state. These are client-reported diagnostics, not verified scoring evidence.

SPARC units omit the left practice-tools menu. The practice header reserves the
return button's natural width and keeps its label on one line; long lesson titles
wrap within the remaining space, with at most two visible lines. The header contains
both controls above the learning canvas.

### Assessment change records and full resume

Instructional-cycle assessments persist one history row for each KC coverage or
misconception-support value that changes from its previous value. An absent score
has the existing zero baseline; unchanged zero or carried scores create no score
row. A misconception returning to zero is a real change and is saved. A separate
`:assessment` row retains the learner utterance and derived turn/controller facts.

The client sends these bounded rows together through `insertHistory`. The server
accepts only admin SPARC assessment batches sharing one user, lesson, attempt,
response, course context, and policy. Batches are capped at 256 records and 1 MiB;
each record still satisfies the existing 16 KiB extension and 32 KiB wire limits.
One snapshot/majority Mongo transaction accepts the changes and completion row,
so a failed transaction exposes no partial assessment. Stable transition IDs
deduplicate retries; conflicting content fails explicitly. This requires the
existing Mongo replica-set setup, with no sequential-write substitute.

History loading retains the existing scope and chronological ordering. Replay
reconstructs current target values from the change rows and combines them with
the completion row's metadata. Existing saved bundled assessments remain readable;
they are not rewritten. Interrupted later model updates, feedback, or instruction
reuse the accepted assessment without another evaluation or duplicate score rows.
Ordinary non-SPARC history continues to use its existing single-record writer.

Categorized SPARC publishes progress immediately after the assessment batch is
durably accepted. The progress card releases its pre-answer snapshot at that
checkpoint, so scores and turn count update while feedback and the next instruction
are still being prepared. Failed assessment writes publish no credit. Response
controls and completion navigation still wait for the pending tutor turn to finish.

Resuming an accepted instructional decision restores its response-local assessment
facts and candidate projection before generating remaining components. Selection
diagnostics therefore match the original execution. The decision checkpoint owns
the decision, selected-action, and active-cycle facts; generated cycle completion
does not repeat those assertions. Overlapping original and resumed executions
produce identical component and completion records under the existing strict
history conflict checks. Student-selected completion retains the selected option
consistently in both executions. Completed saved cycles are reused without rewriting them;
no history migration or learner reset is required.

### Maximum-relationship KC progression

Set `unit.sparcsession.startingKC` to the exact expectation `clusterKC` identity.
Canonical upload embeds expectation text using the existing model, generates the
complete relationship graph, and computes a maximum-weight Hamiltonian path with
that KC fixed as its first endpoint. There is no relationship cutoff. HiGHS solves
integer weights at the graph's existing six-decimal precision and adds subtour
cuts until it proves one optimal path. Solving runs in a disposable server worker.
A failed or unproved solve stops upload; there is no heuristic substitute.

The server saves `kcGraph.chain` facts keyed by starting KC beside the graph. Distinct
unit starts on the same page receive separate generated paths. Packages cannot
supply any `kcGraph.*` facts, and exports omit them. The TDF parameter is the sole
authored start; page resolution carries it into the runtime selection policy.
An absent, incomplete, or mismatched generated chain fails explicitly.

Practice selects the first KC in that path whose coverage is below the existing
criterion (normally 0.8). Incidental credit skips already covered KCs. An active
unfinished cycle stays active; misconception repair retains its priority. The
centrality/frontier/coherence formula does not rank targets in these units. Move
and assistance competition, assessment, and stopping criteria are unchanged.
Student Next KC uses the same first-uncovered target selection as the agent;
offering a menu does not advance the active target. Resume restores coverage from
existing history and scans the same saved chain; accepted decisions are replayed
unchanged, with no additional progression counter or history rewrite.

### KC-led startup

For categorized v2 policies, `document-loaded` lets the existing expectation-start
productions select the first uncovered KC in the generated chain when
`sparcsession.startingKC` is set. Units without that parameter select by centrality
at startup, with the stable target-ID tie break. Only
moves for that target compete. Agent selection realizes its chosen move; student
selection first offers the existing move menu. No learner answer, assessment, feedback,
or model update is fabricated at startup; the learner turn count remains zero.

Exactly one authored `dialogue.source` fact with a nonempty `topic` supplies lesson
context. Categorized packages omit the fixed opening node and focal-question heading.
The progress widget starts collapsed at the upper right of the instructional surface.
Opening it overlays the conversation without reserving a header row or resizing the
conversation. It stays open until toggled closed while the lesson view remains mounted;
responses and move selections do not dismiss it. The native disclosure supports keyboard
activation, Escape from its toggle, visible focus, and reduced motion. Each question supplies its
own givens. An expectation-start explanation briefly establishes the concept's basis
or purpose in the topic; continuation explanations address the current need.
Startup decisions and completed primitives use canonical history, so an interrupted
startup resumes its saved decision/components and a completed or established attempt
reloads without another generation. Existing v1/reference units retain their authored
opening behavior.

### Category-aware instruction and response formats

The v2 dynamic policies require `category` on every entry in
`display.autoTutorTargets.expectations` and `.misconceptions`. Allowed complete combinations
are `fact`, `model`, `rule`, `fact-model`, `fact-rule`, `model-rule`, and `fact-model-rule`.
`model-rule` represents a principle. Misconception categories describe the corrective
understanding. App upload validation and runtime target construction reject missing or
invalid categories for these policies; they do not infer a category. Other policies do
not acquire a new required field. The generated stimulus schema describes this field.

`sparcDynamicInstructionRules.ts` builds 560 automatic instructional productions
(five target transitions × four compositions × four response formats × seven categories),
plus evaluation, feedback, and stop. Student instruction selections explicitly match
the same category. `sparcCategoryInstructions.ts` maintains the fact/model/rule, move,
response-format, and synthesis blocks once. The KC text identifies the knowledge;
the assigned category supplies the learning-process focuses. Generation does not infer
a separate recall-only, recognition-only, application-only, or explanation-only
classification from KC wording. These can be overlapping demonstrations of the same KC.

| Category | Learning-process focuses used to construct the move |
| --- | --- |
| Fact | Memory and fluency through retrieval and recall |
| Rule | Induction and refinement through varied cases, generalization, discrimination, and application |
| Model | Understanding and sense-making through relationships, interpretation, self-explanation, prediction, or reconstruction |
| Fact–rule | Recall of an invariant factual relationship combined with functional application within its validity conditions |
| Fact–model | Retrieval and recall combined with understanding and sense-making |
| Model–rule (principle) | Induction and refinement combined with understanding the model-based rationale |
| Fact–model–rule | All three focuses integrated around the same knowledge, including transfer to unfamiliar target-relevant cases |

This is the approved MoFaCTS adaptation of the learning-process relationships in
[KLI Table 4 and its discussion](https://pact.cs.cmu.edu/pubs/KLI-KoedingerCorbettPerfetti2012-pre.pdf),
not a claim that our seven combinations reproduce the paper's Table 3 taxonomy.
The three instructional compositions supply support for those focuses; response
formats constrain their expression and the resulting evidence. Combined categories
receive every selected focus, integrated into one coherent move rather than unrelated
tasks or every possible method on every turn. Model naming alone does not establish
relational understanding; rule recitation alone does not establish generalization;
a single correct response does not establish fluency. These generation instructions
do not add scoring dimensions, category-specific assistance, or automatic credit.
No extra synthesis provider call or generation engine is introduced.

Fact-rule generation joins an invariant factual relationship, often a formula worth
recalling, to functional selection, application, or rearrangement within its validity
conditions. Its lawlike character belongs to that combination; recitation alone does not
establish correct use, and a deep model derivation is required only when the authored KC
calls for it. Use varied applications and boundary cases when appropriate. Fact-model-rule
generation integrates all three focuses and promotes transfer to unfamiliar but target-
relevant contexts, examples, or representations while preserving the underlying
relationship. Match novelty and support to the selected move, response format, and learner
need. Transfer may be scaffolded; do not add new KCs or force every activity into one
turn. These are generation instructions, not new scoring criteria or a spaced-practice
schedule.

The review workbook in `docs/sparc-primitive-instructions-proposal.xlsx`
contains the earlier 42 text/MC specifications and ten initial target assignments;
the runtime now composes 112 specifications across all four response formats.

Complete-move assistance is the sum of the move composition effect and the
question response format effect, both in logits. Text is the reference format.

| Move composition | Effect | Question response format | Effect |
| --- | ---: | --- | ---: |
| Question | 0 | Text | 0 |
| Explanation → Question | 1 | Cloze | 0.25 |
| Explanation → Written example/comparison → Question | 2 | Multiple choice | 0.5 |
| Explanation → Visual support → Question | 2 | True/false | 0.75 |

Selection temperature is 0.2.
The expectation floor remains 0.2, OET is fixed at 0.8, and the current-target boundary is unchanged.
The registered move IDs append `.text`, `.cloze`, `.multiple-choice`, or `.true-false`
to the dynamic base action. Student menus present those sixteen instructional options as
three compact columns: Same/Next KC, four move compositions, and four question formats.
Only Same KC is selected initially. Selecting both a composition and format starts
the move immediately, using the KC choice already made. A combined Next KC choice
binds the selected move directly to the offered next target in one event; it does
not open another menu or assess a learner answer. Existing offered-option identities,
target validation, accepted decisions, and generation recovery remain in use.
Same KC retains the last student-selected target, including when the learner
deliberately chooses further practice after meeting its goal. Next KC selects the
unfinished target the agent would select on advancement, with the same chain or
ranking and misconception priority. It does not apply a second advance after
automatic selection or cycle through completed targets. When the current target
is still unfinished, Next KC requests advancement using that same ranking with
the current expectation excluded. If no other eligible target exists, Next KC
is unavailable. The accepted student choice, not presentation of the menu,
changes the active target.
Set `sparcsession.learningPreview: true` on a categorized agent or student unit to use fixed gains. Both projections apply the format's correct or incorrect increment to the assisted baseline (assessed ability plus selected assistance in logits, converted to probability).

In agent-controlled Learning Preview, the active turn shows **Best Case** and **Worst Case** together below its heading and progress line. The crown and 80% label share one line above the criterion marks on both bars. Each row shows the projected probability and signed change in percentage points. The bars appear when the question is ready and disappear on submission. Human and simulated learners see the same projection.

Student move and format choices stay provisional until **Confirm**. The single bar shows **Mastery —** until a choice is available. Switching cases changes the displayed outcome without submitting an answer. The theme owns presentation for both policies. See [central application presentation](theme-presentation.md).

The existing evaluator returns right or wrong, and the alternative model adds one fixed logit increment to the selected target. Correct and incorrect increments start at 2.8/1.4 for text answer, 2.1/1.05 for cloze, 1.4/0.7 for multiple choice, and 0.7/0.35 for true/false. The eight parameters are independent. The model starts at logit(0.2), and remaining work and completion use accumulated knowledge.

In Learning Preview, the agent and student policies use the same content history for human and simulated learners. After SPARC selects a target and move, generation receives earlier tutor questions and the selected target’s earlier explanations and support. The generator uses this material to vary the case. The instruction, question and visual queries omit learner answers, assessment summaries and numeric assessment scores. Transition wording excludes adjacent answer feedback. Human scoring and feedback still use the learner’s response. The controller still uses progress to select targets and moves. Outside preview, the selected target’s evidence continues to guide generation and retrieval.

The simulator stores a fixed pair of optional personas in `users.sparcMock.personas`. Both start blank and are independent of the administrator’s profile and the lesson’s teacher. Human preview sessions still use the profile and lesson settings. In preview, roles with no descriptions contribute no prompt text or embedding fields. Each new mock user saves the selected roles at creation. Reopening and exporting the run use that snapshot. Earlier runs with no saved settings report `personas: null` and explicitly use blank personas for subsequent turns.

Across categorized lessons, the question call returns a separate `referenceAnswer` for free text or the missing text alone for cloze. Choice questions keep exactly one correct option. The shared library stores the answer with the question. The reference answer stays out of the question stem, embedding query, similarity ranking and reuse criteria. The library editor lets administrators inspect and revise it. Existing catalog entries retain their original eligibility. A simulation needs the answer in its saved question before it can sample a typed response.

A simulator batch runs sequentially in the administrator's browser. Set **Number of simulated students** (default 1) before starting. Each student has fresh history and the same initial probabilities and personas. The server saves the batch ID, position, total and reserved next session ID in `sparcMock.batch`. A successor requires the same owner, lesson and settings and a saved final assessment and cycle. To resume after closing the tab, reopen the same preview, select the highest numbered student in the batch and choose **Resume batch**. Single runs have no batch metadata.

In student-controlled Learning Preview, **Menu strategy** determines which offered move the simulator selects on the current KC. **Random** (the default) samples uniformly. **Unassisted short answer** always chooses a text question without instruction. **Maximum success** chooses the most assistance, sampling uniformly among ties. The current ties are true/false with an explanation and either a written or a visual example. The simulator advances at estimated mastery. Agent control uses the regular competition. The server saves the selected strategy in `sparcMock.menuStrategy` and requires the same strategy for every student in the batch.

Human and simulated learners share OpenRouter connection recovery. If a transient failure prevents a connection from opening, the transport retries the same request after 1, 2, and 4 seconds, subject to the original deadline. This covers generation, embeddings, images, and model catalog reads. Each retry records the error code and delay in the AI flow log. It preserves the current turn, answer, and learning credit. HTTP responses and ambiguous delivery failures do not trigger connection retries. If the request still fails, the usual error handling applies and an automatic batch pauses at its saved checkpoint.

In categorized Learning Preview units, administrators with diagnostics enabled can select **Tools → Student simulator**. The drawer closes and setup opens in the lesson area. Setup pauses the learner’s reading clock and keeps the conversation in place. **Close** or **Escape** returns to the conversation. Starting or resuming a simulation collapses setup and keeps the learner’s clock paused until exit.

Each run creates a credential-free Meteor user. The browser draws correctness once, submits the corresponding answer, and uses the sampled result for fixed gains and local feedback. A typed miss submits an empty string. A choice miss selects uniformly among the wrong options. Resuming a saved submission preserves the exact answer. The simulator uses the same browser embedding search and shared instruction, question and visual catalog as a learner. The server verifies the mock run before recording retrieval, publication and visual decisions against that student. Provider access stays with the signed-in administrator. The server binds each history write to the administrator’s mock user and preview unit and uses the shared history commit path. Both users and history rows carry `isMockUser: true`. Learner dashboards exclude mock rows. Owned lesson TSV downloads include them with `CF (Mock User)` set to 1. See [History](history.md) for the attempt and outcome fields. See the [simulator procedure](https://github.com/memphis-iis/mofacts/wiki/SPARC-Instructional-Cycle-Specification#student-simulator).

For either preview policy, `users.sparcMock.initial` holds the base KC probabilities. Each mock user also stores `sparcMock.model` with `proficiencyOffset` (default 0 logits), `learningRateMultiplier` (default 1) and `assistanceDiscount` (default 0). The multiplier and discount are nonnegative. Each batch repeats these settings. The student's starting logit is the bounded logit of the KC probability plus the offset. Correctness uses the current student logit plus both move and format assistance. The student gains `learningRateMultiplier × fixedGain / (1 + assistanceDiscount × moveAssistance)` logits. Format and correctness select the fixed gain. Only instruction (0, 1 or 2) enters the denominator. The tracer and both preview projections share the divisor with the student. The tracer adds `fixedGain / (1 + assistanceDiscount × moveAssistance)` and advances at 80% estimated mastery. Only the student uses the starting offset and learning-rate multiplier. Historical assessments retain their recorded student and tracer gains.

Before an answer, `forecastTracerTurn` uses the controller's accumulated KC logit and the planned move. Both preview policies receive `tracer.probabilityCorrect = logistic(traced KC logit + move assistance + format assistance)` and `tracer.expectedSeconds = planned seconds + 10 × (1 − probabilityCorrect)`. A question alone costs 10 seconds, an explanation with or without a written example costs 20, and planned visual support costs 30. The tracer uses its own estimate even when the evaluator score used for the bars differs. The shared move parameters contain no learner state. The current policies do not rank moves by time.

The simulator saves `sparc.mockOutcome` on the assessment completion row, outside the tutor transition. It contains the student's actual logit gain and modeled seconds for the delivered turn. The simulated learner spends 10 seconds per question, 10 more for instruction and 10 more once for visual support or a Markdown table. Plain written examples cost no extra beyond the text instruction. Each incorrect answer adds 10 seconds of review, including on questions without instruction. Correct answers have no review cost. Knowledge tracing, move selection, playback and measured event timestamps are independent of this clock. Replay sums the saved times without recalculating earlier trials. Runs predating these settings keep their original controller gains and have no modeled total when prior times are unavailable.

The presentation uses connected full-width buttons, one selection per column,
subdued but clickable alternatives, and no radio controls or visible headers.
It measures the intrinsic unwrapped menu and uniformly scales its width and height
to fit its container. The central theme owns all appearance, including segment
height at 80% of the theme button height and equal padding in every column.
Completed choices display a read-only row of the three selected buttons through
the same presenter. Replay reconstructs Same/Next KC from the saved offered
targets and accepted event, preserving the underlying records without migration.
Earlier navigation-only decisions display their recorded Next KC choice alone;
they do not invent a composition or question format that was not selected.

Cloze uses the existing response box and one uniform `_____` blank for a meaningful
word or short phrase, without a word bank or exact-match answer key. Completing it must
require understanding the statement rather than grammar or word shape alone. The scorer
can credit understanding of the entire statement and its relationships, without treating
supplied wording as an independently produced explanation. Equivalent wording and ordinary
typos are accepted semantically; no fixed cloze ceiling or multiplier is imposed.

True/false reuses the choice controls with exactly two stable options, `true`/True then
`false`/False. Their order stays fixed. The generator supplies one clear proposition and
one correct flag, avoiding compound claims, double negatives, ambiguity, and wording tricks.
Choosing False rejects the displayed statement; it does not endorse that statement or
establish all alternative claims. Answer-key correctness remains distinct from KC coverage.
Both typed and selected answers retain the saved question identity and actual format for scoring.

The original format instructions draw on [Waterloo's item-writing guidance](https://uwaterloo.ca/centre-for-teaching-excellence/catalogs/tip-sheets/exam-questions-types-characteristics-and-suggestions)
and the [Kansas Curriculum Center guide](https://www.vet.k-state.edu/academics/clinical-sciences/docs/writing-test-questions.pdf),
especially its true/false and completion sections. Cloze prompts omit meaningful content,
avoid grammatical/length clues, and specify numerical units or precision when needed.
True/false prompts request varied truth values without predictable patterns or an extra
explanation task. These are prompt-quality requirements; structural validators enforce
one blank or the exact binary choices rather than claiming to certify semantic quality.

Generated MC questions have three or four distinct options with stable IDs and exactly
one correct answer. The library service randomizes their order separately for each
assignment using stable hash ranks of the assignment identity and option IDs. Generated
and retrieved questions follow the same assignment path; retrying an interrupted save
reproduces the order. The ordered choices are retained in learner history and exposure
records, while the shared catalog keeps its original list. Reloads render the saved
order, and existing saved questions retain their order. `sparcMultipleChoiceQuestion.ts` reuses TutorScript's semantic MC
expansion and standard buttons. Menu clicks remain `choice-selected`; MC answers become
`response-submitted`, bound to a saved `questionId` and `choiceId`. The selected option's
actual label is the learner contribution to the existing semantic evaluator; the saved
answer key records correctness without directly inventing KC coverage. Choosing a supplied
explanation does not establish that the learner independently produced it. Free-text
submission is disabled while an MC question is active. Stale/tampered options reject,
accepted responses score once, and reload retains option order and the selected answer.
The selected option is the only visible record of an MC or true/false answer;
neither immediate click feedback nor replay adds a learner-speech echo. Canonical
response evidence remains available for assessment and instructional context,
without rewriting histories or changing score/model updates. Typed and cloze
responses continue to display their learner messages.

Rich support realizes before dependent explanation/question generation. Images are framed
without a displayed caption or heading and retain their accessible description and saved
provider context. Nonimage support is framed with a compact form heading: Worked Example,
Comparison, or a short table/form label. Ordinary explanation remains unframed. Figure-library
retrieval, authorization, immutable asset versions, and saved decisions retain their owners.
Generated references use the support's actual visible heading (for example, "the comparison").
"Below" is optional; references follow the learner's reading order: explanation, support, question.

MoFaCTS imposes no hourly request cap on authenticated instructional generation,
embeddings or library operations. A single turn can use several calls, including
when a simulation reuses material. Method authorization, public-demo AI quotas
and provider limits still apply.

Initial packages live in `C:\dev\mofacts_config\SPARC Confidence Interval`.
They have fresh TDF/page identities, preserve the seven expectation and three misconception
texts, and select the two v2 policies. Source packages and learner history are
not rewritten. Upload them only after the category-aware application runtime is available.

KC graphs are server-derived data. SPARC AutoTutor package upload embeds each selected
expectation's text with `google/gemini-embedding-001`, then uses the shared normalized
cosine calculation to generate all non-self relationships and mean outgoing centrality.
Upload always generates these values; a supplied complete graph cannot bypass generation.
An embedding failure fails the upload rather than switching models or using supplied values.
Package preflight rejects `kcGraph.*` facts anywhere in the JSON, as well as
`expectationRelationships` and `expectationRelationshipProvenance`. These fields are not
authoring inputs. Current-package downloads omit generated graph data so that re-upload
regenerates it from the expectation content. Runtime persistence and resume may retain
generated graph values; this does not permit a package to supply them.

The older dynamic behavior described below applies to v1. Its historical acceptance
evidence does not verify the v2 extension. Current verification results are recorded
in the wiki specification.

`sparcDynamicInstructionRules.ts` provides the new student and agent rule family.
For every new learner answer, evaluation runs fresh and feedback is freshly generated
from that answer and its saved assessment. Neither operation searches or publishes
to the instructional library. Client lookup/publication, vector subscriptions, and
server lookup/publication reject feedback and evaluation. Historical library entries
remain available for inspection; no stored records are deleted or rewritten.
Resuming the same answered trial restores its already accepted assessment and feedback
from learner history without rescoring or regenerating them.

The existing response-evaluation production runs once; a separate feedback production
uses its assessment and saves a tutor node before selection or completion proceeds.
The app publishes that saved node to the existing surface immediately, awaiting its
render update before the production engine continues; feedback does not wait for the
next problem's generation to finish.
Feedback is bound to the intended target recorded on the answered question. Its
generation request contains that target's authored content and assessment
evidence, the answered instructional move, and the current learner response. Other
KCs, misconceptions, and their assessment evidence are excluded. The question's
saved target remains authoritative after resume or a later selection; an unbound
question is rejected rather than expanded to chapter-wide feedback. Authored opening
questions used with separate feedback must likewise have an explicit target in their
dialogue fact. This does not change the scope of response assessment or the embedding
matching cutoffs.

The feedback action identifies correct content and corrects the specific error or omission,
with enough explanation to understand the correction. It does not ask a new question.

The four compositions are question; explanation then question; explanation with
written example/comparison then question; and explanation with visual support then
question. They apply to expectation and misconception targets. The production chooses
written versus visual support before realization. Visual retrieval selects video,
image reuse, or image generation through the ordered resolver.
Question-only generation reuses the substantive focused-prompt instructions.

The agent uses the existing distance utility and Boltzmann temperature 0.2, with fixed
`logit(0.8)` and a 0.2 initial expectancy/floor. It does not advance OET or add forgetting.
The student chooses the same moves and initiates target advancement. Both conditions
use the same target sequence and exclude covered expectations when advancing.
The agent advances automatically once the current goal is met; the student menu
retains the current target until the learner chooses Next KC. There is no separate
authored-list navigation cycle. Final-answer feedback precedes
terminal handling in both conditions. Completion uses the existing admin cycle's
policy-specific eligibility calculation, not the general AutoTutor maximum-turn cutoff.

The generation service selects or generates rich support before explaining it. Display order
remains explanation, support, question. Both explanation and question receive the actual
saved figure pixels and description. Complete teaching figures use the shared situation
library described below. Worked examples
may include formulas and complete reasoning. Generated component text is plain text;
the obsolete all-components-in-one-HTML generation branch has been replaced. Retained
component-policy callers use the shared primitive path, preserving their move identities
and assistance values. Existing historical output remains replayable.

Accepted assessment, feedback, decision, and each generated component are persisted
through existing canonical transitions/nodes. Retry reuses saved support and the same
decision rather than re-evaluating, reselecting, or regenerating a saved figure.
Generation failures remain explicit and do not change the requested rich form.

Competitive cycles checkpoint response evidence in the assessment transition, then save
each KC's derived model observations as an atomic canonical transition. This keeps
seven-KC records within the existing history-extension budget. Retry reuses the accepted
assessment and target updates; evaluation publishes the combined facts after all writes
succeed. Existing bundled assessment records remain readable without migration.

Persisted primitive nodes for one move are projected into one tutor bubble, in component
order, with a single diagnostic. Only the question primitive asks a learner question;
figure descriptions and image briefs contain the teaching case only. Student selections
are projected from saved decisions as disabled selected buttons between the preceding
feedback and ensuing instruction, including navigation selections. They survive reload.

## Current ownership and source inventory

`sparcProgressiveScaffoldingRules.ts` owns the legacy sequence.
`sparcDynamicInstructionRules.ts` owns categorized productions, while
`sparcInstructionalCycle.ts` shares assessment, feedback, navigation, generation,
canonical persistence, and replay. `sparcCompetitiveSelection.ts` retains the
expectancy and Boltzmann helpers used by the categorized agent. The retired
five-move competitive rule factory, escalating OET action, fixed-agent rule family,
and old student scaffold menu are removed. Categorized move templates do not expose
the unsuffixed v1 moves as executable registry entries.

The retained family in `C:\dev\mofacts_config` is 14 packages in 12 directories:

- AutoTutor Compound Interest
- AutoTutor Confidence Interval
- AutoTutor Correlation Causation
- AutoTutor Natural Selection
- AutoTutor Nonviolent Communication
- AutoTutor Reinforcement Punishment
- AutoTutor Special Relativity
- AutoTutor Statistical Power
- AutoTutor Stock Shorting
- AutoTutor Working Memory Long Term Memory
- SPARC Confidence Interval (agent and student)
- SPARC Species and Speciation (agent and student)

The ten AutoTutor packages use `sparcsession` and `progressive-scaffolding-v1` for
both account roles. Each categorized directory contains one agent-v2 package and
one student-v2 package. Approved source content, identities, starting KC, categories,
misconceptions, thresholds, and server-owned graph generation remain unchanged.
Other SPARC lesson families are outside this retirement.

Intermediate student-selected, fixed-agent, competitive-scaffold, and v1 dynamic
policies are retired together with their seven source packages in six variant
directories and identified upload archives. Admin redirection to the competitive
policy is removed. The categorized agent still uses `-abs(theta + assistance - OET)`,
stable Boltzmann probabilities, temperature 0.2, expectancy floor 0.2, and fixed OET
0.8. Its additive assistance effects and category-specific options remain as specified above.
The categorized student retains the offered option and its target.

## History, installed lessons, and verification

Source retirement does not update installed lessons or delete learner records,
assignments, model state, scores, saved figures, or resume records. Historical
identifiers retain their original meaning for analytics and export. Retired authored
policies fail runtime construction. Installed retired packages require a separately
authorized administrator update/retirement operation. No such database change is
implied by source cleanup. Continuing a saved retired-policy attempt after an installed
lesson is changed requires an explicit decision; no migration or compatibility runtime
is authorized here.

Retained categorized assessment, feedback, model updates, decisions, and accepted
components keep their canonical history checkpoints. Replay reuses accepted evidence
and output without rescoring or regenerating accepted work. The legacy sequence
retains its existing history and resume contract.

Use `npm run typecheck`, `npm run lint`, and
`node scripts/sparcAutoTutorRules.test.cjs --include-client-contracts --include-history-contracts`
from `mofacts/`. Isolated contracts do not establish live Meteor/Mongo or browser
verification. Every `npm run test:ci` invocation requires fresh authorization.

Useful prior designs and acceptance accounts remain in the
[historical wiki record](https://github.com/memphis-iis/mofacts/wiki/SPARC-Instructional-Cycle-Historical-Record).
They do not establish current support for retired conditions.

## Optional YouTube video catalog

Video is an additional support form inside the existing rich-support primitive. It
adds no production families, assistance values, learner menu choices, or unit types.
The production selects the target and move; the rich primitive can select a catalog
passage or an existing support form. Questions retain the selected text/MC format.

**Preparation is explicit.** On Content, an administrator selects the desired package
(or condition) and clicks **Build video catalog** in its row. The build action and
KC-limit control appear only when the selected package or condition has a SPARC
session referencing an authored AutoTutor page. Other lesson types do not offer these
controls, and the server rejects their catalog requests before provider or storage work.
**First KCs (blank = all)** optionally limits a run to the first N authored targets, before any video search or
caption request. Targets follow package page order, expectations before misconceptions
within each page; failed targets count toward the limit. Upload, package updates,
and learner startup never launch catalog preparation. Keep the Content view open;
leaving it stops client orchestration at the next saved checkpoint. Clicking the action
again resumes selected sources, caption jobs, transcripts, and passage selections.
The package must already declare `tutor.setspec.contentLanguage`; the builder never
infers authored language from the interface, responses, speech settings, or account.

For every authored expectation and misconception, the first version searches the
complete authored KC text unchanged and takes only the top captioned, embeddable
YouTube result. Package titles and condition labels are not search terms, and no
model summarizes or screens the KC. Duplicate video/language pairs share one saved
transcript. Supadata is called with `mode=native`, `text=false` and small caption
chunks. No search result, missing captions, or no useful passages are reported as
failures for that build, not saved exclusions. The next explicit build may try again;
successful video selections and transcripts remain reusable preparation checkpoints.
The builder does not try a second video. Authentication, quota, partial-response,
and provider failures stop preparation visibly, without automatic retries,
transcription, or provider switching. Existing-caption mode does not purchase AI
transcription. Account subscription/recharge settings remain the account owner's
responsibility; this action never changes them.

The account's existing resolved dialogue model selects caption-ID ranges in bounded,
overlapping transcript windows. Code derives actual timestamps and rejects invalid,
duplicate, or greater-than-30-second intervals. Selected ranges are saved before
embedding. Embeddings are requested in batches of at most 32; reruns skip saved
segments. `SparcVideoTranscripts` and `SparcVideoCatalogTargets` own preparation artifacts;
all completed instructional passages live in the existing `SparcInstructionalLibrary`.
Origins retain package, page, target identity/type, and authored target text. A source
can yield multiple passages or none, and its originating KC does not restrict reuse.
Library listings, topic/subgroup membership, and pagination share the supported
component-type definition; video passages appear alongside the other component types.
Video thumbnails load YouTube's standard poster image from the saved video ID.

**Server-only setup:** place these keys in the effective ignored Meteor settings file,
then restart localhost using the canonical hotfix workflow. Never put them in a TDF,
`settings.public`, tracked settings, or a client environment variable.

```json
{
  "private": {
    "sparcVideoCatalog": {
      "youtubeApiKey": "YOUR_YOUTUBE_DATA_API_KEY",
      "supadataApiKey": "YOUR_SUPADATA_KEY"
    }
  }
}
```

Enable YouTube Data API v3 for the search key. Supadata's free tier can be used; each
uncached selected video's caption retrieval consumes its applicable service credit.
Search, dialogue-model and embedding costs are separate. Reruns reuse completed
transcripts; interrupted external requests are not a guarantee of exactly-once billing.
No provider SDK or other dependency is added.

**Instruction and durability:** the production selects written support or visual
support before requesting content. Written moves generate or retrieve a worked example,
comparison, or table. The visual move requests only a reusable visual brief, description,
and image display width from the dialogue model; its response contains no catalog IDs.
The visual resolver embeds the teaching-target prose for eligible same-language video passages,
then embeds the canonical instructional need including the visual brief and searches images only after a video
miss, and generates an image only after both searches miss. As before, a video is eligible
only with an explicitly authored matching contentLanguage. Packages omitting that optional
metadata have no eligible videos and continue to image search; no language is inferred.
A missing package, malformed language, or failed catalog read remains an error. Video search uses a provisional
cosine cutoff of 0.80; image search retains 0.95. A miss means a successful search with no
eligible match at or above that cutoff. Embedding, catalog, validation, storage, and
provider errors propagate; none are converted into a miss. Both searches use the same
embedding model with distinct query representations. Video candidates retain transcript-passage
embeddings; images retain canonical instructional-need embeddings. No index rewrite or
historical data migration is required.

New visual requests do not reuse an entire cached rich primitive ahead of this ordering.
Accepted primitive requests and visual decisions resume their original resource without
another search. The existing per-user decision ledger stores either the image identity
or a validated video snapshot (its segment ID occupies the existing assetId decision
key). Interrupted image generation retains its original pending brief and vector. Private
incomplete supported prompts continue using their separate image-only behavior.
`resolveSparcVisualSupport` requires server-verified lesson access and shares the bounded authenticated OpenRouter
rate limit. Live YouTube search, caption retrieval, segmentation, and visual analysis
remain explicit catalog preparation work and never run during instruction.

The actual transcript grounds the explanation and question; unseen visual details are
not assumed. Typed video descriptors are validated at persistence and rendering boundaries,
not inserted as generated iframe markup. New reuse checks catalog availability in one
indexed batch per candidate page. Accepted learner snapshots retain their exact video,
interval and transcript; after administrative deletion, readers display **Administrative
removal** instead of playing the deleted passage. The player uses YouTube's start/end API
plus an independent playback-bound guard because seeking can clear YouTube's end setting.
It preserves native controls, captions, attribution, localized accessible labels and
inline errors. There is no automatic response submission or mastery credit for viewing.
Videos remain on YouTube: no download, editing, or local media hosting is performed.
Playback boundaries are not promised to be frame accurate.
The initial YouTube request includes the saved interval, and the ready player cues
its exact fractional start/end times. A pending start/seek is issued once rather than
repeated every polling interval; the independent end guard remains active after seeking.

Credential-free contracts can be run from `mofacts/` with
`node scripts/sparcVideoCatalog.test.cjs`. They cover provider requests, catalog caching,
resume, duration validation, access checks, actual-support grounding in text/MC moves,
and administrative removal of accepted content on reload. They do not replace a Meteor/Mongo
integration run or a real YouTube playback walkthrough. A localhost build of the first
five Species and Speciation KCs saved 18 passages across two KCs; one candidate had
no selected passages and two searches returned no result. Browser playback acceptance
remains separate from this catalog-building evidence. Each `npm run test:ci` invocation still requires
fresh explicit authorization.

## Image generation model — October 29, 2026

New SPARC images are requested by GPT-6.1 Sol (`openai/gpt-6.1-sol`) through
OpenRouter's Responses API and its `openrouter:image_generation` tool. The tool
uses GPT Image 2.5 Sunburst (`openai/gpt-image-2.5-sunburst`) at Medium quality
with PNG output. The controller request is pinned to OpenAI with provider
fallback disabled, response storage disabled, and one tool call. The image
boundary requires exactly one completed raster result; incomplete output fails
without substituting another model or a text description. Asset metadata records
the image model and quality. Dialogue-model settings remain account-controlled.

The existing retrieval selector requires the current image model, so new visual
searches use Sunburst entries. Previously saved images and learner decisions
remain readable; they are not migrated, deleted, or regenerated by this change.

## Shared Sunburst teaching-figure library — October 12, 2026

The user selected GPT Image 2.5 Sunburst. The initial default is Medium quality, one image, automatic aspect ratio, pinned OpenAI routing with provider fallback disabled. High, Xhigh, Max, Low and Auto are available provider quality settings; they are not a separate reasoning-effort control. Sunburst requests use quality and do not send Seedream's resolution parameter. Dialogue-model settings remain account-controlled.

For complete teaching figures, the first sufficiently novel instructional situation generates an image for the current learner and immediately adds it to the shared library. Subsequent situations reuse the nearest figure whose cosine similarity reaches the cutoff. There is no per-retrieval AI critic, suitability-reranking call, or advance human-approval gate. Human review is subsequent library maintenance. Incomplete supported-Prompt figures remain private and outside this teaching-figure index.

The situation embedding includes the selected target type and authored target texts, current target value when available, move assistance, and the planned illustration brief. The shared representation excludes account/session IDs, raw responses, and dialogue history. The existing primary embedding model, google/gemini-embedding-001, is used without switching to another model on failure. An embedding failure fails the selected move clearly.

The initial image experiment used 0.90. Feedback and evaluation are now excluded from reuse; reusable text and images use 0.95. `SPARC_LIBRARY_SIMILARITY` owns these experimental operating cutoffs, which are not correctness probabilities. The separate Meteor settings overrides were removed. The shared input contract and representation identity are in `learning-components/runtime/sparcInstructionalNeed.ts`. Match scores and source (generated versus semantic reuse) are retained in the private decision ledger. Reuse incurs an embedding request, but no image-generation request; resuming the same decision incurs neither.

The server-only sparc_figure_library collection stores originating situation embeddings and stable image IDs. sparc_figure_requests stores each account/TDF/session/production-event decision and temporary generation leases. DynamicAssets owns canonical image bytes and descriptions. No new TDF fields, learner controls, package changes, dependencies, or historical migration are required. SPARC runtime access requires lesson authorization; administrative controls remain admin-only and generic asset routes still deny these images. Existing private assets retain their ownership and original pairing.

Nearest-neighbor search is exact cosine comparison across matching representation/image-model/embedding-model/dimension records, paged internally in batches of 100 with an index and bounded memory. Only candidate vector fields are read during search; the full library is never published to the client. Lookup cost grows with library size; this is not an approximate vector index or a capacity certification. Warm retrievals run concurrently. On a miss, a Mongo lease serializes discovery plus first generation across replicas and repeats the search before generating, so simultaneous close encounters can reuse the newly populated entry. Lease wait is bounded at 180 seconds; the lease expires after 15 minutes to recover from a stopped process and is released only by its owner.

A durable pending entry preserves the original brief and embedding across provider/storage failures. Once the canonical asset is ready, the transient generation payload is removed and the per-learner decision points to that asset. Restart/retry retains the saved decision identity. Administrative deletion removes its catalog content and image files; a content-free deletion receipt makes a later reload display **Administrative removal** in the affected field. Learner histories and model values are not rewritten.

Administrators can open **Content → Inspect instructional content library** at `/sparcImageLibrary` to inspect shared components across lessons. **Topics** opens a compact grid with representative thumbnails, generated labels and counts. Select a topic and subgroup to browse components sorted by type (Explanation, Feedback, Image, Question, Support, Video passage), then from the subgroup's center outward within each type. Text breadcrumbs return to either grouping level; there is no all-components view. Selecting a thumbnail opens its inspection panel above the grid, with revision and deletion controls. **Show more components** appends another bounded page and retains the selection. Image inspection shows the saved description, creation date and image model, with full-size access. Deleted entries and incomplete generations are absent from the catalog.

The gallery uses the active Theme tool's existing typography, density and semantic surface settings. Its main heading uses the same `1.5 * app_font_size_base` sizing as the shared app header, with `app_heading_font_family` and `app_page_header_text_color`; smaller headings and captions also scale from the base font size. Thumbnail heights and grid widths scale with `app_density_scale`. Image cards use the configured card/stimulus surfaces, large corner radius, text and border colors; the upload form uses the existing themed `form-control` styles and small corner radius. Buttons and focus styles continue through the shared theme rules. No new theme properties or server theme changes are required. The scoped gallery heading avoids inheriting the viewport-sized global hero heading rule.

Header comparison covered Content, Courses, Assignments, Data, Admin Control Panel, Backups, Security Audits and Theme templates. These use the shared app header and compact `h5`/`h6` section headings; Theme's `h3` is part of the intentional landing-page preview. No common management-header correction was warranted by this review.


The admin-only `listSparcInstructionalComponents` reader returns at most 24 entries per page within a validated current subgroup. It uses batched, field-limited membership, library metadata and canonical-asset reads. The browser fetches image pixels as cards enter view through `getSparcPromptImage`. Embeddings, learner identifiers, session records and credentials are not returned. Unknown missing canonical assets cause an explicit error; deliberate administrative removals display the removal marker. Inspection does not generate content.

The server maintains a two-level single-linkage hierarchy for administrative browsing. Within a compatible embedding version, model and dimension, a cosine of at least 0.79 connects two components at the topic level. A cosine of at least 0.93 connects them within a subgroup. Connected chains can span pairs below the threshold. The number of groups emerges from the data. The two provisional thresholds apply only to administrative browsing. Each component belongs to one subgroup within one topic. Counts, normalized group centers for ranking and examples derive from the current members.

Each catalog writer records the changed component IDs and increments the catalog revision in the same MongoDB transaction. A later text-only edit preserves any pending structural change. The background worker checks this revision at startup and every five seconds after a successful check. It compares new embeddings to compatible records in pages of up to 100 vectors and reconstructs connectivity only in topics affected by removals or changed embeddings. Revisions to text and image descriptions preserve the instructional-need vector and only require a label check for groups using the item as an example. The first index and algorithm changes require full pairwise comparison.

The server-only `sparc_figure_browse` collection stores one assignment per component, one record per group, pending IDs, and the published revision. The worker checks its renewable 30-second lease before each label batch. A transaction updates changed groups, scores and memberships, removes obsolete records, consumes queued changes and advances the published revision only if the source revision and unexpired lease still match. A lost lease or concurrent catalog change rolls back publication. On conversion from the previous snapshot format the worker reuses matching label inputs and retires the old snapshot after successful publication.

The administrator reads the current level and its representative previews only. During an addition the previous nonempty index remains available until publication. The initial build, revisions and deletions wait for a current index. A failed revision returns an explicit error even when the old index remains available in storage. Each subgroup or page request validates its revision token. Stale requests ask the administrator to reopen Topics.

Small-library grouping verification, October 14, 2026: 276 isolated SPARC contracts, full-app typecheck and lint passed (28 existing vendor warnings, no errors). Added regressions cover a three-figure pair plus singleton, a five-figure 2/2/1 split with finite scores, singleton browse membership, and automatic replacement of an older algorithm snapshot. Signed-in localhost Chrome rebuilt the actual five-image library into Confidence Intervals and Coverage (2), Evolution and Population Change (2), and Homeostasis and Internal Stability (1); each group contained its expected figures. No retrieval embeddings, reuse flags, image versions or saved learner decisions were changed. The full Meteor integration suite was not run for this correction.

The worker selects up to three examples per group by similarity to its center. Topic examples come from distinct subgroups. It requests labels in batches of up to four groups using the configured administrator OpenRouter key, model and reasoning level, with strict validated JSON and provider fallback disabled. Labels depend on the level, representative descriptions or text, and authored target texts. An unchanged set of ordered example identities and inputs retains its current label. The request excludes vectors, learner records, responses and credentials. The worker retries failures after one minute. Browsing and image inspection never trigger model requests.

Semantic-browsing verification, October 13, 2026: all 237 isolated SPARC contracts passed, along with full-app typecheck and lint (28 existing vendor warnings, no errors). Fixtures covered automatic separation, small/identical collections, bounded sampling, full membership across multiple source pages, compatible-space isolation, cached labels, concurrent builds, invalid labels, revision races, authorization and paged member ordering. A synthetic 128-vector, 3,072-dimension fit selected four separated groups in 296 ms; this is not a production capacity benchmark. Chrome at localhost displayed the generated Confidence Interval Coverage group with two images, opened its center-ordered members and verified deprecation across the group and All images views. The tested flag was restored. Mongo snapshot/index regressions were added but the full Meteor integration suite was not rerun. These are local checks, not deployment or publication.

Image revision uses the existing generation lease to serialize writes across replicas. An administrator supplies a PNG, JPEG or WebP file of at most 8 MB and a plain-text description for the same instructional need. Storage replaces the current asset in place and refreshes its metadata under the same ID; no old image copies or version records are retained. Generic file downloads retain the existing private-image restrictions. The current deletion and revision contract is detailed below; the dated verification paragraphs that follow record earlier behavior, not support for retired version or exclusion controls.

Replacement verification (October 13): 240 isolated SPARC contracts passed, including current-version semantic selection, original decision/byte/caption preservation, multi-version paging, cached-cluster hydration, concurrent stale editor rejection and interrupted S3-storage retries. Full-app typecheck passed; lint and security-surface checks passed with 28 existing vendor warnings and no errors. Signed-in Chrome exercised the actual administrator file upload, durable save and Mongo transaction, and rendered the preserved original beneath the current replacement through Old versions. The temporary deprecated QA entry, both version records and both raster files were removed afterward; the two pre-existing teaching entries were retained. A Mongo concurrency/transaction regression was added for the supported isolated Meteor suite; that full suite was not run. These are local checks, not production deployment.



Deprecation-control verification, October 13, 2026: all 231 isolated SPARC contracts, full-app typecheck and lint passed. The localhost Chrome test checked the first figure's Deprecated box, reloaded and confirmed its saved checked state, then unchecked it and reloaded to confirm restoration. The test left both existing figures eligible for reuse. Injected method contracts also verified rejection of unauthorized users and invalid inputs, new-generation behavior after exclusion, and unchanged saved decisions and image access. The Mongo regression covers field-only updates and rejection of pending records but was not run in the full Meteor suite.

Repository-inspection verification, October 13, 2026: 229 isolated SPARC contracts and three route-policy checks passed, along with full-app typecheck and lint (28 existing vendor warnings, no errors). In signed-in Chrome at localhost, the Content link opened the gallery and both existing canonical figures rendered with descriptions and reuse status. The full-size link opened an image tab whose title reported the saved raster dimensions. Paging across 25 figures, inclusion of excluded/older-version figures, omission of private state and authorization failures were checked with injected fixtures. The Mongo-specific inspection regression was added but not run in the full Meteor integration suite. This records local verification, not production deployment.

The rich primitive selects or generates its actual support first. Both explanation and isomorphic-question generation then receive the selected figure's saved description as text, so they can use its described case and values without fetching or attaching image pixels to the dialogue request. The displayed composite remains one box in explanation/support/question order. The existing worked-example and no-rich paths retain their requested compositions.

Provider comparison: one 16:9 confidence-interval figure per quality level, with the same prompt and streaming off, produced Low $0.00517 / 10.7 seconds; Medium $0.00997 / 13.2 seconds; High $0.03391 / 23.4 seconds; Xhigh $0.05908 / 30.8 seconds; Max $0.13090 / 54.8 seconds; Auto $0.03391 / 24.1 seconds. All six preserved the central long-run-coverage concept. Numeric placement was approximate; no general reliability rate is established by this one case. Recraft V4.1 Pro cost $0.21 / 9.6 seconds and produced substantial counting, geometry, dot-placement, and text errors. Local comparison images, screenshots, prompt, and the HTML gallery are saved under the SPARC working browser-acceptance folder.

Verification, October 12, 2026: all 227 isolated SPARC/rule/client/library contracts passed. Full-app typecheck passed. Lint passed with 28 existing ostrio-files warnings and no errors; the server dependency boundary, Meteor dependency manifest, and 312-surface security contract checks passed. The localhost admin student-selected lesson generated a new Medium Sunburst teaching figure, then reused its byte-identical image for a distinct E2 move after an intervening E3 move. The reused move generated a fresh explanation and isomorphic question from the saved figure. The new E3 question correctly tested definite containment of a fixed mean after an observed E2-target drift was repaired in the question prompt. Previous selected-choice markers remained visible. Cross-account authorization and reuse were verified by injected contracts, not a two-account browser walkthrough. Mongo-specific integration tests have been added but were not run; each full Meteor CI invocation requires fresh explicit authorization under AGENTS.md. No release, commit, or push is claimed.

Asset lifecycle: administrative asset deletion removes matching catalog content and media through the curation owner while preserving per-learner decisions. Account deletion removes only that account's private figure decisions and preserves shared assets. The original verification below predates the unified administrative-removal contract described later in this document.

## Authorized Meteor integration verification — October 12, 2026

The user authorized the full Meteor suite and up to three further runs after failures. The first invocation passed 16 harness checks and 795 server tests (15 pending), then exited with Windows process status 0xC0000409 as Chromium client testing started. It reported no failing assertion or completed client result; no source defect was identified from that exit. The second invocation, using the same pinned runner and settings with a fresh disposable CI Mongo replica set, completed successfully: 16 harness checks, 795 server tests (15 pending), and 1,104 client tests (7 pending), with SERVER FAILURES: 0 and CLIENT FAILURES: 0. This includes the new real-Mongo figure-library lease and decision contracts. No further integration retries were used. Test-driver resolutions were cleaned by the supported runner; the disposable test database was removed and the existing localhost watcher was restored. This establishes integration coverage, not deployment or release-image qualification.


## Shared move library and retained evidence (October 15, 2026)

The categorized agent and student policies now route each instructional primitive
through the same retrieval-or-generation boundary. Production selection, assistance,
assessment of each learner response, and numeric model updates retain their owners.
Feedback, explanation, rich support, and questions have independent library entries;
complete instruction manifests reference their accepted immutable entry versions.
The canonical lesson session identifies decisions. The separate opaque OpenRouter
cache-session ID is not a persistence identity.

### Generated text reading level

`unit.sparcsession.readingLevel` offers `unbiased` (the default when omitted),
`junior-high-freshman` (grade 6), `high-school-freshman` (grade 9), and
`college-freshman` (first year) in the TDF editor. Unbiased adds no
audience instruction. The other options add directions for vocabulary, sentence
structure, and explanations of technical terms to learner-facing text generation:
feedback, questions and choices, explanations, worked examples, tables, headings,
and figure descriptions. They preserve factual qualifications, KC requirements,
assistance, and response format. Scoring, target/move selection, embeddings, image
generation instructions, authored text, and existing media are unchanged. This is
prompt guidance, not a measured or guaranteed reading grade.

Reading level remains generation guidance and recorded metadata. It is not an
exact-match retrieval requirement. Saved decisions replay their accepted content.

`learning-components/runtime/sparcMoveLibraryContract.ts` owns the transport contract;
`units/sparcsession/sparcMoveLibrary.ts` builds the pedagogical request context.
The client `sparcPrimitiveRealization.ts` owns the branch. Server storage, authorization,
validation, and matching live in `sparcMoveLibraryService.ts`,
`sparcMoveLibraryStorage.ts`, and `sparcMoveLibraryMethods.ts`.

- Candidates share the requested primitive type and, for questions, response format.
  Instructional relevance is decided only by cosine similarity of embeddings, starting
  at 0.95. Feedback and evaluation are excluded. There is no exact-context filter,
  exact-text shortcut, or AI review of matches.
  Selected KC meaning and category, assistance, selected evidence, and actual case
  form the shared embedding input; images add the illustration brief. Operational IDs and full prompt
  specifications are excluded.
- The highest-scoring usable instruction is selected. Historical saved decisions remain readable.
- Written rich support uses primitive retrieval before generation and cannot reuse a
  video or image. New visual moves request a visual brief and resolve video, image,
  then generated image in that order, rather than reusing a complete cached rich
  primitive ahead of the video search. Accepted requests resume without reselection.
  Existing image assets and historical decisions remain readable, and figures saved
  before the primitive library remain available through the image search.
- Retrieved question repetition is checked using embeddings of the actual question text,
  against this learner's accepted/presented questions in the lesson, including earlier
  attempts. Its separate cutoff is currently 0.88. No generated descriptor,
  question decomposition, or separate evidence/judgment rules are used. A learner
  question lease serializes acceptance across tabs. On a retrieval miss, the question
  is generated once. Its initial prompt uses earlier questions as reference context
  and requests a different task or case through changed givens, relationships,
  conditions, or learner decisions, rather than paraphrasing or renaming. The
  selected target, assistance, response format, and support alignment are preserved. Generated questions
  are not rejected for semantic similarity and are not automatically regenerated.
  Content validation and administrative-removal checks still apply; publication
  rejection reports its actual reason.
- Retrieval hits make no instructional-generation call. Assessment still runs.
  Immutable image reads are coalesced within the turn, stable prompt instructions
  precede variable move instructions, and existing provider session correlation is
  retained. Model, reasoning effort, provider routing, and streaming are unchanged.

The assessment can now retain brief demonstrated/incorrect/unresolved descriptions
within existing authored targets. `summary: null` carries forward an unchanged or
unaddressed summary. Changed summaries are separate `instructional.evidence` rows
in the same atomic batch as score changes and the assessment completion marker.
Citations contain stable learner-response IDs and exact character spans into the
canonical learner text, rather than copying quotations into every evidence row.
Per-target byte bounds and existing history/batch bounds remain enforced.

Instructional generation uses the selected target, its retained descriptive evidence,
and the current move's components. It does not include the full transcript, global
planner state, unrelated targets, or historical figures. Misconception moves contain
only the selected misconception and its evidence, without the full correct-KC list.
Earlier questions remain available for question novelty. Embedding lookup uses the
same focused context; feedback additionally includes the answered question and learner
answer. Assessment scope and production selection are unchanged.

Citation mismatches are warnings: assessment scores and descriptive summaries still
save, while only exact spans verified against learner responses become retained
citations. Tutor quotations and invalid history references are omitted. Stable response
identity remains required for a verified citation.

Shared entries contain reusable instructional content and context embeddings.
Private requests and exposure records are server-only and learner-scoped. Raw
learner response context is confined to the private request; it is not returned by
library inspection. Account removal clears private move requests, exposures, and
migration checkpoints alongside the existing figure-decision cleanup. Generation
prompts must keep personal information out of reusable instructional content.
All six library methods retain the categorized feature's administrator restriction.

Tutor output and its exposure projection commit in one Mongo transaction. This
closes the crash window before the presentation acknowledgement. Complete manifests
are assembled from the projected component references. Old canonical histories are
projected once in restartable pages of 100, indexed by user, lesson, event type, and
record ID. Backfill accepts components in any record-ID order and assembles each
manifest when all of its presentations have arrived. New question writes require
the complete manifest immediately. Historical rows and image IDs are not rewritten. New writes project
atomically while that migration runs. Subsequent lookup reads the exposure index,
not every conversation row. The serving application must be upgraded as one writer
cohort before relying on completed migration checkpoints; an older concurrent server
would not populate the new exposure index.

The existing `/sparcImageLibrary` route is titled **Instructional content library**.
It opens with embedding-based topics spanning all instructional components, including
images and video passages. Navigation follows Topics → topic → subgroup using a
single-line breadcrumb of parent links and the current location. There is no flat
all-components view. Sanitized
Markdown inspection, revision, and deletion apply to text components. Revision
updates the current item in place without retaining an older catalog copy. Image
components provide raster inspection, revision and deletion within the same grouped browser. There are no separate image/content libraries or tabs.

Library thumbnails and expanded inspections display each saved component independently
through the shared learner renderer. They do not apply learner sequence-readiness
gates: a saved question or support remains visible without its sibling explanation.
Preview controls remain read-only and cannot submit learner responses.

`SparcInstructionalLibrary` owns the single server-only `sparc_instructional_library`
collection. The figure and primitive storage modules are typed adapters to this one
collection; their request, exposure, version, and derived browsing collections hold
metadata rather than a second content repository. Startup transfers the two former
content collections in batches of at most 100 inside snapshot/majority transactions.
Each destination record is checked for exact equality before its source is removed.
Image entries gain `kind: image`; IDs, existing vectors, versions, exclusions, and
asset references remain unchanged. An identity conflict aborts the batch and startup;
completed batches are idempotent on restart. Old collections are not runtime read
paths. Before reversing a transfer, stop the application and explicitly restore the
appropriate records by component kind; no automatic fallback or rollback rewrites
accepted content. This consolidation does not alter instructional retrieval cutoffs.

The incremental hierarchy groups compatible embeddings across component types and
storage schema versions. Browse Topics, then a subgroup, then its component
thumbnails. Breadcrumbs return to either level. Subgroup pages retain type-first
ordering, center-outward ordering within each type, bounded cursors, and current
representative previews. The index uses the existing embeddings.


### Shared instructional-need representation (October 15, 2026)

Images and text now call the same `instructionalNeed` projection and
`buildSparcInstructionalNeed` / `sparcInstructionalNeedText` contract in
`learning-components/runtime/sparcInstructionalNeed.ts`. The embedding describes
only the selected authored target (its meaning and category), available
selected-target evidence, assistance, and actual realized case. Feedback adds the
answered question and learner answer in historical records only; new feedback bypasses embeddings and the library. Images add their illustration brief. Missing
historical evidence/category is not invented. Operational IDs, prompt/schema
versions, full generation policies, unrelated targets, and whole transcripts are
excluded from the embedded text. Generation and selection contracts are unchanged.

The primary vector serves both retrieval and grouping. `embeddingVersion` identifies
its representation separately from content versions and the embedding model.
Question repetition retains its separate, identified vector of actual question text.
Raw feedback answers remain in private requests, never in public library summaries
or a shared need-source field. Image source needs retain their existing server-only
storage boundary. Storage-specific authored source fields are used for group labels,
not for another embedding.

An offline operator stages replacements and verifies source fingerprints before
calling `replaceInstructionalEmbeddingBatch` inside a snapshot transaction. The
helper limits batches to 100, verifies vector dimensions/normalization and readback,
rejects changed sources, and makes retries idempotent. All batches and pending
request updates belong to the same activation transaction while localhost is
paused. This is an explicitly invoked job, not paid work at startup. Preserve
accepted decisions; replace unfinished requests' private need inputs and vectors.
Retrieval rejects an unconverted primary vector instead of mixing representations.
Invalidate group snapshots after activation. Reindexing preserves content, IDs,
current assets, exposures, and administrative removal receipts.

The real Gemini Embedding 001 evaluation used cached Luna 6 medium feedback and
saved lesson content (including Astra 6 medium), with no new instructional generation.
At 0.99, one corrected answer incorrectly retrieved prior error-correcting feedback
(similarity 0.99180791). Tightening reuse to 0.95 rejected every observed negative
comparison and retained one of four approved feedback paraphrases (0.9550575),
compared with three of four in the earlier representation. The production matcher
confirmed zero wrong reuses across 40 negative feedback comparisons. Six minor image-brief
wording variations retrieved their intended image; none of 15 pairs of different
reusable images crossed the cutoff. These small development cases establish neither
a held-out error rate nor broad image-paraphrase robustness.

The unchanged grouping algorithm placed 104 text components with three biology
images (107 items) and four remaining images in a second broad group. The former
104-text-versus-7-image division disappeared, but the four-image group still combines
several topics. Linked support/image similarities increased from 0.8452/0.8415 to
0.9061/0.8919. Grouping is approximate navigation, not a retrieval correctness test.
The actual-question paraphrases remain 0.8863/0.8890 and are rejected at 0.88.

The explicitly authorized local replacement converted 111 components and four
unfinished requests. A real Mongo rollback check restored all sources, commit
readback preserved content metadata, and an idempotent retry made zero changes.

Post-reindex verification passed 351 isolated tests, full app typecheck, and lint
(0 errors; 28 existing vendor warnings). Authenticated Chrome verified mixed-content
groups, paging, image inspection, and rendered Markdown tables. A real authenticated
DDP check verified retrieval without generation, prior-explanation linking, accepted
request restoration after reconnect, and one Astra 6 medium feedback miss that
generated, saved, and restored without another generation call. Its client checkpoint
was an isolated test writer; this was not a new complete browser lesson/journal run.
The generated feedback was retained, bringing the library to 112 components.
Regrouping that library produced a 106-component group (105 text components and one
image) and a six-image group. Thus the original strict separation is gone, but a
strong image/text tendency and coarse topic grouping remain. This is not evidence
that instructional-need vectors alone guarantee fine semantic browsing groups.
The clustering algorithm was deliberately unchanged.

### Historical similarity cutoff and verification boundary

The user specified embedding-only instructional matching on October 15, 2026, retaining
primitive type and question response format. Testing started at 0.90 without a
calibration gate. After inspecting errors, the user approved separate reuse and
repetition cutoffs and required feedback to recognize correct answers. The October 24
production trial prompted a feedback-only reuse cutoff of 0.975, superseded by the November 29 decision to generate feedback fresh and exclude evaluation from retrieval. Other text and
images remain at 0.95. `SPARC_LIBRARY_SIMILARITY` owns the reuse cutoffs, and
`sparcLibraryMinimumSimilarity` selects the same primitive threshold for browser
search and server acceptance. The historical question-repetition cutoff was 0.88.
The separate image/text settings overrides have been removed. Cutoffs are
experimental operating values, not correctness probabilities. Additional matching rules
or evaluation criteria require the user's approval.

Existing accepted requests and content IDs are preserved. Old exact-compatibility
hashes are no longer read or written; candidate search uses the existing kind and
embedding-model fields with a supporting index. The shared-representation reindex
below replaces primary vectors without changing content or accepted decisions. Question-vector caches identify their input text and embedding model.
Unidentified older descriptor vectors are recomputed from actual question text on
use and the derived cache is replaced; failures propagate and a later request retries.
Accepted content and resume identities are not rewritten.

Library timing logs report embedding latency, generation-lease wait, candidate count,
and search latency without transcripts or vectors. Candidate search uses exact cosine
in indexed pages of 100; its cost grows with the eligible library size. The production
matcher was not replaced. Real-provider matching, browser acceptance, and Mongo
integration checks are separate from injected contract tests.

Local verification after the cutoff revision on October 15: 335 isolated tests passed, including complete
primitive retrieval without generation, canonical session identity, concurrent
question reservations, immutable revisions, change-only evidence/resume, and
history/projection transaction failure behavior. Full application typecheck passed;
lint passed with 28 existing vendored-package warnings and no errors. These checks
do not establish real Mongo transaction behavior, semantic threshold quality, or
an observed provider-latency improvement. Authenticated Chrome verification found
and fixed the DDP all-types filter contract (explicit null rather than an undefined
positional argument). The library now loads its empty state and all five filter
choices without errors in the active theme.

Bounded real-provider verification used Luna 6 medium (`openai/gpt-6-luna`) for
generation and `google/gemini-embedding-001` for embeddings. A localhost run at 0.90
generated an explanation once and reused it for paraphrased input at 0.9796. Three
different instructional targets did not reuse it. Threshold testing then used the
production matcher with injected storage, real vectors, and four synthetic feedback
cases. It tested four acceptable paraphrases, four corrected answers, and 24
cross-case comparisons representing incomplete libraries. At 0.90 there were 15
inappropriate reuses; at 0.99 there were zero among the 28 negative comparisons and
three of four acceptable paraphrases were retained. The user specified that feedback
which merely repeats an old correction without recognizing a correct answer counts
as inappropriate reuse. These are reviewed synthetic examples, not a held-out
reliability estimate. The stricter cutoff also misses the earlier 0.9796 explanation
paraphrase.

Two actual-question paraphrases scored 0.8863 and 0.8890, motivating the separately
approved repetition cutoff of 0.88. A final localhost service run verified a feedback
paraphrase hit at 0.99047, fresh-feedback selection after a corrected answer, rejection
of a paraphrased question, acceptance of a different question, and identical saved
content on resume. Synthetic entries created by these runs were excluded afterward.
This covers real DDP/library/provider paths and saved service decisions; it does not
claim a complete browser lesson, production deployment, or new full Meteor integration
run. The five-prompt Luna/Astra comparison was separate; Astra was not the generator
for these threshold tests.

After the focused-context and citation revision, 339 isolated tests, full application
typecheck, and lint passed (28 existing warnings, no errors). Chrome verification with
response-confirmed Astra 6 medium completed the previously blocked misconception move,
then correct and partially correct answer feedback. Its explanation lookup fell from
31,621 to 4,416 characters. Reload restored the new feedback and student choices once;
the existing agent-selected question also resumed. Five new library entries were saved.
This pass did not encounter a retrieval hit, so it does not establish browser highlighting
acceptance. Assessment remained broad and was still the largest latency source.

Further Astra browser testing reached a malformed multiple-choice item: two provider
labels ended mid-word and were nearly identical. The UI matched the raw response.
Generation instructions now require complete, concise, conceptually distinct options
within the existing 240-character limit, placing shared wording in the stem. One real
Astra retest of that target produced four complete distinct choices. The defective
shared entry was excluded through library curation; the saved unanswered learner item
was preserved pending the user's recovery decision. This is one successful retest,
not a guarantee of model output quality or full lesson acceptance.

The user subsequently authorized replacing the unanswered test question while keeping
its history. A correction appends a canonical `value-changed` transition and an
`append-node` operation using the existing question node ID and original move identity.
Revisions update the current catalog entry; already-recorded history and exposures remain unchanged.
Prior journal rows and learner scores are not rewritten. Answer binding and dialogue
facts resolve the active version by stable node ID, matching display replay. A correction
must verify that the item is still unanswered before writing. Local verification passed
340 isolated tests, full typecheck, and lint; the new test verifies preserved original
rows, a single current question, and answer binding to the corrected option meaning.

Further figure QA found a generated scatterplot whose separate trait ranges did not
overlap as its brief and description required. The original figure and shared support
were excluded from reuse. Regeneration with explicit coordinate geometry produced
overlap on both axes; visual inspection preceded an append-only correction of the
unanswered move's support node. The existing question, 570 prior history rows, and
scores remained unchanged. Image-output compliance remains a generation-quality risk;
no automatic image critic or additional retrieval criterion was introduced.

The bounded Astra run subsequently reached 21 displayed turns and a coverage total of
17/24. Seven chapter KCs remained, and the next question was saved unanswered near the
authorized spending limit. A final reload restored it once without a loading state or
new model call, across 752 retained history rows. The shared library held 77 entries,
66 reusable. No new retrieval hit occurred, so prior-support highlighting still lacks
acceptance evidence from this full browser path. This was not complete chapter or
production-release acceptance.

A later provider output met the 2,048-character schema limit but exceeded the
2,048-byte JSON UTF-8 message budget because JSON quoting and escaped newlines count
toward persistence. Generation instructions now state both limits. Invalid content
is rejected before publication or display. Reload now continues the latest unfinished
accepted instructional event in an established categorized attempt, reusing its
assessment, feedback, selected action, and saved components. Completed attempts still
restore without generation. Isolated agent and student reload tests verify that no
accepted assessment, feedback, or support is repeated.

The user subsequently raised the total test budget to $25. The same agent-selected
species/speciation browser attempt completed all 24 expectations in 30 turns with
response-confirmed `openai/gpt-6-astra`, medium reasoning. A full reload across 1,055
retained history rows restored 24/24 coverage, final feedback, and Continue, with no
new model request. Continue returned to the practice menu; trying to relaunch there
explicitly reported that the lesson was already completed. The menu still groups all
previously used lessons under its generic "in progress" label; this does not reflect
the persisted completion state and remains a separate display issue.

The conservative aggregate accounting was $23.7777, including the earlier $1 reserve
and known figure/embedding charges; it is not a reconciled provider bill. The shared
library then contained 104 entries, 93 reusable. No new retrieval hit occurred during
this lesson continuation, so this run establishes generation, progression, completion,
and full resume, but does not establish browser highlighting acceptance or reuse speedup.
The student-selected condition was not taken through a second complete biology lesson
in this pass. The current changes passed 341 isolated tests, full application typecheck,
and lint (zero errors, 28 existing warnings). No full Meteor CI invocation, release,
deployment, commit, or push was performed. At that time automatic retry after
output-validation failure was a pending user design decision; the observed recovery
used manual reload. The current advisory size-warning contract is documented in [Recoverable system warnings](recoverable-system-warnings.md#sparc-generated-text-sizes).

## Administrative deletion and revision (October 18, 2026)

The instructional library has **Delete** and **Revise**, with no exclusion or deprecation state. Delete permanently removes the catalog entry. Image deletion removes its saved image and dependent support entries; video deletion removes dependent saved support. Completed-move manifests that reference deleted entries are removed because they are retrieval metadata, not learner history. Revision updates the current item in place. Text revisions replace its text and answer key as applicable; image revisions replace its raster and description. No parent links, predecessor records, old-version controls, or retained image revisions are supported.

`server/lib/sparcLibraryCurationStorage.ts` owns deletion. Its content-free receipts contain only an ID, removal time, and transient cleanup markers while deletion is unfinished. They are outside the catalog and contain no text, embeddings, media, or learner data. Readers use these receipts to show **Administrative removal** in the original field rather than report an error or regenerate substitute content. An image field can be removed without erasing neighboring tutor text. Batched receipt lookup checks at most 100 exact IDs per request. A deleted multiple-choice question has no answer controls or replacement answer key. Unrelated missing/corrupt records and storage/network failures remain errors.

The forward startup migration runs after collection consolidation. It removes existing `reusable: false` entries in pages of at most 100, records removal receipts, and unsets retired exclusion and predecessor fields on survivors. It also retires the old image-revision layout, keeping only the current image and deleting obsolete image assets and revision records. Catalog entries, shared manifests, and receipts change transactionally; image-file cleanup runs afterward and retains a retry marker until successful. A transient cleanup marker lets restart finish dependent and media deletion after the catalog item is removed. Restart repeats unfinished work safely, logs deletion counts and failures, and never edits learner histories, accepted decisions, exposures, or model state. Deletion is permanent: restoring content requires an operator backup, not a hidden archive or an Allow reuse control. The authorized existing-exclusion cleanup therefore has no in-app rollback.

Run `node scripts/sparcLibraryCuration.test.cjs` for isolated selection, revision, authorization, and rendering contracts, and the required full typecheck/lint. Mongo transaction, migration, and physical media cleanup require the supported Meteor integration environment; every integration invocation requires fresh user authorization. The current transfer tool writes format v2 and rejects retired exclusion/predecessor fields; re-export a fresh bundle after migration instead of importing an old exclusion-bearing bundle. No authored TDF fields or lesson packages change.

SPARC dialogue requests use saved teaching-figure descriptions as text context for explanation, question generation, feedback, and scoring. They do not fetch or attach raster images to the dialogue model. The system-owned image-generation endpoint and private learner image rendering retain their separate responsibilities.

Generated-text size thresholds are advisory: output exceeding them is logged to the Recoverable Warning Log and continues unchanged. No size-driven regeneration or learner retry prompt is used. See [Recoverable system warnings](recoverable-system-warnings.md#sparc-generated-text-sizes).

The preview label displays **Gain** or **Loss** followed by the absolute probability difference as a percentage (projected probability minus baseline, i.e. percentage points, not relative percent change). The sign of that difference determines the word and hatching direction, independently of the selected case. Logit increments remain internal model parameters.

## Probability equations for Learning Preview

Set `sparcsession.calculateProbability` on each unit. Omission selects the stock SPARC equation. The Confidence Interval agent and student preview examples spell out that equation. Flashcard learning retains its existing default. Scheduled assessments use that same default for simulated answers when neither equation is supplied. Set `simulateProbability` inside a learning, assessment or SPARC session to change how the simulated student answers. Omit it to use the tutor equation. The tutor controls selection and mastery even when the student equation differs.

Write coefficients directly in the equation. For example, this illustration gives typed successes and misses different weights and includes current assistance.

```js
p.y = p.initialLogit + 2.8 * pFunc.practiceCount(1, 1) + 1.4 * pFunc.practiceCount(0, 1)
  + p.instructionAssistance + p.formatAssistance;
p.probability = 1 / (1 + Math.exp(-p.y));
return p;
```

The first argument of `practiceCount` is 1 for correct and 0 for incorrect. Omit the format to count all responses with that outcome. Further optional positional filters are prior instructional assistance, move ID and unit type. For example, `pFunc.practiceCount(1, 1, 0)` counts unassisted typed successes. History is ordered by practice time. Only accepted trials contribute. Unknown formats count toward general performance and recency. They earn zero format-specific credit.

| Current p.responseFormat | Response | Stock correct gain | Stock incorrect gain |
|---|---|---:|---:|
| 1 | Text | 2.8 | 1.4 |
| 2 | Cloze | 2.1 | 1.05 |
| 3 | Multiple choice | 1.4 | 0.7 |
| 4 | True or false | 0.7 | 0.35 |

The stock equation starts at `p.initialLogit` and sums gains in logits. A matching flashcard response has the same base gain. The stock instructional learning discount is zero. Current assistance affects success on the proposed trial. For an unassisted mastery estimate both assistance inputs and the current format code are zero. Use KC inputs such as `p.questionSuccessCount`, `p.questionFailureCount`, `p.questionSecsSinceLastShown` and `p.clusterOutcomeHistory` for SPARC. Stimulus-specific flashcard predictors require a concrete stimulus.

Both Learning Preview policies use the shared prediction. Other SPARC policies retain their scoring and selection rules. The preview bars use the evaluator's score as their starting point and project a correct and an incorrect answer with the same assistance. Neither projection records practice.
