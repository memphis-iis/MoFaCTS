# Complete production security release

This procedure extends the promotion standard in [AGENTS.md](../../AGENTS.md)
and the existing operator deployment sheets in the canonical
`C:\dev\mofacts_config` repository. The operator owns its execution and
retains private evidence with the existing Desktop release evidence.

For the final ordinary-learner checks, use the
[dedicated production student procedure](../../deploy/functional-tests/production.md).
The agent runs its isolated browser under the initial release authorization,
checks the actual personal-history download and submits observations to the
existing receipt owner. Prepare account access before timing a release; personal
Chrome sign-in and Windows unlocking are not release prerequisites.

## Choose the release path

This is the canonical release sequence. The wiki introduces it; operator sheets
provide environment-specific commands; the execution ledger retains dated
results. Read the [root promotion rules](../../AGENTS.md#release-promotion-standard)
before selecting checks. Current release status belongs in the
[release automation status](../../docs-developer/release-automation-status.md).
The older [security execution ledger](../../docs-developer/security-audit-durable-redesign-status.md)
is dated evidence, not current status or authority.

| Change | Required path and evidence reuse |
| --- | --- |
| Application | Freeze one clean candidate; source checks, authorized exact-candidate Meteor CI, four operator Security checks, one image build and scan, staging2 qualification, then authorized production promotion of that same digest. |
| Supporting service only | Freeze service/deployment source separately; retain the qualified app digest and its exact source/CI evidence. Qualify changed services, persistence, compatibility and the complete service inventory on staging2, then production. |
| Security boundary | Add the complete 70-control staging2 audit and applicable fresh host/network evidence. This includes sensitive dependencies, database/proxy/host configuration and audit evidence handling. |
| Presentation only | Use normal source/image/staging2/production checks. The maintained classifier selects the full-audit exemption only for reviewed changes that cannot affect security; unknown or mixed impact takes the stronger gate. Never invent an audit receipt for an exempt change. |
| Documentation only | Review content, links and examples. No app rebuild, Meteor run, deployment or full audit solely for a documentation change. |
| Regular-staging preview | Only when explicitly requested: reuse the staging2-qualified image, verify health and identity, and leave it for the user's testing. |
| Failed or interrupted release | Preserve the failed evidence; determine actual host state and the last completed boundary. Resume only steps whose prerequisites still match, or restore the complete previous unit. |

## Operator sequence and evidence boundaries

Every required check must have a named security, stability or functionality
purpose, an owning verifier, and a stated condition that invalidates its prior
result. Do not add a check merely because an earlier release performed it.
Before execution, identify which existing evidence remains valid and list the
finite remaining gates. Repeat completed checks only for changed inputs, a
failed result, or an explicit freshness requirement at the relevant boundary.
Changes to this selection must explain the new risk or invalidated evidence.

Use the smallest representative functional fixture that exercises the required
behavior. A saved-content rendering check should not acquire a live generation
dependency unless generation itself is under test or the required behavior
cannot otherwise be exercised. Browser sign-in to AWS is an evidence-access
step when cloud-rule inspection is required and no authorized API/session can
supply it; it is not an intrinsic prerequisite for replacing an application
image. These rules do not relabel old evidence as fresh or waive an applicable
security gate.

The maintained controller selects eight core functional/operational acceptance
checks, plus saved-math for runtime changes. Media playback is added for
media/player, CSP/proxy, dependency/build, settings or unknown changes; ordinary
unrelated runtime changes do not repeat the media playback check. Known
documentation, tests and release-controller-only changes retain the core checks
and the full audit where applicable, without automatically repeating feature
checks. The selection is frozen into the private `release-policy.json` by the
first preflight; later stages consume that exact manifest-bound artifact. Its source is
[`deploy/release/policy.mjs`](../../deploy/release/policy.mjs); callers cannot
self-declare a smaller checklist. Follow the
[timing procedure](../../deploy/release/README.md#timed-end-to-end-run) when
measuring a release, starting before preflight and ending after production
acceptance. Finish setup before starting; count waits and retries in elapsed time.

1. **Authorize once, then preflight before mutation.** Select the release type,
   target, exact source revisions and immutable images. Obtain one authorization
   for the complete release, including required checks, routine corrections and
   retries through production verification. Do not insert further per-step or
   Meteor approval prompts within that approved scope. Confirm target access,
   audit receiver/admin access, connected reset-mail access when
   needed, private configuration paths, free disk space and recovery capacity.
   Resolve missing permissions before a maintenance window. Production approval
   does not authorize regular-staging work or new infrastructure access.
2. **Freeze and qualify.** Use the pinned runtimes in `mofacts/.meteor/release`,
   `mofacts/package.json`, the Dockerfile and the selected executor. Run focused
   checks while developing; reserve full Meteor integration for the frozen app
   candidate. Use the [four-job Linux executor](../../deploy/security-audit/operator-security-checks.md)
   once per applicable source candidate; its aggregate already avoids duplicate
   suite invocation. Build each changed image once and preserve its source,
   registry index, platform manifest and configuration digest as distinct fields.
3. **Accept staging2.** Bind technical and functional results, complete service
   inventory, scans and any required full audit to the actual deployment window.
   Verify independent receiver readback and the protected receipt. Regular
   staging is not an intermediate step.
4. **Preserve production recovery.** Before overwriting anything, retain every
   affected image, Compose file/overlay, private env/settings file, mounted
   key/certificate, proxy configuration and protected receipt as one root-private
   recovery unit, with original paths and permissions. Include persistent-data
   recovery appropriate to the changed service. Use the maintained release
   operation's complete destination capture and integrity verification before
   replacement. Apache validation alone does not establish release recovery.
5. **Promote and accept.** Recheck staging2 identity immediately before promotion
   and mutation; these checks protect against intervening changes. Deploy the
   identical qualified digest set without rebuilding. Verify production health,
   HTTPS, authenticated readiness, ordinary learner operation and changed
   features, then compare the live inventory and protected receipts. Save
   content-free acceptance separately from technical startup evidence.
6. **Close out.** Reconcile findings against the observed production inventory,
   retain the previous recovery unit and record acceptance in the ledger. After
   successful staging deployments, retain the running app image and one local
   rollback image; verify registry recovery and zero container references before
   removing older local copies. Production cleanup requires its own applicable
   authorization. A successful command or saved report alone is not acceptance.

### Check ownership and invalidation

| Evidence | Owner | Reuse and invalidation |
| --- | --- | --- |
| Source typecheck/lint/schema checks | Application scripts and root verification matrix | Match changed source and required check scope. Documentation edits do not invalidate unchanged app CI. |
| Meteor integration | [Isolated Linux worker](../../deploy/meteor-integration/README.md) | Exact app candidate; the initial end-to-end release authorization covers required runs and corrective retries. Record each invocation. Standalone runs retain the root guide's single-use rule. Changed app/build inputs invalidate reuse. |
| Repository Security jobs | [Operator executor](../../deploy/security-audit/operator-security-checks.md) | Preserve four separate results and exact source/tool identities. These are not hosted-CI or runtime-image results. |
| Image security and service identity | `observe-service-images.sh`, `observePublishedImage.mjs`, `verify-service-images.mjs` | Bind scans to immutable platform/configuration digests and advisory timestamps. Changed images, coverage, feeds or applicable freshness require new evidence. |
| Full audit and host evidence | [Audit guide](security-audit.md) and its acquisition/binding owners | Match scanner, receiver, catalog, app, host and deployment window. A matching report hash does not make incomplete controls pass. |
| Learner and administrator acceptance | Operator using normal deployed UI | Fresh checks at each required target after relevant changes; include saved math, save/reload/resume, media and export as applicable. Use only the authorized functional test student's personal export and retain it privately. |
| Release receipt and recovery | [Release-record owner](../../deploy/security-audit/release-records.md) | Record only completed acceptance; independently read back the protected receipt. Service acceptance remains distinct from an unchanged app receipt. |

Reset expiry uses the exact candidate's isolated Meteor proof plus a fresh
staging2 mail/reset/login check, as specified by the
[reset procedure](../../deploy/security-audit/connected-reset-qualification.md).
No release check waits for the one-hour reset lifetime. Poll actual readiness
with bounded failure handling; do not add fixed observation waits as release
gates. Ongoing monitoring is a separate operational responsibility.

Use the [maintained release commands](../../deploy/release/README.md) for
preflight, deployment, status, recovery and acceptance. Their
[completion reports](../../docs-developer/release-automation-status.md) distinguish
source implementation from actual rollout verification.

The maintained service replacement and recovery steps below are required even
when an earlier release used local one-off scripts. Files under ignored `tmp/`
are not supported release entry points. Automation gaps and proposed
consolidation are tracked in the
[procedure audit](../../docs-developer/deployment-procedure-audit.md), with
implementation results in the completion reports linked above.

## Release contents

Record the exact application source commit and immutable image already
qualified on staging2. Regular staging is the user's preview server and is
updated only on their explicit request; it is not part of production promotion.
Record the deployment-source
commit separately when deployment files change without application changes.
Preserve the application security changes, authenticated MongoDB replica set,
strict Change Streams, authenticated Redis, proxy configuration and protected
receipt mounts. Preserve least-privilege MCP accounts and loopback bindings only
on environments where those optional services remain intentionally enabled;
production MCP services are retired.

The application's npm lockfile and Meteor's packaged dependencies have separate
owners. When an advisory affects a Meteor-owned package, check the final image
for its installed path as well as every nested copy. The build's locked runtime
dependency manifest owns version replacements for Meteor's bundled MongoDB
driver and selector parser. The image build checks package loading and version
resolution. Qualify authenticated MongoDB, Change Streams, and app startup on the
resulting image before promotion. Recheck these replacements against the official
Meteor packages when changing the pinned release.

Inventory all running and restartable containers on each target using
metadata-only Docker inspection. For each service record its Compose project
and configuration owner, immutable registry digest, Linux platform digest,
configuration digest, version, scan time and report path. Include completed
initialization jobs because the next deployment can execute them.

The production inventory includes the application, MongoDB,
`mongodb-replica-init` and Redis. On December 4 the operator authorized
retirement of both production MCP services. Their containers and listeners
were removed and their private configuration archived for recovery.
Verify their continued absence during production acceptance. Any additional
deployed service must appear in the release inventory and security review.

## Prepare and qualify

1. Reconcile every finding with the exact deployed image or host package.
   Preserve scanner results at all severities and their database timestamps.
   An available replacement, local scan or zero application findings does not
   close a finding on an older deployed service.
2. Fix dependencies in maintained Dockerfiles or source manifests, using
   vendor-supported versions and signed package repositories. Build once,
   scan the resulting image, publish it and resolve its immutable digest.
   Retain complete reports, including findings without a vendor fix. Those
   remain open until repaired or explicitly adjudicated with supporting
   evidence and user acceptance. Do not suppress findings to obtain a pass.
   Verify scanner support for the image's distribution and advisory feed.
   In particular, Docker documents that Trivy does not support images using
   the DHI advisory feed. Retain the supported vendor scan and attestation
   evidence when evaluating those images. A result from an unsupported
   scanner cannot qualify a candidate.
3. Put the tested immutable service image references in the canonical Compose
   definition. Pin MongoDB and its initialization job to the same image.
   Use the same immutable images on each target. Preserve the qualified
   application reference and private environment/settings.
4. Check database patch compatibility, authentication, replica-set identity,
   Change Streams and backup/restore using synthetic data. Check Redis
   authentication and persistence. Check enabled diagnostic services through
   their existing endpoints and enforce their existing access restrictions.
5. Complete the required source checks and four operator Security checks.
   Reuse accepted application CI for its unchanged image. A changed
   application candidate requires the normal authorized Meteor run.
   Security-sensitive deployment changes require fresh applicable host,
   repository and full-audit measurements before production promotion.

When changing Docker metadata acquisition in a host collector, also run
`node --test deploy/security-audit/tests/host-container-metadata.test.mjs`
with `MOFACTS_METADATA_TEST_IMAGE` set to an already available image that
declares no ports. The regression creates two stopped, network-isolated
containers, checks the real Docker formatter with absent and declared port
maps, and removes its own containers. It never pulls an image. Preserve native
JSON timestamp strings when carrying evidence; deserialize and serialize with
the Node evidence owners rather than converting timestamps through PowerShell.

### MongoDB image contract

A database image replacement must retain the exact supported MongoDB release
line, official server binaries and entrypoint, `mongosh`, all database tools,
the `mongodb` UID/GID, `/data/db` and `/data/configdb`, keyfile ownership and
permissions, authentication, existing scoped roles and replica-set identity.
Declare the entrypoint's complete OS dependencies, including its architecture
probe and process inspection tools. A successful `mongod --version` check is
not a startup or upgrade test. Do not edit the upstream entrypoint merely to
bypass a missing dependency.

Select security patch versions through the digest-pinned official MongoDB
image. Keep its server binaries and entrypoint together. The image build checks
the server binary against the declared patch version. Scan the Go-built
database utilities and privilege helper as well as the runtime packages.

Before freezing the candidate, test both clean initialization and an upgrade
from the exact production version using isolated synthetic records. Verify
existing records and indexes, anonymous denial, least privilege, Change
Streams, restart persistence, restoration of an old-version backup, and a
new-image backup/restore roundtrip. Include UTF-8 text and MongoDB collation
when changing the OS library set. Preserve production histories, roles and
the database feature-compatibility setting; changing a major version is a
separate migration decision.

Reconcile findings against the replacement's actual package inventory and
vendor advisories. A zero scanner result does not establish that an omitted
runtime dependency or a different advisory feed is safe. Confirm scanner
support, complete package coverage and the database vendor's security patch
level. Record the database vendor's platform-support boundary separately from
the base-image supplier's package maintenance and the project's own tests.
The root guide's approval requirement applies when introducing a new base.

## Deploy and verify

1. Retain each target's previous image references, private configuration and
   receipts together. Before replacing a persistent service, verify the
   existing backup and a supported recovery path for its data version.
   Never assume an older database binary can open data after an upgrade.
2. Apply the complete candidate to staging2 through its canonical Compose
   owner. Verify health, readiness, authentication, service versions,
   exact image identities and protected application receipt.
3. On staging2, verify ordinary learner
   use, saved SPARC math, save/resume, media and personal export, plus the
   affected persistent-service and MCP checks. Regular staging is updated only
   when explicitly requested for the user's testing, independently of promotion.
4. With production release authorization, promote directly from staging2 using
   the identical image set
   through the existing production Compose owners. Retain the accepted
   application image while updating its supporting services.
5. Repeat the required production acceptance and read the protected receipt
   back from the host. Compare every live service image with its tested
   candidate and scan evidence. Reconcile the entire finding register
   against that observed inventory.

## Completion

Collect each target's metadata with
`deploy/security-audit/observe-service-images.sh`. Prepare its release JSON
array with one entry per Compose `project/service`, containing `service`,
`image` as the registry digest reference, `publishedImage` from the existing
`observePublishedImage.mjs` owner, and `scanFile` as a filename in the private
evidence directory. Scan the resolved Linux platform reference using Trivy
with `--image-src remote`, `UNKNOWN,LOW,MEDIUM,HIGH,CRITICAL` and no
vulnerability exclusions. The registry scan must report the configuration
digest that the published platform manifest references. Docker Desktop's
containerd-backed scans can report a platform manifest in `Metadata.ImageID`;
retain those as local diagnostic scans rather than weakening the registry
configuration-identity gate or rewriting scanner metadata.

The production runbook consumes `release-services.staging2.json` and
`release-services.production.json` in the selected candidate evidence directory.
On staging2, qualify the production service set through its owning Compose
project (`staging2`), using the observer's `--project` option. An explicitly
requested regular-staging preview can use `release-services.staging.json` and
project `mofacts-staging`; it is not a required production gate.
Keep staging-only diagnostic services in their own security inventory;
their presence does not put their images into the production release.
Production observation is always unfiltered and must account for every
container, including completed initialization jobs.

Run the following with the repository-pinned Node runtime for complete-release
acceptance against the accepted staging inventory and after production
deployment against a fresh production inventory. Keep the successful output
with the application receipt. The command rejects extra or missing services,
identity mismatches, incomplete scan coverage and findings at any severity.

An authorized remediation can replace one affected service after its own
staging, security and compatibility checks pass. Record that component's
actual result and retain every outstanding finding. Complete-release
acceptance remains pending while another production component is unresolved.

For a Redis image replacement, preserve the previous canonical Compose files,
private environment/settings, application receipt and Redis image identity as
one host-private rollback unit. Pull the pinned image after checking free
space. Save Redis, stop only its container, and archive its complete `/data`
directory before replacement. Install the committed canonical Compose file,
then use the target's existing Compose project and overlays with
`up -d --no-deps --no-build --pull never --wait redis`. Confirm that the app and
MongoDB container identities did not change, that Redis rejects anonymous
access and accepts the configured password, and that its health and image
match the candidate. Recheck application health and readiness. Retain the
old image and data archive for explicit recovery; never discard or rewrite
the Redis volume to make an upgrade start. Perform these steps on staging2,
then production. Update regular staging only when explicitly requested.

For a MongoDB replacement, first verify disk capacity and the exact existing
Compose-owned data volume. Pull the qualified image before interrupting the
application. Retain the base Compose file, overlays, private environment and
mounted settings/keyfile, application receipt, and both database image
identities in a root-private recovery directory. Stop the application, then
MongoDB, and archive the entire existing data volume while the database is
stopped. Verify the archive and its checksum before installing the committed
Compose definition. Keep the volume and its ownership unchanged.

Start MongoDB and its initialization service from the same qualified digest.
Verify health, version, replica-set identity, the unchanged feature-compatibility
version, existing app-role authentication and anonymous denial before restarting
the unchanged application container. Verify application health and authenticated
readiness afterward. Keep database contents on their original host. If database
acceptance fails before application writes resume, stop the candidate and
preserve its volume contents separately before restoring the complete cold
backup and prior configuration/image. After application writes resume, recovery
must also preserve those newer writes; never silently restore an older snapshot.
Retain the recovery unit and qualify these steps on staging2 before production.
Record service evidence separately from the unchanged app receipt.

```powershell
node deploy/security-audit/verify-service-images.mjs release-services.json observed-services.json evidence-directory
```

The release is complete only when the intended recent application source is
running, each production service matches its qualified immutable image,
host checks pass, data and learner behavior pass, and every security finding
has a supported final disposition. Record the actual results in the
[existing execution ledger](../../docs-developer/security-audit-durable-redesign-status.md).
Keep failed attempts and open findings visible. Keep the application receipt,
full audit, service scans and host observations bound to their actual scope.
