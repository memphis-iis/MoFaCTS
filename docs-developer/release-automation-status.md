# Six release-automation recommendations: implementation and verification

The user accepted the December 5, 2026 plan and explicitly requested execution
through production verification. This is the completion-report owner for that
work. The prior production release remains separately accepted in the
[security execution ledger](security-audit-durable-redesign-status.md).

## Current production release (December 8, 2026)

Production now runs application revision `4cded749aec7842131fd4f60492b35bb3c24ae7e`
at immutable image index digest
`sha256:c452edd17e6aae12ef9d4b5f5e90605f179773fe74ca13f6cef9feaf3790ccca`.
The live app, MongoDB and Redis are healthy; the one-time MongoDB initializer
exited successfully. The release controller wrote and independently read back
the protected production acceptance (`faf2c7d487ec423920830f48d968c490a856ce685c0ec26e6517cb225af18479`).
A final read-only host observation at **2026-12-08 16:31:04 UTC**, after the
targeted feature check, still found the exact released image and source,
healthy app/MongoDB/Redis containers, and the protected release receipt.
The staging2 full-security report passed 70/70 controls with no execution errors, and
the exact Linux platform app image scan reported zero OS or language findings.
Production acceptance passed all ten selected checks: HTTPS, learner login,
lesson discovery, response save, reload/resume, saved math, media, the test
student's own personal-history export, administrator readiness and host security.
The parsed export contained 26 account-scoped records and the new trial. The
administrator UI passed all eleven readiness rows; production host evidence
passed all eleven controls, including a live MongoDB attestation. Regular staging
was neither deployed nor tested.

The manifest-bound wall clock ran from **2026-12-08 02:48:15.095 UTC** to
**2026-12-08 16:00:22.849 UTC**: **13 hours, 12 minutes, 7.754 seconds**.
It includes the overnight wait, audit access setup, failed receipt attempt and
retry. A separate manual chat clock began earlier, at
**2026-12-07 22:47:01 UTC**; through receipt closeout it measured
**17 hours, 13 minutes, 21.849 seconds**. Neither figure is a clean prepared-run
benchmark. The final receipt recorder streamed the full running image twice;
OneDrive placeholders in the workstation record history caused the first write
to fail after acceptance verification. The original attempt and its evidence
were retained. The successful retry reused the same hashed acceptance inputs
and verified journal time; it did not redeploy the application.

The protected receipt's ten-check policy did not name SPARC Tools or the
student-assisted learning preview. A separate copy of the existing
student-assisted lesson was therefore added privately to the authorized test
student, and the maintained targeted browser runner observed the live production
revision at **2026-12-08 16:27:16.590 UTC**: the fixture remained private,
calculator `1+1 = 2`, four English
dictionary results for “child,” a visible student move menu and learning preview,
an enabled Confirm control after question/format selection, and distinct Best
Case and Worst Case descriptions. No instruction was confirmed or generated.
This completed the changed-feature observation **26 minutes, 53.741 seconds**
after the formal receipt timer had already closed. The honest full interval from
the manifest timer's original start through this final check is **13 hours,
39 minutes, 1.495 seconds**; from the earlier manual chat start it is **17
hours, 40 minutes, 15.590 seconds**. The formal timer record remains unchanged.
Future runs must finish targeted changed-feature checks before closing it.

The current procedure follow-up is local source work after the image candidate
froze: V3 production host binding, safe receipt resume and OneDrive authority
preparation, the supported administrator logout route, production-only timer
correction, and canonical synthetic-fixture cleanup. Focused tests and full lint
pass. These edits are not part of the deployed `4cded749` image or its prior
source qualification; publish and qualify them with the next release. The
historical sections below describe earlier completed releases and checkpoints.

## Previous timed execution (December 5–6)

**All six recommendations and final production acceptance are complete.**
That release ran qualified application `5a21a50bcdac2574c228b56bec9041b15e14bc5d`.
All ten acceptance checks passed; the canonical release owner installed and
independently read back the protected acceptance with SHA-256
`a2f876a84e528fc5d46227031b3b742ed4b109b1b89566bd3d1363e3e6ea34c8`.
The original timer ran from **2026-12-05 20:59:37.020 UTC** to
**2026-12-06 13:02:22.317 UTC**: **16 hours, 2 minutes, 45.297 seconds**.
It includes waiting, overnight delay, setup, corrections and recording retries;
it is not a clean benchmark of an already-prepared release. The successful
production learner browser suite took **31.311 seconds**. The chronology below
retains earlier failures without presenting them as current blockers.

## Procedure-hardening follow-up (December 6)

The seven audit findings have source-level corrections. This follow-up changes
the maintained procedure and future evidence; it does not claim another
production deployment or alter the accepted `5a21a50b` runtime.

1. **Authority:** the root guide no longer treats the closed November mandate,
   its invocation allowance or then-pending phases as current authority. A new
   release is governed by one explicit end-to-end authorization; dated ledgers
   are evidence only.
2. **Current status:** this report is the current acceptance owner. The durable
   redesign ledger is labeled historical, and active deployment/security guides
   link here rather than calling the December 4 application current.
3. **Maintained producers:** `prepare-operation.mjs` creates and validates exact
   operation manifests and update hashes; `production-readiness.ps1` produces
   administrator UI evidence; `bind-production-host-evidence.mjs` validates and
   binds the canonical host artifacts. `run.mjs` now owns the technical
   `deployment-result.json` instead of relying on a hand-assembled file.
4. **Evidence binding:** administrator and host artifacts carry the target run,
   operation-manifest hash, application revision, technical fingerprint,
   deployment/observation times
   and source hashes. The host acquisition's protected receipt must match the
   operation's previous workstation authority. Acceptance embeds hashes of those
   artifacts and the frozen policy, then rechecks the raw host inputs before
   protected recording.
5. **Gate selection:** Markdown anywhere in the maintained tree is
   documentation-only; audit/controller/test paths no longer trigger Meteor as
   application inputs. Core acceptance remains mandatory. Saved math follows
   runtime changes, while media is limited to media/player, CSP/proxy,
   dependency/build, settings and unknown changes.
6. **Frozen policy:** operation generation writes manifest-bound
   `release-policy.json`. Preflight, browser checks, acceptance preparation and
   final acceptance consume and revalidate those exact bytes; they cannot derive
   a smaller checklist from a later checkout.
7. **Deterministic media:** the canonical config fixture and generated upload ZIP
   now contain the existing project-owned synthetic MP4 with its verified source
   hash. YouTube remains a separate targeted integration concern. The uploaded
   production test lesson is unchanged; replace that private copy through normal
   setup before using it for a future media-required release.

Focused pinned-Node release/browser tests, full TypeScript checking, full lint
(zero errors and the same 19 vendored-email warnings), JavaScript syntax checks,
PowerShell parsing, cross-repository diff hygiene and deterministic fixture build
all pass. No Meteor integration, image build, staging2 operation or production
operation is required solely for these controller, documentation and fixture-
source changes. A later real release remains the end-to-end runtime proof of the
revised controller.

The operator subsequently clarified and confirmed the standing procedure:
**one authorization at the beginning of an end-to-end release**, covering its
required checks and routine candidate corrections/retries through production
verification. The root guide, release procedure, Meteor worker guide and wiki
now state this policy. Do not repeat permission questions inside the approved
release. Individual invocations and failures remain recorded.

The operator clarified that autonomous means the agent executes and supervises
the release after that initial authorization. A new unattended service or
infrastructure redesign is outside this request. Continue the existing release
procedure and distinguish an actual authentication/access blocker from another
approval question.

The operator started the end-to-end run at **2026-12-05 20:59:37.020 UTC**.
Keep this original start through repairs, verification, waiting and retries.
The original qualified image passed the timed
staging2 preflight and technical deployment at 21:01:04 UTC. Existing exact
application CI/build evidence was reused. Fresh learner checks passed saved
responses, reload/resume, ten saved math elements after reload and video playback.
Fresh AWS observation retained the expected three rules; host controls and the
application image scan passed.

The actual personal export then failed the strict account-identity check:
23 rows had the expected label and 22 SPARC rows had a blank label; no row had
another account label. Source tracing confirmed that the authenticated export
query remains bound to the requesting user, but the history envelope permits
`userId` without `anonStudentId` and the exporter did not resolve that form for
ordinary accounts. This is an application defect, not a passing export or a
reason to weaken the acceptance verifier. Raw histories remain private.

The correction resolves ordinary usernames within the existing bounded export
batch, preserving recorded labels and study/Prolific pseudonyms. It changes no
stored history, download authorization or TSV columns. A Mongo integration
regression covers these identities and privacy boundaries. Full local typecheck
and lint passed (the same 19 existing vendored-email warnings). The correction
is frozen and published as `5a21a50bcdac2574c228b56bec9041b15e14bc5d`.
All four operator Linux Security jobs passed at 21:21:59 UTC; the source
aggregate passed 509 tests, with four Windows-specific skips covered by all
four passing Windows checks. Full and runtime application/sidecar dependency
audits each reported zero findings. Both timer regression tests passed.
Wiki `fcb2f46` publishes the export identity and uninterrupted timing contracts.

The corrected candidate's single isolated Meteor run passed at 21:27:17 UTC:
1,183 server and 1,273 client passes, zero failures, with 15 server and seven
client tests pending. Its export identity/privacy regression passed. The image
was built once and published as immutable index
`sha256:38c54eadbf98e5d72803c3b43026b6ee0c7d4904702384ce6aef79596538ac93`;
the Linux platform digest is
`sha256:d886647760610485734494fb65ab058016690a144cb1f1e765e2411e042d915e`.
Timer candidate supersession retained old immutable operations and failed
checkpoints without resetting the original start. Supporting MongoDB/Redis
scans were reused byte for byte with original timestamps; those services did
not change.

Staging2 deployed this image at 22:27:28 UTC and completed all ten acceptance
checks. The real personal export contained 54 rows and all 65 required columns;
every account label matched and the newly observed trial was present. The
protected acceptance/readback digest is
`9a71102cf4a36c01c319e639d378b808b122a70864ff335da6a5af45b352dae8`.
The full audit subsequently passed all 70 controls, with zero failures and
execution errors. Its signed receiver upload returned HTTP 201; independent
administrator readback matched the exact report bytes. The app image scan had
zero findings, and all 628 inspected browser files passed the secret-canary
check. Earlier missing-image and noncanonical host-carriage errors remain
retained as failed acquisitions; the canonical owners produced the final
passing evidence without changing source or relaxing validation.

Production preflight passed, the complete previous recovery unit was retained,
and the identical image completed technical deployment at **23:56:26 UTC**.
Production's eleven host controls passed at 23:56:49 UTC. The normal production
administrator UI reported all eleven readiness checks passing at 23:57:08 UTC,
including MongoDB 8.0.38, strict Change Streams, Redis, storage and all 99
expressions across 159 TDFs. Regular staging was not used or changed.

At the earlier access checkpoint, final production acceptance was pending. The existing student tab
cannot reconnect to the browser debugger, and a fresh Microsoft sign-in page
stalls before account selection. Normal input, reload, existing-tab reclaim,
window activation and reversible focus/reduced-motion diagnostics did not
restore it. Native Chrome capture is black and Windows reports LogonUI in the
same console session. A subsequent read-only Windows WTS session query confirmed
the active console's lock flag is zero, meaning locked. That observation does
not establish why the browser sign-in stalled, and unlocking Windows is not a
release requirement. The operator explicitly removed Windows unlocking from
this task. Treat the unresolved check as application access for the designated
test student; do not turn a tool limitation into another deployment gate. No new
credential/access grant, session extraction, authentication bypass or false
student acceptance was used. Administrator checks cannot replace the designated
student's response/save/resume, saved-math/media and actual export checks.
At that checkpoint the protected production receipt deliberately remained the
prior accepted release, and the original timer continued running.

Two earlier browser calls stalled for 2,762.9 and 3,310.8186 seconds. Both are
included in elapsed time, alongside the export correction and recording
retries. The access problem was subsequently resolved through the authorized
dedicated student below. Windows unlocking and an unattended service were not
required.

Further bounded rendering diagnostics produced zero browser frames; all
temporary focus, reduced-motion and screencast settings were restored. The
read-only production recheck still matched its technical fingerprint and
reported healthy. Staging2 image retention was also completed: only the running
image and its captured predecessor remain locally. The two older copies were
removed only after their registry manifest digests and zero container references
were verified; release history and recovery records remain intact. Production's
rollback image was not removed.

On December 6 the operator authorized a dedicated ordinary production student,
its synthetic fixtures and future personal-history downloads. Normal signup,
email verification and password login established this account; its password is
DPAPI-encrypted in an owner-only private directory. The reusable isolated browser
runner uses normal application UI, never personal browser sessions or injected
authentication. Its exclusive account lock prevents concurrent logins from
revoking one another. Selector and readiness corrections affected the runner,
not the deployed application.

The passing learner run lasted from **12:56:59.552 to 12:57:30.863 UTC**:
HTTPS, ordinary login, lesson discovery, a correct response, save/reload/resume,
ten persisted equations unchanged after reload, actual video playback with
decoded frames, and the normal personal-history export. The actual download
passed all **65 columns and 21 rows**, every account label and the observed new
trial. Its SHA-256 is
`e099e740604e32a17b44c0565971bb2a1005ed50c13b38f8867a912eab07bc99`.
The equations are authored saved SPARC content exercising the same instructional
renderer, not evidence of a live generation call. No provider key is required;
the unnecessary test-account key copy was removed through the normal UI.
Raw histories, account identifiers and screenshots remain private.

The existing administrator readiness and host results completed the ten-check
acceptance. A first receipt archive acquisition failed and was retained; the
standard identical-input resume succeeded after reading the immutable archived
inputs. The canonical owner independently verified the live image and protected
receipt. No image rebuild, redeployment, Meteor retry or gate relaxation was
needed. A final access-only preflight of the published runner passed in 6.567
seconds without adding a response. Follow the
[reusable production student procedure](../deploy/functional-tests/production.md).

## Prior preparation checkpoint (December 5)

Controller `eebe49be93dff37368fb93f35d358eb6f5e6a6a4` is frozen and verified.
All four operator Linux Security jobs and all four Windows source checks passed.
The read-only staging2 preflight passed against its exact source evidence,
registry graphs, complete four-service inventory, protected prior authority and
recovery capacity. It selected the security path with ten acceptance checks.
The application remains qualified source `ae015027` and its original immutable
image; no extra Meteor run or application rebuild was performed.

The corrected recorder independently observed the real staging2 image archive
and matching published registry graph. Current authenticated AWS console
inspection passed without rule changes. The selected GPT 6.1 Sol / medium test
configuration and saved-math fixture are ready. The canonical wiki deployment
entry point and SSH guidance are published at wiki `fd8a1da`; the published
Deployment Guide was inspected in Chrome. All 893 checked file/anchor links
passed across the wiki and related maintained guidance.

Separate immutable staging2/production operations and a timer are prepared for
`eebe49be`; the timer is unstarted with zero elapsed time. Earlier operation
journals, unsuccessful acceptance attempts and unstarted timers are preserved.
The final controller has not yet deployed or issued acceptance. Complete
staging2 audit/receiver readback and production promotion/acceptance remain the
subsequent timed end-to-end phase. Preparation and source qualification do not
close recommendations 1-4 or 6 at their production verification boundary.

## Recommendation 1: complete recovery

Status: complete; staging2 and production recovery captures
verified. Actual failure/restoration scenarios passed in the isolated rehearsal.
`deploy/release/recovery.py` preserves original file paths, hashes, modes,
ownership and prior absence. `host.py` covers declared overwrites and canonical
runtime inputs, service snapshots, conservative write-resumption detection and
complete-unit restoration. Seven Linux tests passed, including real file
capture/restoration, corruption, links, insufficient capacity and refusal to
overwrite possible newer learner writes. Five real isolated Docker scenarios
passed: configuration restoration, MongoDB/Redis snapshot restoration, failed
application startup recovery, preservation of a newer database write, and
observation of a completed stage after interruption. The rehearsal preserved
all three pre-existing containers and removed only its synthetic resources.
Both final operations, `automation-5a21a50b-staging2` and
`automation-5a21a50b-production`, retained complete verified recovery captures
before application replacement. No destructive rollback was needed on production.

## Recommendation 2: operation-specific preflight

Status: complete; frozen-candidate staging2 and production preflights passed.
The maintained PowerShell/Node command selects application, services or settings
and rejects regular staging. Read-only observation succeeded on production and
staging2: all four expected services were present, app/MongoDB/Redis healthy and
initializer exited zero. Production was still on kernel `6.8.0-1070-aws`.
No deployment occurred during these observations. Rejection tests cover wrong
target, source/runtime, absent inputs, insufficient capacity and incomplete
evidence. The frozen application and corrected controller passed staging2
preflight. Production independently verified the final staging2 acceptance,
complete image inventory and full-audit receiver readback before mutation.

## Recommendation 3: evidence reuse and resume

Status: complete; unchanged supporting-service evidence reused;
staging2 and production acceptance resumed successfully after interrupted recording.
The operation selector references the existing service manifest and release
record. Existing source-bundle, service-image and audit verifiers remain the
authority. Private hash-linked stage records reject changed manifests/evidence;
resume reobserves the host. Source/CI, registry, staging2 and production evidence
remain distinct. Tests passed for journal substitution, corruption and gaps,
plus existing recording and audit-identity contracts. No ignored script is a
runtime dependency of the new driver. The existing source/evidence index binds
separate application, database, Redis, Compose and deployment provenance to
hashed evidence. Recording-resume tests reobserve the image and reject changed
retained observations; an interrupted receipt write can complete with identical
inputs. The real Docker rehearsal verified completed-stage observation.

## Recommendation 4: policy-selected gates

Status: complete; the selected full-security path passed its 70-control audit,
production preflight, technical deployment and final acceptance.
Classification derives from Git changes. Documentation has no deployment;
narrow stylesheet presentation changes retain normal release checks; uncertain,
mixed, dependency, server, host, database and evidence changes require full audit.
The automation changes themselves select the full security path. Source examples
and rejection tests passed. No audit result is manufactured for the lighter path.
The December 5 streamlining correction separates eight core acceptance checks
from the saved-math/media checks. Known controller/audit-tooling-only paths can
omit those two feature checks. Dependencies, application/build/settings changes
and unknown paths retain them; this candidate's dependency updates therefore
still select both. Production independently rechecks the selected coverage.

## Recommendation 5: obsolete hosted workflow

Status: complete. Retirement is published; all four replacement operator
Security jobs passed on application `ae015027` and final controller `eebe49be`.
The incompatible V1 `production-security-audit.yml` workflow was deleted and
its test-input inventory/selection regression updated. Three retirement tests
passed. The operator Linux executor and staging2 V2 receiver remain active
owners; this change does not create a recurring hosted audit service.

## Recommendation 6: consolidated acceptance and reporting

Status: complete; staging2 and production acceptance and protected readback
passed for `5a21a50b`. The dedicated student runner completed real learner,
saved-content, video and export checks; the original timer is finished.
One acceptance session retains distinct HTTPS/readiness/learner/save/resume/
math/media/export/host outcomes. The export verifier checks actual downloaded
bytes against the released schema, authorized account and observed trial.
Synthetic quoted-TSV and rejection tests passed. The existing record writer and
protected receipt owner handle final recording/readback. Fresh staging2 and
production browser/export observations must be fresh; historical observations
are not relabeled as new evidence. No numerical time saving is claimed yet.
The maintained timer is implemented with prepared, running and completed states,
live elapsed status and stage checkpoints. It does not start during setup, cannot
pause/reset away waiting or retries, and requires matching production acceptance
before finishing. Tests cover unchanged operation references, failed completion,
clock reversal and keeping blocked time in the total. The actual benchmark
started at 20:59:37.020 UTC on December 5 and finished at 13:02:22.317 UTC
on December 6 after production acceptance.

## Dedicated production runner verification (December 6)

The dedicated-account binding tests passed, including wrong-target, wrong-user,
missing authorization and ambiguous fixture rejection. Focused lint passed for
the new browser, fixture and acceptance helpers. Full application lint passed
with zero errors and the same 19 existing vendored-email warnings; registration,
server-boundary and Meteor-manifest checks passed. The final wrapper's real
access preflight passed after wiring feature selection to the existing policy.
All 872 checked file/anchor links passed across 53 wiki and maintained guidance
files. The canonical fixture package built successfully; originals were retained.

These additions are operator-side browser tooling, fixtures and documentation.
They do not change the qualified production application or require another app
build, full Meteor run or repeat of its existing 70-control qualification.
No TypeScript application source changed. The acceptance-input helper was
verified against the actual passing export and all ten final observations.
The source additions are distinct from deployed application revision `5a21a50b`.
Unrelated Canvas, pedagogical-agent and SPARC-tools planning files are preserved.

## Historical preparation verification and publication

The entries in this section describe earlier candidates and then-pending work.
The completed execution above supersedes their release status.

On December 5 the user explicitly approved committing/pushing the six changes
and documentation in the three canonical repositories, plus one full Meteor CI
invocation on the resulting frozen candidate after prerequisite checks pass.
That single invocation was consumed on published candidate `6485d7f1`. Staging2 and
production execution remain authorized; regular staging is outside this work.

Local lint passed with 19 pre-existing warnings in the vendored email package;
no lint errors. Full typecheck passed. Eight release Node tests, seven isolated
Linux Python tests, four operator-lane tests, three workflow-retirement tests
and the recording/resume regression passed. Release-controller lint and
PowerShell parsing passed. All 889 checked documentation links passed across
48 wiki pages and the related maintained guidance. Rendered documentation
review remains unverified because the browser rejected the local file URL.
The read-only observers found
both hosts running application source `74af72b225ec8c3d581dfc1883c943967e4280e9`.

The application automation and documentation were published as `6485d7f1`,
config guidance as `09c8865`, and wiki guidance as `cd5bacc`. The four operator
Security jobs and four Windows source-evidence checks passed for that candidate.
The full Meteor run finished on December 5 with 1,181 server tests passing,
15 server tests pending, and one server failure; all 1,273 client tests passed,
with seven pending. Its retained native result is a failure, not qualification.
The sole failure was the real-Mongo concurrent condition-allocation test
exceeding Mocha's inherited two-second timeout. Worker cleanup completed.
The evidence remains at the isolated worker job
`/var/tmp/mofacts-integration.AUTO6485D7F1B/results`.

The correction gives that real-transaction test group the existing integration
convention of a 30-second timeout, retaining all 12 concurrent participants and
all balance, count, cursor and atomicity assertions. Mongo is limited to
0.25 CPU by the supported worker. No application runtime code is changed.
The correction still needs full Meteor verification; timeout diagnosis alone
does not establish correctness. The single-use authorization is exhausted.

The timeout correction was published as `82227de2`. Its authorized retry was
not invoked: GitHub reported two newly indexed advisories, and a refreshed npm
audit also detected them. The operator explicitly approved replacing the old
license-report tool with `license-checker-rseidelsohn@5.0.1` and transferred the
unused authorization to one final frozen candidate containing the security
corrections. Both the failed `6485d7f1` run and the uninvoked `82227de2` preparation
are retained separately. The new candidate includes official fixed minimatch,
glob and tar resolutions, scoped TensorFlow build-tool updates, and the
maintained license-report replacement. Final checks and the one newly authorized
integration run remain required before deployment.

Local checks on the corrected dependency tree passed full typecheck and lint
(the same 19 vendored-email warnings), npm dependency-tree consistency, and the
full npm audit with zero findings. Both license commands completed; an independent
lockfile/installed-package comparison found all 385 distinct installed production
packages and all 863 distinct installed packages in their respective CSVs, with
the original three-column schema. Dependency compatibility checks passed for
minimatch cache isolation, glob exclusions beneath ordinary and brace-containing
paths, and both TensorFlow packages' exact cleanup CLI contract. These are local
checks, not substitutes for the frozen-source Linux or deployed gates.

Candidate `ae015027` passed its one authorized Meteor invocation: 1,182 server
tests passed with 15 pending and zero failures; 1,273 client tests passed with
seven pending and zero failures. All four operator Security jobs and the
Windows source supplement passed. Its canonical application image was built
once and published at index digest
`sha256:e8de4a51b2770d420bb5ff4c03a12762b7daf8fce3942d5e2251855f01e0892e`.
Fresh platform scans of the application, MongoDB and Redis reported zero
findings across all severities. No further Meteor invocation is authorized.

The release controller completed staging2 recovery capture and technical
deployment on December 5 at 16:52 UTC. The real functional student signed in,
saved a correct response, retained progress after reload, played the synthetic
video lesson and downloaded personal history. The actual download exposed an
acceptance-verifier defect: it expected UTF-8, although the maintained download
contract is BOM-marked UTF-16 little-endian TSV. The controller correction now
requires that exact encoding and rejects absent BOMs, odd byte counts and
malformed Unicode. The real export passed all 65 columns, account scoping and
the newly observed response. No export bytes were transcoded.

This correction changes only the deployment verifier and its tests/docs.
Retain the qualified `ae015027` application digest and native CI evidence;
freeze and verify the corrected deployment/scanner source independently with
the source and security owners. It does not require rebuilding the application
or invoking Meteor again. Preserve the initial deployment journal and failed
export-verification outcome; use a new operation identity for corrected source.

Corrected controller `ab2ee9c0` passed all four operator Security jobs and the
Windows supplement. Its staging2 technical deployment completed at 17:02:53 UTC
on December 5, retaining the exact qualified application image. Fresh observations
passed HTTPS, administrator readiness and registry identity, learner login,
lesson discovery, response save, reload/resume, video playback, private export
and all 11 host-security controls. The actual export had 65 columns and ten rows;
all rows were account-scoped and the new observed trial matched. Identifiers and
raw rows remain private.

The fresh connected-mail verification/reset workflow qualified and verified
removal of its synthetic account/reset state. The exact MongoDB release image
passed isolated authenticated access and unauthenticated-read rejection. A fresh
learner session passed the 30-day lifetime policy and logout using the server's
UTC observation; an initial workstation-clock comparison exceeded the boundary
by about 1.65 seconds and is not counted as a passing observation. No policy or
server clock was changed.

The existing authorized OpenRouter key was subsequently located in the
operator's Desktop `ORoute.odt`, without exposing its value. Asking the operator
to identify it before completing that search was unnecessary. The selected
AutoTutor upload introduced a live-generation dependency into a saved-rendering
check; use a direct representative saved-content check where it covers the
required behavior. The existing key is now configured through the normal
staging2 admin API. The operator selected `openai/gpt-6.1-sol` with `medium`
reasoning; the live catalog confirmed that exact selection and the saved
configuration was independently read back. Earlier missing-key/model errors
remain setup failures, not successful functional observations. No key value
was written into tracked files or public evidence.
At 20:12:19 UTC on December 5, the actual lesson displayed ten formatted math
elements and restored identical saved text and all ten math elements after
reload. Visual inspection confirmed equation layout. Keep this privately owned
synthetic lesson for direct saved-content checks instead of regenerating it in
each run. The observation belongs to the existing staging2 image/window; it is
not future timed-run evidence.

The operator supplied an authenticated Lightsail console session. At
20:21:48 UTC on December 5, the staging2 Networking page showed exactly three
rules: public TCP 80 and 443 over IPv4/IPv6, and SSH restricted to one IPv4 /32.
There were no UDP or unexpected allow rules. No firewall or IAM changes were
made. This resolves the missing cloud-firewall observation; it does not itself
constitute the complete audit or a release receipt.

Controller `483f2458` passed all four operator Security jobs and all four
Windows source checks. Its timer was prepared without starting. Final recording
of the earlier staging2 operation then exposed a separate recorder defect:
the image observer inherited personal SSH configuration, unlike the release
driver's explicit `-F none` configuration. Windows rejected that configuration's
permissions before connection; the registry observation succeeded. The recorder
now uses the same explicit SSH policy, retaining its selected key, strict trust
file and host alias. No SSH ACL or trust changes are needed. The Windows
regression now executes the observer's actual arguments with `ssh -G`, instead
of constructing a different command that masked this discrepancy.

The four focused observer tests and full lint passed after this correction
(the same 19 existing vendored-email warnings). The corrected observer then
read the actual staging2 image archive and matched the registry graph without
changing the host. A temporary test rename also changed a retained evidence
identifier. The final correction preserves that original identifier while
strengthening the test's executed command; the current parser successfully
read the qualified application's unchanged Windows supplement. All fifteen
observer/repository tests passed. Windows acquisition also needed the isolated
checkout's original line-ending setting made explicit locally, because the
evidence owner intentionally disables system/global Git configuration. Source
bytes were unchanged. Final frozen-source qualification subsequently passed as
recorded in the current preparation checkpoint. Preserve
the failed acceptance attempts and prior prepared timer; do not relabel them as
accepted or modify their frozen operation inputs. Prepare a new operation and
timer for the corrected controller, retaining the already qualified application
image and Meteor evidence. No further Meteor run or application rebuild is
needed for this controller-only correction. The remaining complete audit and
production acceptance belong to the subsequent end-to-end run.

At that preparation checkpoint, production had not changed. The current timed
execution checkpoint above supersedes that historical deployment status.
Preserve unrelated planning documents; they are outside this release.

## Preparation and the subsequent timed run

The operator explicitly separated finishing this procedure from the subsequent
start-to-finish timing exercise. During preparation, finish source verification,
publish coherent controller/docs/wiki changes, establish the exact private
operations and required access/fixtures, and leave the timer prepared. Do not
claim setup time as measured release time or imply production acceptance.

The later timed run starts before release preflight and ends after production
acceptance/readback. Its fixed sequence is preflight; validate reusable exact
application CI/image evidence and current controller qualification; staging2
deployment and selected acceptance; the required full audit/readback;
production recovery capture/promotion; production acceptance and closeout.
The initial end-to-end release authorization covers necessary app builds,
Meteor runs and routine correction/retry work within the approved scope. Record
each invocation and its candidate without another per-step approval. Report
stage intervals, waits, retries and reused evidence alongside
total elapsed time. The timer is descriptive, not an alternative release owner.
