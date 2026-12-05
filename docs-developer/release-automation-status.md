# Six release-automation recommendations: implementation and verification

The user accepted the December 5, 2026 plan and explicitly requested execution
through production verification. This is the completion-report owner for that
work. The prior production release remains separately accepted in the
[security execution ledger](security-audit-durable-redesign-status.md).

## Recommendation 1: complete recovery

Status: implemented and locally rehearsed; staging2/production execution pending.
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
Staging2 execution remains required before completion.

## Recommendation 2: operation-specific preflight

Status: implemented locally; frozen-candidate preflight pending.
The maintained PowerShell/Node command selects application, services or settings
and rejects regular staging. Read-only observation succeeded on production and
staging2: all four expected services were present, app/MongoDB/Redis healthy and
initializer exited zero. Production was still on kernel `6.8.0-1070-aws`.
No deployment occurred during these observations. Rejection tests cover wrong
target, source/runtime, absent inputs, insufficient capacity and incomplete
evidence. Exact-candidate source/image/audit qualification remains pending.

## Recommendation 3: evidence reuse and resume

Status: implemented and locally rehearsed; deployed acceptance resume pending.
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

Status: implemented locally; frozen-candidate full path pending.
Classification derives from Git changes. Documentation has no deployment;
narrow stylesheet presentation changes retain normal release checks; uncertain,
mixed, dependency, server, host, database and evidence changes require full audit.
The automation changes themselves select the full security path. Source examples
and rejection tests passed. No audit result is manufactured for the lighter path.

## Recommendation 5: obsolete hosted workflow

Status: removed locally; publication and real operator qualification pending.
The incompatible V1 `production-security-audit.yml` workflow was deleted and
its test-input inventory/selection regression updated. Three retirement tests
passed. The operator Linux executor and staging2 V2 receiver remain active
owners; this change does not create a recurring hosted audit service.

## Recommendation 6: consolidated acceptance and reporting

Status: implemented locally; real deployed acceptance pending.
One acceptance session retains distinct HTTPS/readiness/learner/save/resume/
math/media/export/host outcomes. The export verifier checks actual downloaded
bytes against the released schema, authorized account and observed trial.
Synthetic quoted-TSV and rejection tests passed. The existing record writer and
protected receipt owner handle final recording/readback. Fresh staging2 and
production browser/export sessions remain required; historical observations
are not relabeled as new evidence. No numerical time saving is claimed yet.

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

Still pending: corrected-controller staging2 acceptance, saved-math and host
checks, full security qualification and production execution/acceptance.
All six completion reports remain open until their stated verification
milestones are met. Preserve unrelated `pedagogical-agent-plan.md`; it is
outside this release.
