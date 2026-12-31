# Assessment and practice history

Assessment answers and adaptive-practice answers are each saved once. The existing
`levelUnitType` and `modelEvidenceSource` fields retain their provenance. Assessment
delivery remains schedule-driven; its answers can inform subsequent model hydration
without making the assessment itself adaptive.

## Cumulative crowd estimates

An equation can read `p.crowdStimSuccessCount`, `p.crowdStimFailureCount`,
`p.crowdStimTotalTests` and `p.crowdStimLogit`. For the current stimulus, the logit
is `ln((1 + successes) / (1 + failures))` just before this trial. An empty
history gives a logit of zero. Only the equation determines its weight.

Human practice uses the existing totals keyed by `stimuliSetId` and
`stimulusKC`. A timeout remains an individual failure and contributes nothing
to either stored or local crowd totals. Neither a study nor feedback adds a
crowd observation. The existing human history eligibility rules still apply.

Each simulation condition starts empty. After verifying the preceding student
and lesson, the server reads that student's accepted mock rows in sequence
and saves the cumulative counts with the next student as `crowdPrior`.
The simulator replays the current student's accepted responses through the same
eligibility rules. Each scored Preview expectation contributes once for its
authored target. An assessment copy contributes nothing. A personal practice
reset leaves the condition's crowd intact. Completed older lesson histories
remain readable. Continuing a lesson without the required crowd checkpoint
requires a new run. See the [implementation plan](wisdom-of-the-crowd-parity-plan.md).

## One operational record per answer

The permanent historical exclusion is the **combination**
`levelUnitType: "model"` and `modelEvidenceSource: "assessment"`. Those records were
redundant copies of original `schedule` records. They remain in the database and raw
backups but contribute nothing to model hydration, operational analytics, crowd
statistics, publications, or ordinary TSV exports. An orphaned copy is not used as
a substitute for an original.

`learning-components/runtime/historyStimulusIdentity.ts` owns the predicate and
matching database selectors. Compose these with the caller's existing authorization,
course, lesson, knowledge-component and unit scopes. Model history accepts original
`schedule` and `model` records, including SPARC model observations. Instruction and
playback events are not added to model history. Activity-specific reads retain their
explicit activity filter. Existing identity, timing, outcome and event validation
still applies.

Assessment resume counts saved `schedule` records for the learner, delivered lesson
and unit. Each `ATTEMPT` with outcome `correct` or `incorrect` and each `HINT_REQUEST`
with outcome `study` advances the position in the saved schedule by one entry.

New assessment writes use the existing wire format; no TDF/config changes or history
migration are needed. `insertHistory` rejects the obsolete copy combination with
`obsolete-assessment-history-write` before inserting it or updating aggregates. The
original answer has already been saved when an older client attempts its second
write; use normal reload/resume rather than manually resubmitting it.

## Learner response counts and dialogue downloads

Practice and My Learning share `mofacts/common/practiceHistory.ts` for response
counts. Instruction and video playback events do not count as answers. Scored
video checkpoint answers do count. New SPARC dialogue attempts count at the saved
submission checkpoint, before assessment or generation can fail. Supporting
assessment, feedback, model and timing records do not add attempts. Historical
bundled dialogue turns, and historical assessments containing the learner
utterance, remain answer records. Retries retain the accepted event identity;
the existing scoped SPARC history ID prevents duplicate committed submissions.
Dashboard cache version changes rebuild existing derived summaries on dashboard
entry through the bounded history-refresh path; source histories are unchanged.

SPARC engines supply the active authored unit name on new history records.
Downloads project recorded tutor utterances from bundled dialogue turns and
separate feedback transitions into the existing Feedback Text column. Explicit
feedback/evaluation fields remain authoritative. The exporter does not derive a
binary Outcome or Feedback Classification from target coverage or tutor prose.
The `Input` column keeps its 255-character limit. `CF (SPARC Answer)` additionally
exports the recorded SPARC input, including answers from existing histories, up
to the custom-field limit of 65,000 characters. It uses the normal TSV whitespace
normalization. The Input limit and the existing latency definitions are unchanged.
These limits follow the [DataShop tab-delimited import specification](https://datashop.dev.datashop.org/help?page=importFormatTd).

## SPARC measurement contract

New SPARC transition records carry `sparc.reportingVersion: 1`. This is an
additive history extension, not a TDF field or a reinterpretation of stored data.
The existing envelope enforces its validation and payload limits.

- **Items practiced:** distinct authored expectation/KC IDs within a lesson with
  citations to learner answers in the selected reporting period. Repeated answers to a KC count as additional
  attempts, not additional items. Showing support, or scoring an untouched KC,
  does not establish practice. Assessment reports retain the evidenced target IDs.
- **Active learning time:** elapsed milliseconds on the mounted SPARC lesson
  while the document is visible, the window has focus, and instruction, support,
  a question or feedback is readable. Existing readable content still counts
  while a provider works. Initial provider-only loading, background time, retention
  waits and time after departure do not count. This is foreground learning time,
  not an estimate of attention or an input-to-submit latency.
- **Scores:** each accepted assessment records authored target identity, kind,
  before/after coverage or misconception support, and signed change in
  `sparc.assessment`. Covered expectations and active misconceptions are integer
  counts at the configured thresholds. Coverage credit is the sum of raw coverage;
  misconception strength is the sum of raw support. These continuous scores are
  displayed separately and do not change instructional selection or graduation.
- **Accuracy:** only recorded binary evaluations contribute. A saved choice's
  explicit correct/incorrect value is usable; rubric coverage and gains are not
  binary grades. Conversational gain/no-gain feedback is not included in accuracy.
- **Missing evidence:** periods containing older SPARC answers without the new
  measurement contract show a dash for time and items rather than asserting zero
  or displaying a partial total as complete. Existing source histories remain intact.

The browser clock checkpoints the open interval in tab-scoped session storage at
one-second resolution and seals immutable intervals into local storage every
15 seconds and on departure. Both stores contain timing/scope only, without
answers, provider content or credentials. Reload recovers the last checkpoint;
sealed intervals survive a closed tab. Abrupt browser termination can lose the
uncheckpointed final fraction of a second. Normal navigation waits for the existing
authenticated `insertHistory` interface to acknowledge all mounted or departing
clock owners before opening reports. Save failures remain visible and retry the
same immutable interval ID. Another tab cannot drain an interval still being
measured. Launch/course context is captured before navigation and retained on retry.

Practice and My Learning use the same response/evidence projection and round the
summed recorded milliseconds to one decimal minute. New SPARC dates use the
recorded event time, so delayed upload does not turn away time into practice time.

## SPARC DataShop download

The regular TSV includes one row per question attempt. An unanswered item
scored at worksheet close has an empty `Input` and `Outcome` equal to
`INCORRECT`. The writer attaches assessment and feedback by submission event
ID. An ungraded submission keeps a blank outcome. Decisions, menus, timing
intervals and instructional checkpoints remain in history. They add no answer
rows. Separate authored simulation telemetry and other unit types retain
their existing row selection.

`Problem Name` identifies a library question by its entry ID. Each distinct
presentation increments `Problem View` for that learner and problem across
export batches. A second response to the same display retains its view.

### SPARC timing

Human and simulated dialogue use the same browser clock. Timestamps are Unix
milliseconds. Durations are in milliseconds. The browser observes the rendered
conversation after the DOM update.

- `CF (Turn Start Time)` records the turn heading's first appearance, including
  a move menu when offered. `Problem Start Time` records question display.
- `Time` records submission. `CF (Start Latency)` runs from question display
  to the first edit. `CF (Response Duration)` runs from that edit to submission.
  For a single click or an automatic response the two actions coincide, so
  duration is zero. Their sum is `CF (End Latency)`.
- `CF (Feedback Start Time)` records feedback display. Subtract `Time` for
  the wait after submission. Add `CF (Feedback Latency)` to feedback start
  to recover review end, when the next turn, menu or completion appears.
  This interval can include preparation of the next turn. It measures elapsed
  time and cannot establish how long the student read the feedback.

Worksheet questions share the worksheet start, first feedback exposure and
completion. Omissions use the time recorded when the worksheet closes.
The export leaves unobserved times and durations blank, including in older
histories and interrupted reviews. Page-level active time still feeds dashboards
and cannot supply per-answer `CF (SPARC Active Learning Ms)`.

### SPARC answer fields

`CF (SPARC Attempt)` marks answers. `CF (SPARC Assessment)` contains the
matching event ID, target scores and practiced target IDs. Tutor estimates
use recorded expectancy, assistance and gain when available. Mock proficiency
starts at the saved initial KC vector and accumulates logged gains in
submission order. The exporter keeps counters for one learner at a time.
Only lesson-owner SPARC downloads include answer keys. Profiles appear as
codes. The database retains the original history.

The TSV also appends Source, Entry ID and Similarity for each of SPARC
Instruction, Question and Figure. These fields belong on the submission row
for the answered question. The exporter uses the saved question ID and the
original learner, lesson, unit, session and page to read the accepted instruction
and question by their indexed history IDs. The submitting event can generate
the *next* question. Using that event's generated content would shift the data
by one turn. Separate visual decisions must match the displayed asset. A figure
included in a retrieved instruction has no independent similarity. A piece taken
from the lesson's authored content is recorded as `authored`, without similarity. Absent
evidence stays blank. On SPARC submission rows, `KC (Cluster)` identifies the
answered question's learning target when a cluster was not already recorded.

Owned lesson downloads include simulation histories. Use `CF (Mock User)` = 1
for mock learners or 0 for other learners. For simulated question accuracy,
keep `CF (SPARC Attempt)` = 1 and use the recorded binary `Outcome`, including
typed responses with an empty incorrect answer. Personal downloads, Practice
and My Learning continue to exclude mocks.

The simulator's Download JSON uses the same lookup on the owner's selected
mock run. Only export reads request this metadata. Each trial includes its
`questionId` and `sources`. The saved history and replay records stay unchanged.

`CF (Response Duration)` measures first input to submission. A single-click
answer can correctly have zero duration: reading time belongs to Start Latency,
and reveal-to-submission time belongs to End Latency subject to the existing
trial-type sentinels. It must not be replaced with Time minus Problem Start Time.

Run `node --test scripts/functionalRegression.test.cjs scripts/sparcDataShop.test.cjs scripts/worksheet.test.cjs` from `mofacts/` for the
isolated retention, video, dashboard, analytics and export regressions. These
tests do not replace supported Meteor integration or live browser acceptance.

## Required audit before rollout

Run the read-only audit against the intended database during an authorized quiet
window before enabling the new code. Never infer production approval from local
fixture tests. Use the approved environment mechanism for `MONGO_URL`; do not put
connection strings in commands, logs or saved output.

From `mofacts/`, set `HISTORY_AUDIT_MAX_RECORDS` to a positive integer sufficient for
the complete history collection, then run:

```text
node scripts/auditAssessmentHistory.cjs
```

The audit scans a fixed upper `_id` in ascending pages of 100. It initially reads
only origin fields and IDs, fetches full payloads only for copies and matching
originals, and performs one batched original lookup per relevant page. It uses the
existing `_id_` and `perf_userId_TDFId_type_time` indexes and bounded query timeouts.
Missing indexes fail; it does not provision indexes or write any data.

Matching uses learner, lesson, attempt, unit and authored timestamps, followed by
exact authored-payload comparison. Only `_id`, `eventId`, `recordedServerTime` and
the changed `levelUnitType` are excluded from comparison. Original records must
also satisfy the current canonical identity and model reconstruction contracts.

Output contains counts only. A successful exit requires `complete: true`,
`passed: true`, and one validated original per copy. Missing, conflicting,
ambiguous or invalid originals, excessive candidates, interrupted scans, and scan
limits block rollout. Keep writes paused for the audit and cutover: `_id` bounds
are not a substitute for a consistent database while new writes continue. Any
repair requires its own reviewed and authorized plan; this tool cannot repair data.

## Release and derived totals

Release the logger, selectors and server rejection together. The pinned application
includes Meteor `autoupdate`, `hot-code-push` and `reload`; no application reload
migration hook was found during this change. In the supported release rehearsal,
verify that an already-open client receives the update, and exercise the server
rejection with an obsolete copy payload. The server guard prevents new copies even
when a stale client misses an automatic update. Do not approve release solely from
the presence of those packages.

Existing crowd totals already counted assessment copies. Leave those totals in
place at cutover and count each subsequent original once. Do not backfill original
assessments into existing totals. Dashboard cache version 7 uses the existing
version-refresh mechanism to recompute affected item counts.

The model-history selectors retain the indexed learner/lesson or learner/course
prefixes and include both accepted unit types. Validate query plans on the target
database for `perf_userId_TDFId_type_time`, the `history_course_*` indexes,
`dash_user_type_tdf_recorded_time`, and `learner_analytics_user_tdf_history_cursor`
before rollout; local source inspection is not a production query-plan measurement.

The maintenance rebuild tool is now `scripts/rebuildStimulusCrowdStats.cjs`, replacing
the independent mongosh implementation so it imports the application's shared
selection and validation rules. It is **not required for this cutover**. For a
separately authorized rebuild, first obtain a clean audit and database backup,
keep the database quiescent, set a positive `HISTORY_REBUILD_MAX_RECORDS`, and run
`node scripts/rebuildStimulusCrowdStats.cjs` for a dry run. An explicitly authorized
`--apply` replaces only the derived crowd-stat collection in batches. Validation or
scan-limit failures precede writes. After an interrupted apply, keep writes paused
and rerun from unchanged history or restore the derived collection backup.

## Verification

```text
node --test scripts/assessmentHistory.test.cjs
npm run typecheck
npm run lint
```

The pure suite covers the shared contract, reconstruction, analytics pagination,
crowd-total continuity, streamed TSV export and the audit. Meteor coverage also
exercises a single client write, obsolete-client rejection, and mixed histories
through actual collection queries. Run that coverage using the supported Meteor
test environment; each `npm run test:ci` invocation requires fresh authorization.
Production audit, query-plan checks and open-client release rehearsal are separate
release gates. Raw backups and existing learner records are never rewritten by
this implementation.

## Shared practice and simulated lessons

History reconstruction projects one expectation outcome from each accepted SPARC assessment. It uses the gain observation's target, format, assistance and event identity. Submission, feedback and cycle events do not earn extra credit. Ordered KC practice is shared within the existing learner and course scope or the direct TDF scope. Unknown response formats stay in the general counts. The model derives format counts at evaluation time.

Whole-lesson simulations use an administrator-owned credential-free user for each student. The server checks the owner, TDF version, active unit, sequence and SPARC page and policy. The user’s `lessonMock` checkpoint stores the batch, timing values, revision, elapsed seconds and progression state. Mock records carry `isMockUser` and remain outside operational learner history. Authorized lesson exports distinguish mock rows from participant rows. The selected-run JSON includes internal replay events, so its row count is not a count of questions.

For flashcards, `probabilityEstimate` is the tutor estimate and `simulatedProbability` is the probability used for the draw. Study trials have no draw. The mock clock drives practice timestamps and durations. `recordedServerTime` measures the actual write. SPARC stores the sampled gain and modeled seconds in `sparc.mockOutcome`. Reopening an acknowledged answer preserves it. A pending flashcard write uses its existing trial ID to reconcile a lost acknowledgement.
