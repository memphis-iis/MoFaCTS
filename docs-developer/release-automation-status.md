# Six release-automation recommendations: implementation and verification

The user accepted the December 5, 2026 plan and explicitly requested execution
through production verification. This is the completion-report owner for that
work. The prior production release remains separately accepted in the
[security execution ledger](security-audit-durable-redesign-status.md).

## Timed execution checkpoint (December 5)

The operator subsequently clarified and confirmed the standing procedure:
**one authorization at the beginning of an end-to-end release**, covering its
required checks and routine candidate corrections/retries through production
verification. The root guide, release procedure, Meteor worker guide and wiki
now state this policy. Do not repeat permission questions inside the approved
release. Individual invocations and failures remain recorded.

The operator started the end-to-end run at **2026-12-05 20:59:37.020 UTC**.
Keep this original start through repairs, verification, waiting and retries.
Production has not yet changed. The original qualified image passed the timed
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

The isolated worker and exact public audit packet are prepared. One fresh
Meteor invocation was requested explicitly. Approval review subsequently
confirmed that the operator authorized this run; the attempted stale
approval-blocked checkpoint was rejected and was not published. The single
invocation is now running in the standard isolated Linux worker; its new export
identity/privacy regression has passed. The final integration result, one corrected image build,
staging2 audit and production acceptance remain required. Timer candidate
supersession retains old immutable operations and failed checkpoints without
resetting the original start. Supporting MongoDB/Redis scans are reused byte
for byte with their original timestamps; those services did not change.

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

Status: implemented, published and exercised on staging2; production execution pending.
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
Both December 5 staging2 operations retained complete recovery captures before
application deployment. The corrected-controller operation is
`automation-ab2ee9c0-staging2`; production recovery capture remains pending.

## Recommendation 2: operation-specific preflight

Status: frozen-candidate staging2 preflight passed; production preflight pending.
The maintained PowerShell/Node command selects application, services or settings
and rejects regular staging. Read-only observation succeeded on production and
staging2: all four expected services were present, app/MongoDB/Redis healthy and
initializer exited zero. Production was still on kernel `6.8.0-1070-aws`.
No deployment occurred during these observations. Rejection tests cover wrong
target, source/runtime, absent inputs, insufficient capacity and incomplete
evidence. The frozen application and corrected controller passed staging2
preflight. Full audit acceptance is still required before production preflight.

## Recommendation 3: evidence reuse and resume

Status: implemented and published; application evidence reused on staging2;
deployed acceptance resume pending.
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

Status: implemented and published; the frozen candidate selected the full
security path; final audit and production execution pending.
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

Status: implemented; all ten staging2 checks observed on the existing image;
final acceptance recording and production acceptance pending. The final
controller refinement passed its frozen-source qualification and preflight.
One acceptance session retains distinct HTTPS/readiness/learner/save/resume/
math/media/export/host outcomes. The export verifier checks actual downloaded
bytes against the released schema, authorized account and observed trial.
Synthetic quoted-TSV and rejection tests passed. The existing record writer and
protected receipt owner handle final recording/readback. Fresh staging2 and
production browser/export sessions remain required; historical observations
are not relabeled as new evidence. No numerical time saving is claimed yet.
The maintained timer is implemented with prepared, running and completed states,
live elapsed status and stage checkpoints. It does not start during setup, cannot
pause/reset away waiting or retries, and requires matching production acceptance
before finishing. Tests cover unchanged operation references, failed completion,
clock reversal and keeping blocked time in the total. The actual benchmark has
not started.

## Combined verification and publication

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

Production was not changed by this automation release. Recommendations 1-4 and
6 remain open at their end-to-end verification boundaries. Preserve unrelated
`pedagogical-agent-plan.md`; it is outside this release.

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
If a fresh app build or Meteor run becomes necessary, identify that change and
obtain the required one-run permission instead of silently consuming another
invocation. Report stage intervals, waits, retries and reused evidence alongside
total elapsed time. The timer is descriptive, not an alternative release owner.
