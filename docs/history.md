# Assessment and practice history

Assessment answers and adaptive-practice answers are each saved once. The existing
`levelUnitType` and `modelEvidenceSource` fields retain their provenance. Assessment
delivery remains schedule-driven; its answers can inform subsequent model hydration
without making the assessment itself adaptive.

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
playback events are not added to model history. Activity-specific reads, such as an
assessment's resume count, retain their explicit activity filter. Existing identity,
timing, outcome and event validation still applies.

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
The appended TSV columns are `CF (SPARC Attempt)` (0/1),
`CF (SPARC Active Learning Ms)` (interval duration, otherwise blank), and
`CF (SPARC Assessment)` (JSON event ID, target scores and practiced target IDs). Sum the
attempt/time columns and deduplicate practiced target IDs per lesson to reconcile
the reports. Older absent measurement fields export as blanks; they are not backfilled.
No new server method, provider setting, TDF field or destructive migration is required.

`CF (Response Duration)` measures first input to submission. A single-click
answer can correctly have zero duration: reading time belongs to Start Latency,
and reveal-to-submission time belongs to End Latency subject to the existing
trial-type sentinels. It must not be replaced with Time minus Problem Start Time.

Run `node --test scripts/functionalRegression.test.cjs` from `mofacts/` for the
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
