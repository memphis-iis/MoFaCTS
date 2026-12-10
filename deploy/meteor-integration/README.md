# Isolated Linux Meteor integration

**Full-suite checkpoint passed on local Linux.** On 2026-11-06, committed source
`92d7d28b` passed 985 server and 1,237 Chromium client tests, with zero failures
and 15/seven pending, using the authorized Ubuntu-MoFaCTS 4 GiB/two-CPU worker.
Source before/after matched, job resources were removed, and pre-existing local
containers were unchanged. Earlier 2 GiB and 2.5 GiB staging2 trials failed with
OOM; its original services were restored. Do not repeat those small profiles.
This is one tested capacity profile, not a measured minimum or standing permission
to use an operator's PC. See the [acceptance record](../../docs-developer/security-audit-durable-redesign-status.md#local-linux-full-suite-acceptance-2026-11-06).

This operator-run lane executes the existing complete `npm run test:ci` suite
without GitHub scheduling. Within an explicitly authorized end-to-end release,
the initial authorization covers its required Meteor invocations and routine
corrective retries; record each invocation without another permission prompt.
Standalone runs and new tooling dependencies follow the root guide's permission
rules. It is not a deployment, GitHub check result or
release/image qualification. Use only on an explicitly approved isolated host.

Use a new private (0700) `/var/tmp/mofacts-integration.<unique-id>` directory
(or the existing remote operator's `/home/ubuntu/mofacts-integration.<unique-id>`),
with `source/` containing a clean Git checkout of the exact 40-character commit.
Use umask 022 for Git checkout so source has ordinary Linux CI modes (directories
0755, ordinary files 0644). The private parent provides host confidentiality;
read-only container mounts provide runtime protection. Make `control/` and its
public tool files readable (0755 directory, 0644 files) by the capability-free
test container. Never put private configuration in that directory.
Write that commit to `owner`, and copy this directory's Dockerfile and executable tool files to
`control/`. Keep private settings, operator credentials and application volumes
outside the job. Run as the host Docker operator:

On the dedicated Ubuntu-MoFaCTS WSL worker, use the root coordinator through
`wsl.exe -d Ubuntu-MoFaCTS -u root` from the operator's Windows session. Its
capture ownership transition to test UID 2000 requires that privilege. The
ordinary `mofacts` account can create the job but fails after source capture,
before the Meteor invocation. Inspect WSL under the operator identity; a
sandbox account can show an empty distribution inventory. The actual test
container remains unprivileged with zero capabilities and read-only source.

```sh
bash control/worker.sh prepare "$job" "$commit"
# Only after prepare succeeds and one run is authorized/reserved:
bash control/worker.sh run "$job" "$commit" --authorize-one-meteor-run
```

Inspect the pinned `npm ci` audit summary in `results/dependency-setup.log`
after `prepare` and before the expensive Meteor invocation. If a newly published
advisory appears, identify it with pinned npm and correct the lockfile on a new
candidate first; the prepared source and any previous security result no longer
qualify the changed dependency tree. This caught the 2026-12-07 `unzipper`
advisory before the next Meteor run.

The image uses the digest-pinned official Playwright 1.60.0 Ubuntu 24.04 image
matching the application lockfile. The official Meteor installer selects the
repository-pinned release, as in CI. Exact Meteor/Node/npm assertions precede
application dependency installation. The image also asserts `jq` 1.7 for the
host-policy security contracts exercised by the standard operator gate. The
ordinary Meteor bootstrap image uses
Ubuntu 26.04, unsupported by this locked browser release; it is not the test OS.
The vendor documents the image contents and version-matching requirement in its
[Docker guide](https://playwright.dev/docs/docker).
The trusted coordinator alone mounts the Docker socket, uses the existing local
builder binding and captures/verifies source through `captureBuildSource.mjs`.
Tests see a read-only retained capture and checkout, a writable test derivative,
their own Meteor cache and an evidence directory. They receive no Docker socket,
host privileges, staging settings or deployed-data mounts. A dedicated Docker
network publishes no ports and is separate from the application network. Package
downloads use ordinary outbound networking; this is not an offline sandbox.
Before the suite, a native probe reuses the existing kernel mount-table parser
to require private read-only checkout/capture mounts and a writable test mount.
The kernel must also reject write-open and same-mode chmod on worker-owned
retained source. It requires zero effective capabilities and no Docker socket.
Worker mounts use container-owned `/source` and `/capture` paths. Host paths are
kept only in the trusted coordinator; the browser image's private user-home
permissions must not be weakened to make tests accessible.
The setup/test worker uses image-local UID 2000 with zero capabilities. This
matches ordinary non-root Meteor execution and avoids privileged archive
ownership restoration. Only the disposable capture/results/cache belong to
that UID; no host account or application-data ownership is changed.

Keep `mofacts/.meteor/versions` in LF form, as enforced by
`.gitattributes`: Meteor rewrites this manifest using LF during Linux tests.
This prevents a Windows CRLF checkout from causing a byte-identity mismatch
after test-driver cleanup. Do not normalize a retained capture after testing
or waive the source-integrity check to turn a failed run into a pass.

The complete suite uses a fresh MongoDB 8.0.34 replica set and synthetic CI
settings. The Mongo readiness probe requires a successful native response before
replica-set initialization and confirms a writable primary before Meteor starts.
Setup is capped at 2 GiB. The current test-worker cap is 8 GiB/two CPUs
and MongoDB at 768 MiB/half a CPU; there is no swap allowance beyond RAM. A
December 10 readiness reproduction recorded Docker OOM kills in the former
384 MiB Mongo container while its local admin shell was checking startup.
At least 10,240 MiB available host memory is required before starting that profile.
The 2026-12-07 SPARC candidate completed server tests under the former 6 GiB cap,
then Docker reported an OOM kill during the client phase. Preserve that failed
run and use the reviewed 8 GiB profile on a new exact-source job.
When changing that profile, update and verify every native-receipt consumer,
including `nativeCaseEvidence.mjs` and the staging2 receiver release-window
check, before freezing the candidate. A valid Meteor result alone cannot prove
an image while those consumers still expect an older limit.
Phil approved publication and one fresh 6 GiB invocation on 2026-11-07; this
is not standing retry permission. The 4 GiB run on
7f373eff passed all 987 server tests, including the new receiver/Mongo case, then
was OOM-killed during client testing. It remains a failed/incomplete full run;
source/isolation/cleanup diagnostics and partial server evidence are retained.
The corrected profile records actual Docker memory/swap/CPU settings and rejects
missing or unexpected caps rather than printing fixed intended values. Earlier
accepted receipts keep their original observed 4 GiB limits. The initial
2 GiB and 2.5 GiB caps were exhausted during compilation on staging2. These caps do not promise the build fits. Capacity
failure remains a failure; never increase limits, add swap, stop the application
or retry without reviewing the result and existing authorization. Initial image
construction is Docker-builder-owned and does not share the worker cgroup.

The staging2 offline security-test window was rehearsed under the plan's
standing permission. `staging2-test-window.sh` verifies all three existing
containers belong to project `staging2` and are healthy, records their immutable
IDs/images, gracefully pauses them, invokes exactly one authorized test run,
then restores those same containers and checks their liveness/image identity.
Its exit handler releases test containers before restoring the existing services.
It does not remove application volumes or read environment/settings. Restoration
passed, but the 2.5 GiB test still exhausted memory. Further use requires a
resolved capacity profile, the plan's staging2 offline permission and an
available Meteor allowance. This wrapper does not authorize older-staging outages.

`CI=1` identifies automated execution for the existing harness; no GitHub run
coordinates are invented. Retain source observations before/after, full raw
server/browser evidence, actual container/image identities, resource limits,
tool-source hashes and the native receipt. `record-native.cjs` reuses the existing
module inventory and outcome validator and rejects changed source or a failed
container. Pending tests remain explicitly pending. This receipt does not satisfy
consumers requiring `SourceMeteorTestEvidenceV1` or genuine GitHub/image evidence.
Its `toolImageId`/`mongoImageId` are native Docker image IDs; a containerd-backed
engine may identify an OCI index rather than a config. They are not qualified OCI
config digests. The first accepted run's original receipt used misleading
`*ImageConfig` labels; it is preserved with a separate metadata correction, not
rewritten. The corrected writer is covered by bounded regression tests.

On WSL, prepare and run each measure free space on the Windows C: mount before
starting Docker build or test work. Each requires 20 GiB free and records the
measurement in results. Both stages also require 10 GiB free on the Linux job filesystem. These are start thresholds, not disk quotas.

Jobs reuse one locally tagged tooling image for identical Dockerfile, Meteor
manifests and npm manifests. The first job with new inputs builds it. Each job
records the immutable image ID and uses that ID during execution. A maintainer can seed the hash tag from an existing image after verifying its
job label and all six original build inputs against the new context. Application dependencies are still installed into a fresh test copy.

A successful prepare keeps the files needed by run. Failed preparation and
terminal runs remove the job's labelled containers, anonymous database volumes,
network and Meteor cache, then remove node_modules, .meteor/local and _build
from the writable test copy. Logs, exit status, capture, receipts and source
remain available. Check results/cleanup-status for completion. Start a new job
after a terminal attempt. A host power loss or forced kill can prevent cleanup.
Never use global pruning to recover a job.

After a successful terminal run, `compose-proof` needs the pinned development
packages imported by the source-owned proof composer. The worker deliberately
removes test-copy dependencies during cleanup. Install the exact lockfile with
`npm ci --ignore-scripts` in the isolated Linux source checkout using the pinned
tooling image, then confirm `git status --porcelain` is empty and source capture
still matches before composing proof. Keep that checkout outside the live app;
`node_modules` is excluded from captured source.

Run the worker lifecycle regression on Linux with Bash. It simulates Docker and
covers image reuse and invalidation, successful execution and failures in setup
and execution.

```sh
bash deploy/meteor-integration/worker.test.sh
```

Before using a changed receipt writer, run its bounded rejection regressions
with the pinned Node runtime:

```sh
node --test deploy/meteor-integration/record-native.test.cjs
```

MoFaCTS deployment maintainers own this optional lane. When upgrading, align
Meteor/Node/npm assertions with the application and CI, resolve immutable image
digests, and match the browser image to the lockfile's Playwright version. Run
the receipt rejection tests, native isolation probes and one explicitly
authorized full suite before recording a new accepted checkpoint. Keep failed
attempts and exact source/tool identities distinct; this lane issues no release
receipt and changes no application permissions or dependencies.
