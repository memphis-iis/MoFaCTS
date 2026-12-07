# Security Audit Durable Redesign Status

> **Historical ledger through the December 4 corrective release.** It remains
> the evidence owner for those dated runs, but it is not the current production
> status or a reusable authorization source. Current accepted production status
> is maintained in [release-automation-status.md](release-automation-status.md).

## December 4 corrective release

### December 5 export verification follow-up

The operator explicitly authorized downloading the designated functional test
student's own history for this and future export-verification checks. That
standing permission is recorded in the root guide and does not extend to other
learners or broader database access. The additional post-service-replacement
export check passed on December 5. The normal production learner UI downloaded
the authorized account's own-history TSV at `2026-12-05T13:17:12.1319262Z`.
The 4,484-byte file has 65 columns matching the exact `74af72b2` export schema
and three consistently sized records: one instruction event and two scored
trials, one correct and one incorrect. The submitted answer, event timestamps,
single nonempty student identity and 50-percent dashboard accuracy were
verified. Repeated condition headers are intentional in the released formatter;
validation preserved their column positions. The raw download remains private.

The earlier Windows process-launch failure (`CreateProcessWithLogonW`, error
1920) was resolved after an official desktop application update and remote
restart. Installed version `26.1201.5006.0`, browser control, the normal learner
sign-in/download flow and sandboxed shell execution were verified. No operator
action at the host, security-setting change or production application change
was needed. The existing Microsoft session restored the designated test student
after the available Chrome session was found signed in as an administrator.

Sanitized `production-export-acceptance.json` is retained in the existing private
`services-6d6e12ca` evidence directory and separately at
`/etc/mofacts/service-releases/mongodb-6d6e12ca/export-acceptance.json`.
Protected-host readback matched the local receipt exactly; HTTPS health returned
200. Receipt SHA-256:
`5743787dc341972d40600036e15fc35325accb22932800f191f8b17403422a01`.
The December 4 acceptance and earlier blocked-attempt evidence remain unchanged.
The explicitly requested export follow-up is complete; no production acceptance
check remains pending for this release. No new Meteor run, application rebuild,
service replacement or regular-staging operation was required.

### December 4 accepted release evidence

The operator clarified the server roles during this release: staging2 owns
agent testing and qualification; regular staging is the user's preview server
and is updated only on explicit request. Production promotion goes directly
from staging2 to production. The root/config guides and production procedure
now reflect that rule. Earlier entries describing both staging servers are
historical. The MongoDB replacement was qualified on staging2 and promoted
directly to production; regular staging's running containers were not changed.
The candidate was downloaded there before this clarification, but is not running.

For this December 4 checkpoint, the production application was source `74af72b2`, with the same
qualified immutable application image on staging2 and regular staging. Its
production readiness, saved SPARC math, learner response, save/resume, media,
history export and protected receipt checks passed on December 4. The
application release is complete. Production now also runs the qualified
MongoDB 8.0.38 and Redis 7.4.12 replacements. The complete four-container
inventory matches the qualified image graphs, all service scans report zero
findings at every severity, all 11 production host controls pass, and the
protected application receipt remains MATCH. The finding register has no open
production finding. Fresh production administrator readiness passed all 11
checks at `2026-12-04T23:32:14.548Z`, including authenticated MongoDB 8.0.38,
active Change Streams with zero rejected starts, Redis, storage and backups.
Sanitized evidence is retained as `production-readiness-after-mongo.json` in
the private release directory. Fresh ordinary-student browser acceptance after
these service changes passed on December 4 (America/Chicago): lesson discovery,
map media, submitted response, save/return, full reload retaining two trials
and 50 percent accuracy, and resumed practice. The first item timed out during
browser inspection; the next submitted answer was accepted and both trials
persisted. The final production inventory again matched all four qualified
images with zero recorded scan findings, and HTTPS health passed.

Production release acceptance is complete. The separate
`production-final-acceptance.json` preserves the earlier technical record and
records the fresh student checks. Saved SPARC math and history export retain
their earlier December 4 acceptance for the unchanged application image; they
were not repeated in this student session. An additional full-history download
was blocked by automatic approval review as a sensitive-data export beyond
the save/reload/resume check. No export was completed or represented as passing.
The test student's personal data page was accessible. No new Meteor run,
application rebuild, service replacement or regular-staging operation was used
for this closeout.

MongoDB's frozen image source is `73e96560`, its Compose source is `4ac8669e`,
and the final tested deployment/tooling source is `6d6e12ca`. All four operator
Security jobs passed on that final revision; the complete aggregate passed
494 tests with four platform-specific skips. The runner correction removed
duplicate suite invocation without removing coverage or increasing timeouts.
Required lint passed with zero errors and 19 existing warnings; three focused
runner tests passed. No additional Meteor invocation was made.

The post-Mongo staging2 report is `staging2-74af72b2-20261204212200156`, with all
70 controls PASS, signed HTTP 201 ingestion and matching independent receiver
readback. Report digest:
`682a4f9364a81d12272b29cb6926853abca2f0b3c40c25578b3f10a243240c9a`.
The first assembly rejected noncanonical JSON ordering in a carried host file;
that failed attempt is retained. A new assembly used the canonical evidence
writer with unchanged measured values and timestamps. Staging2 authenticated
readiness passed all 11 checks; ordinary learner login/reload, role checks and
the runtime registry passed after the database replacement.

Production cold recovery is retained at
`/etc/mofacts/mongodb-rollback-20261204T212359Z-4ac8669e`; staging2 recovery is
`/etc/mofacts/mongodb-rollback-20261204T211607Z-4ac8669e`. The original database
volumes, all database-role bindings, feature-compatibility version 8.0,
replica-set identity, existing application containers and Redis were preserved.
Production HTTPS health returned 200 and its running kernel remains the fixed
`6.8.0-1070-aws`. Both production MCP services remain absent. Raw scans,
successful/failed tests, audit readbacks and host observations are retained in
the private `services-6d6e12ca` evidence directory.

The following paragraphs preserve the earlier investigation and superseded
candidates; they are not the current production finding status.

The November 30 production cutover used the previous `567bde11` staging
handoff. Its original report and archive remain intact. See the
[corrected production record](../docs/deployment/security-audit.md#correction-to-the-november-30-production-record-2026-12-04)
for the evidence limitations and December 4 findings.

December 4 local diagnostic image scans covered all Trivy severities. The
application image had zero OS or Node package findings, the Mongo MCP sidecar
had zero findings, and the Redis replacement had zero findings. Redis 7.4.12
also preserved a disposable append-only value across restart. The Playwright
sidecar retained 48 medium and 17 low OS findings. The same-major MongoDB
server vendor image retained 151 findings, including a critical Go standard
library advisory in its privilege-drop helper. These scans concern local
replacement candidates, not a claim about deployed service security.

The operator subsequently authorized retirement of both production MCP
services. Their containers and loopback listeners were removed on December 4;
private recovery configuration was archived on the host. The canonical
production runbook no longer starts them. Local inspection and staging
tooling remain separate supported paths.

The current MongoDB 8.0.38 candidate rebuilds the upstream database tools and
privilege-drop helper with fixed dependencies. Authentication, least
privilege, replica-set operation, Change Streams and synthetic backup/restore
passed. Its image scan still reports 37 operating-system findings (30 medium,
seven low) without vendor fixes. It is not qualified or deployed. The Redis
7.4.12 image built from `b98b253a` has zero findings and passed authentication
and persistence. Its immutable digest is
`sha256:4c4a68661f6d715fdea91fbfe5c0f9db10fdb408689bb8097dd259bdcfae9685`.
Deployment source `44bc3481` pins it in canonical Compose. Staging2 and regular
staging and production now run that image, with their previous
image/configuration and Redis data archives retained. The app and MongoDB
containers were unchanged. Staging2 authenticated readiness passed all 11
checks, and ordinary-student HTTPS login passed on regular staging.
Production Redis replacement completed at 19:47 UTC. Its authenticated ping
passed, anonymous access was denied, and health passed. The rollback unit is
`/etc/mofacts/redis-rollback-20261204T194718Z-44bc3481` on production.

The refreshed audit found that Docker can omit an unused `ExposedPorts` map.
The host collector's direct field access then failed before helper-container
absence could be evaluated. Both collector templates now preserve absent
optional maps as null for the existing strict classifier. Two real Docker
regressions and all ten focused collector/policy tests passed. One earlier
collector fixture invocation timed out under concurrent checks; the unchanged
retry passed. Full lint passed with zero errors and 19 existing warnings.

Collector source `0489a7e9` passed all four standard operator Security checks.
The first full-source run hit the host fixture's 90-second timeout; the same
revision passed on retry after the image builds finished. Both outcomes are
retained. No additional Meteor invocation was made. The complete 13-file
public collector cohort was installed on staging2, then production, with
hash/mode verification and each previous cohort retained privately on its host.

Fresh report `staging2-74af72b2-20261204194548931` passed all 70 controls. Signed
ingestion returned HTTP 201, independent administrator readback matched its
bytes, and the production-candidate verifier accepted the exact unchanged
application image and scan. Failed earlier assemblies remain intact; a new
assembly records the original observation timestamps and collector provenance.
The production host measurement at 19:49:07 UTC passed all 11 host controls,
confirmed the application receipt still `MATCH`, and observed exactly the
application, MongoDB, its completed initializer and the new Redis image.
Both production MCP services remain absent. No pending Ubuntu security-origin
package update was reported by the retained host package observations.

The frozen MongoDB image built from `b98b253a` also passed an exact synthetic
8.0.23-to-8.0.38 upgrade: existing records and indexes, replica-set identity,
Change Streams and restoration of the pre-upgrade backup all passed. The
official UBI9 slim alternative still reported 29 medium/low findings and
lacked the required backup tools. The frozen maintained candidate still has
37 medium/low vendor-unfixed findings; it is neither published nor deployed.
The operator rejected leaving those findings unresolved. Alternative bases
and individual advisory applicability remain under investigation; there is
no risk waiver. Production continues to run 8.0.23, whose findings remain open.

A subsequent local Wolfi-base evaluation retained the official MongoDB 8.0.38
binaries and entrypoint, the corrected Go utilities and js-yaml. The initial
startup failed because the official entrypoint requires `dpkg`; the complete
candidate declares `dpkg` and `procps` alongside its other runtime dependencies.
Its 20:05 UTC scan covered 11 OS/language targets and reported zero findings.
Clean initialization, authentication/least privilege, exact 8.0.23 upgrade,
existing data/indexes, Change Streams, restart persistence, old-backup restore,
new-image backup/restore, UTF-8 and ICU collation passed on synthetic data.
The official Wolfi feed identifies the relevant glibc fixes through 2.44-r30;
the evaluated image contains 2.44-r31. jq 1.8.2 contains its upstream fix.
The affected CP949 conversion module is absent. Full raw scans and failed
attempts remain retained. This is local evaluation only, not publication or
deployment. Approval for the new Docker base is pending because MongoDB's
own supported-platform list does not name Wolfi. No remaining finding was
waived and production MongoDB has not changed.

After reviewing the base choice and remaining production work, the operator
instructed "finish". Execution therefore proceeds with the tested Wolfi base,
the documented full image replacement and host-private rollback backup, then
staging2, regular-staging and production acceptance. The application image and
its accepted Meteor evidence remain unchanged. No new Meteor run is invoked.

The new complete-service inventory verifier passed its focused regressions.
The approved MongoDB source is frozen at `73e96560`. Its canonical image was
built once and published as
`sha256:2f7ef4f9cf0be6f6baf58f65f25a0126af10cde1f9e03bcac06677c3d3081440`.
The frozen image's local all-severity scan reports zero findings across 11
targets. Its exact-production-version upgrade passed with existing records,
indexes, authentication, replica-set operation and Change Streams. Canonical
Compose pins both MongoDB and its initializer to that digest. Registry scan,
deployment-source Security checks and live qualification remain separate gates;
this publication does not establish deployment or close production findings.

Deployment source `4ac8669e` passed secrets and both dependency jobs, but both
copies of the host fixture timed out at 90 seconds. The operator runner was
invoking the original suite and the V2 aggregate that already imports it.
The canonical operator and optional hosted commands now invoke the complete
V2 aggregate once. No test, assertion or timeout was removed or relaxed.
The failed run remains retained; a new source freeze and all four checks are
required before deployment. The application and frozen MongoDB image do not
change. The disposable MongoDB test project and its synthetic volume were
removed after its complete evidence was retained.

On the existing Linux toolchain, both source-security suites passed 698 tests
with four Windows-only skips; all seven Windows supplementary tests passed.
An earlier plain Node container lacked jq and failed five tests; that failed
attempt is retained separately. These checks are source evidence, not an
additional Meteor invocation or production qualification.

## Historical staging qualification

The routine staging candidate at this point was `b444741cfbb6c089ce6263e3275faa5b7b3752fc`.
Its clean-commit Meteor and four operator Security checks passed, and the same
image was deployed through staging2 to regular staging on 2026-11-30 UTC. The
targeted student Next KC browser regression and history reconciliation passed.
See the [current staging operating record](../deploy/security-audit/staging2-v2-operations.md#current-routine-staging-release-2026-11-30-utc)
for image identities, rollback coordinates, the separate math-display finding
and the two remaining full-suite coverage limitations. This routine staging
release does not supersede production's full-audit qualification or authorize
production promotion.

On November 28 production source was
`248858525c0cd78d67a9c257c1584bc868c2cf90`. Its single qualified image was
built once, accepted on staging2 and regular staging, and promoted unchanged to
production. Registry root:
`sha256:4e158fce2124c0cc0696577527be8ef263fde16b16c01e2791545fa44e9dff95`;
Linux/amd64 manifest:
`sha256:bcd91bc9939136aaa8f23e737c2e641b50df188f28fc08228a3dfe9a0aa24993`;
configuration:
`sha256:3b7f985bdc409a3882818aa724b6574caffaca59c478781d947faea5a7f44798`.
Staging2 and production retain separate rollback directories, release records,
host observations and signed reports.

The subsequent Meteor 3.6.1 dependency-maintenance candidate was exact source
`567bde11f65784d5acbca7c40370145a23ca1796`. It has passed source, Meteor,
immutable-image, staging2 and regular-staging qualification. Its registry root is
`sha256:180b97152e27acc4084c821ddd13389cf93912d2f97d0ad719aeabd867d43528`;
Linux/amd64 manifest
`sha256:6017667299f53299083ec0fac251c7a3fb7e683634042f7624bda61d451decd3`;
configuration
`sha256:7883176aa5d6b8f365d350169cddf85218f822191ede9217d605e1bd3be734a9`.
Production subsequently received this image on November 30. See the December 4 correction above. Earlier deployment identities below are
historical evidence, not current work.

**Checklist interpretation:** the current completion sections at the top of
this file supersede unchecked tasks inside older dated checkpoints. Those rows
are preserved to show what was unknown at that time; they are not a queue to
repeat. Phase 0 and all Phase 1-4 deliverables and exit gates remain complete
under the accepted production release. Routine recurring audits and later
release qualification are operations, not unfinished redesign phases.

## Meteor 3.6.1 dependency-maintenance release (staging qualified 2026-11-28)

- [x] Freeze and publish exact source
  `567bde11f65784d5acbca7c40370145a23ca1796`. It aligns Meteor 3.6.1,
  Node 26.13.1, npm 11.20.0, Undici 8.12.4, the release-owned Rspack 2 toolchain
  and the official DDP packages. The complete and production npm audits both
  contain zero advisories. Install-script review, typecheck, lint, 691 source
  security cases, 153 Phase 0 cases, capture contracts and the four operator
  Security checks passed.
- [x] Run one fresh supported Meteor integration on the isolated 6 GiB/two-CPU
  Linux worker. It completed from `2026-11-28T12:39:56Z` to `12:42:05Z` with
  1,167 server and 1,258 Chromium passes, zero failures and zero hook failures;
  15 server and seven browser cases retained their expected pending state. The
  extracted 255-execution bundle SHA-256 is
  `aa66e53d2d185575b3088fdc57215a09f1854cfca733831c70b8cd6d6d2f0871`.
- [x] Build the canonical image once without cache and publish its immutable
  graph. Registry root, Linux manifest and configuration are the three current
  maintenance coordinates above; the embedded revision is exact. No separate
  regular-staging image was rebuilt.
- [x] Accept the image on staging2. The first deployment attempt discovered that
  a host-side release helper incorrectly assumed `node` was installed and rolled
  back cleanly. The corrected supported invocation then replaced only the app.
  MongoDB and Redis retained their container identities. HTTPS/CSP, Google
  administrator sign-in, lesson submission, reload/resume, logout and the host
  receipt passed. Report
  `staging2-reproducible-closeout-567bde11-meteor361-20261128` contains 70 PASS
  and zero FAIL/ERROR/NA. Report digest:
  `51a75f3695184c41ae9a3032852eb38287854ba9e975f6442f1e14ead35eba2e`;
  exact writer/receiver bytes:
  `166eac9f70b12be06c261eb025e679f43f32c567febec67aa2a352877ccf980e`;
  encrypted archive:
  `7fffb003432697ad1d03361676cbce0d9c799d4585e615bd54d479055de65fb1`.
  Independent authenticated readback and in-memory offline-key decryption
  matched before the two temporary plaintext copies were removed.
- [x] Promote the identical registry graph to regular staging under tag
  `staging-20261128134200Z-567bde11`. Only the app container changed; MongoDB and
  Redis remained byte-for-byte the same running containers. Health, HTTPS/CSP,
  absent `x_mtok`, retired upload endpoint 410, Google sign-in, administrator
  role, a real lesson response, reload/resume, explicit save/return, logout and
  fatal startup-log scan passed. The previous environment and image remain in
  `/var/www/mofacts-staging/rollback-567bde11-meteor361-20261128`.
- [ ] Promote this exact digest to production and repeat production acceptance.
  This is the only open item in this maintenance release. It is an operational
  release boundary requiring explicit production authorization; it does not
  reopen any completed Phase 1-4 redesign item.

## Phase 1-4 coordinated closure (completed 2026-11-28)

- [x] Qualify the exact combined release. Meteor slot 118 passed with 1,167
  server and 1,258 Chromium cases, zero failures and zero hook failures. The
  proof-bearing source, image registry graph and embedded verification bundle
  were checked before staging.
- [x] Accept the same immutable image on regular staging and staging2 before
  production promotion. Staging2 receipt comparison, host acquisition and
  browser acceptance passed. Its signed report
  `staging2-reproducible-closeout-24885852-proof-20261128` contains 70 PASS and
  zero FAIL/ERROR/NA. Report digest:
  `3964b09c7e28547c3bb852119629728d1518e04648b98cec7efb6c8db78236c3`;
  writer/readback bytes SHA-256:
  `35ea370b9d6a7415e4c995e133b6006be586af0d545ddc78e339956eaeb1edb3`;
  encrypted archive SHA-256:
  `3adb10b13ae2403e3de4291689ea8a3e6966dc4624d73090db1db0e353407be4`.
- [x] Complete P1-04 and P1-D9 through the authorized production cutover.
  Production started the promoted image at `2026-11-28T01:29:26.019971169Z`.
  The authoritative record digest is
  `9c7817aab3b9c74ba9eb89ae8e38259547242528f980f2bd4972f1bf43310a77`;
  its V2 host receipt matched the running source/configuration/platform. The
  root-private rollback set is `/etc/mofacts/rollback-24885852-proof-20261128`.
  The first combined remote start command timed out while the app was being
  recreated; the immediate bounded Compose continuation completed, and the
  final app, dependencies and receipt were healthy. No failure was hidden or
  accepted as success.
- [x] Pass production application acceptance. Deployment Readiness passed at
  `2026-11-28T01:32:12.182Z`; administrator Google sign-in, a representative
  practice save, reload/resume, history export and dynamic media passed. Public
  and loopback health and the enforced CSP passed. MongoDB, Redis and MCP
  sibling services were not replaced.
- [x] Pass production host and public-network acceptance. The installed host
  acquisition at `2026-11-28T01:39:38.000Z` reported the exact matching receipt,
  root-only protected inputs, expected firewall/listener/Docker/Apache state,
  authenticated private MongoDB/Redis service and rejected unauthenticated
  access. A complete 1-65535 TCP scan found only ports 80 and 443 open. Targeted
  UDP probes returned `open|filtered`; the V3 network contract therefore used
  the combined cloud/host firewall, listener and Docker-publication evidence
  rather than misreporting UDP silence as conclusive.
- [x] Accept and independently read back the production Full report.
  `production-reproducible-closeout-24885852-proof-20261128` contains 70 PASS,
  zero FAIL/ERROR/NA and no findings or execution errors. Catalog V3 digest:
  `38812fb9bd06a62634db20d69295cd46f82d417e3edc525ded0758bfa77fca12`;
  report digest:
  `830c52a7224c5922244e6b585f1fb510b0ebe5f4f800981a9c14487a0e5cc76c`;
  writer/receiver/download bytes SHA-256:
  `e101cc9e14980f809be00d783fc575449871e65ae212a2da7b5c1ab74b2fea09`;
  encrypted archive SHA-256:
  `c0297b7c7799f811e6462147c26443b883e677525712d5eaa7ef28d1488b2de9`.
  Administrator list/get/download, saved archive bytes and in-memory decryption
  all matched. Temporary plaintext report/export files were removed only after
  those comparisons passed. The retained encryption public-key fingerprint is
  `97333d673b88ae8ef32adea7a7bc45514d9adb387bc2ce7c984d61a9a528c17c`.
- [x] Close the redesign without erasing history. The older unchecked boxes
  below remain dated observations of work that was pending then. They do not
  reopen Phase 1, 2, 3 or 4 and must not be executed again as a backlog.



## Integrated authentication and catalog v2 staging2 acceptance (2026-11-18)

- [x] Freeze the exact catalog v2 from the accepted 22-control qualification.
  Its digest remains 00825a1d183e3b1b3d1014273e49c3f1de17c3bd0a8207299e5778d4c44e5ac4.
  Catalog v1 bytes are preserved. The registry can read v2 for qualification
  while new ingestion remains on v1 until the coordinated cutover.
- [x] Wire real reset expiry, login/reset comparisons and logout under one
  mail-worker lease. Comparisons follow natural expiry so the two earlier
  reset requests leave the hourly IP budget. The scanner coordinator rejects
  wrong namespaces, unverified phase cleanup and a changed receiver identity.
  Full typecheck/lint, Bash-independent diff checks and 23 focused tests passed.
  The integrated behavior test uses injected phases. No live integrated result
  or receiver activation follows from it.
- [x] Run all four protected live phases in a single invocation from
  `12424179fb91c6630d9024b4ab35e48f5f1592ab` on staging2 app `1c72734b`.
  The coordinator verified the deployment identity and owned cleanup between
  phases. An unused reset link was rejected at 3602424 ms. The five login and
  two reset comparison pairs, session revocation, 29 selected authorization
  cases, and 12 progress-backed passwordless controls passed. The connection,
  identifier and IP limits were attributed independently (11th, ninth and
  21st attempts). The cooldowns elapsed without counter edits.
  Final authentication artifact: 22 PASS, zero FAIL, zero ERROR. Protected
  evidence: `integrated-authentication-20261118-f8797b4f0249`. Artifact SHA-256:
  `773df7465461455d46fdb922a823a5626520324f7115e07c1d4a373d262b5a91`.
- [x] Reobserve both reset accounts and their reset records as absent through
  the existing narrow fixture launcher. The first request used noncanonical
  JSON and was rejected. It passed through the shared canonical encoder.
  This follow-up verifies the narrower subprocess and independent cleanup
  without repeating mail delivery or the one-hour expiry test.
- [x] Recover the run interrupted for the workstation restart. Both owned
  accounts and reset records were independently absent, operator session
  cleanup passed, and the stopped worker was absent. Release the exact lease
  and return the mail connection to idle. The interrupted attempt
  (connected-integrated-20261118-e60e3a5839e1) is incomplete.
- [x] Verify the approved audit-only staging2 release from the running
  `1c72734b` baseline. Branch `codex/staging2-audit-catalog`, commit
  `93b7d444ba2216cf68c9b930a2e51052f7d022bb`, changes nine catalog, validator
  and test files. Typecheck, lint, all 172 Linux source checks and Meteor
  slot 10 passed. Catalog v1 bytes are unchanged. The candidate enables new
  v2 ingestion and retains v1 readback.
- [x] Build through Compose, verify the embedded source identity, and publish
  the exact staging2 candidate. The registry root digest is
  `sha256:917beee2e46fadf8ef7d0cc71e1503872669f5fa90158811a2b4db07c83d4156`.
  The linux/amd64 manifest digest is
  `sha256:c33c875fafe333980da1e48dbd14841d1c2f9d5ccb84250d820f0dbe0d741718`.
  The staged controller checksum, existing deployment, HTTPS configuration
  and rollback authority passed the read-only preflight. Protected evidence:
  `staging2-catalog-cutover-93b7d444`.
- [x] Activate the paired catalog v2 producer and receiver on staging2.
  The approved release preserves the running application baseline apart from
  the catalog/validator change. Normal learner sign-in, reload, role and
  logout passed. The running-image observation and protected host receipt
  matched the workstation release record. Receipt record SHA-256:
  `526ffe3a5e0786bafd0fbbaa60d747407a0e8e80c86bd7880b4b6a4b00cb394f`.
- [x] Verify signed acceptance and retained report readback. The exact
  release producer assembled the catalog v2 probe byte-for-byte. The
  receiver returned 201 for the new v2 report and 400 for the signed new v1
  submission. Admin list, get and download verified the stored v2 report
  and a historical v1 report. The receiver probes are marked synthetic,
  with no measured security results. The separate integrated authentication
  artifact contains the 22 measured controls.
- [x] Verify public HTTPS readiness, exact running image and receipt, absence
  of authentication leases, unchanged HTTPS configuration and other
  staging2 containers, and retention of the previous app image/configuration
  and receipt. Both rollout and independent verification passed. The initial
  prefetch check compared the Docker native ID with the config digest.
  Registry identity and independent config identity were then verified at
  their respective boundaries. All ten authorized Meteor invocations are consumed.

Phase 2 staging2 deliverables and acceptance are complete. The complete
four-section staging2 report is now recorded in the V3 closeout below.
Unattended scheduling is optional operational work, not an acceptance gap. The
later coordinated production window completed P1-04 and P1-D9; its independent
production evidence is recorded in the current closure section above.

## Reproducible closure contract for the final 15 staging2 controls (approved 2026-11-27)

- [x] Identify and remove the circular acceptance rule. The prior rule required a
  second operator to create fifteen fresh black-box observations, while the
  prepared handoff and independent reviewer could only inspect supplied evidence.
  Repeating that review could never change its result.
- [x] Approve one replacement path that closes the original control IDs. This is
  a normative amendment to catalog acceptance, not a second defensive profile.
  The former live-observation-only requirements are superseded when the complete
  replacement evidence passes.
- [x] Implement the append-only V3 catalog and strict closeout path. Catalog V3
  changes exactly the fifteen approved evidence contracts; V1/V2 remain readable.
  The assembler now accepts an explicitly selected registered catalog, requires
  all five complete reviewed producer artifacts, replaces exactly fifteen rows,
  rejects a non-passing unchanged row and emits exactly seventy unique controls.
  On 2026-11-27 full typecheck and lint passed, and seventeen focused catalog,
  assembly and closeout tests passed. The complete Windows source suite reached
  the V3 cases but its Linux-only firewall fixtures could not run because that
  session had no default WSL distribution; the required Linux execution remains
  part of the exact-source gate and is not recorded as a product failure or pass.
- [x] Bind eleven authentication controls to exact-revision deterministic Meteor
  cases and an ordinary staging2 sign-in/reset/passwordless smoke observation.
  The exact `41e02b2e` suite and its composed verification bundle account for
  all 255 required cases. The V3 closeout uses the already accepted owned
  authentication execution plus the current-release smoke binding rather than
  recreating the superseded black-box-only requirement.
- [x] Bind the three public-network controls to the effective Lightsail and host
  firewalls, Docker publications, host listeners and successful HTTP/HTTPS
  observations. The current host acquisition reported zero unexpected firewall
  rules, zero standard/sensitive listeners and zero Docker publications, while
  public HTTP/HTTPS readiness succeeded.
- [x] Bind MongoDB unauthenticated-access to an equivalent disposable service
  test plus deployed private binding, authentication configuration, Docker
  publication state and authenticated health evidence. The disposable enforcement
  case and deployed acquisition both passed: anonymous access was rejected,
  authenticated connectivity succeeded and no public MongoDB publication existed.
- [x] Produce and accept one signed 70-control report with zero execution errors,
  independently read it back, verify its archive and mark the fifteen replacement
  contracts complete. Report
  `staging2-reproducible-closeout-41e02b2e-20261127` contains 70 PASS, zero
  FAIL/ERROR/NA and no execution errors. Report digest:
  `6a828baa6226304209035569b6db32f0332d17298de4bf38b518861cbca94227`;
  exact report bytes SHA-256:
  `9935a18a5c66ad1f8ce43a6dc6b7fdb63b4a469ba69b9fef756d094d073cf1ef`.
  The V3 receiver accepted it with HTTP 201, administrator readback matched the
  exact bytes and catalog, and the workstation archive decrypted in memory to
  those same bytes. The encrypted retained archive SHA-256 is
  `30a92de92e489cfb19eba5663bef9d5331b122f17b65f1179f5bcc041eb22097`.
  Temporary plaintext source/readback files were then removed and verified
  absent. No parallel open list remains for the superseded fifteen requirements.

## Phase 4 closure and organization (completed on staging2 2026-11-27)

- [x] Preserve V1/V2 catalog bytes and retained-report decoding while selecting
  V3 explicitly in the staging2 receiver. The scheduled producer remains on its
  separately owned released catalog; receiver activation does not reinterpret it.
- [x] Remove the superseded surface manifest/inference checker and use the single
  registration-ownership check plus the sealed runtime registry and verification
  bundle as the maintained source of truth.
- [x] Keep the maintained audit implementation under
  `mofacts/scripts/security-audit`, shared contracts under
  `mofacts/common/securityAudit`, server receipt/storage under
  `mofacts/server/securityAudit`, and operating procedures under
  `deploy/security-audit` and `docs/deployment` without re-export facades.
- [x] Update the maintainer README and staging2 operating record with the current
  catalog ownership, commands, extension checklist, exact release and accepted
  report/archive boundary.
- [x] Retain the earlier rejected V3 submission as failed-attempt evidence only.
  It was rejected before storage because the then-running receiver selected V2;
  it is not relabeled as an accepted report. The corrected receiver is commit
  `41e02b2e` and the accepted report is the distinct ID and digest above.
- [x] Record remaining scope honestly. Phase 3 and Phase 4 first completed for
  the exact staging2 release. P1-D9 then completed in the separately authorized
  2026-11-28 production window with independent production evidence recorded in
  the current closure section; no staging2 result was relabeled as production.

## Phase 3 reconciliation (completed 2026-11-27)

Use the evidence entries below for the completed bindings. The two formerly open
groups from the Phase 3 deliverables and exit gates are checked off in place.

### Current Phase 3 checklist count

The reconciled checklist has 54 completed top-level items and zero open Phase 3
groups. Registration migration, exact-source proof, protected release binding,
complete matched staging2 qualification and signed report/readback/archive
acceptance are complete. Historical dated checkpoints remain below so their
earlier limitations are not silently rewritten. Do not resume an older open row;
use this current checkpoint and the production-only P1-D9 gate.

The main-line remediation checkpoint at `8e3a0a48` separately verified all four
recorded remediation findings, both runtime lock audits and an image scan with
zero high/critical findings. Those results remain bound to that revision. The
combined post-merge release candidate requires its own exact-source and staging
qualification before promotion; that release work does not reopen the completed
staging2 audit checklist.

Run `npm run security:surfaces` from `mofacts/` for source registration ownership. Runtime inventories and their classified policies come from the sealed application registry. The historical manual manifest is retained in Git at `2982f477` for interpreting the comparisons below.

| Source inventory at 7b001cfe | Count |
| --- | ---: |
| Method names in the old manifest | 244 |
| Matched application integration-test declarations | 63 |
| Matched package-owned upload methods | 4 |
| Names to reconcile | 177 |
| Named and default publications with matching integration-test declarations | 21 of 21 |

In the existing synthetic experiment/condition fixture, each subscription performs one user lookup, one exact lesson lookup and three lesson collection queries for independent file visibility. A second subscription inside five seconds previously reused the first result; it now repeats those five collection calls and the two role checks. This measures calls for that fixture, not production latency or database load.

Source review of the course module accounts for seven of the 177. Its factory returns 27 properties. In serverComposition.ts, seven are removed before the other 20 are passed to Meteor. The seven are resolveAssignedRootTdfIdsForUser, invalidateCourseSnapshotForUser, invalidateCourseSnapshotsForCourse, invalidateCourseSnapshotsForAssignment, getTdfIdsByOwnerId, getSourceSentences and checkForTDFData. This leaves at most 170 further candidate names, including the 20 course methods. A name without a matching declaration can already have behavior tests. Keep the five exit groups open until their own acceptance criteria pass.

After retiring the two owner lookups and binding stimulus-file access, the source contract lists 218 methods. Of these, 78 match application test declarations and four match package declarations, leaving 136 names to reconcile (down from 177 at slot 60). All 21 publications match declarations.

After slots 78 and 79, the inventory lists 205 methods: 78 matched application declarations, four package declarations and 123 names still to reconcile. Ten formerly callable methods were retired and three entries represented internal names. All 21 publications still match.

After slot 80, the contract lists 200 methods and 21 publications. The five verified retirements reduce the remaining method names to reconcile from 123 to 118. This count tracks declarations, not findings. After slot 82 the same 200 methods include 81 with application declarations and four package declarations, leaving 115 to reconcile. Slot 83 verified two additional application methods. Of 200 names, 83 now have application declarations and four have package declarations, leaving 113 to reconcile. After slot 84 the coverage report counts 84 application methods and four package methods among 200, leaving 112. All 21 publication names have declarations. The five exit groups remain open. Slot 85 checked off 19 more, reducing the verified reconciliation backlog from 112 to 93 (103 application and four package declarations verified among 200). [x] Slot 87 verified the eight personal settings and catalog methods on the corrected source. Of 200 method names, 111 application methods and four package methods are verified, leaving 85 to reconcile.

- [x] Slot 89 verified eight scoped progress reads, roster reimport with an enrolled account and one current news contact per account. The coverage command reports 121 application methods and four package methods among 200. That leaves 75 method names to reconcile. All 21 publication names have declarations. All five Phase 3 exit groups remain open.
- [x] Operator selected removal of the unused manual error-report form. Preserve automatic timing diagnostics and the private study exclusion. Slot 90 verified the cleanup and the retained diagnostic flow.
- [x] Slot 90 verified three account-diagnostic methods and fourteen administrator methods. Of 200 registered names, 138 application and four package methods now have verified declarations; 58 remain (54 fewer than the prior 112). Five exit groups remain open. No new manual reporting entry point.
- [x] Instructor reporting attribution decision: all qualifying practice on a lesson counts for each enrolled learner, including independent and other-course practice. Require that the selected course assigns that lesson. Slot 91 verified the ordinary and progressive assignment cases, including three practice origins, an unenrolled learner and an unassigned lesson.
- [x] Slot 91 verified 22 methods: one course report, seven personal-account methods, four public account methods, six SPARC lesson methods and four runtime lesson reads. Coverage is now 160 application and four package declarations out of 200 method names, leaving 36 (76 fewer than the original 112). All 21 publications still have declarations; five Phase 3 exit groups remain open.
- [x] Slot 92 verified the thirteen learner history, dashboard and analytics methods. The account dashboard and history stay account-scoped. Study progress stays limited to the study and its condition lessons. Coverage reached 173 application and four package declarations out of 200; 23 remained.
- [x] Slot 93 verified public sign-in configuration and active help, single and bulk media removal and owner-only lesson visibility. Coverage reached 178 application and four package declarations out of 200, leaving 18.
- [x] Operator approved retiring the unused stimulus display cache and its admin control. Source changes remove startup polling, both public reads, the admin rebuild and all refreshes during ingestion and editing. Slot 94 verified absence of all three installed Meteor methods. Coverage is now 177 application plus four package declarations across 197 method names. All 21 publications still have declarations.
- [x] Slot 95 verified confirmed package deletion, persisted archive processing, and ownership checks for upload confirmation and cancellation. Automatic collaborator-media removal requires a matching lesson target and stimulus-set identity. Shared media, matching names in unrelated uploads, and incomplete upload metadata were covered.
- [x] Slot 97 verified private-copy isolation, separate on-demand ZIP export, and deletion before or after export. The copied condition family and its referenced media survived original-package deletion. The same run verified three lesson editor/generated-package methods and five OpenRouter methods.
- [x] Operator approved requiring teachers to have lesson access when using lesson audio keys. Source implementation also checks current lesson access for a teacher with prior practice, while retaining administrator testing and participant access.
- [x] Slot 98 verified both installed Google audio methods. A teacher with prior practice and no remaining lesson grant was denied before any provider request. Sharing the lesson allowed both operations. Administrator testing and a new experiment participant's audio also passed with stubbed provider responses.
- [x] Close method-name reconciliation. The source inventory matches all 197 method names to verification declarations, including 193 application methods and four package methods. All 21 publication names match. The five broader Phase 3 exit groups remain open, including the complete startup inventory and exact staging2 qualification.


- [x] Reconcile the staging2 condition-root index checkbox with its accepted deployment record. Production preflight stays at cutover.
- [x] Reconcile the sharing transaction, both accessor reads and recipient resolution with the named passing Meteor cases in slots 38-40.
- [x] Apply the approved new-recipient rule at the transactional user update. Existing grants can still be retained or revoked.
- [x] Verify missing-account rollback, stale-entry retention/revocation and the final two lesson-access method bindings in a combined Meteor run.
- [x] Apply the approved server-authoritative study wait to Prolific and other study sessions. Resolve the saved unit and assigned lesson, use authored condition timing and the server clock, and preserve existing timers and ordinary practice.
- [x] Verify both enrollment paths in native Meteor, including passwordless reconnect, a condition-specific wait, same-unit resume and denial outside that scope.
- [x] Delete both remote mail methods, their injected dependencies and contract entries. Internal delivery and scheduled summaries retain their server-owned functions.
- [x] Confirm both retired names are absent from the installed Meteor registry.
- [x] Delete remote serverLog and debugLog, both browser sign-in calls, the obsolete log-length constant and the obsolete privacy harness invocation. Server-side SAML logging remains active.
- [x] Confirm both logging names are absent from the installed Meteor registry.
- [x] Restrict both preference methods to the signed-in user and practiceTableStatisticsExpanded. Only boolean writes are accepted; the setter no longer logs the value.
- [x] Verify both installed methods, true/false round trips, user isolation and invalid input/stored values.
- [x] Implement validation of all nine supported personal audio fields and one atomic update for each supplied patch. The audio screen submits only the edited control fields.
- [x] Verify first-save initialization, concurrent partial saves and invalid mixed patches in native Meteor.
- [x] Remove preferences from the audio publication and retain both fields used for session tracking.
- [x] Verify the exact installed audio projection and dashboard preference read for the same synthetic user.
- [x] Delete ownedTdfs and pagedTdfsListing and the pagination-only field stripping helper. The admin user list still requires normalizePageRequest.
- [x] Verify both retired names are absent and the two active listing handlers retain their authenticated cursors and signed-out readiness.
- [x] Confirm no independent client uses the four remaining obsolete lesson subscriptions. Retire tdfByIds, tdfForEditMetadata, dashboardTdfsListing and contentUploadOwners, their contract entries and dashboard-only resolver code.
- [x] Verify all six retired subscriptions are absent and the instructor listing still works in native Meteor.
- [x] Trace the remaining allTdfsListing subscription. Its only tracked client is instructor reporting. It uses the selected lesson for the authored due date when the assignment has none. The existing instructor-scoped assignment query already joins that lesson.
- [x] Retire allTdfsListing and use the course-scoped assignment result for the effective due date. Assignment date takes precedence over the authored date.
- [x] Restrict currentTdf to a single normalized lesson ID while retaining course-context, repair and visibility guards.
- [x] Verify the seven publication retirements, single-lesson runtime behavior and scoped assignment dates in native Meteor.
- [x] Trace client use of all seven remaining direct named publications in server/publications.ts. Six have active callers. The Assignments publication has no tracked subscriber or client collection reader; learner courses and the assignment editor use scoped snapshot methods.
- [x] Retire the unused Assignments publication and register the six remaining named publications in server/publications.ts. Each descriptor binds the signed-in async policy, returned data and native verification case. Existing lesson, role and sharing rules remain in their handlers.
- [x] Verify the installed six registrations, signed-out readiness, asset filtering, editor and shared upload access, target scope and retired Assignments name in Meteor.
- [x] Trace stored provider-key fields through shared upload details and the owner editor. Both return the lesson settings block. The owner editor copies saved values back on an ordinary save. The server reads encrypted values and also accepts historical plaintext values. This is source evidence; no stored keys or live lessons were inspected.
- [x] Omit stored provider-key values from both editor/upload detail publications. The owner receives configured field names. Preserve keys on ordinary saves and restrict explicit replacement and clearing to the lesson owner.
- [x] Verify publication redaction and the owner/shared save contract in native Meteor.
- [x] Implement owner-only inheritance of lesson provider keys in copyTdf. Non-owner copies also drop the source archive references so a ZIP containing embedded keys does not follow the lesson.
- [x] Verify all three key fields in owner, shared and administrator copies, denial for an unrelated user, and the original document in native Meteor (slot 53).
- [x] Adopt the approved rule for new downloads and ownership transfers. Omit all three lesson provider keys on export, including for the owner. Clear the keys from all members in the ownership transaction. A request to transfer to the same owner preserves the keys.
- [x] Verify key-free exported ZIPs, refusal to reuse older archives, and actual MongoDB family transfers in native Meteor (slot 54).
- [x] Operator decision: leave existing ZIP links as they are. Historical archive remediation is out of scope. The verified key-removal rules for new exports and changes of ownership still apply.
- [x] Finish registration migration across application and package/framework owners, including HTTP stacks, publications, methods, and synchronous collection rules. Verify equivalence and explicitly account for remaining guards, data leaving each surface and presentation-only rules.
  - [x] Remove getTdfsAssignedToStudent from the course implementation and source contract, and remove its developer wiki listing. The course screens use server-owned assignment reads.
  - [x] Retire the five additional unused course commands from implementation, registration, contracts and current documentation. Fourteen public course handlers remain.
  - [x] Trace teacher discovery through class selection and invite acceptance. The earlier signed-in teacher list returned the account email fields for every teacher. The dropdown uses the display identifier; the invite path resolves the teacher by ID. The operator approved limiting learner results to instructors of public or enrolled sections and returning only ID and current display label.
  - [x] Implement the approved learner-directory rule in the server queries, exclude courses without sections from teacher discovery, preserve staff directory membership, and load invite labels after accepting section membership. Register both directory reads with their verification case. Detailed course setup guidance was updated.
  - [x] Verify in Chromium that a direct invitation enrolls before reading the private section and teacher labels and saving the selected class (slot 63, simulated method responses).
  - [x] Verify in slot 64 the corrected teacher-directory result, including role membership and exact fields, using the installed methods with MongoDB.
  - [x] Trace assignment editing: the picker uses teacher ownership or explicit lesson sharing (admins can select any lesson), while the save checks submitted lesson IDs for existence. No learner records inspected. The full-list save also resubmits existing assignments. The operator approved keeping the lesson in its existing assignment after sharing ends, while blocking new use without current access.
  - [x] Implement assignment identity checks for retained lessons and per-lesson access for new uses. Register the editor snapshot and save against the existing course-management permission.
  - [x] Verify retained and rejected new assignment uses, progressive launch, and administrator access in slot 64.
  - [x] Trace the two due-date exception commands to instructor reporting. The report lists students enrolled in a course section. Both server commands validate course management and the assignment but omit the target student’s course membership. The previous handlers also read and replaced the entire user document. The operator approved current enrollment for every edit.
  - [x] Enforce enrollment for exception adds, changes and removals. Update only the exception array and check its previous value to detect conflicting edits. Local handler tests passed for denial, grant, withdrawal, re-enrollment and preservation of unrelated fields.
  - [x] Verify the installed due-date handlers with MongoDB on enrollment, withdrawal and re-enrollment (slot 65).
  - [x] Trace class section editing. The form submits a list of names without section IDs; changing a name creates a new section and removes the old section and its enrollments. Renaming an enrolled section safely requires distinguishing rename from deliberate removal in the edit contract. No existing enrollments were inspected or modified.
  - [x] Preserve IDs and invitations when renaming an existing section, require explicit deletion, and commit the course and enrollment changes transactionally. The server rejects stale or incomplete lists. Installed server and rendered browser cases passed in slot 65.
  - [x] Require a newly designated course owner to be an existing teacher or administrator. Preserve teacher self-ownership, existing owners on metadata edits, and administrator transfer away from a former teacher.
  - [x] Exercise the source owner selector with synthetic account and role lookups: teacher self-ownership, missing and ineligible recipients, existing teachers and administrators, unchanged ownership and transfer from a former teacher.
  - [x] Trace section enrollment notification handling: the membership is inserted before sending the course assignment email. An email preparation error (for example, an account without an address) therefore rejects a join that already persisted. Repeating the join skips the notification on an existing membership. No live account or notification was used.
  - [x] Record and verify a successful saved enrollment when confirmation email preparation or delivery fails; registration, anonymous and mismatched-teacher rejection, repeat joins, and sanitized failure diagnostics covered in slot 66.
  - [x] Bind and verify the last two course commands (slot 68). Course deletion requires the owner or an administrator. Progressive assignments require an ordinary account session on launch and reopen. The resumed passwordless session still reads its study progress. All 14 active course commands now have declarations.
  - [x] Remove both unused authentication commands and verify their absence, native reset behavior and automatic MongoDB cleanup (slot 69). The link expires at one hour. Its record becomes eligible for deletion two minutes later so the existing audit can verify expiry while it is still present.
  - [x] Retire installation-wide lesson and asset deletion from the server, Content Manager, settings examples and administrator guidance. Verify individual package deletion and recovery of pending individual image removals (slot 70).
  - [x] Retire the orphan-upload command, its preview, and its exclusive helpers. Verify registered method absence and selected package deletion (slot 71).
  - [x] Retire the two installed maintenance commands and unused generated-media repair implementation. Verify all seven retired or internal names are absent from the installed registry and active package methods remain installed (slot 72).
  - [x] Remove both owner lookup commands and the unused maximum response KC helper; bind the existing owner-or-explicit-accessor download policy and await its decision. Verify active lesson listing, response mapping, and access outcomes in slot 73.
  - [x] Trace filename collisions in the manual package creator, Anki importer and lesson media editor. Each can remove an existing asset before its replacement upload succeeds. The two package flows select an existing file by owner and filename; the editor scopes the match to the stimulus set. The Canvas importer already uses a distinct archive name and the server package confirmation. Decide how to retain older assets while switching saved references. Source review only.
  - [x] Preserve existing assets in the manual package creator, Anki importer and lesson media editor. Package replacement, cancellation, rollback and export rebuilding retain previously published files. The editor sets the new URL in the form on successful upload; the lesson save persists it. Full native suite passed in slot 74. The editor field wiring was traced in source.
  - [x] Trace the separate Content Upload media-list screen. Both the drop zone and file picker call uploadMediaFiles; after overwrite confirmation it deletes a same-name file before DDP upload. This screen chooses a lesson and file, with no selected lesson field to save. Source review only.
  - [x] Operator approved the duplicate-name behavior for the media-list screen: keep the existing file and direct the author to the lesson editor to replace a specific reference. A separate new attachment can be uploaded under another name.
  - [x] Implement the approved media-list rule and verify existing, repeated and overlapping filenames, mixed results, scoping and retries in Chromium (slot 75). Drag-and-drop and the file picker use the same batch handler; both entry points were traced in source. Duplicate guidance is present in all ten interface locales.
  - [x] Trace the separate, explicit Delete Selected operation in Content Upload. The server checks ownership/admin access for the records it finds, then passes every requested ID to deletion. It increments the reported count even when the storage library returns zero for an absent file. The screen does not inspect the result. Reviewed source only.
  - [x] Trace the owner-scoped filename lookup and upload quota through the manual creator, Anki and Canvas imports, the Content Upload quota display, the DDP upload check and the package counter. The filename lookup filters by the signed-in owner. For regular accounts, the three-per-UTC-day gate checks package and standalone media uploads, but only package processing increments the counter. Teachers and administrators bypass that daily gate. Source review only.
  - [x] Reconcile eight analytics and stimulus names in committed source at ccd0a39a. The composition removes getHistoryByTDFID, getStimSetFromLearningSessionByClusterList and getUserLastFeedbackTypeFromHistory from the analytics method table before Meteor registration. They are manifest discrepancies, not three public commands to retire. getStimuliSetById is active: contentSurfaceInit.ts calls it when loading lesson stimuli. Preserve that learner path. Source evidence only; the manifest and the 136-name reconciliation count are unchanged.
  - [x] Trace the other four registered reads: getLastTDFAccessed, getUserRecentTDFs, getNumDroppedItemsByUserIDAndTDFId and getStudentPerformanceForClassAndTdfId. Exact-name searches of the committed application, components, deployment scripts, wiki and config found no shipped caller. Two are exercised by the synthetic study-session test. The same fixture independently verifies getExperimentState for the study root and condition and denies out-of-study reads. No participant data or live service was accessed.
  - [x] Operator approved retirement of those four analytics reads together. Group all seven registry exclusions in slot 78; retain the active study-session, class-report and stimulus-read workflows.
  - [x] Verify all seven analytics exclusions in the installed Meteor registry in slot 78. The active stimulus lookup, instructor class report and experiment-state commands were present. The passwordless study-session fixture passed. Source contract now lists 211 methods with 129 names to reconcile (78 matched application declarations, four package declarations). All 21 publications still match.
  - [x] Trace the next six public commands in committed source. No shipped client caller was found for initializeDashboardCache, refreshDashboardCache, removeTdfFromCache, listManualContentDrafts, toggleCustomTheme or adminCreateOrUpdateUser. The design notes refer to dashboard initialization/refresh. The current home and course screens call ensureDashboardCacheCurrent, and the administrator usage refresh calls initialization internally. Manual authoring saves and reopens a draft by ID, theme selection calls setActiveTheme, and the administrator user-import screen calls insertNewUsers. Keep these active paths. The two compound-interest source reads are separately used by the shipped administrator test runner. No service was invoked.
  - [x] Operator approved retiring all six direct commands while keeping the internal dashboard rebuild and active workflows. Combined registry and rebuild verification is recorded below.
  - [x] Verify the six direct retirements in the installed registry at c5b0ef36 (slot 79). Dashboard reads, administrator usage refresh, draft get/save, theme selection and account import remain registered. Administrator refresh tests cover authorization, missing users, per-user locking, rebuild failures and bounded concurrency. No staging deployment in this batch.
  - [x] Triage the remaining 123 reconciliation names at c5b0ef36 against tracked client and learning-component source, excluding test files. 117 have exact name mentions there; mentions are triage evidence, not proof of invocation or authorization. Review the other six across server composition, tests, scanner catalog, operator tools, wiki and config. No shipped client caller was found for the two older SPARC library lists (listSparcMoveLibrary and listSparcLibraryImages), getLearnerProgressSignals, resetLearnerTdfConfig or the direct setExperimentState method. The unified SPARC browser lists instructional components. State persistence still needs the internal write function, and the study-session regressions need equivalent coverage on active reads and writes. Architecture guidance explicitly retained the old move listing pending a consumer decision.
  - [x] Identify the sixth method as a current audit dependency. getStudentPerformanceByIdAndTDFIdFromHistory is named in the authentication verification catalog for allowed reads and cross-user denials. Its lack of a shipped client caller is insufficient grounds for removal. Retiring it requires selecting a supported performance read and requalifying the affected scanner controls.
  - [x] Operator approved removing the five unused direct commands while preserving the shared state writer and the current audit performance method. Slot 80 verified that all five are absent from the installed registry and that the supported study, learner-settings, SPARC and scanner operations remain installed. The exact commit passed all nine focused SPARC access tests. The shared working directory separately failed one observer-expectation test with concurrent SPARC changes.
  - [x] Compare package and public/private switch behavior in source. Package integration covers private condition children under either root visibility. The owner switch checks the selected lesson for a media-attribution lock and copies its public flag to owned conditions. The operator approved keeping conditions unlisted and preserving the AI creator safeguard on the selected lesson. A condition lock does not block publishing the root. Slot 81 verified owner-only root toggles with a previously listed condition carrying an attribution lock, direct condition rejection and the existing root lock. Public and private root package-upload regressions also passed. No live records were inspected or migrated.
  - [x] Trace the active manual-authoring draft read, save and delete operations. The editor uses all three. Existing save and delete checked ownership in a read before changing by ID alone and did not check how many records changed. Slot 82 verified all three installed owner bindings with real MongoDB, including creation, anonymous and other-user denials, successful owner save/read/delete, wrong draft type and missing-record results. Typecheck, lint and Linux source-security checks passed.
  - [x] Operator chose lesson packages only for the regular-account daily allowance. Standalone media retain existing authorization and file-size checks.
  - [x] Verify the package-only daily gate in native Meteor (slot 77). A package with two lesson results increments the existing counter once. At three, the next package start is denied, authorized standalone media at 10 MiB is admitted, oversized media and a mismatched stimulus set are denied, and the status method reports three used and zero remaining. All ten interface locales name lesson packages. The package count is read at upload start and incremented during processing; this run did not establish a strict cap across simultaneous package starts. Source follow-up located the accounting increment after package post-processing, before the terminal job result. An initial check can admit overlapping packages against the same remaining place. The operator selected the existing soft daily limit. Starts use the recorded count; admitted overlapping uploads can finish. Slot 83 verified two starts admitted at count two, a subsequent start denied at three, and the second admitted package counted at four with zero remaining. The two installed read bindings verified owner-only filename matching, bounded response fields, caller-specific allowance and anonymous denial.
  - [x] Trace User Admin role removal and the startup/login configuration that re-grants named admin and teacher roles. Self-deletion is blocked, but the role command permits self-demotion. Configuration-backed roles can be cleared in the UI and granted again on login or startup. Operator approved blocking self-demotion and removal of a deployment-granted role. Slot 84 verified the installed method in MongoDB: self-demotion denied, separate configured admin and teacher grants retained, a teacher grant removable after the settings entry was removed, and a successor able to remove the previous admin. The row displays the two denial reasons in all ten interface languages. Interactive staging2 acceptance remains open.
  - [x] Trace CSV user import. For an existing normal account the server requests a password replacement using the password supplied in that row. Import instructions describe the email and password columns but omit that consequence. Whether to preserve the password and report the existing account as skipped remains a product decision. No roster was imported.
  - [x] Trace account deletion separately. User Admin blocks self-deletion and checks owned assets, lessons, courses and themes. It can delete a different account that still has a deployment-granted role. Its confirmation omits the removal of learner histories and saved experiment progress. No live account was inspected or deleted. Operator approved blocking deletion of configured accounts and naming permanent history and experiment-progress deletion in the existing confirmation. Slot 85 verified all 19 installed administrative method bindings, anonymous and non-admin denial, preservation of configured accounts and their records, and deletion of eligible synthetic accounts with their history and progress. The existing confirmation names both consequences in ten locales. Interactive staging2 acceptance remains open.
  - [x] Operator selected full preflight for Delete Selected. A stale selection must leave all remaining files intact and prompt the author to review the refreshed list. Count only confirmed removals.
  - [x] Implement and verify full-selection checking, permission checks and confirmed counts for Delete Selected. Six native server regressions passed in slot 76, including stale selections, repeated IDs and interruptions after the first deletion. The client clears selection and refreshes its subscribed list. Interactive staging2 verification remains outstanding.
  - [x] Trace three additional lookup functions. The two registered owner lookups (getTdfOwnersMap and getTdfsByOwnerId) have denial tests but no tracked application, wiki or config caller. They return owner usernames or a lesson list for a specified owner. The internal getMaxResponseKC aggregate also has no tracked caller. Operator approved removal of all three.
  - [x] Review three maintenance commands together: auditPublicAssetsWithoutSharedTdf reports public files without a shared lesson, repairAiGeneratedPackageMedia can rebuild lesson media references using its package, and generateFaviconsFromLogo exposes an internal routine already used by theme save. No tracked callers of the remote names were found in the app, wiki or config. Retirement approved November 23. Source tracing corrected the initial classification: the media repair was returned by the package factory but never installed by server composition. The active individual and selected-media deletion controls have tracked callers.
  - [x] Review the separate orphan-upload cleanup command in source. No tracked application or operator-guide caller was found. Its default is a preview. In deletion mode it can remove up to 50,000 assets classified from a snapshot of lesson references, without checking references again before deletion. Operator approved retirement of both preview and deletion. No live cleanup was invoked.
  - [x] Trace the administrator bulk deletion command from its settings-controlled button through the server and lesson cleanup. The setting controls visibility only. The command checks the administrator role, removes lessons and assets across the installation, removes affected course assignments, and archives associated history and experiment state. No deletion was executed. Operator approved complete retirement on November 23.
  - [x] Trace two authentication commands selected for review. No tracked application caller uses clearLoginData or cleanupExpiredPasswordResetTokens. The former clears five saved login preferences and records session revocation without revoking a Meteor token. The latter deletes expired reset-request records only on an administrator call. Password reset already rejects expired links and records reset events separately. Automatic expiry cleanup and retirement of both commands approved November 23.
  - [x] Verify the corrected owner-selection case in native Meteor (slot 67). Slot 66 encountered a missing timezone in the test setup.
  - [x] Trace course owner selection: teachers create courses for themselves. Administrators may supply another account ID on creation or transfer, and before the repair neither operation verified the proposed owner exists and holds a course-management role. No operator or learner accounts were inspected.
  - [x] Separate the 19 public course handlers from the course service helpers at their definition. Seven former inventory rows represented internal functions. None of those seven is a newly retired public command.
  - [x] Bind the learner course snapshot and four instructor reads to their existing authorization functions. Preserve the account-session requirement, instructor scope, administrator access, error ordering, and returned fields.
  - [x] Verify installed command and helper exclusions, and four instructor reads with synthetic assignments and teacher/admin authorization (slot 61).
  - [x] Verify the five additional retirements in the installed Meteor registry and the learner course snapshot on both an ordinary account and a real resumed passwordless study session (slot 62).
  - [x] Trace the Content Upload stimulus filename lookup through both editor routes. The subscription publishes matching Stims IDs and filenames by filename alone. The content editor loads and saves the selected lesson by TDF ID. The SPARC header displays the filename. The condition selector does change the TDF ID. Six content-upload cache and projection regressions passed. No live data inspected.
  - [x] Remove the stimulus-file selector and filename-based publication lookup with operator approval. Remove the editor query labels, keep the expanded lesson's stimulus details, and advance the browser snapshot format. Six cache/projection tests passed. A focused invocation of the actual click handler verified the root, ordinary condition and SPARC condition routes.
  - [x] Bind contentUploadMetadata to the named publication registry with the existing asynchronous not-authorized denial, owner/shared lesson scope, and condition/asset metadata. Full typecheck and lint passed (324 surfaces).
  - [x] Verify the installed contentUploadMetadata binding and its anonymous/owner/shared/unrelated behavior in native Meteor.
  - [x] Retire direct browser progress inserts/updates and direct site-settings updates by operator decision. Remove the unreachable progress write in client cleanup. Record synchronous server-side denials for account profile updates, direct progress writes and settings updates. Normal progress and administrator settings methods remain active.
  - [x] Register the SPARC retrieval publication with its existing lesson authorizer, administrator access and vector-only delivery. Add named/default publication and external runtime-config proofs to the common verification catalog.
  - [x] Verify the installed direct-write denials, normal save and passwordless progress return, and registered SPARC subscription in native Meteor (slot 56).
  - [x] Remove the five approved remote status commands and their obsolete wiring. Full typecheck and lint pass with 319 surfaces. The startup hash diagnostic remains internal. The help screen reads published Markdown and the active speech settings methods remain registered in source.
  - [x] Verify the five retirements and retained methods in native Meteor (slot 57).
  - [x] Remove the provider credential copy from SSO profile completion and bind the existing account-holder/administrator policy. Update the stale Phase 0 synchronous collection test to cover the approved denials.
  - [x] Verify the installed SSO policy, credential separation, and continued account email synchronization in native Meteor (slot 58). Scope is the profile completion writer. No production records inspected or migrated.
  - [x] Adopt the operator decision that ordinary private course lessons require a current assignment, including after the learner starts. Saved progress, separately shared access and passwordless experiment return are retained.
  - [x] Remove course-list grants from login and ignore old account lists when authorizing lesson, dashboard and asset reads. Course-only asset metadata is delivered as a snapshot from current released assignments. No learner-history or account migration.
  - [x] Verify assignment removal and reassignment, independent lesson sharing, the current course-only asset snapshot and passwordless return in native Meteor on 18fae3b1. Slot 59 had a separate asset failure.
  - [x] Verify immediate asset sharing on the corrected source in a full native Meteor run (slot 60). Each new subscription resolves independent permissions afresh. Staging2 qualification remains a separate open item.
  - [x] Move the five creator/lesson OpenRouter bindings into the factory that owns their guards. The guarded handlers and descriptors now share the same policy objects for caller authentication, lesson authorization and demo quota where applicable. The handler IDs, data-egress categories and checks' order are preserved. Full typecheck, lint, 472 Linux source-security tests and nine synthetic lesson-access tests passed. The latter includes the corrected vector-publication fixture for one catalog observer. Verify the resulting installed binding on the next exact-source Meteor run.
  - [x] Use the same owner/admin removal policy in the single and selected asset handlers and their descriptors. Give lesson visibility its distinct owner-only policy. Use the four actual connection-limit declarations in both DDP registration and the public account descriptors, while preserving the independently applied per-IP/account limits inside the handlers. Full typecheck and lint passed.
  - [x] Verify the installed OpenRouter, asset deletion, lesson visibility and public-account cases with the full native Meteor suite on `0dd5da2e` (slot 106). These cases cover the four installed connection-limit rules and non-owner administrator denial for lesson visibility. The sealed registry is byte-identical to the registry in slot 105. Its 244 descriptors account for 248 required cases, and all 164 references from the 22 management routes resolve. Existing staging2 and live provider evidence retain their separate scope.
- [x] Slot 99 verified the installed Accounts lifecycle hooks, native login/logout owner and Google, Microsoft and Memphis SAML account service registrations. The source checker distinguishes browser account notifications from server hooks. Real provider sign-ins remain a staging2 acceptance requirement.
- [x] Seal the complete startup registration inventory, compute deterministic profile and inventory digests, and expose the bounded deployed inventory. The accepted staging2 image served the same 248-case registry, production-profile digest and embedded bundle through the existing administrator-only method.
  - [x] Slot 101 verified the startup seal, profile and inventory digests, and bounded administrator-only inventory read in installed Meteor. It checks 19 named and two distinct default publications, 194 application methods, and the installed package and framework owners. The read reports build identity and embedded proof separately. The local test confirmed the absent-bundle observation and denied anonymous and non-admin calls. Exact deployed-image acceptance was still open at that checkpoint and is closed by the current V3 release above.
- [x] Join the required test catalog, executed source evidence, embedded verification bundle, exact image receipt, scanner revision, fixture bindings and environment evidence.
  - [x] Verify the shared VerificationBundleV1 schema, canonical digest, exact matching of required passing source IDs, and bounded proof reader with synthetic source tests. The parser refuses fixture bundles as release source evidence.
  - [x] Bind catalog verification IDs to hashed cases from the retained native Meteor run. The matcher validates the run digest and the source test-module set, and reports missing, pending and ambiguous cases separately. It matched all 248 Meteor integration declarations to passing cases from slot 101, with zero unresolved.
  - [x] Validate the retained native receipt against its recorded SHA-256, exact test-input identity, isolation and resource observations, test discovery and recomputed outcomes. Verified all 248 cases through this joined path using slot 101. Source tests cover complete bundle composition given an independently declared registry expectation, source mismatch, tampered evidence, missing cases and test-only fixture exclusion. No Meteor invocation was needed for this tooling check.
  - [x] Add the opt-in capture and build commands for source proof. Focused tests verified exact-source and pinned-profile checks, canonical bytes, fixture exclusion, preservation of ordinary build behavior, and removal of the temporary Compose inputs on success and failure. The actual Docker source-observation stage ran on the exact captured slot 103 revision with no optional proof file.
  - [x] Implement and test the runtime proof comparison. It recomputes the returned profile, inventory and bundle digests, checks the exact 248-ID set, and rejects inconsistent source, mode, registry or bundle evidence. It does not issue exact-image qualification.
  - [x] Implement and test exact case-to-surface coverage in both the source projection and runtime comparison. Typecheck, lint, 14 focused checks and 198 Linux source-security cases pass. The projection takes a separately declared production profile and rehashes the audited descriptors retained by the native lane.
  - [x] Verify the native registry artifact on exact clean source and compose the declared production expectation. Slot 104 bound the actual startup descriptors to the native receipt, accounted for all 248 cases and produced the canonical bundle. The Docker source-observation stage accepted that bundle. The complete application image and deployed comparison remain open.
  - [x] Verify the staging2 administrator observation adapter in a local browser fixture. It uses the existing typed read, checks the authorized origin and actor across the call, and retains only compact proof results. No live staging2 registry read was needed for the adapter check.
  - [x] The operator approved using the tested main revision `dac554f2` for staging2, including its newer SPARC and camera behavior. Canonical Compose built the exact slot 104 capture. The complete Linux/amd64 image passed isolated Change Streams boot, HTTP and DDP readiness, anonymous registry denial, synthetic administrator login and exact registry comparison. No additional Meteor invocation.
  - [x] Publish and accept the same image on staging2. Tag `ppavlikmemphis/mofacts-staging2:phase3-dac554f2-20261125041349`. Registry index `sha256:5b79f789a67472bd9cc176233784251d23662ca8346a88c7d352e901ecec4d86`, platform manifest `sha256:3c5298d97f6b3093522eab2851b464885a8e3428f118cb113fbcbd22f833f5c9`, and configuration `sha256:07cb891affc0e83cda63015e3536de500a7b76a8b1d14ff8f247f5011f249644`. Public HTTPS, health, CSP continuity and WebSocket readiness passed. In Chrome, the ordinary learner retained the same identity and role after reload and both sessions signed out. The administrator read matched the exact profile, bundle and 248-case registry. Protected V2 receipt and local release authority matched digest `b5425f25fbc45104dabda4aa55167df67e35b6f01c25a77baed3d42d2f29422f`. The previous `b319e0d4` image, environment and receipt remain available for rollback. Existing Mongo, Redis and proxy configuration passed the unchanged-state guards. Protected evidence `staging2-phase3-dac554f2`.
  - [x] Bind the retained browser registry result, canonical bundle, independently observed running configuration and installed host receipt to the exact bytes of the accepted workstation authority. The local verifier produced `registry-release-binding.json` in the protected evidence directory. It rejected mismatched authority bytes, running config, registry and incomplete browser evidence in source tests. This binds release evidence for the later scanner run.
  - [x] Connect the integrated authentication coordinator to full-report assembly in source. The assembly entry point requires catalog v2 and independently observed application revision and platform image. The coordinator contributes only its current in-process result, and assembly rejects a competing authentication file. With catalog v1 active, the synthetic test verifies refusal before any phase runs. In a disposable source copy with catalog v2 active, all 22 synthetic authentication rows reach the report parser used by the receiver, and the 48 unprovided controls remain `ERROR`. Stale authentication and conflicting image evidence are rejected. This is source evidence with no new Meteor invocation or deployment.
  - [x] Verify the report assembly batch. Full lint passed. Pinned Linux Node ran the extended source-security suite with 471 passes, four skips and zero failures. The direct Windows attempt hit Linux-only tool and file-mode checks. The Linux test process returned zero, although the PowerShell pipe appended a carriage return to the wrapper's final status propagation.
  - [x] Verify the offline join from the exact catalog v2 writer report and independent receiver readback to the accepted release record, scanner revision, Linux/amd64 platform manifest and embedded registry proof. The verifier rejects a mismatched receiver copy, application or scanner revision, and use of the registry index or config digest in the platform slot. A matched report with execution errors is still incomplete. The focused Linux suite passed 26 tests. This was synthetic source proof; the fresh staging2 readback, protected fixture and archive evidence are closed by the current V3 release above.
  - [x] Include the approved SPARC changes in the next staging2 candidate's source. The combined `main` revision `9ed515de` passed full typecheck, lint, 352 SPARC-related tests and slot 105. The installed startup registry has the same byte digest as the accepted slot 104 inventory. This proves current source and installed test coverage. The deployed release and full report acceptance are separately tracked below.
  - [x] Re-verify the exact slot 105 capture and compose the source verification bundle for all 248 declared Meteor cases. The projected production inventory SHA-256 remains `1fec1fc446a3f370cb43cbaaa8a4e26a804c9c21689489b045f857fd35d73046`. Bundle SHA-256 `5d72adaf3fbf8555a02d092da13f1c941be39d405c421e2e5eb751e7f8ce586b`. The first composition attempt lacked the host Node dependencies after worker cleanup. The same composer passed using the existing host dependencies and the independently checked exact native capture and receipt. No additional Meteor invocation.
  - [x] Verify the report readback tooling with full lint, 26 focused Linux tests and the complete Linux source-security V2 suite (471 passes, four skips, zero failures).
  - [x] Exercise the workstation archive qualification command against a matched synthetic release and receiver report. It requires the writer's archive receipt and independently retained fingerprint, decrypts the saved archive in memory and checks its exact writer bytes. It rejects a different report encrypted to the same key even if the supplied ciphertext hash matches, and preserves the source and readback for separate cleanup. All 29 focused Linux tests, the full Linux V2 source-security suite and full lint passed. No Meteor slot was used. The real archive round trip is closed by the current V3 release above.
  - [x] Require the independently read-back report to have started at or after the deployment time in the verified host receipt. An earlier run can otherwise match the same revision and image after redeployment. The regression reproduced acceptance of an earlier report before the change. It now rejects reports that precede or cross deployment and accepts one beginning at the recorded deployment time. All 29 focused Linux tests and full lint passed. The Meteor ledger is unchanged.
  - [x] Compose the exact slot 106 capture's source bundle for all 248 required Meteor cases on `0dd5da2e`. The reverified production projection is `1fec1fc446a3f370cb43cbaaa8a4e26a804c9c21689489b045f857fd35d73046`. The bundle SHA-256 is `38c058c02cc990b6f675fb7895937cd4d9ce754aef5eca7dd3d465ffcc02466e`. The production Dockerfile's source-observation stage accepted the bundle with the exact source identity. Retained stage log SHA-256 `87a2c202214584e671ea3fa26ef63f53d343c0b54dba04efd4412f65dc693f39`. Use the retained workspace in the run ledger. This is the build-input proof for that revision.
  - [x] Join the accepted runtime registry proof with the exact scanner revision,
    protected fixture bindings and a complete environment run. Exact source
    `41e02b2e`, snapshot
    `cbe3a8d1f8f6ef2bc6d26aa4c8bf75507b9f8761bbe7971526f5cb4f8dc460f7`,
    verification bundle
    `741a6ae2b65dca1585c12ae9b47b4100978e06d316fbe21dcf66154c314aad9b`,
    image root digest `sha256:3515794a3335ab5f11400903c22f2cfa5a7e403968c478700eff5a4162c96fed`,
    installed receipt and host acquisition matched. The complete V3 report was
    accepted and independently read back in the same deployment window.
  - [x] Read the live staging2 audit history as an administrator on `2026-11-25T18:36:07.229Z`. The history returned four rows, one Full summary and zero catalog v2 Full reports that began after the accepted deployment. This establishes the report availability checkpoint. Retain the bounded `full-report-inventory-20261125T183607Z.json` alongside the accepted release evidence.
- [x] Verify static bypass detection across active source roots and retire the old manifest and inference checker after parity.
  - [x] Reconcile the current legacy manifest's categories before retirement. It still checks 198 methods, 21 publications, eight HTTP mounts, four middleware entries, 19 inferred export names, and 22 management-route presentation entries. The eight mounts must be compared as mounts because several catalog endpoint paths are more specific.
  - [x] Map all 19 legacy export names to exact method or parameterized HTTP integration declarations. The group contains 15 methods and four single-use download mounts. This proves coverage by name and leaves runtime-policy parity open.
  - [x] Independently compare the old contract with the isolated production-mode registry that staging2 later matched. Exact names agreed for 198 methods, 21 publications, eight mounted paths and four middleware entries. The 19 export labels map to 15 registered methods with data-egress descriptors and four verified download mounts. All 22 client policy names and paths agree. This verifies the set comparison alongside the existing policy tests.
  - [x] Match all 22 management route names and paths to the existing client presentation policy table. Eleven coarse legacy classifications differ from the precise browser navigation rules. Help is public, Profile and Audio Settings require sign-in with account scope enforced by server operations, and eight other listed routes require sign-in with operation-specific authorization. The browser baseline already asserts the complete table. No route or server permission was changed.
  - [x] Compare the retained slot 105 method classifications with the legacy labels. All 45 administrator-only entries have an explicit administrator policy, all six public rate-limited entries have installed rate-limit descriptors, and all four generated upload names map to their maintained package owners. The 244 installed descriptors have nonempty policy and egress classifications and close over 248 verification IDs. The typed declarations and tests keep the finer role, lesson and caller scope separate from those coarse historical labels.
  - [x] Check direct references to Meteor.methods and Meteor.publish in application server JavaScript and TypeScript, including renamed imports, aliases, literal property access and destructuring. Shadowed unrelated names are covered by a source regression. Other roots, dynamically computed dispatch, HTTP and package ownership still need their own checks.
  - [x] Extend direct Meteor registration checks to JavaScript and TypeScript in client, common and learning-components. Computed Meteor access that cannot be resolved is now reported. Checked 218 server, 380 client, 107 common and 163 learning-component files. Package owners and other registration APIs have separate acceptance checks.
  - [x] Check direct Meteor method/publication registration across 61 tracked Svelte components. Cover authored typed scripts, module/instance scope, template event expressions and unrelated shadowed names. The full source check still finds 306 declared surfaces.
  - [x] Extend direct method/publication registration checks to local Meteor packages with package manifests. Require exactly one registration of the upload handler table in the maintained FilesCollection constructor. Reject additional calls and deferred references there and direct registrations in other package sources. Full lint and Linux source-security regressions passed.
  - [x] Extend the static adapter check to WebApp HTTP stack registrations across the same source roots. Cover renamed and namespace imports, stack aliases, destructuring, unresolved computed properties and unrelated local routers. The maintained FilesCollection HTTP registration is permitted only in its existing owner method. Six focused checker tests, repository lint and the full Linux source-security suite passed. Retirement of the old checker is still open.
  - [x] Extend the static adapter check to app-owned Accounts hooks and OAuth services. Pin and check both Microsoft package registration owners and the Accounts/OAuth package versions. Verify alias, namespace, shadowing, browser notification scope, and stray-registration cases in source tests.
  - [x] Check direct allow/deny calls on Meteor users, locally constructed Mongo collections, and imports from the app collection owner. Test aliases, namespace imports, destructuring, and unrelated methods.
  - [x] Separate the application/package registration-owner check from legacy manifest inference. Both the standalone ownership check and the unchanged legacy/V2 consumers use the same source traversal. Keep the manifest and legacy command until the scanner and release consumers switch to the verified evidence.
  - [x] Reconcile the remaining manifest consumers before deletion. The V2 repository producer and the CI/local source checks still invoke the inference checker. Two optional recovery inventory commands and retained source tests also read the manifest directly. The manifest remains until their replacement evidence preserves the same scope and the deployed registry check qualifies.
  - [x] Switch V2 surface coverage to the verified release and installed registry, exact clean scanner checkout, staging2 origin, observed platform manifest, and standalone registration check. Missing, dirty, mismatched or incomplete evidence yields an explicit `ERROR`. GitHub Security and the operator source lane use the standalone ownership check. The normal hosted full workflow needs independent release evidence before this control can pass. The retained accepted staging2 registry binding reproduced exactly.
  - [x] Remove direct manifest reads from the two optional recovery-inventory commands and the source tests. The read-only formatter's public subject sets exactly match the 198 methods, 21 publications, eight HTTP mounts and 22 presentation routes in the legacy manifest. The two asset mounts now share their existing path values with the actual server registrations. Twenty mock-SDK and formatter tests passed. Local lint retains the old manifest parity check until the full replacement is qualified.
  - [x] Verify the complete migration batch with full typecheck, full lint and the complete Linux source-security V2 suite. 472 passed, four skipped, zero failed. The previously accepted source evidence and 248-case registry projection remain valid for their exact revisions. No new deployment or Meteor invocation.
  - [x] Give all 22 management routes references to their server authorization and data owners. The 164 references cover 147 distinct catalog surfaces and all resolve in the retained 244-descriptor slot 105 inventory. Navigation and access rules are preserved. The source test checks the exact catalog IDs and rejects duplicate or empty references.
  - [x] Retire the manifest and inference command. The final comparison against slot 105's `4b5166a10a00a09e383571a550945947d36e595fa19c7a3b1290b2cf9dfd8f63` inventory confirmed all 198 methods, 21 publications, eight app-owned mounts, four middleware entries, 19 export classifications and 22 presentation routes. The additional Meteor runtime-config mount retains its explicit framework classification. The disabled class download has an installed descriptor with no egress. The retained production projection still matches `1fec1fc446a3f370cb43cbaaa8a4e26a804c9c21689489b045f857fd35d73046`. Local lint and the existing `security:surfaces` command now use the same registration-ownership check as the operator and workflow lanes. Full typecheck, lint, the standalone ownership command and the pinned Linux source-security V2 suite passed (473 passed, four skips, zero failures). No Meteor slot was used. Exact-candidate installed and full staging2 acceptance are tracked separately.
  - [x] Keep the checker local to each parsed source file by disabling automatic ambient package type discovery. The unchanged lint contract still covers 272 entries. Correct the stale V2 method fixture so a submitted method without a descriptor is tested as a rejection. The expanded V2 suite passed on the native Linux checkout with 468 passing, four environment-specific skips and zero failures. Its real checker comparison finished in 43 seconds across discovery and validation. Typecheck and lint passed. Both corrections concern source tooling and test evidence, so slot 103 remains the installed test for d9a01967.
- [x] Qualify the complete matched image and scanner on staging2, including login,
  ordinary learner behavior and enabled providers. The current exact image passed
  HTTPS health, protected administrator/runtime inventory checks and the complete
  report closeout. Ordinary account behavior and the enabled Google and Microsoft
  provider sign-ins passed on staging2; Memphis SAML was disabled and therefore
  was not asserted as an enabled provider. Earlier browser and passwordless
  observations remain scoped to their recorded releases.
  - [x] Resolve the former missing-report gate. The complete V3 70-control report,
    separate receiver readback and workstation archive round trip are identified
    in the current closeout section. The earlier 22-control and receiver-first
    V2 results remain historical evidence in their original scopes.
  - [x] Phil approved receiver-first testing. Select the receiver's accepted catalog in its composition and use that same catalog for signed ingestion, persistence and latest-report selection. The normal application and scanner still use catalog v1. The isolated v2 receiver fixture proves the selected-v2 behavior with synthetic reports, including retained catalog v1 readback. Full typecheck, full lint and 73 focused Linux source tests passed.
  - [x] Verify exact candidate `946af9ac415b105f1ed7c1fe0c0cf3f73f0410e8` with the existing pinned Docker tool image. All 35 focused receiver and report source tests passed from the candidate's tracked bytes in a disposable network-disabled container using temporary memory storage. Checked that the container was removed. The existing tool image remains reusable for Meteor.
  - [x] Slot 107 passed on `946af9ac`. Independently matched the new HTTP/MongoDB case to its passing result in the native receipt. The isolated receiver accepted and downloaded a signed 70-control synthetic catalog v2 report, selected it as the latest full report, rejected uploads using the wrong catalog and returned the previously stored catalog v1 report unchanged. This completes the receiver-first rehearsal.
  - [x] Compose the exact slot 107 source bundle for all 248 required cases. The installed startup registry remains byte-identical to slot 106. The production projection is `1fec1fc446a3f370cb43cbaaa8a4e26a804c9c21689489b045f857fd35d73046` and the new bundle SHA-256 is `4b36885b70952db82f9c6853dec06aa539a7d3ca21159c539c86407224674972`. Reuse this evidence for its exact source. Resume at the matched staging2 release and full-report checks above.
  - [x] Prepare exact live staging2 candidate `e9d14a25b21eaece8cea377c787052e7896d0bfe` on the existing staging2 branch. It includes the current app at main `274777b3`. Its two-file delta selects catalog v2 for the installed receiver and exercises that receiver with signed synthetic uploads. Full typecheck and lint passed. The six Meteor tool-image inputs match slot 107. Before deployment, public health returned HTTP 200, and a pinned operator SSH readback matched the healthy `dac554f2` container to the locally preserved rollback image, protected release receipt and three Compose inputs.
  - [x] Verify exact staged receiver candidate `e9d14a25` on the isolated Linux worker. Slot 108 passed 2,417 tests with zero failures, 22 pending and zero hook failures. Independently matched the new signed catalog v2 receive case to its passing result. The worker reused the pinned test image, retained the results and removed the generated files and job-owned Docker resources.
  - [x] Build and accept the catalog v2 receiver on staging2 using the guarded cutover. Source `e9d14a25b21eaece8cea377c787052e7896d0bfe`, start `2026-11-25T18:08:10.948Z`, tag `ppavlikmemphis/mofacts-staging2:phase3-e9d14a25-20261125175930`, registry index `sha256:2939e322f7b4a42888e1b6930e9206ca8157148282bdc7c55fa34683670934d1`, Linux/amd64 platform manifest `sha256:6699dc3fac40d9ca84564c265aa9cd587eb2628f50268f1ed79c1e7879079887`, configuration `sha256:3a5b092a442b8419a41649620953532f3ad111422e03b98c0582e6eb92857a63`. Canonical Compose and private Change Streams startup passed. The live release returned HTTPS health 200 with the same enforced CSP. Ordinary learner sign-in and reload, session cleanup, admin Security Audits and the 248-case registry comparison passed. The embedded bundle SHA-256 is `4483de222495a6f517d3447051d7e74823bf9709869a8ef1d21567b4998d7a5e`. The independently read host receipt matches the accepted workstation authority `756b03933ca7086cf2495fa323206b8a7b97b9a3afcde6616dd10ed9cac7e6a3`. The first attempt restored `dac554f2` after the writer's formatting changed the projected record digest. The same image passed the retry using the writer's canonical bytes for both receipts. Verified the previous image remains available and the other services and proxy configuration passed the unchanged-state guards. Protected evidence `staging2-phase3-e9d14a25/attempt2`.
  - [x] Review all 70 catalog v2 controls for the accepted staging2 release. Verified 34 passes and three runtime dependency findings. Another 33 controls still need the observations named in the [per-control register](security-audit-staging2-control-evidence.md). Reused slot 108 and the accepted registry binding. The exact-source Node suite completed with 474 passes, zero failures and four Windows-only skips, leaving that catalog control open. Verified the current release receipt and temporary host measurement cleanup. The Full signed report and archive acceptance remain open.
  - [x] Complete the approved paired source-security proof for `e9d14a25`. The verified Linux and Windows transcripts account for all 478 cases. The pinned redacted history scan covered 1,139 commits with zero findings. The pinned image scan found four high-severity findings and zero critical findings on the accepted Linux/amd64 manifest. The [control register](security-audit-staging2-control-evidence.md) recorded 37 passes, four findings and 29 controls still needing evidence at that checkpoint. Full lint and the native Linux regression suite passed with 475 passes, zero failures and four Windows-only skips. The actual Windows capture matched the four skipped case names for the deployed source. The broader Windows fixture run encountered existing platform restrictions, confirmed on the baseline.
  - [x] Complete the TLS version and Redis authentication controls for `e9d14a25`. The public endpoint rejected TLS 1.0 and 1.1 with protocol-version alerts and accepted trusted TLS 1.2 and 1.3. The private Redis service required authentication for a health ping, accepted both authorized health checks and had zero published ports. The [control register](security-audit-staging2-control-evidence.md) retains both observations.
  - [x] Prepare the three-record fixture for ordinary passwordless return under the current browser account-creation policy. Earlier preparation stopped before creating an account or data. Independently cleared each temporary fixture window. The operator helper now supports an explicitly selected participant, assigned lesson and saved progress scope. Full lint and all 14 focused fixture and authentication contract tests passed. Live control results require their own receipt.
  - [x] Verify normal passwordless return on `e9d14a25`. Chrome established the existing synthetic participant's study session from saved progress, received its assigned lesson, retained its target and recovered the same progress after reload. The five disclosure channels passed for the issued token. The three-record helper at `b8c9c82a` supplied the owned fixture. Logout, namespace absence, lock removal and unchanged release identity were verified. Checked off seven controls in the [control register](security-audit-staging2-control-evidence.md).
  - [x] Verify all five bounded authentication disclosure channels for the ordinary learner sign-in as well as passwordless return. Bound the ordinary sign-in to the confirmed synthetic learner and fresh session credential, and verified logout and release identity. The [control register](security-audit-staging2-control-evidence.md) recorded 47 passes, four findings and 19 controls requiring evidence at that checkpoint. No additional Meteor invocation.
  - [x] Scan both compiled browser bundles in the exact `e9d14a25` staging2 image with the approved synthetic server-only CI encryption value. Verified 498 files and zero matches. The non-root scanner ran with a read-only filesystem and networking disabled. Operator fix `1b64b274` preserves scanner readability under a restrictive umask, with all 18 focused Linux tests and full lint passing. Verified unchanged deployment identity and removal of the temporary container, runtime and workspaces. The [control register](security-audit-staging2-control-evidence.md) recorded 48 passes, four findings and 18 controls requiring evidence at that checkpoint.
  - [x] Verify the running MongoDB settings on `e9d14a25`. The private service had `--auth`, a replica-set keyfile and no host-published port. Operator change `4d3bf555` keeps the collector's privilege check free of records. Full lint and 16 focused Linux tests passed. Automatic approval review blocked live credential-free database access, leaving the direct denial control open.
  - [x] Reconcile the exact-release report and provider prerequisites. The authenticated list had four recent rows, one historical Full report and zero active-catalog Full reports. The operator signed out. Google prepared the expected staging2 callback in an isolated browser with outside-origin requests blocked. The Microsoft startup marker confirmed its staging2 settings were missing. The public configuration reports Memphis SAML disabled. The reviewed staging records identified no designated provider test accounts. Microsoft setup requires an approved Entra registration for the staging2 callback and its protected settings. Live sign-in evidence remains open.
  - [x] Verify the scope of staging's Microsoft registration. On November 26 the signed-in Entra portal matched staging's application ID and showed Web callbacks for staging and production. The review was read-only. The operator approved a separate staging2 registration.
  - [x] Register MoFaCTS Staging2 in Entra with the operator's approval of the registration and platform policies. Verified its single Web callback is on staging2 and its audience matches the deployed Microsoft sign-in flow. Automatic approval review blocked removing the ungranted default Microsoft Graph User.Read configuration because that permission edit needed specific approval. Verified the accepted `e9d14a25` release is healthy with the root-private read-only settings mount. No runtime configuration change was made.
  - [x] Store and install the dedicated 90-day Microsoft credential. Verified the encrypted operator copy and pinned SSH delivery to the root-private staging2 settings file, with a verified former-settings backup. Recreated only MoFaCTS on `e9d14a25`. The app recorded Microsoft OAuth startup, matched the installed registration, returned HTTPS 200 with its prior CSP and had the same other Compose services. That app start was `2026-11-26T13:33:40.888254819Z`. From the staging2 login button, Microsoft opened its sign-in page with the matching application and exact staging2 callback. No additional Meteor run was used.
  - [x] Prepare reusable catalog v2 Full report inputs for `e9d14a25`. On pinned Node 24.22.1, validated 52 existing control outcomes from 14 release-bound receipts, including the four findings. Saved and read back the complete 25-control repository producer file and the preparation index under protected `attempt2/catalog-v2-full-inputs-20261126`. Their SHA-256 digests are `f08525d7cff9cb789a811df41a6a89279299685a41c89fb41e60f93624123ea0` and `ed07195fb5d4fcaf4b3b4b711d058bd92989a67965c8949a755ce4adb62ebfa8` respectively. The 18 listed observations remain open and the retained runtime evidence keeps its original window.
  - [x] Diagnose Google’s `401 invalid_client` on staging2. The November 26 signed-out preparation had confirmed the callback and counted a client parameter as present. The operator’s real sign-in and an isolated ordinary browser click showed that staging2 supplied `client_id=undefined` with the correct callback. A pinned, read-only check of the running app’s mounted settings found both Google credential fields absent. The earlier result establishes callback preparation only.
  - [x] Guard the optional Google configuration in source. Startup clears its stale service record when the private client and secret are incomplete. The sign-in action keeps the form open and reports loading or unavailability in the existing translated error area. Full typecheck and lint passed, with nine focused checks and 481 Linux source-security passes, seven environmental skips and zero failures. The staging2 credential repair still owns the live provider test.
  - [x] Create and install the approved MoFaCTS Staging2 Google Web client. The existing MoFaCTS client lists localhost, older staging and production callbacks. The new client has exactly `https://staging2.optimallearning.org/_oauth/google` and zero JavaScript origins. The verified Desktop copy uses Windows encryption. The plaintext download was removed after readback. Pinned SSH updated only Google settings and recreated the single app on `e9d14a25`, with exact prior settings verified in a root-private backup. HTTPS health, CSP and neighboring Compose services matched the previous state. The app started at `2026-11-26T18:51:45.827427509Z`. The MoFaCTS operator owns the continuing credential and its eventual revocation in Google Auth Platform. Restore the retained settings through the same Compose service for rollback. The receipt `google-installed-20261126.json` has SHA-256 `d74d295a37274d7f602a270ccf119279d24d1e5566771fc2ef5f4bab17e5f90f`.
  - [x] Verify the corrected outgoing Google authorization request after installation. It used the exact new client ID and callback. Google returned HTTP 302 to its signed-out identifier page and Chrome observed the sign-in title. The headless run did not verify an interactive input. The operator received a fresh browser retry link.
  - [x] Verify the Microsoft signed-in return. On November 26, the operator confirmed that Microsoft sign-in worked on staging2 after the Google settings change on `e9d14a25`.
  - [x] Diagnose the Google account collision. The operator returned to MoFaCTS and saw `Username already exists [403]`. The pinned Meteor package awaits the account creation hook and enforces username uniqueness on insert. The application hook checked the two asynchronous account lookups before they resolved, skipping the existing-method guidance and reaching the generic insert error.
  - [x] Restore existing-method guidance in source. `f270b404` awaits the canonical email and username lookups before insertion and keeps the existing account's sign-in binding. Typecheck, lint, eleven focused source checks and the full slot 109 Meteor run passed. Its new installed case verified the Microsoft-conflict response, preserved the existing account and exercised new and returning Google identities using separate synthetic records. The source fix is ready for a subsequent release. Live provider qualification continues on `e9d14a25`.
  - [x] Identify the existing username on staging2. The operator's regular Gmail maps to one pre-existing password account without a Google binding. The exact account is the configured site owner, has the administrator role and owns lessons, uploads, learner history and saved progress. The read-only check used the pinned staging2 operator path, the running `e9d14a25` image and only sign-in and ownership metadata. User Admin protects the configured owner and content ownership when deleting accounts.
  - [x] Verify past password use for the exact staging2 owner. The earliest retained successful `password` sign-in was on October 4, 2026 at `13:38:18.910Z`. No Google or Microsoft successes were recorded for that owner in the retained audit trail. The check returned timestamps only. The event identifies the account and authentication method. It gives no evidence about who entered the password or whether that password was reused elsewhere.
  - [x] Verify first-admin Google setup with an empty user collection. Slot 110 exercised installed Meteor external account creation, login admission and role assignment using a synthetic verified Google identity. The DDP session handoff was stubbed. With the same address in `owner` and `initRoles.admins` and password signup disabled, the first login created one Google-only account, assigned admin during that login and recognized the same account on a return. The [first-admin setup](../docs/deployment/first-admin-content.md) now documents choosing Google first with the new host's registered callback and private credentials.
  - [x] Confirm Google sign-in to the existing staging2 owner account using the operator's regular Gmail. Approved temporary source `6f456798` built through canonical Compose and published as the staging2 Linux/amd64 manifest `sha256:b1e929e5d61667de4dd8bdc5b97664c6a1df0b271f8a018563ccb0d43b0cfc72`. The operator directed a live staging2 sign-in with the full Meteor suite waived. Typecheck, lint and 13 focused source checks passed. No Meteor invocation was used and the prepared worker was cleaned up. The temporary request authorized one exact owner ID and primary Gmail. It required Google's verified address, preserved the existing administrator role and recorded the external account ID. The operator confirmed the signed-in return. The independent server check matched the successful Google audit event to the original owner and verified ownership metadata. The controller restored the accepted `e9d14a25` image, HTTPS and CSP, verified the Google binding and owner metadata after restoration, and removed the temporary private settings and Compose overlay. The restored application started at `2026-11-26T21:53:15.59940657Z`. Sanitized status is retained in the root-owned staging2 job `/var/tmp/mofacts-google-owner.DsGidWgb/status.json`. The temporary image is outside the Full report release gate.
  - [x] Resolve Full report writer compatibility. On November 26, Phil approved a separately pinned catalog v2 tool for the existing staging2 application. The [assembler and readback verifier](../mofacts/scripts/security-audit/qualification/bindStaging2ReleaseRegistry.mjs) confirm the reviewed tool revision and use the deployed source checkout to verify the original registry case catalog. Source tests cover independently pinned revisions, staged catalog selection, missing evidence, retained findings and rejection of mismatched tool, app, image and report identities. Full lint and 473 Linux V2 source tests passed, with seven environment-dependent skips and zero failures.
  - [x] Verify the public staging2 TLS cipher control. At 22:12 UTC on November 26, named HTTPS handshakes found six accepted cipher suites and zero weak suites across TLS 1.2 and 1.3 on the sole public address. The installed image graph verifier matched the accepted Linux/amd64 configuration and confirmed the restored app start. The protected TLS observation receipt SHA-256 is `1eff22f8425a1b396692bf4eb240528e927b2d006a012e1e1ff597fce01cdb13`.
  - [x] Assemble and independently parse the unsigned 70-control staging2 review. Tool `b38039d8d9ca3ccc733b821c0315f25672ff880e` accepted the 14 retained inputs and one new TLS observation. It recorded 49 passes, four findings and 17 execution errors for unavailable observations on `e9d14a25`. Report `/var/tmp/mofacts-full-review.1aZZUDhK/review-with-verified-tls/report.json` is protected on the Linux worker with SHA-256 `50c266bbbd411c88cde1874bd147c9bce65b5a5faedafad9792f922a4468a9d3`. The retained provenance preserves the original observation times. The staging2 receiver count for this release and catalog v2 was zero Full reports. The review remains offline and unsigned.
  - [x] Verify unused reset-link expiry on the accepted staging2 release. Worker `63e902cb` matched all five catalog cases. The fresh link changed the disposable account's password and its new password worked. The other account's unused link was rejected after its real one-hour lifetime and its original password still worked. Independently verified both disposable accounts and reset records were removed, the administrator signed out, the temporary containers and authentication lease were absent and the same application remained healthy. Retained receipt SHA-256 `e7c97e5045e1319611ed94043b057209728a50e9947ebe4594e096b7e8cd6157`, completed `2026-11-27T00:17:49.447Z`. All 32 focused tool tests and full lint passed.
  - [x] Reassemble and read back the unsigned review with the expiry observation. The accepted release `e9d14a25` now has 50 passes, four findings and 16 controls awaiting evidence. Protected review `/var/tmp/mofacts-full-review.1aZZUDhK/review-with-verified-expiry/report.json` has SHA-256 `20c83ccff0c73579ad1b38bfd9da703451b0a58918b18c20bab3549e9bc78a3d`. Only the expiry control changed in the 70-row review.
  - [x] Accept the remediation release `8e3a0a484d146ce85b9733d6065a9d2806296e82` on staging2. It started at `2026-11-27T02:38:41.183140486Z` under tag `ppavlikmemphis/mofacts-staging2:audit-8e3a0a48-20261127023003`. The immutable registry index is `sha256:faaf371c69504e1def8f7f2c9d9dba490565b4575debb62a352799d9cbe54b1a`, Linux/amd64 manifest `sha256:749aaaa2c86113aa081aa0f58a4e09dd8a86867dcbbad07e7f7834fed9e700aa`, and configuration `sha256:b61d06b6862ac91601fccff3b06e60ac094c40d6701c0c8912d7b3082fa5c06e`. Exact slot 113, canonical Compose build, private Change Streams startup, published Trivy scan, public HTTPS 200, ordinary learner reload, session cleanup, admin Security Audits and the installed 248-case registry comparison passed. The first CSP check hashed the field value alone. Hashing the complete field line matched the previous receipt, and the proxy files passed the unchanged-state check. The embedded bundle SHA-256 is `e072f7436ddda43bb2b896a47d41bac5ae07590eeb27f89a9ef5e5cf8e081fbc`. Independent host readback matched workstation authority `1c06f0004c5c598b7449098ab5558d3421e76313e0e518282625aabf50535030`. Verified the previous image, proxy and other services after finalization. Protected evidence `audit-8e3a0a48-20261127023003` also contains the ordinary learner's own-settings baseline and the scoped inventory showing zero matching Full reports.
  - [x] Verify the ordinary-account settings restriction on `8e3a0a48`. The ordinary learner read its own settings. One disposable participant signed in to its assigned study using the normal progress-backed account flow and received `experiment-account-restricted` for its own account settings. The catalog evaluator passed. The protected receipt `study-settings-control.json` in `audit-8e3a0a48-20261127023003` has SHA-256 `7606977d9e4e3cb7dc200b2def47b7d5ce31367d02ac9f0237f5c00fa9d6fdc6`. Independently verified namespace absence, session sign-out, lease release, temporary fixture file removal, and the same healthy application. The fixture request now uses the existing canonical JSON encoder after two write-free preflight failures; both earlier windows were verified empty and closed.
  - [x] Qualify the live Full report. The earlier `8e3a0a48` requirement was
    superseded by the exact combined `24885852` release and completed first on
    staging2, then independently on production. Both 70-control reports were
    signed, ingested, downloaded, byte-compared and archive-verified. Exact
    report coordinates are in the current closure section at the top of this
    file; do not repeat this historical gate.

## Phase 4 closure and maintainer handoff (2026-11-26)

- [x] Remove superseded V1 ingestion and presentation code. Tracked callers of both modules were tests. Preserve the five-minute single-use download token check and the V2 HMAC wire check, now against a fixed vector captured from the retired signer. Keep the V1 parser and fixed membership fixture for the existing synthetic rollback and immutable scanner checks.
- [x] Retire seven Phase 0 defect witnesses. V2 producer/report membership, authorization outcomes, content-bound downloads and session lifetime have direct regression tests. The installed activation tests cover the V2 receiver and retired V1 route, replacing the current-source receiver regex in the scanner selection test. Keep the separate immutable production pin check.
- [x] Place report encryption, upload, readback and retention implementations under `mofacts/scripts/security-audit/report/`. Existing command entry points keep their paths and import the owners directly.
- [x] Reconcile the [maintainer guide](../mofacts/scripts/security-audit/README.md) and [public operator guide](../docs/deployment/security-audit.md) with the implemented pipeline and exact staging2 qualification. Run the documented test-only catalog extension through the repository producer validator. It rejects missing membership and preserves the released catalog digest.
- [x] Record an owner, priority and acceptance condition for each of the four retained findings in the [per-control register](security-audit-staging2-control-evidence.md#findings-retained-for-remediation).
- [x] Verify the source and handoff. Full typecheck and lint passed. Pinned Linux Node V2 source tests recorded 479 passes and seven environment-dependent skips. The retained compatibility and release checks recorded 152 passes and one environment-dependent skip. All four immutable scanner-selection checks and three direct Node token, HMAC and identity tests passed. The Meteor allowance remains available for its recorded scope.
- [x] Verify the offline review procedure with the pinned tool. Installed its locked dependencies in the isolated checkout and removed the generated dependencies after assembly. Verified the host receipt against the accepted release authority and used a canonical copy for metadata generation. The original capture remains available. The [operator runbook](../deploy/security-audit/staging2-v2-operations.md#catalog-v2-full-report-qualification) records the setup and distinguishes the review from live qualification.
- [x] Complete the final evidence record after Phase 3's live Full report gate.
  The staging2 and production report IDs, report digests, exact writer/readback
  hashes, encrypted archive hashes and acceptance boundaries are recorded in
  the current closure section. P1-D9 production acceptance is complete.

### Staging2 closeout preparation (2026-11-27)

- [x] Pin the staging2 release and evidence list. The running app was healthy on
  `8e3a0a48` with the recorded `2026-11-27T02:38:41.183140486Z`
  start, unchanged immutable image and matching host receipt bytes. The evidence
  index names all 70 controls, the retained inputs for 55 recorded passes, and
  the 15 outstanding observations for one independent-review batch. The
  observations retain their original deployment and measurement windows.
- [x] Prepare the report inputs and handoff. Pinned writer `b38039d8` and
  Node 24.22.1/npm 11.19.1 matched the exact release authority and installed
  registry proof, validated all five saved producer files, and read back
  canonical metadata for the accepted image. The existing mail connection
  returned idle, the staging2 fixture lease was absent, and the saved public
  encryption-key fingerprint matched. The offline key file was present.
  The protected `staging2-closeout-8e3a0a48-20261127` folder contains the
  intake directory, preparation proof and handoff for the 15 open controls.
  The evidence index SHA-256 is
  `121c52947f66504c1b3941c79599727bdc5967d73aad55cb517a066dc5ee54aa`.
  The handoff SHA-256 is
  `f68835c3f82706d90573c9e523672a52c982203166dd8f9fb3009969fc250859`.
- [x] Refresh the image-bound canary receipt for the repaired image. The
  existing read-only, network-disabled scanner examined 498 compiled browser
  files and found zero matches for the approved synthetic value. The exact
  platform manifest and cleanup passed. Receipt SHA-256
  `1a4077281be3c67cb50a4d5bdce0c602368781d124b1d58ede6b242fa5258fe8`.
  The total remains 55 recorded passes and 15 awaiting evidence.
- [x] Record the second-thread review returned by Phil. Its release authority,
  evidence-index and preflight hashes matched the protected preparation files.
  The intake directory contained zero files. The review recorded zero newly
  verified passes, zero newly verified findings and 15 controls needing
  evidence. The 55 earlier observations retain their recorded scope. The
  shared control register remains the list of open IDs. The next input is
  eligible live evidence or an explicit change to the acceptance scope.
- [x] Measure fresh reset first use on the repaired `8e3a0a48` image.
  Worker `171de588` used the deployed MoFaCTS signup route and the existing
  Gmail connection. Email verification, original login, fresh reset and
  login with the new password passed. An authenticated scoped observation
  confirmed the server marked the reset link used. The disposable account,
  reset state, browser sessions, temporary worker and mail lease were
  removed. The same deployment remained healthy. Initial setup omitted a
  required source module. Two subsequent native signup attempts hit
  MoFaCTS' disabled built-in signup route and were independently recovered
  before the supported `signUpUser` run. The protected
  `first-use-live-receipt.json` has SHA-256
  `3d3d9638a55fa9fa9da4c3294353b9a8d200cf93439faf2ecdb30a1a1a699c86`.
  This covers the positive baseline and consumed state. The catalog still
  requires the direct negative outcomes. The register remains at 55
  recorded passes and 15 controls awaiting evidence.
- [ ] Open the agreed staging2 qualification window and accept the complete
  Full report. No audit timer was present during preflight. The scheduled Full
  run, live Gmail carriage, independent readback, archive verification, and
  failed-run/missed-run notifications remain acceptance work.

### Staging2 closeout blockers

Phase 3 and Phase 4 remain open under the existing acceptance criteria. The
[current control register](security-audit-staging2-control-evidence.md) now has
55 verified observations, zero open repair findings and 15 controls that need
evidence. The signed Full report still needs one qualification window on the
accepted `8e3a0a48` release with independent receiver and archive verification.
The earlier unsigned review preserves the previous release's measurements.

| Open requirement | Why it remains open |
| --- | --- |
| Authentication | The November 18 qualification passed all 22 controls in its earlier window. Retained evidence covers ordinary sign-in, selected passwordless behavior and unused reset-link expiry. The new release also passed the study-session settings restriction. Eleven comparison, reset, session, authorization and throttling controls still need their required matching outcomes. |
| Public TCP | The evaluator requires a complete result for all 65,535 TCP ports on each public address. HTTP, HTTPS and host firewall evidence cover parts of that requirement. The retained packet has no complete outside-network result for this release. |
| Public UDP | The prior external observation was inconclusive for all seven selected endpoints. Host listener, publication and firewall results establish the host policy. The catalog also needs conclusive external observations. |
| MongoDB access | The runtime proves authentication is configured. Automatic approval review blocked the direct credential-free data read, and the retained packet has no observed denial of that operation. |
| Signed Full report and archive | The exact-release receiver history contained zero catalog v2 Full reports. Once the missing measurements are verified, the live report still needs signed ingestion, an independent receiver download and saved encrypted-archive verification. |

Use the [exact list of outstanding controls](security-audit-staging2-control-evidence.md)
for the next evidence intake. The protected results must identify the target,
application revision, platform image and actual observation times. The
[operator runbook](../deploy/security-audit/staging2-v2-operations.md#catalog-v2-full-report-qualification)
owns assembly and independent readback. The earlier unsigned review identifies
its original release and retained execution errors.

Resume this gate when a new receipt arrives or the acceptance methodology is
explicitly approved. A completed evidence review remains checked off. The
current catalog requires independent live evidence for the outstanding
controls. A proposed defensive measurement profile would use actual
configuration and permitted operations. It would measure approved ingress
rules, host listeners and allowed web service readiness, owned normal account
flows and scoped server-state checks, and private database configuration and
authenticated access. Its controls would state those properties explicitly.
The catalog v2 direct observations remain open under the existing plan.

## Phase 3 HTTP characterization started (2026-11-18)

- [x] Confirm the written migration order starts with HTTP. The existing
  registrations use the normal, raw and handlers stacks. The current source
  manifest reports 330 surfaces. Runtime coverage remains to be measured.
- [x] Establish the native baseline for the mounted public health route.
  The corrected suite exercises the actual Meteor listener for GET, HEAD,
  mounted suffixes, adjacent paths and unsupported methods. Slot 11 passed.
- [x] Migrate the mounted public health route through the typed HTTP
  registration adapter. It uses the catalog-owned GET and HEAD method
  definitions and links the existing mounted-path and fallthrough evidence.
  The manifest now records the route as public. The application handler has
  no rate limiter. Deployment ingress policy remains a separate observation.
  Full typecheck, lint, Linux source-security and focused catalog tests passed.
  Slot 12 verified the four pre-migration behaviors again and checked the live
  policy record. Both native runs passed. The third authorization remains
  unused and is limited to a retry for this HTTP baseline/migration batch.

- [x] Prepare the paired V2 audit ingestion and report download migration.
  Both normal-stack mounts bind the original protocol callbacks directly.
  The registry records signed ingestion, the single-use report capability
  and the current issuing-administrator check. Full typecheck, lint, Linux
  source-security and focused regressions passed.
- [x] Verify the migrated audit pair in Meteor. The mounted listener tests
  passed for both registry entries, handler-specific 404/405 responses,
  admin-minted download and replay rejection. The full suite passed on the
  exact source in slot 15, including signed-ingestion, retained-record and
  SPARC MongoDB coverage. Slot 14 records the original timeout separately.

- [x] Register the backup and both learner-history download mounts. The
  original callbacks still own token consumption, issuer authorization, scope,
  and streaming. Service and data-egress claims are explicit in the registry.
- [x] Register the two public asset mounts on their actual raw and normal
  stacks. Both callbacks require the existing public asset marker. The source
  audit entry for the normal path now reflects that check.
- [x] Register the SAML, PWA, social-preview and security-header middleware
  with the original unmounted framework calls and handlers. The source check
  compares explicit middleware classifications and preserves the producer
  discovery profile.
- [x] Run source checks for the nine-owner HTTP batch. Full typecheck, lint
  (334 classified source entries), Linux source-security and focused tests
  passed. The adapter test verifies the framework stack and call shape retain
  the original callback.
- [x] Verify the nine-owner batch in Meteor (slot 16). All seven listener
  cases passed, including downloads, retired upload responses, SAML method
  handling, manifest and crawler dispatch, response headers, and single
  registration on each original stack.
- [x] Characterize the canonical CDN ownership in native Meteor (slot 17). A
  generated missing asset at `/cdn/storage/Assets/:id/original/:filename`
  returned the raw application handler body. The historical staging2 upload
  observation also attributed the canonical upload URL to that raw mount,
  under the deployment tested then.
- [x] Identify the two application default publications for the next boundary.
  `serverComposition.ts` publishes the current account fields and
  `publications.ts` publishes the current user role assignments. Each needs its
  own descriptor and runtime verification.
- [x] Decide ownership of HTTP download bytes under the shared CDN prefix.
  Phil chose the application as the sole Assets download owner. The
  `disableDownload` setting suppresses the package HTTP binding for Assets
  while leaving its DDP methods registered. The public marker and the
  session-owned SPARC figure exclusion now run together on both app mounts.
- [x] Review the asset URL producers. The package link helper and the app media
  references generate `/cdn/storage/Assets/:id/original/:filename`.
  The existing short CDN and `/dynamic-assets/:id` paths use the same
  stored original. Raw dispatch, storage and filename handling are preserved.
- [x] Align the static source checker and V2 source-evidence inventory.
  Discovery had omitted the four classified middleware while the verifier
  counted them. Both now include the same six categories, with the V2
  parser requiring the complete inventory and matching total.
- [x] Verify generated and existing URLs, private-file denial, the retired
  upload response and DDP continuity in Meteor (slot 18). Real listener
  checks passed for package-generated and encoded-name links, both short
  mounts, explicitly private/unmarked assets, and session-owned SPARC
  figures. The download-disabled test collection has no package HTTP
  handler, and the registered DDP start/write/finish/abort tests passed.
- [x] Prepare an exact staging2 candidate from accepted 93b7d444 without
  bringing over unrelated changes on main. Release branch bd3520f2 applies
  the sole download owner and keeps the deployed storage and catalog path.
  Source gates and Meteor slot 19 passed.
- [x] Verify and accept the staging2-only download release bd3520f2.
  The canonical captured-source Compose build matched slot 19 in-image.
  Registry digest sha256:4b6938772851da10920bfff2d1c474fff92ac353dcc33053725f57ca14560298;
  config digest sha256:90224d4aac9a424856ef9113e55c34f0ffb08773920d07cae0a70c72c757f1a1.
  Live Chrome completed two synthetic DDP uploads. All four public
  URL forms returned matching bytes; the four private requests returned
  404, retired HTTP upload returned 410, and fixture/session cleanup passed.
  The ordinary learner survived reload with the same identity and role.
  The first finalization submitted an untagged image value and the saved
  93b7d444 app/environment/receipt were restored and verified healthy.
  A corrected record passed preflight; the exact candidate was reapplied
  after restoration and previously measured browser evidence was reused.
  Actual running image, protected V2 receipt MATCH, public HTTPS and
  unchanged Apache configuration and service identities were verified.
  The new authoritative record digest is 973263c4be589e6f3973818663d7faa9ee61cffc3893bc36f9bb80bc94d511ec.
  Protected evidence: staging2-assets-bd3520f2. The prior image and
  protected deployment configuration remain available for rollback.
- [x] Bind the framework runtime-config hook at its existing awaited
  startup call. Meteor still owns the script response. The descriptor
  records external same-origin configuration and the matching listener case.
- [x] Bind both application default publications to distinct descriptors.
  The account projection and role assignment selectors keep their existing
  subscription context, automatic delivery and readiness behavior.
- [x] Verify these three framework/default bindings in native Meteor (slot
  20). The listener followed the same-origin runtime-config script. The
  registered publication callbacks exposed only the current synthetic account
  projection and role assignments and preserved anonymous behavior.
  Full typecheck, lint (335 classified source entries) and the affected
  Linux source-security, catalog and Phase 0 regression tests passed.
- [x] Identify the four generated Assets DDP names and their source owner.
  The maintained ostrio:files constructor registers Start, Write, Abort and
  Remove. Write handles both chunk and finish. The application config
  disables client Remove and package HTTP downloads; the DDP Remove name
  is still registered and must be represented as denied.
- [x] Bind the generated Assets methods to the maintained package owner.
  The package records the original four handlers after registration. The
  application compares exact handler identities in Meteor and returns an
  explicit unavailable result for a mismatch. Client removal continues
  to be registered but disabled. The source proof tests genuine and
  mismatched ownership without executing upload handlers.
- [x] Verify the four generated Assets bindings in native Meteor (slot 28).
  The real registry contains exactly the four expected handler identities
  from the maintained package. The registered Remove method still returns
  405. Typecheck, lint, source-security and ownership/catalog checks passed.
- [x] Trace the next application method owner. The three V2 admin audit
  methods use the receiver for administrator authorization before report
  lookup or download issuance. Its existing native tests cover registered
  denials, positive report readback and V1 record preservation.
- [x] Add runtime descriptors for the V2 admin audit method family.
  All three descriptors carry the shared receiver administrator policy and
  describe their distinct egress: report list, report summary or single-use
  download capability. The method adapter retains the exact registered
  handlers and checks their identity in the live Meteor method table.
  Typecheck, lint (337 classified surfaces) and source-security checks passed
  with 441 passes, seven skips and zero failures.
- [x] Verify the three V2 admin audit method bindings in native Meteor (slot 29).
  Exact registered handler identity, anonymous and unknown-user denials,
  successful report readback, single-use download and V1 preservation passed.
- [x] Trace the deployment-readiness method as a subsequent registration.
  Its anonymous and non-admin denials use distinct existing error messages
  and precede deployment diagnostics. Factory tests cover both denials and
  the admin result. Preserve that ordering and the readiness payload.
- [x] Bind the deployment-readiness method to its existing administrator policy.
  Both denial messages and the diagnostics payload are preserved. Typecheck,
  lint and Linux source-security checks passed (441 passes, seven skips).
- [x] Verify the readiness binding in native Meteor (slot 30).
  The actual method identity, distinct authorization denials and existing
  supported positive diagnostics fixture passed.
- [x] Trace the eight admin backup methods as the next registration family.
  The factory owns their shared administrator decision. It precedes argument
  and confirmation validation, unblocking, job reads and service operations.
- [x] Bind all eight admin backup methods to the shared factory policy.
  Preserve validation and unblocking order, actor context, and configuration,
  job-metadata and one-use download egress. Typecheck, lint and Linux source
  checks passed (453 passes, seven skips), including Phase 0 ordering parity.
- [x] Verify the backup bindings and disposable archive fixture in Meteor (slot 31).
  All eight handler identities and registered denials passed. The synthetic
  archive exercised authorized configuration, create, list, get, verify,
  one-use download issuance and deletion. Restore confirmation and the
  existing synthetic restore-service check passed.
- [x] Trace the five administrator brand-profile methods as the next family.
  Keep authorization before reads, JSON parsing, saving and publishing,
  and retain the existing metadata redaction in exported drafts.
- [x] Bind the five brand-profile methods to their shared administrator policy.
  Distinguish draft, published profile and redacted export egress. Typecheck,
  lint and Linux source checks passed (453 passes, seven skips), including
  guard order, allowed source fixtures for each operation and export redaction.
- [x] Verify the brand-profile method bindings and guard behavior (slot 32).
  All five installed handler identities and corresponding denials passed.
  A synthetic admin could read and export the draft, and invalid JSON was
  rejected before storage was changed.
- [x] Trace the filename TDF reference migration method for the next binding.
  Authentication and administrator checks precede bounded options validation.
  Preserve default dry run, explicit write confirmation, fingerprint checking,
  conflict handling and the bounded report.
- [x] Bind the filename TDF reference migration method to its administrator
  policy and bounded report. Typecheck, lint and Linux security source checks
  passed (453 passes, seven skips).
- [x] Verify the migration binding and synthetic migration fixtures (slot 33).
  Exact handler identity and both authorization denials before validation
  passed. The disposable fixture preserved default dry run, bounded report,
  reviewed fingerprints, repeat safety and write-conflict rejection.
- [x] Trace the three condition-count methods as the next owning family.
  Replacement uses the existing study-access gate and requires owner/admin
  on the block-allocation path. Increment retains the study-access gate and
  the exact assigned-condition check for the later block milestone. Reset
  requires the owner or admin. Existing tests exercise these distinctions.
- [x] Bind all three condition-count methods to their existing policies.
  Preserve validation order, study access, owner/admin gates and exact
  saved-condition enforcement.
- [x] Bind the four adjacent history-download methods to their current
  session, ownership and exact study-scope policies. Class export stays
  disabled and the other methods issue the existing download capabilities.
  The combined source batch passed typecheck, lint and Linux checks
  (453 passes, seven skips, zero failures).
- [x] Verify both analytics families in one exact-source Meteor run (slot 34).
  All seven installed handlers matched their policies. Assigned-condition
  acceptance and denial, disabled class export, ownership, ordinary/participant
  session boundaries, and existing download regression cases passed.
- [x] Bind the two recoverable-warning methods and five simulation telemetry
  methods to their existing policies. Preserve study-only diagnostic
  suppression, projected admin warning reads, exact lesson and package
  checks, attempt-owner enforcement inside services and admin trace exports.
  Typecheck, lint, Linux audit source checks (453 passes, seven skips) and
  all 16 existing simulation source tests passed.
- [x] Verify the warning and simulation telemetry families together (slot 35).
  Exact registered handler identity, private participant warning suppression,
  denial of non-owner attempt writes, and admin-only trace export passed.
- [x] Trace experiment entry as the next method family. Preserve passwordless
  progress-backed return, credentialed entry, scoped reconnect and public demo
  behavior. Record observed DDP limits without adding new study restrictions.
- [x] Bind four installed experiment entry methods to their existing admission
  policies. Passwordless progress return, scoped reconnect, the credentialed
  handoff and public demo retain their current scope, tokens and errors. Share
  the demo limit (10 per connection per hour) with the actual DDP rule. Record
  the absence of a dedicated DDP rule for the other three. Typecheck, lint and
  Linux audit source checks passed (453 passes, seven skips).
- [x] Verify experiment entry in Meteor (slot 36). The four installed handlers
  and rate-rule observation passed, as did the existing real-Mongo passwordless
  return and different-study denial cases.
- [x] Trace the adjacent Prolific method family. Preserve public participant
  entry and resume, authenticated completion, and the existing admin/teacher
  role gate, per-action limits and service-owned study restrictions.
- [x] Bind all 16 Prolific methods to their existing participant/researcher
  authorization and preserve the existing projected service results.
- [x] Retire the unused assignable-lesson method with Phil's approval.
  The course workflow removed its last tracked caller in 320fbb7e. There were
  no remaining tracked callers in the app, wiki or config repository. Remove
  the method and manifest entry together. Typecheck, lint (336 surfaces),
  Linux audit source checks (453 passes, seven skips) and all 50 synthetic
  Prolific checks passed.
- [x] Verify Prolific binding and lookup retirement together (slot 37).
  All 16 installed handlers retained participant/researcher access boundaries.
  The retired method was absent from the actual handler table, and the owned
  lesson and accessor readers remained registered.
- [x] Apply the approved all-or-nothing lesson-sharing design. The owner check,
  family validation, authorized lesson changes and user references share one
  MongoDB transaction. Children belonging to other owners remain excluded.
- [x] Verify installed sharing-method identity, owner authorization, rollback
  after a late child write failure, grants and revocations on the Linux worker.
  Slot 38 passed the named case, including exclusion of a different owner's child.
- [x] Limit the owner-facing accessor lookup to user ID and display username.
  Bind both accessor reads to their existing owner check.
- [x] Verify both installed lookup responses and owner checks on the isolated worker.
  Slot 39 passed the named case for both methods.
- [x] Reject the whole recipient lookup for sharing or transfer when a requested
  identifier matches distinct accounts. Repeated aliases of one account still resolve.
- [x] Verify the installed owner-only resolver and ambiguous single- and multi-recipient requests. Slot 40 passed the named case including both input orders.

The five-run allowance covered 18 existing administrator methods across five
owning families. Remaining method and framework bindings, full registry
coverage, composition sealing and Phase 3 staging qualification remain open.

## Phase 3 named publications (2026-11-19)

- [x] Characterize ten existing named publications in native Meteor (slot 21).
  Public branding, signed-in dashboard/log/audio, and admin settings/user
  snapshots kept their existing DDP names, cursor/event shapes, denied
  readiness, ownership projections and audio initialization.
- [x] Verify the ten typed bindings and authorization in native Meteor (slot 22).
  The original three behavior groups and the distinct registration test passed.
  The equivalent entry guard now runs through the policy descriptor. Existing
  egress projections, initialization, role checks, and denied readiness match
  the baseline. Exact-source typecheck and lint passed (335 classified surfaces).
  Linux source, compatibility and catalog checks passed (633 passes, ten skips).

- [x] Approve requiring a signed-in session at the learner-progress publication.
  The passwordless return still provisions the existing pseudonymous account
  session before progress is requested. The change is at the read boundary.
- [x] Verify logged-out readiness, own progress, and progress-backed return
  in native Meteor (slot 23). Logged-out requests complete synchronously
  without a cursor. Four signed-in actors receive their own rows. The
  multi-lesson case and the existing passwordless provisioning test, extended
  to read the returned account's saved progress, both passed. Full typecheck,
  lint and the affected Linux source, compatibility and catalog checks passed.

- [x] Trace the study-bound session added by the participant privacy work.
  An ordinary account can enter a credentialed study through a separate
  study-bound connection. The application keeps its existing passwordless
  return through the participant session binding.
- [x] Approve the study scope and preserve progress-backed passwordless return.
  Study sessions are limited to the canonical study and its condition lessons.
- [x] Implement the bound-study selectors for saved state, recent lessons,
  progress signals, lesson-level history and state-returning writes.
  Account-wide dashboard, course summaries and exports require ordinary
  sessions. A lesson export must also satisfy the existing owner checks.
  A standalone progress row for a condition shared by multiple roots has no
  unique study assignment in its stored key. Scope excludes that row and
  continues to include the bound root and its root-keyed assigned progress.
- [x] Verify passwordless return, scoped reads and same-user subscription
  recomputation on a real DDP connection (slot 24). The same synthetic
  account retained its root and unique condition rows on study sign-in.
  The active subscription removed out-of-study and shared-condition rows.
  Direct methods, recent history, state-returning writes and account-wide
  dashboard/export gating passed. Exact-source typecheck, lint and affected
  Linux source-security, runtime semantics and catalog checks passed.
- [x] Confirm that each condition TDF belongs to one study root. Reusing
  lesson content in another study requires its own condition identity.
  The defensive read rule covers inconsistent references and does not
  imply support for shared-condition progress storage.
- [x] Trace TDF condition writers and their persistence ordering. Both ZIP
  upload and private-repository import write canonical condition IDs.
  Per-root revisions cannot serialize writes by two different roots.
- [x] Implement shared package identity preflight. Reject a child claimed
  by multiple incoming roots or already referenced by another persisted
  root. Allow same-root updates and copies with new condition identities.
  Confirmed ZIP updates rerun the same check before content writes.
- [x] Verify package preflight and candidate database uniqueness on the
  isolated Meteor worker (slot 25). A conflicting ZIP was rejected before
  its mutation job or content writes. Same-root updates and distinct
  copies passed. In a disposable Mongo collection, the candidate partial
  unique index permitted only one of two competing root writes and did
  not install over existing duplicate references. Full typecheck, lint,
  affected source-security and exact-source Meteor checks passed.
  Deployment database inventory, end-to-end competing upload recovery,
  and activation of the database constraint remain open.
- [x] Approve job-owned rollback followed by staging2 qualification of
  MongoDB condition-root uniqueness, then a count-only production
  preflight at cutover. Preserve existing assignments and progress.
- [x] Verify the focused rollback ownership cases locally. A competing
  job that reached the same revision is preserved. An owned write is
  restored only with a matching job ID and revision. Mismatched revisions
  and legacy interrupted jobs without ownership proof are retained for review.
- [x] Move the approved condition visibility enforcement into the child
  TDF write that records the writer job. Preserve both reference checks
  and the root-based learner access policy. Use the same ownership-aware
  TDF restore for upload failure and startup recovery. Keep interrupted
  legacy jobs without write ownership evidence for review.
- [x] Verify full package rollback and visibility in Meteor (slot 26).
  The real package-method cases passed against isolated MongoDB for public
  and private roots in both archive orders. Conditions retained restricted
  standalone visibility and access through the root. The failure case
  preserved the competing writer and startup recovery passed. Exact-source
  typecheck, lint and the affected source-security checks also passed.
- [x] Verify the operator script in disposable MongoDB. Its read-only run
  counted a synthetic shared ID, and apply refused without changing the two
  existing rows. On clean data it installed the index. Two competing
  inserts produced one success, and standalone lessons remained accepted.
- [x] Qualify the count-only check and named partial unique index on staging2
  after rollback integration. See the accepted 26197f91 cutover and protected evidence below. The operator script requires an
  explicit database name and an explicit apply flag. It refuses to install
  over shared condition IDs or invalid IDs, without editing the records.
  Production inventory and any index installation remain at cutover.
  The accepted staging2 baseline bd3520f2 and the verified main source
  differ across 372 paths. Preserve the audit-only staging2 release scope
  and qualify the exact staging candidate separately before deployment.
- [x] Prepare the scoped staging2 package candidate on the existing
  audit-only branch. Commit 26197f918218a5dae429de91bc9ab5fe73b623c4
  backports the upload fixes, tests, classifications and operator index
  script into bd3520f2. Full typecheck, lint (330 classified surfaces)
  and source-security/catalog checks passed. The staging Git tree matched
  the clean Linux source used for those checks.
- [x] Run the count-only check on the healthy staging2 application database
  using the existing pinned operator connection. The result was zero shared
  condition IDs, zero invalid IDs and index absent. Production was outside
  the operation. Repeat these counts at the index activation window.
- [x] Verify exact staging2 candidate 26197f91 in native Meteor (slot 27).
  All public/private package-order, parent visibility, failed-upload
  ownership and restart recovery cases passed. The pure harness passed
  26 tests separately. Slot 26 qualified main only.
- [x] Build and publish staging2-only 26197f91 through canonical Compose.
  Verified the already-built image against slot 27 source. The first local
  observer lacked a dependency and the first WSL registry push was denied.
  Dependency-backed observation and the existing Windows registry sign-in
  recovered the same image without another build or Meteor invocation.
  Registry digest sha256:bae0588676e9060b5bd2d343cf3b0d0c0509076b51716b19cb2ac49f43eea7fc;
  config digest sha256:2ab2e4c29d3b814ebcdfa04ef4379f05a9db0a69c46107bfa0b75d65886c3dcd.
- [x] Qualify and accept the staging2 application and condition-root index.
  The first controller invocation stopped before changing the app or data
  because mongosh returned a display object. The corrected JSON formatting
  passed in disposable MongoDB before the same guarded cutover resumed.
  Two live browser upload confirmations competed for the same synthetic
  condition. One completed, one returned an explicit conflict. The winning
  root, child, and visibility were correct. The exact fixture namespace and
  IDs had zero lesson rows, completed assets and pending uploads afterward.
  The healthy running image, installed index, zero shared/invalid condition
  IDs, and protected V2 receipt MATCH were verified. The previous image,
  environment and receipt remain available. Mongo/Redis service identities
  and Apache/audit configuration were preserved by the controller.
  The new authoritative record digest is fb966fe10358ca739b15db3683d922709529dba8d6087de0f9f4f1976e1a02d1.
  Protected evidence: staging2-packages-26197f91.
- [ ] At production cutover, perform the separately scoped count-only
  check before considering the index. Preserve any conflicting existing
  records for review. Production was outside this staging2 operation.

## Staging2 reset-expiry qualification resumed (2026-11-18)

Phil confirmed P1-04 remains at the coordinated production cutover and
authorized resuming Phase 2 on staging2.

- [x] Transfer and verify the tested 4af84705 connection image and source
  archives. Install image e7513598... on staging2. The installation receipt
  confirms health, authentication required, the existing grant preserved,
  unchanged HTTPS configuration and other containers, and the previous image
  retained for rollback. Receipt: /opt/mofacts-audit-connection/recovery/expiry-4af84705/outcome.json.
- [x] Stage the checksum-verified worker and read-only observer from 4af84705.
  The exact observer confirmed no account or reset records for either synthetic
  preflight address. An initial noncanonical diagnostic request was rejected.
  The same read-only observation passed using the canonical payload format.
- [x] Publish private plugin 0.1.4 after Phil explicitly approved the archive
  upload and persistent update. Readback confirmed the two-account instructions
  and existing private audience (release pluginrel_6afdb106be40819187657876624e9396).
  The earlier automatic review rejection preceded this explicit approval.
- [x] Recover the first live attempt after the launcher called the earlier
  cleanup-only observer for the age operation. Verification and reset mail
  carriage passed. Independent account/reset-state and session cleanup passed.
  The connection's read-only lease mount rejected release. The scanner recovered
  the exact lease after proving the worker was absent, and the channel returned
  to idle. The launcher now calls the age-capable observer. Private failed run:
  connected-expiry-20261118-08b6bca6d92c.
- [x] Start the corrected live run and pass normal verification and mail
  carriage for both disposable accounts. Both fresh age observations showed
  owned, unused tokens with a 3600000 ms lifetime. Private run:
  connected-expiry-20261118-d69a2503d8e8.
- [x] Pass the native elapsed-hour expiry test. The read-only observer confirmed
  an owned unused token after 3601169 ms, 1169 ms past its stored expiry.
  The native reset rejected it by policy and the original password still worked.
  Current reset, replay denial, session revocation and lifetime bounds also passed.
  Both accounts and their reset records were independently absent. Operator
  session cleanup passed. Host checks confirmed worker and lease absent, mail
  connection idle, services healthy, and other containers and HTTPS unchanged.
  P2-08 is complete. One Meteor invocation remains.

### Passwordless return qualification continuation (2026-11-18)

- [x] Verify staging2 application identity, health and the existing fixture window.
- [x] Diagnose the first preparation failure. The application's container checksum
  utility does not accept the GNU-specific quiet flag. The window stopped before
  any fixture call. Retain the original attempt and its recovery marker.
- [x] Correct the window to suppress successful output while preserving checksum
  validation and failure status. The command passed against the exact staged
  archive and rejected an intentionally wrong checksum on staging2.
- [x] Recover the original empty window. Its archive also omitted the shared
  ingestion constant imported by the fixture runner. Verify that exact missing
  dependency from the recorded revision and independently check the namespace
  is empty before releasing the original window. Preserve the original archive
  and failed results. The window now stops on a failed storage subprocess before
  parsing its output.
- [x] Qualify passwordless return in a fresh window from 06f10726. All twelve
  controls passed, with all five positive baselines and verified save/reload.
  The participant had owned progress and no explicit experiment flag. The
  assigned target was sealed on native return and a different target was
  rejected. The two synthetic accounts and fixture records were removed,
  namespace absence was independently checked, and the window was released.
  Staging2 remained healthy. Evidence: progress-return-20261118-af01468d8c7f.
  This supports the next catalog's progress-backed eligibility claim. Keep
  the historical flag title and published catalog immutable.
- [x] Qualify the connection-based login throttle on staging2. Source a289bd70
  reuses the same evaluator for staged and complete results. A fresh anonymous
  browser connection used distinct synthetic identifiers and received the
  exact connection-level denial on attempt 10. The positive login baseline,
  connected transport, namespace absence and window release passed. The
  protected receipt is connection-throttle-20261118-525df0804a38. Full lint and
  all five focused source tests passed. No Meteor invocation was used.
- [x] Qualify the identifier and IP throttles independently on dedicated staging2
  from cd882d1a. The identifier was denied on attempt 9 with its own lock active
  and the IP counter still below threshold. After the real cooldown, the IP
  was denied on attempt 21 with fresh connections and distinct synthetic
  identifiers. The read-only observer matched the actual test source and
  confirmed prior attempts aged out without editing throttle state. Both
  scopes passed, namespace absence was checked, both authentication leases
  were absent afterward, and the app remained healthy. Protected evidence:
  identifier-ip-throttle-20261118-8c6ac142868f. All 12 focused tests, observer
  lint and Bash syntax passed. No Meteor invocation was used.
- [x] Qualify live login and reset response and timing comparisons on staging2
  using b363959c. Five login pairs and two reset pairs matched public responses.
  Paired median gaps were 121.6 ms for login and 67.3 ms for reset, within the
  approved bounds of 640 ms and 800.7 ms. The owned account and reset records
  were independently absent. Session cleanup passed, the connection returned
  to idle, both leases and the worker were absent, and the expected app image
  remained healthy. Protected receipt: connected-comparison-20261118-af036b05e24c.
  The earlier launch stopped at operator login during the IP cooldown, before
  fixture creation. Its observer path also had a syntax error. The corrected
  observer confirmed both exact identities absent before retry.
- [x] Assemble and validate the 22-control authentication qualification from
  eight protected receipts with 39827938. Results: 22 PASS, zero FAIL, zero
  ERROR. Freeze the candidate v2 catalog in the evidence directory and retain
  the released v1 catalog and its ingestion behavior. The candidate uses a
  distinct experiment-eligibility control for the approved progress-based
  policy and retains the historical literal flag control in v1.
  Protected evidence: authentication-qualification-20261118.
  Artifact SHA-256: 87bcf22f63dc24155144b6055154dad6a291d17f8598a54b27304492328e8952.
  Full lint and 27 focused tests passed. No Meteor invocation was used.
- [x] Independently qualify the exact catalog-complete authentication section
  through one integrated staging2 run. The earlier assembled receipts remain
  historical evidence. The coordinated receiver cutover above is tracked
  separately from this authentication-section qualification.

## Checklist reconciliation (2026-11-18)

Phase 0 is closed. Phase 1 has 16 of 17 deliverables accepted. Its remaining
production recording gate (P1-04) belongs to the coordinated final cutover.
At this review, Phase 2 had five of 13 deliverables checked in the worklist below. Phases 3
and 4 still await their exit evidence. The November 16 execution stop was in effect at this review. The November 18
resumption and current gates are recorded above. This review compared committed
source, dated test results and the
saved qualification receipt without running a new test.

At this review, P2-08 still needed staging2 evidence of real elapsed-hour expiry
and independent cleanup. The resumed qualification above records its acceptance. The receipt for the current reset already confirms cleanup
and explicitly leaves the overall audit incomplete. After the remaining protocol
families are wired, the authentication report must cover all 22 controls without
fixture errors. Weekly unattended execution and failure reporting need their own
evidence. Preserve the accepted progress-backed passwordless return behavior.

## Operator-requested stopping checkpoint (2026-11-16)

Phil explicitly requested a logical stopping point and no further execution.
No new audit run, installation, permission request or continuation is pending.

- [x] Normal verification and current reset/session live qualification passed,
  with independent fixture/reset-state/session/lease cleanup and unchanged
  existing services. Accepted evidence and earlier preparation failures below
  remain distinct. No live account or audit lease remains from that run.
- [x] Coupled unused-expiry source is committed/pushed as 4af84705. Full lint,
  438-case source gate (431 pass, zero failures, seven skips), affected tests
  and explicit optional lint pass. No Meteor invocation consumed; one remains.
- [x] Build exact optional candidate e7513598... from 4af84705; all 29 actual-image
  connection tests pass. Retain the qualified installed d6eb31b8... candidate.
- [x] Stop the pending public candidate transfer at the operator's request.
  Its owned upload directory is /var/tmp/mofacts-connection-upload.8tXbWoWB;
  do not assume a complete archive or transfer acceptance. Existing local
  checksum/source/image receipts are retained for an explicit future resume.
- [ ] Optional expiry candidate installation and plugin 0.1.4 publication have
  not run. The installed plugin remains 0.1.3, with the existing grant preserved.
- [ ] No real aged-token test has started. The native elapsed-hour gate, remaining
  protocol families, complete no-ERROR authentication artifact and later phases
  remain open. Phase 2 and the coordinated production gate are not complete.

Four unrelated untracked production drafts are preserved and excluded. No
production access or changes, private-key reads, new mail grants or spending.
Resume only on Phil's direction, using this checkpoint and the sole run ledger.
## Live tools and scanner-side connection qualification (2026-11-16)

- [x] Inspect the connected native app: exactly one read tool and two mail-handoff
  tools are listed. Use its supported Try in chat launch with the app attached.
  Actual cloud execution shows the Auditing Connection Status tool trace and
  returns state idle, auditExecutionComplete false. The local conversation still
  lacks those tool definitions; do not infer live execution from an installed skill.
- [x] Qualify restart of only the installed optional connection image 02d1d42d...,
  after verifying no active scanner lease or handoff. Health and unchanged grant
  metadata pass; all five other containers and qualified configuration hashes
  remain unchanged. Stored metadata shows two refresh records, one spent: actual
  refresh had occurred. The later post-restart cloud gate is checked off below.
- [x] Implement scannerClient.mjs with the existing connected-Gmail parser and
  authentication lease owner. No second lock, mailbox credential or transport
  permission is introduced. Wait for cloud-reader readiness before invoking a
  scenario; retain the original delivery deadline and exact namespace. Independent
  cleanup runs after a scenario error; unverified cleanup retains lease and marker.
- [x] Sixteen real Unix-socket cases pass on pinned Linux Node 24.22.1, including
  metadata/body carriage, ownership, readiness, timeout, malformed/oversized peer,
  foreign target, socket-link denial and lease composition. The full affected
  connection/mail/reset/lease set passes 54/54. Full application lint/330 surfaces
  and explicit adapter lint pass. No TypeScript app change or Meteor invocation.
- [x] Broader source-security passes directly on approved Linux: 172 cases,
  169 pass, zero failures, three skips. Preserve the restricted Windows failure
  when its Bash test could not access WSL, and the later execution-tool stall
  which never started the process. The supported Linux run exited zero.
- [x] Actual cloud-scheduled status execution passed. The late-displayed result
  reports idle/false; existing Apache log metadata corroborates successful MCP
  calls at 16:16:52 UTC (10:16:52 CST), after the restart receipt at 16:03:40 UTC.
  The nominal 10:15 occurrence was delayed 112 seconds; no on-time SLA is claimed.
  Refresh state increased from two records/one spent to three/two, confirming
  renewed access after restart. No token, IP, headers, mail or body retained.
- [x] Preserve the earlier uncertainty: the result was not initially visible.
  Run now later displayed the same execution time and is not counted as a second
  independently verified call. Pause and verify the redundant 10:45 retry; no
  recurring qualification task or production scheduler is enabled.
- [x] Build the committed optional candidate 993ade91 with exact engine image
  0d0e00f0... on Linux/amd64. All 26 actual-image connection/adapter cases pass.
  The installed connection stays on its qualified 29f7a98a image; this is prepared
  scanner source, not an application deployment or full scanner acceptance.
  Private evidence: phase1-20261105/staging2-live-tools-20261116.
- [ ] Real exact-recipient Gmail carriage, scanner integration, scheduled mail access,
  failure alerts and complete authentication coverage remain.
  Preserve progress-backed passwordless access and the coordinated production gate.

### Offline-key policy approved and implementation continued (2026-11-16)

- [x] Phil approves the offline-key approach. Update Section 0 of the written plan,
  the archive policy and operator/design guidance. The private key stays in its
  approved Desktop custody; actual decrypt/digest checks remain required at
  qualification, after key/encryption changes and in recovery tests.
- [x] Reuse accepted November 12 key evidence. The saved public PEM matches its
  accepted SPKI-DER SHA-256 fingerprint; no private-key read, key generation or
  repeat setup test. Reuse established publicKeySha256/reportBytesSha256/
  encryptedBytesSha256 names rather than adding parallel checksum concepts.
- [x] Implement pinned archive writes, bounded saved-byte readback, exact receiver
  comparison and gated cleanup. Archive envelopes opt into a finite larger read
  bound; ordinary reports retain their existing 2-MiB limit. No offline-key
  operation is claimed by these recurring receipts.
- [x] Add the existing-admin protected single-report browser reader. No report
  listing, new account, endpoint or permission. Check identity, origin, download
  hash, stream bound and strict V2 report parsing. Failures expose fixed errors.
- [x] All 30 focused integrity/reader/retention/operator cases pass on Linux,
  including corrupt archive, wrong pin, missing/foreign readback and refused
  cleanup. Full lint/330 surfaces passes; the complete V2 source gate has
  403 passes, zero failures and seven platform skips (410 total).
- [x] Publish verified source 25e26a42 and qualify one fresh synthetic ERROR
  report on staging2 through encryption, single upload, actual protected download,
  exact comparisons and owned plaintext cleanup. This is workflow proof only,
  not full/exposure security coverage, Gmail carriage or production acceptance.
  Actual protected JSON download matches the exact source; accepted key pin and
  saved encrypted bytes verify. Both temporary plaintext files are absent, the
  encrypted report/receipts remain, and operator logout/context cleanup verifies.
  No private key was opened. Private evidence: offline-key-20261116-4d948fc20bb4.
- [x] Correct the tooling preflight: root with capabilities dropped could not
  traverse the worker's private runtime home and resolved the base image's older
  Node. That was an operator-profile error, not a stale cached worker. Correct
  UID-2000 probes on the current local and existing staging2 image verify Node
  24.22.1 / Playwright 1.60.0. The intervening rebuild was unnecessary; retain its
  build log and failed root-profile assertion. No permissions were relaxed, no
  additional dependency was needed and no Meteor integration invocation occurred.
- [x] Actual anonymous Chromium on staging2 passes with the existing exact image
  14819297... and documented UID 2000, read-only root, dropped capabilities,
  768-MiB memory/swap cap, 0.5 CPU and 192 PIDs. Public getAuthClientConfig returns
  allowPublicSignup true and requireEmailVerification true. No login, account
  creation, mail request or private-data read in that preflight.
- [x] Qualify remote browser tooling and real connected-Gmail carriage through
  the owned scanner lease/channel (accepted live qualification below). Full scanner/protocol integration remains open.

### Maintained reset worker and normal verification prerequisite (2026-11-16)

- [x] Prepare currentResetBrowserV2.mjs: two independent ordinary-account sessions,
  existing native reset/replay/password probes, both old-session method/resume
  observations and owned context cleanup. Cloned sessions cannot satisfy baseline;
  a cleanup failure cannot become verified by repeating close.
- [x] Prepare connected-reset-worker.mjs with private bounded control frames.
  Credentials arrive only after the held lease/cloud readiness. Only the ordinary
  fixture reaches the worker; admin/database/provider/signing keys remain absent.
  Owned cleanup verification precedes lease/marker release. Malformed/EOF/failed
  callbacks expose fixed diagnostics and cannot emit a completed lifecycle.
- [x] Thirteen new worker/browser cases pass. Complete V2 scanner gate: 423 cases,
  416 pass, zero failures, seven platform skips. Full app lint/330 surfaces and
  explicit worker lint pass. No app TypeScript/server-surface change or fresh
  Meteor invocation; the sole allowance still has one invocation available.
- [x] Prepare concrete review: deploy/security-audit/connected-reset-qualification.md.
  Actual email-verification-required setting means a new unverified ordinary
  fixture cannot provide the reset test's positive login baseline. Preserve that
  setting and progress-backed passwordless behavior. The existing bridge accepts
  reset mail only; it does not already authorize/validate a verification capability.
- [x] Fixture policy resolved: normal verification of the exact disposable
  staging2 fixture is a routine prerequisite covered by standing authorization.
  Phil explicitly directs proceeding on 2026-11-16 without another test-email
  question. Preserve global verification and progress-backed passwordless access.
- [x] Prepare narrow verification-purpose parsing and private carriage, one-way
  same-recipient verification/reset windows, native Accounts verification with
  identity/address checks and logout, and content-free worker setup receipts.
  Full lint/330 surfaces and the V2 source gate pass: 428 cases, 421 pass,
  zero failures, seven skips. The separate connection/worker set passes 35/35.
  Correct its test restart race by awaiting the owner's durable scanner-idle
  event; the initial failed store read is retained in the diagnostic transcript.
  No app TypeScript/server-surface change or Meteor invocation. Live mail and
  installation remain pending and are not represented by these source checks.
- [x] Publish e855b669 and build exact optional connection image d6eb31b8...
  (Linux/amd64); all 28 actual-image connection tests pass. Install only that
  service on staging2, preserve the saved grant byte-for-byte, retain previous
  image/configuration, and verify health, required authentication, unchanged
  HTTPS configuration and unchanged other containers. Recovery receipt:
  /opt/mofacts-audit-connection/recovery/verification-e855b669/outcome.json.
- [x] Update the same private USER plugin to 0.1.3 using the plugin-update skill,
  preserving its registered app ID, connection, presentation and audience.
  Read back the saved verification-purpose skill and existing app binding.
  This is installed tooling, not real Gmail carriage evidence.
- [x] Prepare a narrow read-only reset-observe operation in the existing root
  fixture runtime. It checks the exact owned account/time/email tuple and counts
  only reset records for that ID/address; no password/token document is read.
  Five focused tests pass. Live cleanup still requires an independent observation.
- [x] Qualify actual connected Gmail verification and reset carriage directly in
  this conversation after the registered tools became available. Exactly one
  metadata-selected full message per purpose passes the original recipient,
  ingestion-time, MIME, origin and capability checks. No raw body/capability file,
  IMAP credential, private-key read or application authentication change.
- [x] Source 86ba0c60, existing remote tool image 14819297... / UID 2000, and
  installed optional connection image d6eb31b8... complete native verification,
  all three current-reset cases, new-password login, old-password denial, both
  independent old-session method/resume denials and fresh lifetime bounds (PASS,
  29.99998633101852 days). Preserve progress-backed passwordless access.
- [x] Independently verify the exact disposable account and its reset records
  absent, operator logout/context cleanup, worker absence, lease absence and
  direct tool status idle/false. Existing app and connection remain healthy;
  other containers and qualified HTTPS configuration remain unchanged.
  Private evidence: connected-verification-20261116-21977f4a08a5.
- [x] Preserve failed operator preparations: initial entrypoint output parsing,
  missing Windows executable-resolution variables PATHEXT/ProgramData, and a
  missing Docker -i on the private worker launch. No account was created in
  those attempts. The stopped stdin-failed worker retained its lease/marker;
  explicit recovery passed only after independent empty-state verification.
  The corrected path then passed; do not relabel the earlier attempts passing.
- [ ] Integrate the remaining protocol families and produce a complete, no-ERROR
  authentication artifact. Unused genuinely aged-token expiry, remaining live
  scenario ownership/recovery, scheduled mail acquisition and failure alerts are
  separate gates. This operator-assisted current-reset qualification does not
  close Phase 2, full scanner acceptance or the coordinated production gate.
### Unused expiry and coupled reset preparation (2026-11-16)

- [x] Prepare the genuine-aging collector: native one-hour lifetime, exact owned
  unused-record timing only, original private mail capability in memory, bounded
  waits, coherent clocks and rechecked lease/channel ownership. Used, absent,
  ambiguous and inconsistent observations cannot qualify expiry; a proven
  acceptance stays FAIL and unrelated denial stays ERROR.
- [x] Add the explicit protocol worker scope with separate reset/expiry actors,
  one held lease, normal verification for both, metadata verification before
  current-token mutation, bounded second-recipient transitions and private lease
  confirmation. Heartbeats cannot extend a lease or mail deadline.
- [x] Reuse the shared minimal Windows environment owner for PATHEXT support;
  ProgramData was already in that profile. No credential inheritance, dependency,
  application permission, production action or Meteor invocation is added.
- [x] Source gate passes 438 cases: 431 pass, zero failures, seven skips.
  The affected real-channel/root-observer set passes 35/35; explicit optional
  lint and full app lint/330 surfaces pass. The seven collector tests simulate
  time only in tests; they are not a live elapsed-hour acceptance claim.
- [x] Build the optional expiry candidate from 4af84705. All 29 image tests passed.
- [ ] Complete and verify transfer, install the candidate and publish plugin 0.1.4.
- [ ] Run the coupled
  protocol with an actually unused token aged through its native lifetime and
  independently verify both fixtures/reset records, sessions, lease and channel
  cleanup. Do not repeat or reopen already accepted standalone current-reset gates.
## Real connection authorization accepted (2026-11-16)

- [x] User completes fresh approval. Read-only server metadata confirms enrollment
  consumed, one active grant, one active access record, exactly audit:mail and
  audit:status, and zero unexpired authorization codes. Actual platform token
  exchange passed. No credential values were retained.
- [x] Registered app page offers Try in chat and no Continue connecting action.
  The accepted package binding is 0.1.2. No app/database/Gmail/production permission
  was added by this verification.
- [x] Preserve the intervening expired-code failure: enrollment had zero seconds
  remaining and zero validation attempts. Reopening the form without checking
  expiry was an operator error; replace enrollment and pending request together.
- [x] Live MCP invocation is verified through the native cloud app launch above.
  Historical local limitation: the three tool names were absent
  from this conversation's current tool inventory after authorization. Do not
  extract platform credentials or substitute a host-side request for live ChatGPT
  execution. No new code or reconnection is indicated by this observation.
- [ ] Continue exact-recipient Gmail carriage and scanner qualification when the
  authenticated tools are available. No Gmail search/read, complete audit,
  unattended execution, production action or fresh Meteor invocation is claimed.

## Accepted code; callback blocked by form policy (2026-11-16)

- [x] Diagnose the next reported fresh-code error using minimized state: enrollment
  absent, one authorization code issued, zero active grants. The submitted code
  had been accepted. A repeat submission of its consumed request produced the
  misleading error; no invalid-code conclusion is claimed.
- [x] Extend the browser regression through the actual 303. Reproduce its
  form-action CSP violation. The earlier test replaced 303 with a successful
  fixture page and therefore missed return navigation; preserve that limitation.
- [x] Pin only the consent page to the current request's already registered exact
  callback, obtained from the authorization owner. Unknown/expired requests and
  other pages stay self-only; no query/body callback, wildcard or new recipient
  is accepted. Origin/cookie/PKCE checks and the learner app CSP are unchanged.
- [x] Native Chromium now emits the registered callback request without a policy
  violation; a denying fixture proxy prevents actual external traffic. Synthetic
  enrollment consumption and token exchange pass. All 14 Linux connection/lease
  cases, full lint/330 surfaces and explicit connection lint pass.
- [x] Qualify and deploy the exact committed connection candidate on staging2,
  verify its public HTTPS policy and unchanged services, then prepare one new
  enrollment and platform request. The consumed old code cannot be reused.
  Source `29f7a98a`, engine image `02d1d42d...`; ten container tests pass.
  Live public HTTPS has one exact registered-callback policy and strict-origin.
  All other containers and Apache configuration are unchanged; prior image retained.
  Protected evidence: `staging2-callback-29f7a98a`. Enrollment preparation follows.
- [x] Real platform callback exchange and active grant verified in the latest
  authorization section. Live tool execution remains a separate open gate.
  No fresh Meteor invocation, Gmail observation or production change occurred.

## Registered package replacement approved and saved (2026-11-16)

- [x] Phil explicitly approved replacing the original private plugin's old
  connection configuration with its registered staging2 connection.
- [x] Resolve the actual app identity from the registered native plugin's own
  .app.json. The first archive's plugin-ID-as-app-ID failed schema validation;
  preserve that failure. Use the verified app ID without inventing an identity.
- [x] Publish private USER package 0.1.2 and read it back: original instructions,
  presentation and PRIVATE audience retained; verified registered-app binding
  present; mcp.json and .mcp.json absent. No mailbox/shell/database/production
  authority added. The earlier automatic-review rejection is resolved by the
  explicit approval; the guarded replacement succeeded.
- [x] Verify strict-origin through actual public HTTPS as well as the private
  socket. No callback parameters, cookie or code values retained in evidence.
- [x] Complete actual browser authorization and acquire live tool execution (accepted in the November 16 qualification above).
  At the latest read-only check there were no active grants; no Gmail read or
  complete audit is claimed. This update creates no new Meteor invocation.

## Consent rejection repair (2026-11-16)

The user's code retries exposed a server/browser contract defect, not an
observed invalid code. A rejected live attempt still had 432 seconds remaining
and zero code-validation attempts. No active grant or authorization code existed.
The consent response's no-referrer policy makes native form POST Origin null;
the exact-origin guard correctly rejected it before reaching the code check.

- [x] Reproduce in Chromium using the actual form/handler with source-issued
  synthetic request and cookie: cookie present, exact Origin absent, HTTP 400.
- [x] Repair only the consent response to strict-origin. Preserve its exact-origin
  and bound-cookie guards, CSP and other responses' no-referrer policy. Native
  form now sends exact Origin and an origin-only Referer; synthetic consent and
  token exchange pass. No request query/capability is retained in a referrer.
- [x] Full app lint/330 surfaces and explicit connection lint pass. All 14 Linux
  connection/lease cases pass, including null/missing/foreign Origin and missing
  cookie denial. The separate native browser regression passes. The unchanged
  entry point took 12.1 seconds through Windows-mounted Linux source; preserve
  earlier ten-second readiness failures, and use a bounded 25-second readiness
  window inside its existing 30-second case deadline. No Meteor run consumed.
- [x] Build/qualify source 5426b01cf4e6eadbc8e7bb3bbe6734e839328b5f: ten
  exact-image cases pass. Deploy only the connection candidate, engine identity
  6db2ce134f42b913628d80a52cf4058116b3d3640941b11b91a3c8646498fe9f;
  previous image retained for rollback. Health, disabled networking/resource limits,
  HTTPS discovery/unauthenticated denial, unchanged other containers and exact
  existing HTTPS/config hashes pass. A synthetic live pending request confirms
  strict-origin on the actual consent response. No values retained.
  Private evidence: phase1-20261105/staging2-consent-5426b01c.
- [x] Renew code and platform request after that repair passed. Subsequent user
  authorization, registered-app package binding and live tool execution are
  accepted above; complete full-audit acceptance remains separate.

Unrelated production cutover drafts remain preserved and excluded. The learner
application and its intentional progress-backed passwordless return are unchanged.


Historical binding approval was subsequently resolved: the approved 0.1.2
replacement is saved and verified, as recorded above. It is no longer pending.

## Cloud registration correction (2026-11-15)

The installed private package exposed its skill but not the live MCP tools.
Earlier advice to click Connect/Try Now or request status was unverified and
withdrawn. The operator's verbal consent did not complete a platform handshake.
Official setup requires registering the existing MCP server in ChatGPT before
binding the registered app into the instruction package.

- [x] Use actual ChatGPT Plugins -> Add -> Add custom MCP server. Public HTTPS
  discovery succeeds from the cloud; DCR and exactly audit:mail/audit:status are
  discovered. Create the staging2-only server connection with OAuth retained.
- [x] Observe the real Connect dialog and reach the server's actual consent form.
  The form contains One-time connection code and Approve audit connection.
- [x] Renew the expired enrollment under the stopped service's exclusive lock,
  save it only to the approved private Desktop file, and reinitiate authorization
  after restart. The first pending browser request is intentionally discarded;
  no stale pending request is treated as current.
- [x] Operator completed code entry; subsequent accepted evidence above proves active grant,
  live tool discovery, original package's registered-app binding and successful
  tool execution. Full audit remains open; later Gmail proof is recorded above.

The existing application/passwordless policy, production boundaries and sole
Meteor allowance are unchanged. Keep credential values and callback parameters
out of retained evidence.

## Staging2 connection qualification continued (2026-11-15)

- [x] Publish the reviewed connection/mail/lease batch as 2313af2e. Full app
  lint (330 surfaces), explicit connection lint, 12 connection/lease cases and
  24 affected mail/transport/reset cases pass. No Meteor invocation consumed.
- [x] Preserve failed preparation/source-read permissions and config-only image
  selection records. Both failed closed before HTTPS changes. The Docker engine
  index and image-config digest are recorded separately, not replaced by a tag.
- [x] Diagnose actual service startup: systemd reapplied root ownership after
  pre-start. Use its private UID-2000 scanner child (f2b55766); preserve failures.
- [x] Remove the unavailable internal-network port mapping without adding egress.
  Source 0592752bd5b8ffe677a7d2b8eecf63355d8ea35a uses no container network and
  separate HTTP/scanner Unix sockets. Nine Linux cases and nine exact-image
  cases pass, including actual serve readiness and clean shutdown.
- [x] Install and qualify that exact candidate on staging2. Engine index:
  18f64ab2fb9176eaaa6a6ab07aa346f3ab048d87a835a8e5460c9bed24b21acd.
  HTTPS resource/authorization discovery, S256 metadata, unauthenticated MCP
  denial, real systemd restart, resource limits and network_mode=none pass.
  All five original containers retain IDs/images/start times and remain running;
  MoFaCTS remains healthy. Apache configuration validated before reload.
- [x] Verify minimum persistent access: runtime parent root:root 0711; scanner
  child 2000:2000 0700; HTTP child 2000:www-data 2750 and socket 0660. Apache can
  reach only the authenticated HTTP interface, not scanner channel or state.
  No shell/database/Gmail permission, paid service or production change added.
- [x] Register a private USER-scoped connection package, version 0.1.1. Inspect
  its stored MCP configuration and bounded mail-handoff skill. It is not yet
  connected; no live tool or Gmail acquisition is claimed.
- [ ] User completes the reserved one-time connection consent, then verify live
  tool discovery, narrowly scoped operations and revocation/refresh behavior.
- [ ] Qualify real exact-recipient Gmail carriage, full authentication scanner,
  independent hosted scheduling, missed-run alerts and complete audit acceptance.

Private evidence: phase1-20261105/staging2-connection-0592752b. Host receipt
SHA-256 f2d92cafa4cd9f56da65bab413f6d65f11df8f3ad6342ace926e188b5ec4c9cd;
retained host recovery includes original HTTPS config, failed attempts and exact
qualified config hashes. No accepted historical check is rerun merely to clean
up this checklist. P2-01/06/07/10 remain closed; overall Phase 2 is still open.
Progress-backed passwordless access is unchanged. Production/original staging
remain excluded. Unrelated production cutover drafts are preserved/excluded.
The following initial offline milestone is historical; this section supersedes
its then-current statements about installation and registration being absent.

## Complete unattended production migration resumed (2026-11-15)
**Hosting decision confirmed:** the audit must run with the desktop/app off.
Phil identified staging2 as the intended server; original staging is excluded.
Read-only staging2 inventory verified the existing pinned host identity over its
private route, running systemd, two CPUs, about 2.6 GiB available RAM and 25 GiB
free disk, healthy MoFaCTS/Mongo/Redis and running unrelated JEDM services.
No audit timer was listed; host Node/npm and Nmap are absent. No host change ran.
See deploy/security-audit/staging2-unattended-design.md for the concrete proposed
cloud handoff, scheduler ownership, failure reporting and acceptance gates.
Phil explicitly approved qualification of a separate staging2-only cloud audit
connection on 2026-11-15. This grants no new Gmail permission, shell/database
access, paid service or production authority. Actual one-time connection consent
remains required when the verified endpoint is ready. No connection is installed.

Local candidate: deploy/security-audit/connection implements scoped OAuth/PKCE,
private scanner handoff and explicit interrupted-run recovery. Full app lint,
connection ESLint and diff checks passed after the recovery correction. Linux
connection plus authentication lease tests passed 12/12. The rebuilt exact image
passed 8/8 connection tests with read-only root, no network, dropped capabilities,
and 256 MiB/0.25 CPU limits. Image config:
9ea26fe4186b48d38d63893adff943d4487a3e3b82319c9e1320d4a0d72f600a;
platform manifest: 74ece88b72a0db7e7f41c215adc9e111dd89ffae210d1cbddd5ce114e7567de6.
These tests use synthetic mail and cleanup callbacks, not real Gmail or fixture
cleanup. No real mail or complete audit is claimed. No additional Meteor test:ci
slot was consumed. The user-requested progress report was sent to Review security
audit status. Source remains uncommitted and no staging service is installed.

Phil requested a complete weekly unattended audit on existing infrastructure,
without GitHub billing, with real connected-Gmail reset delivery, failure and
missed-run reporting, and one final approved production cutover. An incomplete
host-only installation is not authorized. Preserve all controls, encryption,
retention, exact evidence and cleanup. Retire obsolete GitHub triggers only as
part of the completed replacement cutover.

Source inspection confirms selected authorization is the only acquired control;
the other 21 authentication controls remain ERROR. The production workflow still
schedules its pinned V1 scanner. The canonical production command sheet contains
its ordinary and Change Streams Compose files and release recorder, but no audit
receipt overlay. No production command ran here. Earlier November 15 live findings
remain separate dated evidence in deploy/security-audit/production-operator-cutover.md.

The local automation interface scheduled a bounded capability test of background
worker execution and exact nonexistent-recipient Gmail metadata search. ID:
mofacts-unattended-execution-qualification. Creation succeeded; actual scheduled
execution was not observed during this turn; the test is now PAUSED. No reset request, email-body
read, production fixture, credential, paid service or recurring production audit
was created. Interactive Ubuntu-MoFaCTS access succeeds with existing operator
execution permission; the restricted shell cannot see that distribution. The
scheduled test has not established unattended access. The operator was asked whether
production scheduling must work while this computer/app is off. Desktop-task
documentation requires both to remain running; a desktop-dependent design cannot
be assumed to satisfy the production availability requirement.

Standing slot 9 was reconciled from original Linux results, without another run.
Source before/after and saved local-service records are byte-identical. Both new
progress-backed participant cases pass. Actual isolation and 6-GiB/two-CPU limits
are recorded; exact job containers, network and named tools volume are absent.
The receipt remains unqualified for release/image purposes. One Meteor invocation
remains available; none is reserved here.

Next: qualify scheduled Gmail/worker access, complete Phase 2 protocol acquisition
and catalog integration, then Phase 3/4 source and staging acceptance. Production
synthetic-identity scope and final coordinated cutover remain action-time decisions.
Existing uncommitted mail/host work was preserved. No production host, app,
mailbox scope or GitHub trigger changed.

## GitHub billing unavailable: standard operator security lane (2026-11-12)

Phil reiterated that GitHub billing cannot be used. Security run `43212891467`
failed all four jobs before execution with the same billing-lock annotation;
this is no scanner result. The standard executor is now the existing approved
operator Linux worker, with an exact-commit private clone, unchanged security
policies, independent job outcomes and hashed retained evidence. GitHub Security
is manual-only; no billing change, recurring self-hosted runner, production
access or Meteor invocation is part of this correction. See
`deploy/security-audit/operator-security-checks.md`. Local verification passed: full application lint (330 classified surfaces),
explicit runner lint, three failure/policy contract tests, Linux source gate
(169 passes, three conditional skips) and expanded V2 gate (305 passes, six
conditional skips), zero failures. A native Windows source-gate attempt hit the
sandbox-hidden WSL distribution; supported Linux reruns passed. Committed-source attempt `174125f3` ran all four jobs: gitleaks PASS (868
commits, no leaks), application dependency policy PASS and Mongo sidecar policy
PASS. Source contracts failed because the new coordinator inherited umask 077
into scanner fixtures that require normal 0444 file modes. No real image probe
was launched by those injected fixtures. The correction retains private 0700
parents and explicit 0600 evidence, while setting the child checkout/test mask
to the supported worker normal 022. All 13 affected Linux fixture/runner tests
and explicit runner lint pass; the failed evidence is retained at the private
`phase1-20261105/security-174125f3-20261112` directory. The corrected full run against
`dff28386ec380d298df6e472ec64a41025e5925d` completed with exit 0 on pinned
Node 24.22.1/npm 11.19.1. All four jobs passed:

- [x] Full-history secret scan: 869 commits, no leaks found.
- [x] Source/security contracts: 483 reported cases, 474 passes, zero failures,
  nine conditional skips; classified surfaces passed.
- [x] Application dependency policy: zero high/critical runtime findings,
  23 development advisory packages, zero confirmed build exposures.
- [x] Mongo sidecar dependency policy: zero high/critical runtime findings,
  zero development advisory packages, zero confirmed build exposures.

Private evidence: `phase1-20261105/security-dff28386-20261112` under the existing
operator release-evidence root. Summary SHA-256:
`51172ac2e1e9089001660ceeaaa70e11841a1cc71a1ad980d344f6a9de4be493`.
The full failed first attempt remains separate. This closes the repository
Security executor correction, not a Phase 1 deliverable or release qualification.
No Meteor invocation, production access, image build/deploy or new dependency
installation occurred. The six remaining Meteor slots are unchanged.
## Operator exposure workflow continuation (2026-11-12)

P1-08 continues independently of GitHub billing and the pending production-only
observation. The standard operator exposure coordinator now composes existing
host carriage, external/host/composite producers, exact assembly, encryption,
single signed upload and final complete-execution assertion. Acquisition receives
no signer or private encryption key. Existing evidence ERROR remains ERROR even
when encryption/storage succeed. New tests cover independent acquisition failure,
credential separation, saved encryption, single upload, target rejection and
retention failure before upload. Three focused Windows cases, full lint/330
surfaces and Linux expanded source gate (308 passes, six conditional skips,
zero failures) pass. A first test-only RSA KeyObject/PEM mismatch was corrected;
no runtime crypto change was made. Live committed-source execution/readback is
next and is not yet accepted. No Meteor invocation is reserved or consumed.
## Operator workflow acceptance and Phase 1 reconciliation (2026-11-12)

- [x] Source `750523d9` runs the complete exposure file/retention/ingestion
  sequence against staging2 through existing permissions. An initial private
  Windows-to-WSL path quoting error stopped before acquisition; its correction
  reused the same retained fresh host read and did not repeat a scanner/upload.
- [x] Restricted host carriage and MATCH receipt validated; all eleven internal
  controls pass. Exact report `staging2-operator-750523d9-20261112` was accepted
  once (HTTP 201), encrypted and independently recovered with the saved key.
- [x] Actual admin page/list/get and both guarded downloads pass. Report digest
  `487daf56e50d316f6be16e501d78519c5d25b2e6136537a1787827a307b89802`;
  JSON/recovered payload SHA-256
  `b7bd146447ac58772f176973daf2734b61783c4db1d5e60d80ff307947e19ff2`;
  HTML SHA-256
  `e9839d30eec9d408cb2fe381529bbc72cbe5bdbb4bc843c914064084ac0f0c2f`.
- [x] Encrypted retention SHA-256
  `98fb1d5451abf3cfb89ad8e0a37f0cedf2d10da346329a270eba18f7eec80f93`.
  Raw host/producer/report plaintext was removed only after saved-key and admin
  readbacks passed. Keep encrypted bytes and content-free receipts in private
  `phase1-20261105/operator-exposure-750523d9-20261112`; workflow acceptance
  receipt SHA-256 is
  `44882366c15cdf0d8dd917c510ebc9594b8c9d61dec8fdab377e8ed051f17df2`.
- [x] Preserve honest incomplete execution: 18 PASS, zero FAIL, five ERROR.
  Final exit 1 and `executionComplete: false` were expected and retained. UDP
  lacks conclusive inventory. HTTP redirect/HSTS/CSP/security-header controls
  timed out; subsequent bounded OS/Node DNS checks confirm worker resolution
  failure (EAI_AGAIN/ETIMEOUT), not missing served security headers. Windows
  submission and browser readback succeeded. No application repair or security
  policy relaxation is indicated by these timeout observations.
- [x] Reconcile P1-08 as workflow/receiver integrity complete and P1-17 as current
  operator documentation complete: **16 of 17 deliverables**, with P1-04 and
  explicit production cutover/acceptance still unexecuted. This does not close
  Phase 1's production exit gate, qualify all scanner controls, or close the
  larger audit. Reuse the prior rollback, selected authorization and Meteor
  proofs; no new Meteor invocation occurred (six remain).
- [x] Worker DNS recovery: Phil approved restarting only Ubuntu-MoFaCTS. The
  targeted restart completed; both DNS APIs and OS lookup resolve normally.
  No DNS configuration, global WSL shutdown, Docker restart or alternate
  resolver/IP substitution was used. Retained before/after snapshots verify
  the same Docker engine and unchanged MoFaCTS/Mongo/JEDM API container
  identities/start times. The JEDM scheduler continued its already-present
  restart cycle; no JEDM command or configuration change was issued.
- [x] Recheck only the four affected HTTP controls: redirect, HSTS, CSP and
  security headers all PASS through the same actual acquisition/evaluator.
  The full producer and focused recovery now share one HTTP owner; no Nmap,
  TLS, host or authorization trial was repeated. Retain `http-recovery.json`
  separately; the original accepted 18 PASS/five ERROR report stays unchanged.
  Follow-up evidence SHA-256:
  `d4de46474cfad8caa918fb82f3931e574a8df91f8c8b54492790dac94fba1c2c`.
  Tested acquisition-module SHA-256:
  `1798de1625d94173784465dd84a44bd95b383672db9ec21aba2450c3704b4b59`.
  `http-recovery-source.json` records the actual base commit and intentional
  working source rather than falsely calling that live probe a clean commit.
- [x] Verification: all 25 external probe cases pass on Windows, full app lint
  and the 330-surface contract pass, and the Linux V2 source suite has 309
  passes, zero failures and six conditional skips. No TypeScript/schema/app
  runtime changed; no fresh Meteor invocation is needed or consumed.
- [x] Phil approved the one read-only production image observation on
  2026-11-12. Initial SSH process startup failed without accepted metadata.
  A local-only environment matrix reproduced exit 255 with the restricted
  environment and exit 0 when its standard Windows ProgramData path was retained.
  The source correction preserves credential exclusion and strict host trust.
- [x] Corrected Windows helper passes five native observer/recorder tests,
  including real local OpenSSH configuration expansion; full lint/330 surfaces
  and Linux V2 suite (309 passes, seven conditional skips, zero failures) pass.
  No new runtime dependency, application/TypeScript/schema change or Meteor
  invocation occurred. Six Meteor slots remain.
- [x] Preserve the initially incomplete image observation (resolved by the
  approved ten-minute follow-up below). The corrected live
  diagnostic received valid JSON with exit 0 from both fixed metadata reads,
  then failed during image streaming/graph validation. It lasted approximately
  123.27 seconds against the existing 120-second stream deadline; byte counters
  were not retained, so timeout is a timing-supported inference, not a proven
  archive failure category. No accepted fingerprint or authority comparison
  was written. No production service/configuration/data or local release
  authority was changed; no remaining observer SSH process was found.
  Private evidence: `phase1-20261105/production-image-observation-a0fab958-20261112`
  (`authorization.json`, `bounded-retry-trace.json`,
  `corrected-observer-source.json`, `corrected-observer-bounded-trace.json`).
- [x] Phil approved one ten-minute image-stream diagnostic on 2026-11-12.
  Implement the explicit opt-in without changing the two-minute default or the
  two-GiB/32-MiB/4,096-entry limits. The shared graph owner remains authoritative;
  no image layer extraction or identity substitution is added.
- [x] Safe diagnostics now report only byte/elapsed/budget counters, fixed
  category, exit code and owned-process termination confirmation. Measured
  streaming preserves backpressure. Timeout-triggered pipe errors cannot mask
  the deadline category. Tests verify normal identity, default/explicit budget,
  deadline cleanup, archive rejection, process failure, stderr limit and bad
  options before launch/SSH. All 18 focused Windows cases and full lint pass;
  the Linux V2 gate has 313 passes, seven conditional skips and zero failures.
- [x] The one approved attempt completed from committed source `a8cc2559`.
  Three metadata reads pass; graph validation receives 379,755,008 bytes in
  310,803 ms (600,000-ms budget), exit 0, zero stderr and confirmed termination.
  The final read verifies the same running container. No layers were retained;
  no extra production read/retry, deployment or authority write followed.
- [x] Actual accepted source `18677291993b66b890a090e55d65f703b45ff653`,
  configuration
  `sha256:214793c9cf7534eb4568934fc83843328b202a23b99d108fc323ead2ceafb697`
  and Linux/amd64 match the already approved November 5 P1-D2 baseline exactly.
  The older local `bddd0895`/`c0146b89` record mismatch is already reviewed, not
  a new rollback-selection decision. Preserve both the older authority and
  unknown later build/acceptance history. Do not fabricate a replacement record.
- [x] Private receipt root:
  `phase1-20261105/production-image-observation-a8cc2559-20261112-10min`.
  Outcome SHA-256:
  `ea459d485af913f766798b2fda3b40da2f917ceda105971d3a4966d06185878b`;
  accepted identity SHA-256:
  `09b4a087a291ce5143d3a6a76bdf72e2d11951027298ead208adc69b88e55709`.
  Saved comparison and prior-baseline comparison confirm no authority write.
  Initial local strict-read stability rejection was followed by stable metadata
  and successful strict parsing/read; no reader guard or path was substituted.
  No observer-owned SSH process remains.
- [x] Finish the standard remote recorder's routine compatibility correction:
  explicitly select the measured ten-minute budget for post-acceptance remote
  observation. Shared/local and bare observer defaults remain two minutes;
  archive/metadata/entry bounds and caller interface are unchanged. Nine focused
  Windows cases, full lint/330 surfaces and Linux V2 gate (313 passes, seven
  conditional skips, zero failures) pass. No new Meteor invocation or dependency.
- [ ] P1-04's production recording/cutover acceptance remains open: the safe
  read-only identity check is complete, but the standard recorder has not run
  after an actual production deployment. Phase 1 stays 16/17 and six Meteor
  slots remain. Phil approved P1-D9 on 2026-11-12: defer the per-phase live production gates
  to one final coordinated cutover while continuing source/staging2 work. The
  original acceptance criteria remain; production writes are still excluded.
## P1-D9 adopted; Phase 2 active queue (2026-11-12)

Phil approved one final production cutover instead of repeated production windows
at the phase boundaries. The plan now requires each phase's source/staging proof
before advancing implementation and retains its production criteria as pending
final acceptance. P1-04 remains 16/17's outstanding operational item; do not rerun
its accepted graph, receipt, rollback or selected-case proof. Source/staging
implementation advances to Phase 2. Production access, recovery/provider changes,
spending and destructive operations retain their explicit permission boundaries.

| ID | Phase 2 deliverable | Current state / next evidence |
| --- | --- | --- |
| P2-01 | Source-owned verification intent for all authorization controls | [x] Exact source references for all 22 controls and 68 unique verification entries pass Node and Meteor slot 8. The accepted 29-case subset is unchanged. This closes intent, not live acquisition or whole-runtime coverage. |
| P2-02 | Exact value-only protected fixture binding contract | [x] Versioned value-only source contract verified in protocolBindingsV2.mjs and the November 13 binding/process tests. It checks the actor set, unique identities, scoped values and exact staging2 target. End-to-end use by every scenario remains under P2-11. |
| P2-03 | Transport, scenario and evaluator decomposition | [x] Selected method/publication/route/download adapters and separate reset, comparison, session, passwordless and throttle acquisition/evaluation are implemented. The focused 117-test suite passed on pinned Node. Live integrated acceptance is recorded separately. |
| P2-04 | Positive baselines paired with denials | [x] Positive actor, route, capability, reset/session, passwordless, comparison and throttle baselines passed in the integrated staging2 run. A timeout or unrelated denial cannot satisfy the evidence contract. |
| P2-05 | Exact policy denial categories | [x] Shared outcome matrix and protocol-specific exact categories pass behavioral tests. Unsupported denials, missing baselines and transport failures stay errors. |
| P2-06 | Scoped publication canaries/store isolation | [x] Complete for Phase 2: accepted selected own/other/anonymous progress cases and six real-Mongo cases. Reuse proof; new registry scenarios belong to Phase 3. |
| P2-07 | Download mint/fetch/content/replay | [x] Complete for Phase 2: accepted selected own-history/admin report issuance/content/replay. Reuse these exact capabilities; newly declared registry surfaces belong to Phase 3. |
| P2-08 | Reset/session preconditions and unused aged token | [x] Complete. Native slot 7 and connected staging2 evidence cover current reset, replay denial, real elapsed-hour rejection of an unused token, session revocation, and independent fixture/lease cleanup. Live evidence: connected-expiry-20261118-d69a2503d8e8. Full authentication report assembly remains P2-11. |
| P2-09 | Run lock/namespace/idempotent cleanup/recovery | [x] Protocol mutation contracts, exact run namespaces, phase leases and cleanup passed live. Shared recovery prevents new mutations after an interrupted owned window. The interrupted mail run was recovered with both accounts, reset state and sessions verified absent. |
| P2-10 | Positive lower and upper session-lifetime bounds | [x] Source/native validation and fresh identity-bound live staging2 measurement pass: strictly positive and at most 30 days. Append-only v2 proof is accepted; complete authentication report/catalog wiring remains P2-11. |
| P2-11 | Exact Phase 2 control coverage | [x] All 22 control results were reproduced in one integrated staging2 invocation with zero errors or failures. The coordinated receiver activation is tracked above. Whole-runtime coverage belongs to Phase 3. |
| P2-12 | Behavioral tests for all outcome classes | [x] The Section 7.4 outcome classes are covered by the protocol, transport and evaluator suites. New cases exercise comparison browser acquisition and verify the coordinator emits exactly 22 version 2 controls after four clean phases. Pinned Linux focused tests passed 117/117, source-security passed 172/172, and full lint passed. The owning native checks are recorded in the run ledger. |
| P2-13 | Minimal child environments | [x] Browser and storage subprocess profiles are bounded, and Gmail authority stays in the connected tool. The integrated mail observer had launched the storage helper directly. The standard launcher now runs that observer with storage-only inputs. Both owned fixtures and reset state were independently absent through that launcher. |

Current next milestone: continue protocol acquisition/ownership and live unused
aged-token expiry under the clarified progress-backed passwordless requirement.
P2-D2 is resolved: the stricter marker gate is withdrawn. Prolific-specific
validation is a separate improvement candidate, not an audit prerequisite.
P2-01/02/06/07/10 are complete. Current reset/replay, both prior-session denials
and fresh session lifetime are accepted; do not rerun them unchanged. Consult
the sole standing execution ledger for the remaining Meteor allowance. Full protocol/artifact coverage remains open.

### Phase 2 comparison foundation (2026-11-12)

- [x] Preserve the accepted selected 29-case catalog and add four source-owned
  login/reset comparison qualifications, one verified-login baseline and a shared
  five-login/two-reset paired sample vector. This advances P2-01/03/04/05; it
  does not complete their remaining protocol families.
- [x] Separate bounded wire-response capture, pure classification and sanitized
  proof projection. Compare public response equality without retaining messages,
  identifiers, response bodies or hashes. Rate limits, unrelated domain errors,
  missing baselines/leases and transport failures cannot prove a successful denial.
- [x] Reuse the existing robust timing math in a shared Node/Meteor module.
  Append enumeration/timing v2 evidence contracts with exact per-family sample
  counts and independently checked timing bounds/direction counts. Existing v1
  contracts, active catalog version/digest and saved report meanings are unchanged.
- [x] Focused Windows qualification: 16 cases pass. Initial complete Linux gate
  found the proof-shape inventory fixture lacked the two appended contracts;
  extend the fixture rather than exclude it. The corrected complete gate passes:
  321 passes, zero failures, seven conditional skips. Full typecheck and lint/
  330 security surfaces pass. See deploy/security-audit/authentication-comparisons.md.
- [x] Complete exact-source Meteor parity and reconcile standing slot 5: PASS.
  Source c99de5d9, 1,021 server/1,249 client, zero failures; both new shared
  comparison cases pass. Source, limits, isolation, cleanup and original local
  services verified. Five slots remain. No deployment or live mail request.
- [ ] Connect protocol collection only after qualifying fixture bindings,
  environment lease, reset/session preconditions and cleanup. Live protocol
  controls remain explicit ERROR; no mail/provider request or permission change
  was made by this source foundation.

### Phase 2 live-mail binding decision

The source comparison foundation is accepted, but no live reset/expiry/mailbox
acceptance is claimed. Existing protected staging2 settings metadata confirms
email is enabled and its normal SMTP relay is Amazon SES. No SMTP credential
value was emitted. The approved desktop test-key directory has no dedicated
staging IMAP binding or inbox credential file. Do not substitute the production
recovery bundle's mailbox or personal mail. A text question is pending for an
existing dedicated test inbox and its approved credential location; if none
exists, prepare a bounded private test-mail design before adding a dependency or
changing normal staging mail delivery. New provider/recovery access remains
outside standing authorization. Other source comparison checks are complete and
must not be repeated merely while this binding decision is pending.

Native slot 5 evidence: phase1-20261105/native-phase2-comparison-c99de5d9.
Acceptance SHA-256:
887cb3551cfe233b0ae0bffcc0e0701a3b39d0d5e549c32172b0c79b67a0a36c.
Native receipt SHA-256:
a628b24008e625314541f6d1e7377b7704118e3942808fbbe205c79b499be885.
These are source/runtime proofs, not image qualification or deployment evidence.

### Existing-inbox reuse and bounded delivery inspection (2026-11-12)

Phil approved checking and reusing the existing inbox. The prior pending mailbox
question is resolved for the operator lane; no new inbox/service or production
IMAP-password recovery is needed. The existing staging learner credential
metadata uses plus-recipient aliases of the connected operator Gmail account.
That inbox is mixed personal mail, not a dedicated testing mailbox. Reuse the
existing connected mail authorization for narrowly targeted operator acquisition;
this grants no general background-runner credential copy or new provider access.

- [x] Inspect only profile/configuration and bounded relevant message metadata.
  No production host/backup access, settings change or existing-account reset.
- [x] Add a provider-independent reset-mail observation boundary with exact
  per-run recipient, two-minute request window, ten-message metadata bound,
  body-read gating, 16-KiB plain-text limit and exact staging2 link checks.
  Node tests reject unrelated/stale/duplicate/multi-recipient messages and
  foreign origins, recipients, tokens, extra query parameters and fragments.
- [x] Qualified source checks: full lint/330 surfaces and the complete Linux
  V2 source gate pass (325 passes, zero failures, seven conditional skips).
  No app TypeScript/runtime, package dependency or Meteor invocation changed;
  five standing Meteor runs remain. The previous Meteor proof remains separate.
- [x] Execute one temporary ordinary-account mail inspection on staging2 under
  bounded access delegation. Scope: one unpredictable run-owned recipient,
  public signUpUser, one requestPasswordReset, no teacher/admin role grant,
  no content/history/provider changes. Credentials used private stdin and a
  DPAPI-protected recovery file; the existing admin remained the cleanup owner.
- [x] Preserve the failed first observation honestly: account creation succeeded,
  but the operator lookup used the plus address as an unescaped regex. No reset
  had been requested. Repair the exact-address lookup with RegExp.escape and
  recover the same recorded account; do not create or reset another account.
- [x] The recovered same-fixture request succeeded once. Its reset email was
  selected by exact recipient, provider timestamp within the request window
  and reset subject. Only that message body was read for acceptance. Check the
  actual link's staging2 HTTPS origin/path, exact email and 64-hex capability;
  retain only booleans/counts, never the raw message or capability. Do not follow
  the link or change a password. The separate verification message body was not read.
- [x] Guarded userAdminDeleteUser removed only the newly recorded account and
  its owned reset state. Exact bounded admin publication lookup verified account
  absence; the DPAPI credential file was removed. No permanent access was added.
  The test messages remain in the inbox; no mailbox deletion/filter change occurred.
- [ ] Integrate the qualified mailbox adapter with the complete protocol runner,
  prepared environment lease, unused aged-token and reset/replay/session cases.
  This delivery inspection advances P2-02/03/08; it does not close a complete
  Phase 2 deliverable, turn an unacquired control green, prove token validity,
  supply unattended mailbox credentials or qualify an application image.

Private receipts: phase1-20261105/mailbox-mofacts_audit_fixture_a148f300d755.
The failed and recovered request receipts remain separate. Permission lifetime
was one owner-controlled temporary job, not automatic account expiry. Recovery
and revocation were completed and verified; no fixture credential remains.

### Phase 2 reset/session source qualification in progress (2026-11-12)

- [x] Reconcile P2-06 and P2-07 against their already accepted selected-case,
  real-Mongo and content/replay proofs. Check off those two Phase 2 deliverables
  in both plan and queue; do not reopen them for future Phase 3 registry additions.
- [x] Trace leakage-check provenance before treating its title as a new decision.
  Original scanner commits 2d018ee6/0e121478 already read session storage for
  session tests while checking page text/URL/cookies/console/request metadata
  for disclosure. The proposed literal browser-visibility interpretation was
  overbroad and is withdrawn. No evidence establishes that Daybreak was wrong.
  Preserve original intent; no user approval to weaken a claim is assumed.
- [x] Add six source-owned reset cases with successful password/current-reset
  baselines, exact invalid-token denial and shared complete-vector evaluation.
  Require coherent owned/unused expired-record age and lifespan, fresh owned
  current-token preconditions, verified bindings and an environment lease.
  A rejected used token cannot stand in for expired-token evidence.
- [x] Add positive lower and upper session-duration validation: strictly greater
  than zero and at most the existing 30-day maximum, from a newly issued,
  identity-verified session. Append session-lifetime-v2; preserve all v1 meanings
  and the current catalog version/digest. No application lifetime policy changed.
- [x] Full local typecheck, lint/330 surfaces and Linux source-security gate pass
  (331 passes, zero failures, seven conditional skips). Two TypeScript narrowing
  diagnostics in the new unknown-input parser were corrected; no failure is waived.
- [ ] Complete one reserved supported Meteor run. The native
  Accounts/real-Mongo case uses an explicitly aged synthetic reset record in the
  disposable integration database; it is not live wall-clock/mailbox expiry proof.
  It verifies unchanged password and unused record on expiry denial, successful
  current reset, exact same-capability replay denial, native password validity,
  stored-session-token removal and the configured native session duration.
- [ ] Wire these source-qualified observations to the complete protocol owner and
  later versioned catalog/receiver candidate. Live reset/session transport and
  unused aged mailbox-token acceptance remain open; no new staging mutation,
  mail request, production access, dependency or image build was made in this batch.

### Reset fixture failure and correction (2026-11-12)

Standing slot 6 is consumed and failed, not accepted or repeated uncounted.
The registered combined reset test rejected its supposedly current token because
the test seeded Random.id's mixed-case email while the application correctly
queried its lowercase canonical identity. The negative expired-token attempt
alone would have been insufficient; the mandatory successful current-token
baseline exposed the fixture defect. Correct the test address before seeding,
assert the created account's canonical identity, then confirm the exact owned,
unused token record is eligible independently of expiry before attempting it.
No application reset code or password policy changes; no test is skipped.

The failed run retained 1,023 server passes/one failure and 1,249 client passes,
zero hook failures, 15/seven existing pending. Its two shared contract cases passed
and the native token-expiration generator ran; the combined reset case is not accepted.
The job's containers, network and cache are absent. Do not claim a successful
source-after/native verification receipt for a failed run. Private meteor-run.json
SHA-256: ef1743b94aad0e605c64a0dcd947e6812cdd354a0f2bee2a08ea8c228034e5f4.

Full corrected typecheck/lint pass. The working Linux source gate passes 333
cases with zero failures and seven conditional skips, including two new logout
adapter cases that remain local until this native correction passes. Reserve
slot 7 before publishing this correction under the standing retest exception.
New staging operations remain blocked until the applicable native proof passes.

### Corrected reset/session native acceptance (2026-11-12 local)

- [x] Standing slot 7 passes on efa3bd73: 1,024 server/1,249 client, zero failures
  or hook failures, 15/seven existing pending. All three required registered
  cases pass, including the actual registered reset method/native Accounts case.
  The slot-6 failure remains retained and consumes its own allowance slot.
- [x] Verify exact committed source before/after, read-only source mounts,
  capability-free worker, 6-GiB/two-CPU caps, no OOM, removed owned resources
  and unchanged original local services. Three authorized runs remain.
- [x] Retain independent acceptance and native receipts under private
  phase1-20261105/native-phase2-reset-efa3bd73. Acceptance SHA-256:
  ea2ff0c33bae8a3ef13191d01e375a48e11315aa3591387960ba413cc05c72cd;
  native receipt SHA-256:
  7decb3f5cd295cc35f17e7141b363dcaf27120b0ca531fff38cba07807edc31c.
- [x] Reset source/native qualification is complete for the registered synthetic
  aged/current/replay/stored-session behaviors. P2-08 and P2-10 still require
  live transport/fixture/lease observations; do not turn this into mailbox
  wall-clock expiry, live logout or an application image/deployment claim.

### Logout acquisition prepared; standalone mailbox decision P2-D1

The new operator-only browser adapter owns private original/clone/replay/relogin
contexts and captures only finite typed outcomes. It requires two positive
sessions, exact capability cloning, completed logout, a source-reviewed native
resume denial and an actual guarded-method denial, plus a fresh password login
afterward. Initialization/cleanup failures block acceptance; neither a timeout
nor an arbitrary 403 proves revocation. Four focused Node tests and full lint
pass; the complete Linux source gate passes 335 cases, zero failures, seven skips.
This does not introduce an application method, alter authentication or require
another Meteor run for the Node-only transport adapter. The corrected native
proof remains bound to efa3bd73, not the forthcoming operator-helper commit.

A bounded current staging2 read confirms revision 1c72734b still running. Its
Docker .Image value is native image ID
sha256:a3d9bdca33831351a042fc4ba4bbcd466887b4776aea1a214d783b9be630dae9;
do not call that a verified platform/config digest or repeat graph qualification.
Only the revision/native-ID metadata was read; no secret settings or learner
record was retrieved. The new live logout observation remains pending.

P2-D1 is the next concrete dependency decision: the existing connected Gmail
operator lane proves delivery but does not implement a portable standalone IMAP
reader. No IMAP client exists in current package/optional-tool lockfiles. The
retired curl helper mixed sequence SEARCH results with UID fetch and fetched
whole messages. The recommended maintained client, ImapFlow 2.11.0 (MIT), would
live only in a separate optional audit-tool package with pinned transitive
resolution, verified TLS and read-only, exact-recipient selected-body access.
No dependency is installed and no provider/recovery access is granted by this
proposal. The former review is preserved in commit 317b3249 and superseded below. Existing root
rules require explicit approval before adding a dependency; keep that distinct
from the already approved inbox choice and ordinary staging fixture access.

### Live logout subcase accepted; P2-D1 pending (2026-11-12 local)

- [x] Run committed operator adapter 524aec55 against the reobserved unchanged
  staging2 application 1c72734b. Bind the existing synthetic learner ID through
  an exact, escaped, bounded admin publication lookup; never use a guessed ID.
- [x] Verify the original password session and the exact-capability clone through
  the real guarded own-settings method. Complete original logout, then observe
  explicit 401 policy denial on the clone and the reviewed native 403/reason on
  a separate same-token resume. Verify a new password login still works.
- [x] Both denial observations pass; all five positive/scope prerequisites are
  true. Zero domain/transport/inconclusive outcomes. Log out owned sessions,
  close every private context and browser, and retain no capability/credential.
  No password, role, account, content, provider or production change occurred;
  existing synthetic-account normal login timestamps/audit records may advance.
- [x] Private live receipt: phase1-20261105/live-logout-524aec55/logout-receipt.json;
  SHA-256: 6c5234c3401e12a7aefced8b704b9060ab9347adc9a47ac060b070800dbd2b15.
  The native Docker image ID remains a native engine observation, not a newly
  qualified platform/config digest. No application build/deploy was done.
- [ ] The complete session-revocation control still needs live password-reset
  session invalidation; the isolated native test proves stored-token removal,
  not that live transport subcase. No active report/control was marked green.
- [ ] P2-D1 dependency approval requested after preparing the complete review.
  Recommend ImapFlow 2.11.0 only in an optional audit package. No dependency has
  been installed. Approval would not copy/grant mailbox credentials, read the
  production recovery backup, change app/mail configuration or add spending.

Current Phase 2 deliverable closure: P2-06/07 complete; other rows retain their
specific remaining acceptance work. Seven Meteor invocations consumed (including
one honestly failed fixture run), three remain. No app Goal was recreated.

### P2-D1 approved and optional reader qualified (2026-11-13)

Phil approved the prepared ImapFlow dependency decision. This adds the software
only; its explicit mailbox/provider/production/recovery-access exclusions remain.

- [x] Install exact ImapFlow 2.11.0 with a separate private package/lockfile,
  pinned Node 24.22.1/npm 11.19.1, engine enforcement and disabled lifecycle
  scripts. Twenty-five installed packages include its locked transitive tree.
  Application dependencies/lockfile are unchanged. Exclude the optional package
  from the application Docker context, and explicitly capture executable/test
  files as supplemental test inputs without copying node_modules or credentials.
- [x] Implement the existing mailbox observation contract using read-only
  EXAMINE, stable UID SEARCH/FETCH and unchanged UIDVALIDITY. Cap metadata at ten,
  recheck exact recipient/provider timestamp before body retrieval, then stream
  only the selected inline plain-text MIME part. Reuse source-owned limits;
  retain no duplicate policy or raw message representation.
- [x] Require verified TLS, disabled protocol logs, bounded IMAP responses,
  acquisition/cleanup deadlines and observed connection closure. Oversize,
  truncation, unsupported/ambiguous MIME, malformed UTF-8, provider errors and
  cleanup failures cannot publish a positive receipt. Requests use the unique
  recipient rather than timezone-dependent SINCE; exact milliseconds are checked
  afterward. No flag change, deletion, EXPUNGE or mailbox CLOSE operation exists.
- [x] Optional tests: Windows 13 pass/one explicit OpenSSL-dependent skip; Linux
  14 pass, zero skips/failures, including a fresh npm ci --ignore-scripts install
  and real pinned-client TLS/IMAP exchanges on loopback with synthetic mail.
  Wire proof covers EXAMINE/UID/PEEK, decoded base64, oversized-body rejection,
  successful logout and rejection of an untrusted certificate. Generated private
  test certificate/key files were removed after ownership/path checks.
- [x] Correct initial new-code mailbox-name validation, two explicit lint issues
  and the synthetic server's missing standard PLAIN challenge exchange. No check,
  TLS validation or input bound was relaxed. Final explicit tool lint and full
  application lint pass (330 reviewed surfaces); source-security passes 335
  cases with zero failures and seven existing conditional skips, including the
  supplemental input contract. These checks include the uncommitted batch on
  base bb5d53ae; they are not a clean-commit image qualification.
- [x] Optional dependency audit: zero advisories in the complete locked runtime
  dependency tree. No application or Mongo lockfile change. No Meteor invocation,
  application build/deploy, live mail connection, provider or production access.
- [ ] Live standalone credential source: filename and field-presence checks found
  no IMAP credential in the approved Desktop test directory, current staging2
  settings/env or operator variables. Outbound SMTP is configured, but it is not
  an inbox-reading credential. The existing connected Gmail tool does not expose
  its login to this Node process. Ask only for an existing approved vault-item
  name/path, not a password. Creating a new provider credential or reading the
  production recovery backup remains a separate approval boundary.

P2-D1 software decision is closed; P2-02/03/08/13 and complete Phase 2 coverage
remain partially open. The earlier connected-inbox delivery, selected cases,
native reset and live logout proofs stay accepted. Three Meteor slots remain.

### Connected Gmail selected; IMAP reader removed (2026-11-13)

Phil explicitly rejected IMAP and directed removal of the reader and plan update.
This supersedes P2-D1's implementation and credential prerequisite above. Historical
qualification remains a record of what ran, not a reason to retain unused code.

- [x] Remove the complete optional reader, package/lockfile, local installed
  dependency tree and tests; remove its Docker exclusion and six supplemental
  input selections. No application dependency or runtime transport is changed.
- [x] Replace the root-guide and Phase 2 instructions with the existing connected
  Gmail approach; publish deploy/security-audit/connected-mail.md. Preserve exact
  recipient/time/body limits and existing accepted delivery/logout/native proofs.
- [x] Remove the obsolete dependency review; its history remains in 317b3249.
- [x] Verify affected lint/source checks: full lint passes (330 surfaces); Linux
  source-security passes 335 cases, zero failures and seven existing skips.
  Publish the intentional removal and
  update the canonical wiki. No Meteor run is needed for deleting this optional
  Node tool and its supplemental selections.
- [ ] Continue live current-reset/replay/password-reset session invalidation with
  private connected-Gmail handoff and owned synthetic-account cleanup. This is
  operator-assisted evidence, not an unattended scanner mailbox qualification.

No new mailbox credential, provider access, production/recovery read or spending
is proposed. The earlier request for a vault item/path is withdrawn. Three Meteor
runs remain; full Phase 2 and the final production gates are still open.

### Connected-Gmail current reset and two-session acceptance (2026-11-13)

- [x] Add source-owned current-reset orchestration and the existing connected-tool
  metadata/body adapter; no new dependency, provider credential or raw-mail path.
  Ten focused cases cover exact mail gating, timestamp precision, malformed and
  foreign bodies, successful/reset-replay decisions, failures and redaction.
- [x] Record the initial one-session observation separately (private suffix a).
  It passed its current-reset/replay/password/lifetime scope and removed its
  account; it did not prove the plan's two-independent-session requirement.
- [x] Extend the scenario to require two independently logged-in sessions and
  distinct capabilities before mutation, then guarded-method and fresh-token
  denial for both. The full live suffix-b observation passes all three current
  reset cases, new-password login, old-password denial and both session denials.
  Fresh identity-bound remaining lifetime is 29.999981550925927 days (PASS).
- [x] Check source-owned Gmail ingestion time rather than rounding the request
  window: the observed internal_date has second precision. One X-Received
  ingestion timestamp is required. Correct the new adapter's SMTP-id grammar to
  accept the actual hyphenated identifier, add that fixture and retain the
  initial metadata rejection honestly. No body was read before metadata passed.
- [x] Consume and remove the ACL-protected private body/capability handoff; close
  browser contexts/sessions and remove both new ordinary accounts and owned
  reset state. A separate fresh admin session independently verifies both exact
  account identities absent. No existing account password/roles/content changed.
- [x] P2-10's source/native/live lifetime acceptance is complete. Current reset,
  replay and password-reset session invalidation subcases are complete; unused
  genuinely aged-token expiry and full authentication artifact remain open.
- [x] Add the shared environment-lease/recovery owner and its focused tests:
  exclusive creation, no time-based stale takeover, exact namespace recovery,
  previous-job-stopped confirmation and independently verified cleanup. Missing,
  replaced or malformed ownership cannot release the lease.
- [x] Final full lint passes (330 reviewed surfaces); the pinned Linux source
  gate passes 349 cases with zero failures and seven existing conditional skips.
  Four focused lease cases and ten connected-mail/reset cases pass on Windows.
  Publish this verified source/lease batch under standing authorization.
- [ ] Integrate the lease/manifest/minimal-process owner across the remaining
  protocol families; its source tests do not close every family's live recovery.

Private receipts: phase1-20261105/live-current-reset-20261113-a and -b. The live
checks ran base b1a47d79 plus these local source additions, not a clean-commit
image qualification. Suffix-b current-reset receipt SHA-256:
9ed3309c6b215f9c592f227c82bf3a8f8e9f2e4b9de1c5e065f524441a7d54ed.
Independent cleanup SHA-256:
97d23afebc86680d5437474dd73be3ef1b92c21e8f884d28e1305f9ce0520c1e.
No Meteor invocation, Docker build/deploy, production/recovery access or new
provider authorization occurred. Three Meteor runs remain. The active report
still marks unintegrated protocols ERROR; these receipts do not silently turn
its remaining controls green.

### Remaining protocol source intent and typed evaluation (2026-11-13)

- [x] Extend the sole verification catalog to 68 unique source entries and exact
  references for all 22 authentication controls. Keep the accepted 29 selected
  cases unchanged. Catalog membership is source intent, not acquired coverage.
- [x] Define twelve passwordless controls plus five required positive baselines.
  Structural observed violations are FAIL; missing identity/store/hooks and
  transport errors are ERROR. Method denials require exact source-reviewed
  codes, including experiment-account-restricted for ordinary settings.
- [x] Remove the unused current boolean passwordless helper; its test imports
  only the existing immutable V1 historical fixture. There is one current policy
  owner, not two tables maintained alongside each other.
- [x] Add five bounded unintended-disclosure channel observations and three
  exact-code throttle dimensions. No hook-less empty capture can pass. A dirty
  window, unrelated limiter or incomplete budget cannot prove a throttle.
  Own login storage/expected handoff are outside unintended-disclosure inputs,
  consistent with the inspected original scanner; no auth permission changes.
- [x] Reuse the exact comparison wire classifier and shared private canary parser;
  share reset-control group membership from the catalog rather than repeating it.
  Define mutation preconditions/cleanup/recovery for provisioning, logout and
  throttling. Do not clear unowned limiter state to obtain a passing run.
- [x] Full application typecheck/lint pass (330 surfaces); pinned Linux source
  gate passes 359 cases, zero failures and seven existing conditional skips.
  Twenty affected focused cases pass. Initial new TS narrowing errors were
  corrected before qualification; no failure is waived.
- [x] Publish fe08499c and execute the three registered shared-contract cases:
  slot 8 passes. P2-01 is complete; live passwordless, disclosure,
  comparison/throttle attribution, aged expiry and full artifact remain open.

No live test, new credential, application permission, dependency, deployment or
production action is introduced by this source batch. Prepare one clean committed
source on the existing 6-GiB/two-CPU Linux worker. Do not dispatch hosted Actions.

### Slot 8 accepted; protocol fixture bindings continue (2026-11-13)

- [x] Native full suite on clean committed fe08499c passes: 1,027 server and
  1,249 client tests, zero failures/hooks, 15/seven existing pending. The three
  registered passwordless/catalog tests individually passed their required IDs.
- [x] Verify source before/after equality, actual 6-GiB/two-CPU worker and
  384-MiB/0.25-CPU Mongo limits, no OOM, read-only/capability-free isolation,
  unchanged original local services and removal of all owned Docker resources.
- [x] Retain and byte-verify all 26 proof files in the approved private evidence
  directory. The Windows UNC copy did not materialize files; explicit Linux-owner
  copying with exclusive creation/hash verification corrected that transfer.
  No second Meteor invocation or evidence substitution occurred.
- [x] P2-01 source intent is closed. P2-06/07 and P2-10 stay closed. Remaining
  transport/fixture/coverage work must not reopen these unchanged proofs.
- [ ] Continue the source-only value binding/projection and minimal child-input
  work. The new parser generates seven scoped credentials, validates eight actor
  identities including the existing operator, rejects unused/legacy IMAP/policy
  blocks and projects the accepted selected schema rather than storing two copies.
  Its three focused Node tests pass; final full checks/integration remain pending.

Native acceptance SHA-256:
ac1f5445e30a031466ff980900f46dcc97b5031b026fa008ca54f9ad6016d8aa.
Native receipt SHA-256:
a5bc9a867196edb7722d2747e5bfd2bdbbaaf10c312b16f67d7850c451e295ed.
This is supported Meteor/source evidence, not GitHub or release/image acceptance.
No staging2 account or application change was made by the native run. Two Meteor
slots remain; no additional run is reserved for the Node-only binding work.

### Protocol binding/process batch complete; P2-D2 decision (2026-11-13)

- [x] Finish the value-only protocol binding contract and selected projection.
  Eight exact distinct actor IDs/usernames/passwords are required; only seven
  fresh credentials are generated because the operator already exists. Source
  owns the two target names, participant ID and per-scope attempt budgets.
  Policy flags, extra credential blocks and IMAP data are rejected.
- [x] Project each child to its required actors/values: selected five; comparison
  learner; reset/expiry pair; passwordless operator/two learners; throttle canary.
  No mailbox authorization or unrelated provider/signing data enters a child.
- [x] Extract the existing environment validator into its shared core owner.
  Linux's allowlist is unchanged; the explicit Windows browser profile adds only
  required OS/bootstrap paths. Remove the old named export and update all actual
  callers, rather than leaving a re-export or duplicate validator.
- [x] Final full lint/330 surfaces and pinned Linux source gate pass: 364 cases,
  zero failures, seven existing conditional skips. Five focused Windows binding/
  environment cases pass. Three initial source regressions asserted the old
  repository-owned environment error text; update them to the new core boundary
  while preserving exact rejection and no-tool-call assertions. No failure waived.
- [x] Canonical config/wiki paths verified; bounded dependent public-source search
  finds no consumer of the new operator schema. No app/TDF field, migration or
  public-facing control changes. Native slot 8 remains the shared-TS proof;
  this later Node-only batch needs no additional Meteor invocation.
- [x] Review the actual passwordless method before live fixture wiring. A source-
  only injected-factory characterization confirms that an explicitly false
  account with prior progress reaches token issuance and gets a caller-selected
  target, whereas the same account without progress is denied. The initial VM
  harness had a cross-realm String check error, corrected before characterization.
  No production record was read and no deployed-account prevalence is claimed.
- [x] P2-D2 resolved by the subsequent laboratory requirement clarification below.
  The following proposal is historical and withdrawn: replace history-only inference with an explicit
  experiment marker and stored matching target for existing passwordless resume.
  Recommend the stricter gate, preserve all histories/accounts, and require
  explicit operator repair for missing markers. This changes login eligibility,
  so it is outside routine standing implementation authority. No gate/migration
  change has been made. Review deploy/security-audit/passwordless-identity-review.md.

Source witness SHA-256:
7871447731068da1ed9eb1517f9ba8e4d458543d4d162a8d2fb7a50b12f5c183.
Its four cases use synthetic records/dependency callbacks; they are not native
Meteor or live login acceptance. The relevant participation grammar excludes @,
so the specific source risk concerns matching non-email historical usernames.
Modern ordinary email sign-ins and valid explicitly bound participants are not
claimed broken. P2-01/06/07/10 stay checked off; complete Phase 2 and final
production acceptance remain open. Eight Meteor slots consumed, two available.

### P2-D2 resolved: laboratory passwordless requirement (2026-11-13)

- [x] Record Phil's correction: learning progress intentionally grants return
  access in temporary laboratory experiments. Participants must not need a
  remembered password or personal identifying information.
- [x] Withdraw the stricter explicit-marker/target-gate recommendation and its
  inferred vulnerability label. The source characterization did not establish
  a defect against this requirement. No gate, account or migration was changed.
- [x] Correct the normative plan, review, current queue and operator guidance.
  Missing markers alone are not failed security acceptance. Preserve the
  progress-backed positive baseline and test the actual intended access bounds.
- [x] Inspect the existing Prolific start/resume, participation and server API
  owners. Phil's suggestion is recorded as a separate possible improvement for
  genuine Prolific entry, not a replacement for general laboratory experiments.
  No provider call, credential request, account linking or implementation occurs.
- [ ] Resume the remaining protocol acquisition/ownership/expiry work under this
  clarified requirement. Accepted P2-01/06/07/10 and native slot 8 remain closed.

This is a documentation correction, with diff/link review only. No Meteor run is
needed or consumed; two remain. No production action or account-data change.

### Progress-backed return implementation resumed (2026-11-13)

- [x] Add two real-Mongo/Meteor cases for marker-free/password-free progress-backed
  return, repeated native token issuance with the same participant/progress, and
  preservation of an already recorded experiment binding against another target.
  These are tests of current behavior; no login gate is changed.
- [x] Prepare insert-only source-owned participant/TDF/progress/history fixtures,
  native learner ownership checks, collision rejection, partial-seed recovery and
  admin-guarded participant removal with independent absence confirmation.
- [x] Implement browser acquisition for the twelve passwordless controls and five
  required baselines, marker-or-owned-progress eligibility, actual reload/resume,
  typed denials and bounded disclosure capture. Missing/stalled observations stay
  ERROR; late values cannot turn finished evidence green.
- [x] Require an actual owning lease callback before acquisition/issuance and after
  cleanup. No provider or mailbox credential is acquired. Document the required
  host window, recovery and next-catalog title/claim boundary in
  deploy/security-audit/progress-return-qualification.md.
- [x] Full typecheck/lint (330 surfaces) and explicit runtime/launcher lint pass.
  Linux source gate passes 377 cases, zero failures and seven existing skips;
  17 focused Windows cases pass. The final Gmail-namespace absence assertion
  also passes separately. Root host-window bash syntax passes.
- [x] Publish the intentional source (9accf938) and execute both native cases.
  Both passed in slot 9, as reconciled against the original receipt in the ledger.
- [x] Qualify the remote fixture window and live passwordless adapter on staging2. All twelve controls passed on 2026-11-18 with independent cleanup. See the current qualification checkpoint.

Unrelated gaze-tracking/Rspack/harness/docs edits appeared during this work and
are preserved/excluded. Tests of this working tree can include them; the supported
native run will use the exact clean committed audit source. P2-01/06/07/10 remain
closed. The old catalog's literal flag claim is not silently reinterpreted; the
new observation is gated on the planned next catalog version.

## Standing execution ledger (2026-11-11)

December 4 corrective release: the operator authorized one full Meteor CI invocation on the isolated Linux worker after the candidate is frozen and its prerequisite checks pass. Consumed on exact source `5e712c3b8c6bb0650adce9b641b526db78e3f39b` from 13:02:20 through 13:04:30 UTC. Server 1182 passed and 15 pending. Chromium 1273 passed and 7 pending. Both environments recorded zero failures and hook failures. All four operator Security checks passed on that source. Receipt retained in /var/tmp/mofacts-integration.WcLIfEBV/results/native-verification.json. Staging2 subsequently rolled this image back after a packaged-server startup failure. The operator authorized one further invocation for the corrected frozen revision after the packaged server starts locally. Consumed on 7976105cf895d4124d486428b664bc6516017111 after the diagnostic runtime served health on a disposable replica set. Server 1182 passed and Chromium 1273 passed, with zero failures and 15/seven pending. The operator then selected the two development-tool fixes for the same production release and authorized one new full Meteor run for that frozen source. That third authorization was consumed once on `0f9e43cf12df4573a328b346ffbbbe47c28632c7` from 13:43:58 through 13:46:12 UTC. Server 1182 passed and 15 pending. Chromium 1273 passed and 7 pending. Both reported zero test and hook failures. All four operator Security checks passed. The native receipt is retained in `/var/tmp/mofacts-integration.UUID0f9e43cf/results/native-verification.json`.

Phil approved completion of the remaining written plan with intentional commits/
pushes, agreed staging2 build/deploy/rollback work and up to ten full Meteor
invocations including retries on the existing isolated 6 GiB/two-CPU Linux
worker. Section 0 of the plan defines the standing mandate and real decision
boundaries. It supersedes earlier per-batch publication questions, source-only
continuation limits and exhausted historical counters. Preserve those dated
records as provenance. The written plan and this sole queue track the remaining work; the app Goal was cleared by the user on 2026-11-11 and is not recreated.

**Current allowance: 118 total, 117 consumed, 0 reserved, 0 generally available,
and 1 separately restricted to the earlier `/health` batch.**

Slot 113 passed for exact source `8e3a0a484d146ce85b9733d6065a9d2806296e82`
from 02:25:38 to 02:27:46 UTC on November 27 (November 26 local). The operator
authorized it by continuing after the request for one fresh run of this commit.
The isolated 6 GiB/two-CPU Linux worker reused the dependency image. It recorded
1,161 server passes and 1,256 Chromium passes, 15 and seven pending respectively,
and zero test or hook failures. Worker cleanup completed. The retained receipt
`/var/tmp/mofacts-integration.cMFkOXtc/results/native-verification.json` has SHA-256
`1d9b3bc04c62d26fd689f1abbc71054c6489845b41d0fa7e82c6636e720bf3ea`.

Slot 112 passed for exact staging2 remediation source `461dc2a5ed1ef88454df49e986fe7a7171158c31` from 01:13:16 to 01:15:22 UTC on November 27 (November 26 local). The isolated 6 GiB/two-CPU worker reused the prior dependency image and recorded 1,161 server passes and 1,256 Chromium passes, 15 and seven pending respectively, and zero test or hook failures. Verified cleanup completed. The retained receipt `/var/tmp/mofacts-integration.jb8ErRZ3/results/native-verification.json` has SHA-256 `b9bd8c3c6a009cb34b54b91ac62aa152802d081589db7a67749e50f23ddb9131`. The separate operator Security gate passed all four jobs. The source test now checks the exact manifest and lock, replacing the stale inline command assertion that failed on slot 111's commit.

Slot 111 passed on exact staging2 remediation source `a2921f7a7948b3ff3908ab96484f8f3429abceb4` from 01:01:21 to 01:03:32 UTC on November 27 (November 26 local). The isolated 6 GiB/two-CPU worker recorded 1,161 server passes and 1,256 Chromium passes, 15 and seven pending respectively, and zero test or hook failures. The app lock change required a new hashed test image. The worker verified the source and isolated mounts, removed its generated files and job resources, and retained `/var/tmp/mofacts-integration.MfaC6d1c/results/native-verification.json` with SHA-256 `e27cb2d9bc243e61910a55690a38eb31abd48f148761027823d69121d8552a6a`. The exact Meteor result precedes the separate image scan and staging2 deployment gates.

Slot 110 passed on exact source `e67e7f141b1d99b48aed39c8d4fe1330a8189ee6` on November 26, 20:14:47–20:16:59 UTC. The isolated 6 GiB/two-CPU worker recorded 1,162 server and 1,258 Chromium passes, 15 and seven pending respectively, and zero test or hook failures. Independent readback matched the new first-Google-owner case `268b0e0cd5fc58a7cbbb630e233f9b8a827a977d711347823143f7c25d15704f` to `passed` in the receipt-bound report. The worker reused its image, removed job resources and generated files, and retained `/var/tmp/mofacts-integration.SjknSfOB/results/native-verification.json` with SHA-256 `d78f2e9a81ca735d7fd9f1f179434c79a5b2cd4d2cff37d69d787cb10fce0890`.

Slot 109 passed on exact source `f270b404550d7250752d8fabb6a9b6611c773ad4` on November 26, 19:20:17–19:22:29 UTC. The isolated 6 GiB/two-CPU worker reused its existing test image. Server 1,161 passed and 15 pending. Chromium 1,258 passed and seven pending. Zero test or hook failures. The receipt and executed account-collision regression case `67399bca69a6c93c99bf28cda5411ad6ad5b89751aee145ec1f374a60ba46466` matched the retained results. Receipt `/var/tmp/mofacts-integration.iBYJLJKA/results/native-verification.json` SHA-256 `80e2ab6b60bb8ad2e12c321c514595915af4e0fe9da12fb883ee1754a4f57427`. Verified completed cleanup, zero job containers, volumes or network, and removal of generated dependencies and build files. The first preparation stopped at the root-owned source capture, completed cleanup and consumed no invocation. The successful run used the same local Docker operator identity as slot 108.

Phil authorized up to five more Meteor invocations for the staging2 release as needed. Slot 108 passed on exact published candidate `e9d14a25b21eaece8cea377c787052e7896d0bfe` on the existing 6 GiB/two-CPU worker. The suite recorded 1,161 server and 1,256 client passes, zero failures, 22 pending cases and zero hook failures. The installed staging receiver's signed catalog v2 case passed. The pinned tool image was reused. Exit status and resource checks confirmed cleanup, and the results remain in `/var/tmp/mofacts-integration.hoQ7qKKy/results`. The Meteor result SHA-256 is `dd6a0e4319440f75a2f05d276ddcd5d15ba693ce565d603ef6e1c231887e7a1a`.

The later five-run closeout allowance is numbered 114-118 here to reconcile the
parallel branch ledger with main's already consumed slots 108-113. The retained
job directory names keep their original branch-local labels.

Slot 114 ran exact V3 closeout source
`f7d1206b03f3005dd55418466b87fde266d99cf7` in
`/var/tmp/mofacts-integration.V3F7D1206B`. The suite passed 1,165 server and
1,256 Chromium tests with 15/seven pending and zero failures/hooks. Cleanup
completed. Qualification failed closed because seven synthetic proof IDs had no
installed runtime surfaces; this receipt is not qualification evidence.

Slot 115 ran exact correction
`4d91a0c8ecb6e202c894b15253fe84a898ec5759` in
`/var/tmp/mofacts-integration.V3A875D619`. The suite passed 1,165 server and
1,256 Chromium tests with 15/seven pending and zero failures/hooks. The source
composer then rejected the modified-target case's incorrect owning-suite label;
the run is not source-bundle qualification.

Slot 116 passed exact published commit
`e89e10eb843ebbdc05c52b430e78d43b61cb2f6b` from 18:56:34 to 18:58:42 UTC.
Native receipt SHA-256
`90f872dadf4d8f79309ecb75897ea45ab943ee648cc80d9d4a92dbe8dc429dee`;
source snapshot
`70225db9835262e39854d3659d40819bf504461087e9870c8d7a8f2199d3192b`;
255-case bundle
`ee4ee9acbf871320bf9798f9944af07c37d06e0d852e6383376aea96129d8c3b`.

Slot 117 passed exact published commit
`41e02b2ed3b66256331e930c4dd02e1b1e3e7141` from 20:19:50 to 20:21:55 UTC.
Server recorded 1,165 passed and 15 pending; Chromium recorded 1,256 passed and
seven pending, with zero failures/hooks. Native receipt SHA-256
`40261493d95d4c8d7f0be144cb43937732724f000c9f055d82a354d553b1391a`;
source snapshot
`cbe3a8d1f8f6ef2bc6d26aa4c8bf75507b9f8761bbe7971526f5cb4f8dc460f7`;
255-case bundle
`741a6ae2b65dca1585c12ae9b47b4100978e06d316fbe21dcf66154c314aad9b`.
Cleanup completed; retained job
`/var/tmp/mofacts-integration.V3C41E02B2`.

Slot 118 passed exact combined release candidate
`248858525c0cd78d67a9c257c1584bc868c2cf90` from 23:48:04 to 23:50:13 UTC
on November 27. The isolated 6 GiB/two-CPU worker reused its tool image and
recorded 1,167 server passes and 1,258 Chromium passes, with 15/seven pending,
zero failures and zero failed hooks. Exact source snapshot SHA-256
`661cf59c2367fe26d8c23d35412e095ffc29afee0218087c2fcf65dc81cd8121`;
native receipt SHA-256
`1188f160e080aa223b72d1c8888faab7dc258de1a106de42b379da8f8a44fe4d`.
Cleanup completed with exit zero. Retained job
`/var/tmp/mofacts-integration.RELEASE24885852B`.

Slot 107 passed on exact receiver candidate `946af9ac415b105f1ed7c1fe0c0cf3f73f0410e8` on November 25, 17:05:04–17:07:11 UTC. Server 1,160 passed and 15 pending. Chromium 1,256 passed and seven pending. Zero test or hook failures. The server receiver case ID `de861bceccf65ec6bda886fb03891dee72036aceed922bcfd6c462f6249e468c` passed in the receipt-bound run data. The existing 6 GiB/two-CPU worker checked 266.9 GiB free on C: and 13.7 GiB available guest memory and reused its pinned tool image. Cleanup verified exit 0, absence of job-labelled containers, volumes and network, and removal of generated dependencies and Meteor build state. Retained job `/var/tmp/mofacts-integration.egvE7ZsC`, native receipt SHA-256 `1a1d86ac2c56cb0b93a911973cc6726bc13db9d5d5c06743afb575aecd0f56c2` and startup registry SHA-256 `4b5166a10a00a09e383571a550945947d36e595fa19c7a3b1290b2cf9dfd8f63`. The verified source bundle is in `tmp/mofacts-qualified-build-jhqeIp/verification-bundle.json` under the retained job.

Slot 106 passed on exact published commit `0dd5da2e36fdcee55a3bc4b0d97372029ae1e574`, 14:16:00–14:18:06 UTC November 25, using the existing isolated 6 GiB/two-CPU Linux worker. Server 1,159 passed and 15 pending. Chromium 1,256 passed and seven pending. Zero test or hook failures. Windows had 267 GiB free and the Linux guest reported 13.7 GiB available memory. Use a local Git bundle for the committed checkout if the Windows filesystem ownership check affects direct WSL fetch. The changed package script changed the worker's exact image tag, and the build reused its cached toolchain layers. Retained job `/var/tmp/mofacts-integration.6gIXQUjt`. Native receipt SHA-256 `591813de64bf553aa303ccc43e5357f37763352acc9c12b6a5ea34a97e716c58`. Installed registry SHA-256 `4b5166a10a00a09e383571a550945947d36e595fa19c7a3b1290b2cf9dfd8f63`. Independent cleanup readback confirmed exit 0, no labelled test containers, volumes or network, and removal of installed test dependencies, local Meteor state and generated build files. The capture workspace and results remain. The source composer needs the worker's original `TMPDIR` at `/var/tmp/mofacts-integration.6gIXQUjt/tmp`; with that setting it verified the retained capture and wrote the bundle under `mofacts-qualified-build-JQzJYt`.

Slot 105 passed on exact commit `9ed515de8814cbcff3da9735eb870e6f5a0ced9b` on the existing 6 GiB/two-CPU isolated Linux worker. This commit includes all 26 reviewed SPARC changes and the previously published audit assembly. Server 1,159 and Chromium 1,256 passed, zero failures or failed hooks, 15/seven pending respectively. The tool image was reused and cleanup completed. Worker job `/var/tmp/mofacts-integration.K1SyNsIV`. Its native receipt SHA-256 is `9927e72857b6054983be3874739afb8f0c9639eca8e67607f2c80ed8137736a2`. The bound startup registry SHA-256 `4b5166a10a00a09e383571a550945947d36e595fa19c7a3b1290b2cf9dfd8f63` equals slot 104's retained inventory.

Slot 104 passed on dac554f2. Server 1,164 passed and 15 pending. Chromium 1,255 passed and seven pending. Zero failures or hook failures. Native startup registry SHA-256 `4b5166a10a00a09e383571a550945947d36e595fa19c7a3b1290b2cf9dfd8f63`, bound by receipt `/var/tmp/mofacts-integration.M2Gpi0Wu/results/native-verification.json` SHA-256 `a660d2befd8fff98a8aa845a587df8546cd6187a047a7b4096c0e681a7df3e3d`. The build command initially rejected digits in its own `--native-receipt-sha256` option. Fixed its parser and reused the exact retained source and receipt for composition. Expected production registry digest `1fec1fc446a3f370cb43cbaaa8a4e26a804c9c21689489b045f857fd35d73046` and canonical composed bundle digest `f4c91227bd42492291f84681e0132977afbfa8700012c3008de02234aea74daa`. The real Docker source-observation stage accepted the bundle without another Meteor invocation. Positive stage log SHA-256 `a616d3f9078e6e914f5cc489c7ac28ea06eb9322b5c5bebcc8f0ad07de2e2c93`.

The operator authorized up to five additional batched Meteor invocations for the remaining audit work (slots 102–106), including retries. Slot 103 passed on d9a01967. Server 1,164 passed and 15 pending. Chromium 1,255 passed and seven pending. Zero failures or hook failures. The exact retained native receipt and run matched all 248 declared integration cases. The worker reused its tool image and removed the temporary services and cache. Receipt `/var/tmp/mofacts-integration.25Vm4GO3/results/native-verification.json` SHA-256 `ebaaad9aba6917102f390c29ddfc4b95d75ac95df629c124ec97bc1f7e36a9ba`. The actual Docker source-observation stage also passed on that captured commit without an optional proof file. Build-stage log `/var/tmp/mofacts-integration.25Vm4GO3/results/proof-stage.log` SHA-256 `256a5eb106b03cd36ffe21382f6b278f8c2c822d2fc1c0a91a11d7f98d28f961`. A second invocation of the Docker stage with a declared digest and no file correctly refused to embed proof. Log SHA-256 `f3e6df23d41695a59f6a99da21888dd2eead6d17084c0ec21dc11150252203f9`.

Slot 102 consumed on 6ec871ba. The isolated worker reused the tool image, but its synchronous read-only probe failed with `ERR_REQUIRE_ASYNC_MODULE` before application tests started. No passing source receipt was generated. Cleanup completed. Retained log `/var/tmp/mofacts-integration.YwO1UrtQ/results/meteor.log` SHA-256 `18f871109ed255eee4aa2ed9d341c3312956322f01b570088031b7a09c80806e`. The correction makes the new Docker entry point safe to import synchronously and adds a regression for the existing probe.

The operator authorized up to five additional batched local Meteor integration invocations, including retries, for the remaining security-audit work (slots 92–96). Reserve each invocation here before starting the suite and record its outcome afterward.

The operator authorized up to five additional local batched Meteor invocations on 2026-11-24 (slots 97–101), including retries. Slot 101 passed on c57f4f5d. Server 1,164 passed and 15 pending. Chromium 1,255 passed and seven pending. Zero failures or hook failures. Both installed inventory cases passed, the worker reused its tool image, and cleanup completed. Receipt /var/tmp/mofacts-integration.h9GHPb3Q/results/native-verification.json SHA-256 a866dce8cf139d587eff5224fa121a897c121ddbdc01e9223b7fbc26e98ad7bd. This exhausted the prior general allowance.

Slot 100 ran on ea33327c. Server 1,162 passed, one failed and 15 pending. Chromium 1,255 passed and seven pending. The startup coordinator returned a sealed inventory and matching digests. The test compared 19 named publications to the total of 21, which includes two defaults. Worker cleanup completed. Retained result /var/tmp/mofacts-integration.KwfKPo5Y/results/meteor-run.json SHA-256 88dbbaf4eb8783afff69f40477a76f1d0633aa9ad827c455ae3283f3b0e0a5ba.

Slot 99 passed on f99a5d12. Server 1,160 passed and 15 pending. Chromium 1,255 passed and seven pending. Zero failures or hook failures. The native Accounts ownership test ran and passed. Tool image reused and cleanup complete. Receipt /var/tmp/mofacts-integration.uzmvSJfk/results/native-verification.json SHA-256 4442205c45cb4891ec463e79d3f6bc3d16e0ba8180d775d76de426dca381f17a.

Slot 98 passed on 6be07c80. Server 1,159 passed and 15 pending. Chromium 1,255 passed and seven pending. Zero failures or hook failures. Both audio authorization cases passed with stubbed provider responses. The worker reused its image and completed cleanup. Receipt /var/tmp/mofacts-integration.7y8QyG4q/results/native-verification.json SHA-256 5b00d16293eed2878d3eeb820b146a3a98580c81213521641f276df7d032f9c8. An earlier preparation attempt hit a Docker Hub TLS timeout while acquiring MongoDB and cleaned up before invoking Meteor. It did not consume another slot.

Slot 97 passed on f3aaf7f7. Server 1,158 passed and 15 pending. Chromium 1,255 passed and seven pending. Zero failures or hook failures. The corrected copy regression and all targeted method tests passed, and cleanup completed. Receipt /var/tmp/mofacts-integration.s7uyz1Ak/results/native-verification.json SHA-256 937e6c18b815a1bab9c119fb11ab87bb6ff7293e062d00ebbbf4be631bd27bb1.

Slot 96 ran on b515f33b. Server 1,154 passed, one failed and 15 pending. Chromium 1,255 passed and seven pending, zero hook failures. The copied condition family and its shared media survived original-package deletion. The standalone fixture omitted the first copy from later name checks because it deleted that copy inside the loop. Worker cleanup completed. Retained result /var/tmp/mofacts-integration.IvC66HSw/results/meteor-run.json SHA-256 877c85e61538d6aeafcab134675c6890f6f44257296cab74af37c6067f94ac49.

Slot 95 passed on eecebf89. Server 1,154 passed and 15 pending. Chromium 1,255 passed and seven pending. Zero test or hook failures. The worker reused the tool image, completed cleanup and wrote exit status 0. The outer PowerShell wrapper's trailing carriage return affected only its final checksum command. Separate read-back verified receipt /var/tmp/mofacts-integration.4C7RVJkO/results/native-verification.json SHA-256 7428ed0d7c113946768af40cc8229b9074d53b138d8f986e2f31e5a53642215b.

Slot 94 passed on bc2e5d37. Server 1,153 passed and 15 pending; Chromium 1,255 passed and seven pending. Zero failures or hook failures. Same test image as slot 93; cleanup complete. Receipt /var/tmp/mofacts-integration.qvRirbpe/results/native-verification.json SHA-256 b9d679e02d424c35af87a78f903ecafddba2eeab521363149c4a77d139e3e748.

Slot 93 passed on 8909b9d2. Server 1,153 passed and 15 pending; Chromium 1,255 passed and seven pending. Zero failures or hook failures. Cleanup complete. Receipt /var/tmp/mofacts-integration.lhrn28Vi/results/native-verification.json SHA-256 20a285d7588241990e473ba22274f8bdd44343b08ea0a1bb2e488806a897604d.

Slot 92 passed on 8c7b29d5. Server 1,149 passed and 15 pending; Chromium 1,255 passed and seven pending. Zero failures or hook failures. Cleanup complete. Receipt /var/tmp/mofacts-integration.GKsHbSWy/results/native-verification.json SHA-256 5c788df3481609ca1b9862cb763250d12e6ed9978d2628030d24286388b27a84.

Slot 91 passed on 2793fd03. Server 1,148 passed, 15 pending; Chromium 1,255 passed, seven pending. No failures or hook failures. Test image reused and cleanup complete. Receipt /var/tmp/mofacts-integration.03y2PuTt/results/native-verification.json SHA-256 1ae53e7ea50e8363374129a91f732e9eb5e3b9c078f9f3aa98a325c9371163b3. The five-run general allowance is exhausted.

Slot 90 passed on a30c29a2. Server 1,143 passed, 15 pending; Chromium 1,255 passed, seven pending. No failures or hook failures, same tool image as slot 89, cleanup complete. Receipt /var/tmp/mofacts-integration.8Gji2ncw/results/native-verification.json SHA-256 d7ba09913ace171a7dc907422ceef2f2d05debbe592cefec86d5f802643f650d.

The operator authorized five general Meteor invocations (slots 87–91). Slot 87 passed on 3ab1d831 with 1,138 server and 1,255 Chromium passes, zero failures or hook failures and 15/seven pending. Cleanup complete. Receipt /var/tmp/mofacts-integration.VlvKga6d/results/native-verification.json SHA-256 8c076138c0df5ba029917ee9bf64e905ae5cc63f9d9eade530f893bba727e500. CSV account import accepts no course identifier and writes no section membership. Joining a section separately records membership in SectionUserMap. The operator approved skipping existing accounts. Roster changes are pending installed verification. Correction: harrison:papa-parse@1.0.6 installs its parser only in the browser. Slot 88 on fc2cadcf failed the installed import with csv-parser-missing; the earlier ledger description incorrectly assumed a server export. Server 1,140 passed, one failed, 15 pending; Chromium 1,255 passed, zero failed, seven pending. Cleanup complete. Retained meteor.log SHA-256 221a009d6788f7644f929aa58e15ec1945982476fbd9a1cf678d202a97985bb8 at /var/tmp/mofacts-integration.zei1g7SD/results. Hold the roster and progress batch for a passing combined run. The operator selected one current contact per account for admin news drafts; the operator also approved replacing the client-only wrapper with npm papaparse. Slot 89 passed on 890c25ed. Server 1,142 passed, zero failed, 15 pending; Chromium 1,255 passed, zero failed, seven pending. No hook failures. Cleanup complete. Receipt /var/tmp/mofacts-integration.7jQXOHc6/results/native-verification.json SHA-256 8de02e22aec79da31516ae62d21c78306ba0a9451c46ae92812ff71e2fd20b13. The installed importer exercised a quoted comma, duplicate rows, reimport, complete existing-account preservation and section membership.

The operator authorized five additional general Meteor invocations (slots 82–86). Slot 86 failed on 787d3e69. Server 1,107 passed, 31 failed and 15 pending; Chromium 1,255 passed, zero failed and seven pending. Cleanup complete. Retained meteor.log SHA-256 00d7e848766e8838f8143386ad7bd830a9b49430d445eb5d9ac990efce197e41 at /var/tmp/mofacts-integration.W8ukSzXF/results. The catalog binding referenced the ordinary method table; its handler is registered in the asynchronous table. The correction binds all eight to the combined table submitted to Meteor. All eight remain pending runtime verification; a new general run allowance is required. Slot 85 passed on 8a847a07: 1,137 server and 1,255 Chromium passes, zero failures or hook failures, 15/seven pending. Cleanup complete. Receipt /var/tmp/mofacts-integration.s6GQ1Qf8/results/native-verification.json SHA-256 5dfbb6f524e6cd93f702eb0ff9dc48b3bc3fd9695cdd6c44e0942ba982e6b3c3. Slot 84 passed on b4e52539: 1,135 server and 1,255 Chromium passes, zero failures or hook failures, 15/seven pending. Cleanup complete. Receipt /var/tmp/mofacts-integration.hN2KJvZA/results/native-verification.json SHA-256 a1992cfc95622ddda4f5fbf899a9a64cddb92735e68bb79917ffa7e00989225c. Slot 83 passed on 1fba6429: 1,134 server and 1,255 Chromium passes, zero failures or hook failures, 15/seven pending. Cleanup complete. Receipt /var/tmp/mofacts-integration.JOmyC7Hg/results/native-verification.json SHA-256 508f95c153e0b210b2dc1025db3630fbcc232793310716d427ee01961b6d8472. Slot 82 passed on 9482fab8: 1,133 server and 1,255 Chromium cases passed, zero failures or hook failures, 15/seven pending. Cleanup complete. Receipt /var/tmp/mofacts-integration.4hGSjLXg/results/native-verification.json SHA-256 d017f14d6f3d141f85a3282402c99e04d1f7ea82eaecb7d7b00c829cd9c289fc.

The operator authorized five additional general Meteor invocations (slots 77–81). Slot 81 passed on 30747c2c: 1,132 server and 1,255 Chromium passes, zero failures or hook failures, 15/seven pending. Cleanup complete. Retained receipt /var/tmp/mofacts-integration.f7ylj0hv/results/native-verification.json SHA-256 0071a0ef406fd1f27cb08ea66f74481c5eaaa6e696ee60d77705a8d5a5f1fe82. Slot 80 passed on 088e2dd4 for the five direct retirements: 1,131 server and 1,255 Chromium passes, zero failures or hook failures, 15/seven pending. Image reused and cleanup complete. Retained receipt /var/tmp/mofacts-integration.qgxoFVJC/results/native-verification.json SHA-256 4d79161aa7845e6006166e9051e3b270d4e218fa668636dab8fd93c15dea63be. Slot 79 passed on c5b0ef36: 1,133 server and 1,255 Chromium passes, zero failures or hook failures, 15/seven pending. Image reused, cleanup complete. Receipt /var/tmp/mofacts-integration.3GfbBL3v/results/native-verification.json SHA-256 09d6a8c7b57fc0b14a004091360162aa8409420f1e2197f921f9d2020622066c. Slot 78 passed on 4b1fd841: 1,133 server and 1,255 Chromium passes, zero failures or hook failures, 15/seven pending. Image reused, cleanup complete. Receipt /var/tmp/mofacts-integration.1HQGDSJp/results/native-verification.json SHA-256 ac210b203f4fd3bf55595ecbc7550465042af2af6e64fe40e4c9d129fa447b5f. Slot 77 passed on 4bd1d887. Native Meteor recorded 1,132 server and 1,255 Chromium passes, zero failures or hook failures, 15 server and seven client pending. Test image reused and cleanup complete. Receipt /var/tmp/mofacts-integration.XmFwVm6d/results/native-verification.json SHA-256 a142bec1883da75be27e38820452452ec95f6c3d5d9b223ef06ed856fa80877c.

Slot 76 passed on d69a8e43. Native Linux Meteor recorded 1,131 server and 1,255 Chromium passes, zero failures or hook failures, 15 server and seven client pending. All six new bulk deletion cases passed. Image reused and cleanup complete. Receipt /var/tmp/mofacts-integration.mwMXZFwv/results/native-verification.json SHA-256 ab4597cc3409d19bfab6f3a516709052148eeef7b4d46e20260ea80e91a0a18f.

Slot 75 passed on 6eeacab2. Native Linux Meteor recorded 1,125 server and 1,255 Chromium passes with zero failures or hook failures, 15 server and seven client pending. Both new media-list cases passed. Reused the test image; worker cleanup complete. Receipt /var/tmp/mofacts-integration.RzVA8XS8/results/native-verification.json SHA-256 9320c6c33fade091b5387208986f3d84d171251d74c3d5f49f3afcd51198474c. No deployment or live browser acceptance in this batch.

Slot 74 passed on 169d4543. Full local Linux Meteor suite: 1,125 server and 1,253 Chromium passes, zero failures or hook failures, 15 server and seven client pending. The archive tests covered first upload, collision, byte preservation, commit, rollback, cancellation and export rebuilding. Image reused; cleanup complete. Receipt /var/tmp/mofacts-integration.HbRyBP1p/results/native-verification.json SHA-256 6dea8010de4396101c3022dac3b5b8a8096987fc2cfa36341cd3448cfed5b01e. No staging deployment or interactive editor acceptance in this batch.

Slot 73 passed on e0f76f7a. Native Meteor recorded 1,125 server and 1,251 Chromium passes, zero failures or hook failures and 15/seven pending. Verified both owner methods absent, owned-lesson listing, the exact selected lesson response mapping, owner/shared stimulus-file reads and denial for anonymous and unrelated callers. The asynchronous denial regression passed. Image reused and cleanup complete. Receipt /var/tmp/mofacts-integration.0iGWmB7b/results/native-verification.json SHA-256 0983523ccef98c9371acaf5defa6a24207bec85b44e6c184c3eb12633618734a.

Slots 72–76 authorized November 23. Slot 72 passed on 99231f29: 1,124 server and 1,251 Chromium passes, zero failures or hook failures and 15/seven pending. Verified the absence of all three retired names and four package helpers, and presence of active package save, confirm and guarded response lookup methods. The logo-save handler and its internal icon generator also matched their parent revision in a separate source check; no new icon was rendered. Worker image reused and cleanup complete. Receipt /var/tmp/mofacts-integration.Y22oeiXp/results/native-verification.json SHA-256 e694f14badbb014390ccbfbd47b5d47a78989a53b55ea058cf7a379deacd9b87.

Slot 71 passed on 7622470c. Native Meteor recorded 1,123 server and 1,251 Chromium passes, zero failures or hook failures, and 15/seven pending. Both bulk cleanup names were absent. Individual package deletion removed only the expected assets in its synthetic regression. Worker image reused and cleanup complete. Receipt /var/tmp/mofacts-integration.tkx56nQH/results/native-verification.json SHA-256 9bb73f1a0b6dfa1a4252a3f66f5e923ba6b25574bf903aa9b0191d14f2213f7d.

Slot 70 passed on 7a38d92e. 1,124 server and 1,251 Chromium passes, zero failures or hook failures, 15/seven pending. The installed registry omitted deleteAllFiles and retained deletePackageFile. Scoped package deletion preserved unrelated media; pending image removal resumed from its receipt. Worker image reused and cleanup complete. Receipt /var/tmp/mofacts-integration.KLdJFZoI/results/native-verification.json SHA-256 adc62cba42536123705c0cd91093a64cc7afd4d88d685d2c143b35941f447e3e.

Slot 69 passed on 46c0cb4f. Native Meteor recorded 1,124 server and 1,251 Chromium passes, zero failures or hook failures, and 15/seven pending. The two retired commands were absent. MongoDB removed a past-retention record while preserving a current request. Valid reset, expired-link denial and replay checks passed. Worker image reused, cleanup complete. Receipt /var/tmp/mofacts-integration.iYbMEt7v/results/native-verification.json SHA-256 0a4162df7858314d1b7f0b794b52b52cb39b3c04790ff1e29809f19d7dde9edd.

Slot 68 passed on 446105eb. Native Meteor recorded 1,123 server and 1,251 Chromium passes, zero failures or hook failures, and 15/seven pending. Worker image reused, cleanup complete. Receipt /var/tmp/mofacts-integration.5HVtcVts/results/native-verification.json SHA-256 646208492250e65fee3230206e5b9629d5e5c657d79621fd7cecde034637dfdb.

Slot 67 passed on a32c1ddb under the November 22 five-run allowance (slots 67–71). Native Meteor recorded 1,121 server and 1,251 Chromium passes, zero failures or hook failures, and 15/seven pending. Worker image reused. Receipt /var/tmp/mofacts-integration.kKH0E13h/results/native-verification.json SHA-256 f31e29832c721a793af2feb970cec9638e41e0c279bf2c204410fe0c5e7cc469.

Slot 66 ran on 8fc56cde. Both enrollment cases passed: the installed join succeeded with a saved membership and no recipient; a rejected delivery was recorded without private details or a duplicate email on repeat join. Native Meteor reported 1,120 server passes and one failure, 1,251 Chromium passes, 15/seven pending, zero hook failures. The course owner fixture omitted the required course timezone, so its creation/transfer result is unverified. The correction supplies the timezone and asserts the specific rejection reasons. The image was reused and cleanup completed. Receipt: /var/tmp/mofacts-integration.NJkkxrzx/results/meteor-run.json SHA-256 91d0f9af1552191e2095871dd53c3b75fe76e5763dbd852b05c6b89c2ea94f2a.

Slot 65 passed on 1791151a. Native Meteor: 1,118 server and 1,251 Chromium passes, zero failures or hook failures, 15/seven pending. Confirmed the installed due-date enrollment rules, transactional section rename/deletion and stale-edit rollback, reuse of the original invitation IDs, membership and cache handling, and the rendered Blaze editor payload. Image reused and cleanup complete. Receipt: /var/tmp/mofacts-integration.8JGswhjU/results/native-verification.json SHA-256 326c19c452a9b936d87560dfb2754acfe6ce852f5c2ab986aec144e31380d56e.

Slot 64 passed on eef7208f. The installed assignment editor and save, progressive retention and launch, teacher-directory scope and exact fields, and direct invitation all passed. Native Meteor recorded 1,117 server and 1,250 Chromium passes, zero failures and hook failures, and 15/seven pending. Image reused and cleanup complete. Receipt: /var/tmp/mofacts-integration.EM58eIYu/results/native-verification.json SHA-256 5c0ba741659f719336309085a3cf409015f19d63df38e03eb9d7d30fe00756d1.

Slot 63 ran on 3ba206ff on November 22. The direct invitation browser case passed. Native Meteor reported 1,115 server passes and one failure, 1,250 Chromium passes, 15/seven pending and zero hook failures. The genuine teacher-role assignment case failed because alanning:roles 4.0.0 also applied the supplied user projection to the role assignment query, omitting user._id. The corrected call supplies user fields in the separate third argument. A focused test against both installed package functions confirmed the corrected projection with synthetic collection adapters. The directory correction passed in slot 64. The worker reused its image and completed cleanup. Receipt: /var/tmp/mofacts-integration.fKqZrpG6/results/meteor-run.json SHA-256 c8b8dab71a7aa4e04ddc2d686b7dde16b3e53fd219d6cdf2b80afd7d5d21ed28.

Slot 62 passed on e0ff19e6 on November 22. The installed registry excluded all five additional retired commands. The corrected ordinary-account and resumed passwordless study-session cases both passed. Native Meteor recorded 1,115 server and 1,249 Chromium passes, zero failures or hook failures, and 15/seven pending. The existing worker image was reused, the worker exited 0 and cleanup completed. The outer PowerShell-to-Bash launcher reported a trailing carriage return after worker completion; the retained worker status and native verification receipt confirm the result. Receipt: /var/tmp/mofacts-integration.n19jUhUq/results/native-verification.json SHA-256 580e9708e908dfd0243e3e47eeda4e0002df87d5efea30100b94c2dacc2779dd.

Slot 61 ran on 1b793608 on November 22. Native Meteor recorded 1,119 server passes, one server failure, 1,249 Chromium passes, 15/seven pending and zero hook failures. The course command and helper absence case and all four instructor reads passed. The new learner snapshot test manually bound a connection without an Accounts login token, so it was not recognized as a study session. The correction moves the denial assertion to the existing authenticated passwordless DDP session. The correction passed in slot 62. The worker reused its image and cleaned up. Retained failure receipt /var/tmp/mofacts-integration.aAuLRzsn/results/meteor-run.json SHA-256 a91639347dd73b0a4659265f39b781f95d1ea7f78c27d5a8719654026c9b2583.

On November 21 Phil authorized five further general Phase 3 Meteor runs. Reserve only for a committed combined batch.

Five further Phase 3 invocations authorized. Slot 55 consumed and passed on aa9b3a23 on local Linux: 1,110 server and 1,249 Chromium passes, zero failures or hook failures, 15/seven pending. The installed upload metadata test passed, the image was reused and cleanup completed. Receipt /var/tmp/mofacts-integration.8JmdlPj9/results/native-verification.json SHA-256 fbf0d6e5b81b8c67bc9bdddbbe0f08f6dddd52b1392726874283af9446811320. Slot 56 passed on 16e80e31 on November 22. Native Meteor verified 1,114 server and 1,249 Chromium passes, zero test or hook failures and 15/seven pending. The direct settings and progress denials, normal save, passwordless reconnect and SPARC publication cases passed. The worker reused its image and cleanup completed. Receipt /var/tmp/mofacts-integration.L3eVK7aO/results/native-verification.json SHA-256 7fd92f4b46a48d8e678777bf491f3ba0daf46280fe1080ea8e750f39aff83cdc. Slot 57 passed on 942dc38c on November 22. The installed registry omitted all five retired handlers and retained the active help and speech methods. Native verification recorded 1,115 server and 1,249 Chromium passes, 15/seven pending, zero test or hook failures; image reused and cleanup complete. Receipt /var/tmp/mofacts-integration.wT5UTmHu/results/native-verification.json SHA-256 88b14395373b8bea2591d397a26926360c2bae1a62f15f02a24d27045d527433. Slot 58 passed on 1de93329 on November 22. Native Meteor recorded 1,116 server and 1,249 Chromium passes, 15/seven pending and zero test or hook failures. The installed SSO policy and synthetic provider credential separation cases passed, including the account email update. The worker reused its image and cleanup completed. Receipt /var/tmp/mofacts-integration.4dB9SG16/results/native-verification.json SHA-256 1d386f2db9bf1b25c8fce5508522d03dfe4dc9ee7ece39ea5d52aacd171e3eed. Slot 59 ran on 18fae3b1 on November 22. Native Meteor recorded 1,116 server passes, one server failure, 1,249 Chromium passes, 15/seven pending, zero hook failures. Course revocation/reassignment, stale list denial, separate sharing, course asset snapshot and passwordless reconnect passed. A newly shared asset was missing in a subsequent subscription because the independent permission cache still held the preceding result. The worker reused its image and cleaned up. Failure receipt /var/tmp/mofacts-integration.V3RMadWI/results/meteor-run.json SHA-256 4f58498cd21872e42d31c15f5e8af4847cc7e2bc6fcf82145694b6ff03977e99. Slot 60 passed on 32b671dc on November 22. The fresh local Linux run recorded 1,117 server and 1,249 Chromium passes, 15/seven pending, zero test or hook failures. The installed eligible-file, current course-only metadata, course-access lifetime and passwordless return cases all passed. Worker image reused, retained receipt /var/tmp/mofacts-integration.L00dJY9q/results/native-verification.json SHA-256 83ab6eab3741a272c93fbce9d313e9450ac9968053ff9ce605e7bf2b35b6ee59, cleanup complete. No general tests remain authorized. The earlier health-only allowance remains separate.

Slot 54 consumed and passed on 2246fbbd on 2026-11-22, 18:21:30 to 18:22:49 UTC. Native Meteor recorded 1,109 server and 1,249 Chromium passes, zero test or hook failures, and 15/seven existing pending. Both the ZIP-content/cache test and the MongoDB intact-family credential transfer test passed. Identical source observations, retained results and generated-directory cleanup verified. Existing worker image reused. Receipt /var/tmp/mofacts-integration.4dRYQM7h/results/native-verification.json, SHA-256 dc07bd955e7b68358f23a3977b7ba0f88aa7fd84552aa8f805573b605abc3a7d. Full typecheck and lint passed (324 surfaces), as did 369 focused regressions and 172 source-security tests on Linux. Windows source checks could not reach WSL from the restricted process. The Linux run used a process-scoped Git ownership exception for the exact shared checkout.

Slot 53 consumed and passed on e2099adf on 2026-11-22, 18:03:53 to 18:05:15 UTC. The named lesson-copy provider-key regression ran in Meteor. Server 1,108 passed and 15 pending. Chromium 1,249 passed and seven pending. Zero failures and zero hook failures. Both source observations matched. The repaired worker reused image sha256:18975f65e74d445f4a96f49cbafdb00ca7c9895f15a3c4dfe6f96a333d701ca8. C: had 327.48 GiB free before preparation and 323.53 GiB before execution. Full logs, suite evidence and receipt remain in /var/tmp/mofacts-integration.ycRVSZDb/results. Native receipt SHA-256 5cd33cb179d30d23b165049c734c1b730887ef55cf112e0b34011b07f94be80e. Verified removal of the three generated directories and absence of labelled job containers, networks and volumes. The next policy decision covers package exports and ownership transfers.

2026-11-22 local worker storage follow-up. Offline Windows compaction of the Docker and Ubuntu-MoFaCTS disks completed. C: free space rose from 18.78 to 327.53 GiB. The four previously running container identities were verified after restart. Docker listed 27 volumes. The older 15-container inventory differs from the four entries visible after restart. The cause of that inventory change is unverified.

The maintained worker now checks available space before preparation and execution, reuses the tool image by its six build inputs and cleans generated dependencies and build output after failed preparation and terminal runs. The retained image for e2099adf was verified against its original build context and tagged for reuse. Linux lifecycle regression passed for identical and changed inputs, successful execution, setup and execution failures, and low Windows space. Four receipt tests passed. Lifecycle tests used a simulated engine. Slot 53 was still unconsumed at that checkpoint.

Earlier slot 53 reservation for e2099adf. Typecheck, lint and 453 source-security checks passed (seven skipped). Worker preparation stalled before the Meteor invocation with 6 MiB free on the Windows system drive. Stopped this preparation and inspection WSL clients. Guest cleanup was not confirmed. Removing the imported source bundle and five reproducible bundles from completed runs restored 186 MiB at the last check. Native acceptance and publication are pending disk recovery. Follow-up cleanup reclaimed 867 MiB from 29 additional Windows test-source bundles with matching Git identities, published commits and ledger records. Both staging recovery bundles are retained. Windows reported 2,290 MiB free. The Linux filesystem and Docker container-list checks did not return, including a direct Linux-root-directory check. No guest files or Docker objects were removed, no service was restarted, and the Meteor invocation remains reserved.

2026-11-22 follow-up for slot 53: Docker recovered. Removed 41 older local integration tags and five other obsolete local build tags. All 15 containers (four running) and 27 volumes were retained. Docker build cache fell from 73.35 GB to zero and image count from 60 to 15. C: reported 17.78 GiB free afterward; no offline compaction was performed. A read-only staging2 check measured 2 CPUs, 3,836 MiB total RAM, 2,534 MiB available, zero swap and 18 GiB free on the root filesystem. Eight running containers included four JEDM services. The supported worker requires 8 GiB available before invocation. Slots 7 and 8 already recorded staging2 OOM failures. Slot 53 was not invoked on either host and remains reserved pending a suitable remote worker.

Operator resumed local Meteor as the intended future worker; original staging is excluded. Storage recovery before slot 53: removed 174 generated dependency and build directories from 58 completed jobs, each checked against its successful exit record, commit and native receipt. Source snapshots, test receipts, release evidence and the pending job were retained. Free-space increase inside Ubuntu-MoFaCTS was 81.34 GiB. After trim, Docker data VHDX was about 301.66 GiB (41.1 GiB used inside) and the MoFaCTS VHDX about 118.86 GiB (35 GiB used inside). Windows still reported 18.80 GiB available. Offline compaction and service restoration are separate from in-guest cleanup. No Meteor invocation consumed.

Slot 52 consumed on b6483382. Native Meteor passed 12:54:43 to 12:55:52 UTC on 2026-11-22 with 1,107 server and 1,249 Chromium passes, zero failures, 15 and seven pending. Confirmed both named cases for stored-key redaction and owner/shared saves. Source snapshot SHA-256: 958fa0b3c350e66135e60b25526d0fe627b244f88c6990b00c238b653b34f7b4. Full typecheck and lint passed. Source-security checks had 453 passes and seven skips. Wiki 488dd77. Staging2 qualification remains open.

Slot 51 consumed on a371595f. Native Meteor passed 11:59:21 to 12:01:08 UTC on 2026-11-22, with 1,106 server and 1,249 Chromium passes, zero failures and 15 and seven pending. The registry binding, retired subscription, signed-out readiness, runtime lesson, asset metadata, upload/editor permissions and experiment-target cases passed. Source snapshot SHA-256: ec9f79450cda4e98f4b454f4f32debb5072132c1a6017f6321e3527cff9ca123. Typecheck and lint passed; 324 security surfaces. Linux source-security tests: 453 passed and seven skipped. Staging2 qualification remains open.

Slot 50 consumed on 38f1da2e. Native Meteor passed 01:52:29 to 01:53:37 UTC on 2026-11-22, with 1,102 server and 1,249 Chromium passes, zero failures, 15 and seven pending. All three named cases passed: seven retired names, single accessible runtime lesson, and effective due dates scoped to instructor courses. Source snapshot SHA-256: 4f17be0e707f6795144f74a2c4da07fd6105cc76153e6d72d2b82c1f2e8f8557. Typecheck and lint passed; 325 security surfaces. Linux source-security tests: 453 passed, seven skipped. Wiki updated on 1098324.

Slot 49 consumed on 14cdef82. Native Meteor passed 01:40:36 to 01:41:42 UTC on 2026-11-22: 1,100 server and 1,249 Chromium passes, zero failures, 15 and seven pending. The six-name absence and instructor-listing regression passed. Three tests solely for deleted dashboard selector helpers were removed. Source snapshot SHA-256: 35e748467d394675888a321114b48713c544181075ded358f5bb482276137714. Full typecheck and lint passed; 326 security surfaces remain. Source-security suite: 453 passed, seven skipped. Wiki reference updated on 3d43626.

Slot 48 consumed on d65e8e02. The named retirement and retained-listing case passed. Native Meteor passed 23:37:17 to 23:38:37 UTC on 2026-11-21 with 1,103 server and 1,249 Chromium passes, zero failures, and 15 and seven pending respectively. Source snapshot SHA-256: fd04d262c40ffdc7c931a5f90dba3de6219a9ff7d5756b040609e13c67fda14c. Full typecheck and lint passed. Linux source-security checks had 453 passes and seven skips.

Slot 47 consumed on 91d82af1. The exact audio projection and separate dashboard preference read passed. Native integration passed 23:00:20 to 23:01:40 UTC on 2026-11-21 (1,102 server and 1,249 Chromium passes, zero failures, 15 and seven pending). Verified source snapshot SHA-256: e80ff08ac712e5f7cc93906eb46b707749d503fa3df7ddd8c972834a4b0983a7.

Slot 46 consumed on a4df7935. The installed audio save regression passed. Native integration passed 22:22:05 to 22:23:47 UTC on 2026-11-21 (1,102 server and 1,249 Chromium passes, zero failures, 15 and seven pending). Run evidence SHA-256: fac9a89c3b4525ca9bca0d27e5eebc3e6149f07496d4aa6cce00aa8b071b744b.

Slot 45 consumed on 25875f14. The installed preference case passed. Native integration passed 22:08:14 to 22:10:15 UTC on 2026-11-21 (1,101 server and 1,249 Chromium passes, zero failures, 15 and seven pending). Run evidence SHA-256: 54f9232ebaad5e18b142a729f7d5406abc8dddcc19e1defc59386e14ea52912d.

Slot 44 consumed on 9c05b6ee. Both retired logging commands were absent from the installed Meteor registry. Native integration passed 21:53:43 to 21:55:20 UTC on 2026-11-21 (1,100 server and 1,249 Chromium passes, zero failures, 15 and seven pending). Run evidence SHA-256: af8f7f62913ed3439d49032b464a2e698ee478deebc32fcb60ce07c1269087c1.

Slot 43 consumed on b319e0d4. Both retired names were absent from the installed Meteor registry. Native integration passed 15:32:40 to 15:34:30 UTC on 2026-11-21 (1,100 server and 1,249 Chromium passes, zero failures, 15 and seven pending). Run evidence SHA-256: 8d1fcf60a9df972f443b06e427fa1863c2cd3c0317b184f1f86ea6f3ded6f922.

Slot 42 consumed on aecd9d95. Native Linux integration passed 15:05:43 to 15:07:36 UTC on 2026-11-21 (1,100 server and 1,249 Chromium passes, zero failures, 15 and seven pending). Both extended study cases passed. Exact native receipt SHA-256: 8e5bdb55ab3424781b9bc38e889a594d03e5eca021afa5db182a653395db28e3.

Slot 41 consumed on 9d15f8ce. Native Linux integration passed 13:16:38 to 13:18:00 UTC on 2026-11-21 (1,100 server and 1,249 Chromium passes, zero failures, 15 and seven pending). Both named cases passed. Run evidence SHA-256: d83594cdeff15afff3df463b8b9fdd1ec885dd5ae7944119d9bf8e19b0aa2271.

Slot 40 consumed on 16349e26. Native Linux integration passed 11:45:59 to 11:47:09 UTC on 2026-11-21 (1,098 server and 1,249 Chromium passes, zero failures, 15 and seven pending). Run evidence SHA-256: 7b1e0631dc3f8a3430c1bf9103e53c0958f6dd3ace2edc22182b354ad05937c3.

Slot 39 consumed on 0a8722fc. Native Linux integration passed 21:27:04 to 21:28:20 UTC on 2026-11-20 (1,097 server and 1,249 Chromium passes, zero failures, 15 and seven pending). Run evidence SHA-256: 31d976888e285e0cb5a317e5f6560ef38f13c3144925a968f009c9aba04f0667.

Slot 38 consumed on 92e3a04d. Native Linux integration passed at 20:04:19 to 20:06:40 UTC on 2026-11-20 (1,096 server and 1,249 Chromium passes, zero failures, 15 and seven pending). Run evidence SHA-256: 2e72ebe6915a5c5a4f46f09ee282a88619ab21feb6a3a6fff019b058ac339ca4.

On November 20 Phil authorized five more Phase 3 Meteor invocations, with fewer
full runs where related source-checked changes can share one exact-source run.

On November 20 Phil approved five more Phase 3 invocations on the existing
isolated Linux worker, starting with the V2 admin method bindings.

Phil authorized five additional Phase 3 invocations on the same isolated worker after slot 20.

On November 19 Phil authorized up to five further runs for Phase 3 work, including retries, until an important design decision.
Phil approved the sole app download owner and continued use of the three remaining runs as needed.
The original allowance of ten is exhausted. On 2026-11-18 Phil authorized up
to three additional runs on the same 6 GiB/two-CPU worker for the Phase 3 HTTP
baseline and first migration, including a retry if needed.

Reserve before invocation. Record the committed source, private receipt
location, actual start/result and remaining slots here. An exclusive native
worker invocation marker consumes the slot; a preparation failure or a GitHub
job blocked before steps consumes none. Reconcile a reservation against that
marker before continuing. Ordinary failed runs count and may be repaired/retried
within this allowance. Do not import historical invocations into this counter.

| Slot | Source | Execution and result |
| --- | --- | --- |
| 1 | bf37152b2771fe7cd3609e7660429c89c14d4c7b | PASS on 2026-11-11. 1,011 server/1,250 client, zero failures/hooks, 15/seven existing pending. Native receipt retained; cleanup passed. |
| 2 | 7f873ddd4b1d0baf49c6bdd8f24c0270fa019cc8 | FAIL after start 2026-11-11T21:10:00Z: 1,009 server passes/one failed new HTTP test; 1,249 client passes/zero failures, 15/seven pending, zero hook failures. All nine registered admin-denial cases and the V1 record-preservation case pass. The test incorrectly assumed WebApp exposes a Connect stack; corrected to actual HTTP requests against its public listener. Private failed-run evidence retained at phase1-20261105/native-local-v2-activation-7f873ddd. No successful source-after/native receipt is claimed. |
| 3 | 19334b49b16c6f95944a06a47d3cc743920e640a | PASS 2026-11-11T21:30:44Z-21:32:17Z: 1,010 server/1,249 client, zero failures/hooks, 15/seven existing pending. Exact source before/after, isolation, resource and cleanup checks pass. Private receipt: phase1-20261105/native-local-v2-activation-19334b49. Local service uptime is a separate observation. |
| 4 | 1c72734b3f03f9c3b95bbbbab1bd1e1a0ce07140 | PASS 2026-11-11T22:06:49Z-22:08:23Z: 1,018 server/1,249 client, zero failures/hooks, 15/seven existing pending. Shared catalog/outcome cases and all six registered real-Mongo progress-publication cases pass. Exact source/isolation/resources/cleanup pass. Private receipt: phase1-20261105/native-local-authorization-1c72734b. |
| 5 | c99de5d971ab2595e831af4c4378ffed7930ddbe | PASS 2026-11-12T21:20:06Z-21:21:17Z: 1,021 server/1,249 client, zero failures/hooks, 15/seven existing pending. Both new registered comparison cases pass. Exact source/isolation/resources/cleanup and unchanged local services verified. Private receipt: phase1-20261105/native-phase2-comparison-c99de5d9. |
| 6 | f3d21e7403cb3bc54db144aec5b729d38956ddc5 | FAIL: 1,023 server passes/one new reset-fixture failure, 1,249 client passes; 15/seven pending, zero hook failures. Mixed-case fixture email did not match the canonical lowercase reset query. Owned resources removed. Failed evidence: phase1-20261105/native-phase2-reset-f3d21e74-failed. |
| 7 | efa3bd73a75b9df1172e01347498f06a1c5ff3b1 | PASS 2026-11-13T01:25:14Z-01:26:48Z (November 12 local): 1,024 server/1,249 client, zero failures/hooks, 15/seven existing pending. All three registered reset/session cases pass. Source/isolation/resources/cleanup and unchanged original services verified. Private receipt: phase1-20261105/native-phase2-reset-efa3bd73. |
| 8 | fe08499c7d3ed4b415d181445b0b05c257a079a2 | PASS 2026-11-13T13:41:02Z-13:42:18Z: 1,027 server/1,249 client, zero failures/hooks, 15/seven existing pending. All three registered passwordless/catalog cases pass. Exact clean source, actual 6-GiB/two-CPU isolation, original-service uptime and owned-resource cleanup verified. Private: phase1-20261105/native-phase2-protocol-fe08499c. |
| 9 | 9accf938a85d75abdee89ecd821d69ffe7c987b3 | PASS, reconciled 2026-11-15: run 2026-11-13T19:26:12Z to 19:30:30Z; 1,029 server/1,249 client passes, zero failures/hooks, 15/seven existing pending. Both progress-backed return cases pass. Source, isolation/resources, saved service records and exact job resource absence verified. Original receipt: /var/tmp/mofacts-integration.uIoCJYbL/results/native-verification.json; SHA-256 b7119f4c6a525ed05510ac88851bf65d7a424c826a01294702f7ee487915cc53. Native evidence only, not release qualification. |
| 10 | 93b7d444ba2216cf68c9b930a2e51052f7d022bb | PASS 2026-11-18T19:02:02Z to 19:03:18Z. Server 1,019 passes, client 1,249 passes, zero failures or hook failures, 15/seven existing pending. The v2 active/v1 retained case passed. The exact Linux source gate passed 172/172. Original receipt: /var/tmp/mofacts-integration.f2EE5Wh4/results/native-verification.json. The test environment passed isolation proof. The existing local JEDM scheduler had the same container and image with a later start timestamp, and Docker recorded repeated exit-255 restarts continuing after this run ended without an OOM event in the observed interval. Other existing local service records matched. Native test evidence only. |
| 11 | 81f3ed29bc2ff20b455c902494ece3a42a277d2d | PASS 2026-11-18T22:10:29Z to 22:11:43Z. 1,041 server, 1,249 Chromium passes, zero failures/hooks, 15/seven existing pending. All four mounted health cases passed. No owned containers, cache or network remained. The existing JEDM scheduler continued its exit-255 restarts after this run. Other service records matched. Private receipt: /var/tmp/mofacts-integration.7zzDbZD9/results/native-verification.json. |
| 12 | 40f4384f60ea6cc95902e7ac49b4a9eb0e598049 | PASS 2026-11-18T22:17:51Z to 22:19:02Z. 1,042 server and 1,249 Chromium passes, zero failures/hooks, 15/seven existing pending. All four baseline route cases and the new registered-policy case passed. Source capture, worker isolation, resource limits and owned resource cleanup verified. The pre-existing JEDM scheduler continued its exit-255 restart cycle before and during verification; no OOM event was observed in the checked interval. Other local service records matched. Private receipt: /var/tmp/mofacts-integration.Sd1z4cuc/results/native-verification.json. SHA-256 98f6948e1a48f8c4fcfdef29a2eaf8c6b972ab836fd6be8c7d6dfa1d0a529be0. |
| 13 | Pending | Unused allowance for retrying the first Phase 3 `/health` batch only. |
| 14 | 39c6226fbfc9a49a738fdde48a0f991b4a3c20b2 | FAIL 2026-11-19T03:19:51Z to 03:21:00Z (November 18 local). 1,042 server passes, one server failure, 1,249 Chromium passes and zero client failures, 15/seven pending. All activated V2 route tests passed. The existing SPARC instructional-library Mongo test timed out at 2,000 ms while testing interrupted image cleanup. It passed in slots 11 and 12. The worker exited 1 without OOM. Owned resources were removed. The pre-existing JEDM scheduler had a later start time; other service records matched. Private failed-run evidence: /var/tmp/mofacts-integration.blDcnafL/results. |
| 15 | 39c6226fbfc9a49a738fdde48a0f991b4a3c20b2 | PASS 2026-11-19T12:31:58Z to 12:33:17Z, one authorized retry of the exact slot 14 source. 1,043 server and 1,249 Chromium passes, zero failures/hooks, 15/seven existing pending. The migrated audit route cases passed. The previously timed-out SPARC MongoDB test passed in 38 ms. Source identity, isolation and exact cleanup verified. The existing JEDM scheduler had a later start time; other local service records matched. Private receipt: /var/tmp/mofacts-integration.0qJxytYK/results/native-verification.json. SHA-256 9eabc625a205823265b44d2d1ff06ce5b8e25b2183111211c9cd2e4e9d610eef. |
| 16 | b73e187db6cc345ab2f76a786d279c186a9d649d | PASS 2026-11-19T15:38:53Z to 15:40:16Z. 1,050 server and 1,249 Chromium passes, zero failures/hooks, 15/seven existing pending. All seven new HTTP cases passed. Exact source identity, worker isolation and owned-resource cleanup verified. The pre-existing JEDM scheduler had a later start time; other local service records matched. Private receipt: /var/tmp/mofacts-integration.rdRRWcLo/results/native-verification.json. SHA-256 b336bdf7ed765fe465faf7d28a045e0a9cd6d5822b8449a44561affef6e99872. |
| 17 | d52f75003a2157fbff0d63675590ac102b489eeb | PASS 2026-11-19T15:45:36Z to 15:46:51Z. 1,051 server and 1,249 Chromium passes, zero failures/hooks, 15/seven existing pending. The canonical missing CDN asset returned the raw application handler response. Source identity, worker isolation and owned-resource cleanup verified. The pre-existing JEDM scheduler showed a restart; other service records matched. Private receipt: /var/tmp/mofacts-integration.rtsyPget/results/native-verification.json. SHA-256 fce79e96721327df7cc90e8443c32cdac56656e4f480c4647d2030cd0442a35b. |
| 18 | bf3c9da18a48f4bc6b32613cba9587628d7f5cca | PASS 2026-11-19T18:31:46Z to 18:33:09Z. 1,053 server and 1,249 Chromium passes, zero failures/hooks, 15/seven existing pending. Both new Assets and DDP cases passed. Full typecheck/lint and the Linux source-security gate passed (610 passes, 10 existing skips). Exact source, isolation, limits and job cleanup verified. The pre-existing JEDM scheduler record changed during the run; other existing service records matched. Private receipt: /var/tmp/mofacts-integration.e1XOu3F0/results/native-verification.json. SHA-256 69801f7de13e8676a37572e00e2912105e493f9a8f692af9b863ab08b42a24fb. |
| 19 | bd3520f2ef4c368c128cb331ee19aba3af385147 | PASS 2026-11-19T18:58:05Z to 18:59:31Z. Narrow Assets fix over accepted staging2 base 93b7d444. 1,021 server and 1,249 Chromium passes, zero failures/hooks, 15/seven existing pending. Typecheck, lint and the exact-revision Linux source gates passed (433 passes, six skips). Earlier source-test attempts used incompatible Windows Git/file modes or a restrictive test umask and did not consume a Meteor slot. Exact capture, isolation, limits and owned cleanup verified; the existing JEDM scheduler record changed during the run. Private receipt: /var/tmp/mofacts-integration.8ASccmum/results/native-verification.json. SHA-256 c28274a39f21169a4488d1c6e423f9e29270d933f14cc8f3f15d9f9ee070ccb6. |
| 20 | 2cab7a5bb5eb66238f53b139b743d70a5ff3069c | PASS 2026-11-19T19:23:22Z to 19:25:06Z. 1,056 server and 1,249 Chromium passes, zero failures/hooks, 15/seven existing pending. The external runtime-config listener and both default publication tests passed. Exact source, isolation, limits and worker cleanup verified. The pre-existing JEDM scheduler record changed during the run; other existing records matched. Private receipt: /var/tmp/mofacts-integration.bbgnZzS1/results/native-verification.json. SHA-256 a3bf70edb7cd32c4df45cb9a5d1dabc563d961f8846e1abab182eb36a817eda0. |
| 21 | b7882ab838c514ddd467eff110ad4fc99b382c83 | PASS 2026-11-19T19:42:37Z to 19:44:09Z. 1,059 server and 1,249 Chromium passes, zero failures/hooks, 15/seven pending. All three baseline groups exercised the ten named publications with existing registrations and guards. Exact source, isolation, limits and job cleanup verified. Existing JEDM scheduler, MoFaCTS app and Mongo replica-init service records changed during the run. Private receipt: /var/tmp/mofacts-integration.eAYZtXrP/results/native-verification.json. SHA-256 686ec08f3a66f139e9f0f2049ffa1d3be124c16c3c94317d20797623e6699ba2. |
| 22 | 744581b5fc33868e1c47540e2bcfb0ac83a86aa7 | PASS 2026-11-19T19:50:32Z to 19:52:17Z. 1,060 server and 1,249 Chromium passes, zero failures/hooks, 15/seven pending. All four named-publication cases passed with exact source, limits, isolation and owned-resource cleanup verified. The existing JEDM scheduler record changed; other existing service records matched. Private receipt: /var/tmp/mofacts-integration.ItLdgOrX/results/native-verification.json. SHA-256 f31b65fe763a65a43b9e10da14f408819e97922c1514b205be04c692094a705d. |
| 23 | 0b9fefa2a3fe2f0cffdb330954989c6229887a97 | PASS 2026-11-19T21:58:14Z to 21:59:51Z. 1,060 server and 1,249 Chromium passes, zero failures/hooks, 15/seven pending. Logged-out readiness, all four own-progress cases, multi-lesson progress and passwordless return passed. Exact source, isolation, limits and owned cleanup verified. The existing JEDM scheduler record changed; other existing service records matched. Private receipt: /var/tmp/mofacts-integration.Q49eKaT8/results/native-verification.json. SHA-256 685f706dc17a355dc082302a5c73664d8b29af1ea1808f74b8dd19a03943853b. |
| 24 | 748dc6eecbceccab650fd224893f71fef391ddfe | PASS 2026-11-19T22:25:06Z to 22:26:46Z. 1,061 server and 1,249 Chromium passes, no failures/hooks, 15/seven pending. The real-DDP study scope and passwordless return case passed. Exact source, limits, isolation and owned cleanup verified. Existing JEDM scheduler record changed during the run; other existing service records matched. Private receipt: /var/tmp/mofacts-integration.YBcb2u3v/results/native-verification.json. SHA-256 3ce5844e97a82a0c8552b4e4e8a4be0c1caceb990e3d295a84ddd47782662371. |
| 25 | 45b064a79318db7a37a4051ec3be832f5345ee70 | PASS 2026-11-20T00:03:08Z to 00:04:32Z. 1,065 server and 1,249 Chromium passes, zero failures/hooks, 15/seven pending. All four new package validation and MongoDB concurrency/compatibility cases passed. Exact source, limits, isolation and owned cleanup verified. The existing JEDM scheduler record changed during the run; other existing service records matched. Private receipt: /var/tmp/mofacts-integration.lbo94WPE/results/native-verification.json. SHA-256 79a6d76ab0dd3906a8424e50f097bd837154cf6223deb011cd31451a428e7cd1. |
| 26 | 48cdcaba5a6749871324050ba6d37f06ad5f220f | PASS 2026-11-20T13:05:17Z to 13:06:47Z. 1,073 server and 1,249 Chromium passes, zero failures/hooks, 15/seven pending. The four real package-method visibility cases, existing root-based access and rollback/recovery cases passed. Exact source, container isolation, resource limits and owned cleanup verified. The existing JEDM scheduler record changed during the run; other existing service records matched. Private receipt: /var/tmp/mofacts-integration.LACeusnk/results/native-verification.json. SHA-256 dfe2f0524e5ba7d5e44db8ac12d8066dcb4241874e68c510184de180a2a95328. |
| 27 | 26197f918218a5dae429de91bc9ab5fe73b623c4 | PASS 2026-11-20T13:31:15Z to 13:33:10Z. 1,033 server and 1,249 Chromium passes, zero failures/hooks, 15/seven pending. The package visibility, competing writer and recovery cases passed on the exact staging-only source. Source, isolation, resource limits and owned cleanup verified. The existing JEDM scheduler record changed; other existing service records matched. Private receipt: /var/tmp/mofacts-integration.QG0Yp2YS/results/native-verification.json. SHA-256 9eb4c2cfd9a8fda35b4721e9b4cd4fa546d07bed572381eeb647883f664e565c. |
| 28 | 343431a9b2ce4d74ba2fe8312c75df53ba2b1825 | PASS 2026-11-20T15:23:19Z to 15:25:18Z. 1,075 server and 1,249 Chromium passes, zero failures/hooks, 15/seven pending. Exact Assets handlers and disabled client removal verified. Source, worker limits, isolation and owned cleanup verified. The existing JEDM scheduler record changed; other existing service records matched. Private receipt: /var/tmp/mofacts-integration.jdz82r2x/results/native-verification.json. SHA-256 7373ca733be98fdf881efc40138e1bf0da47dc9817499a72b8ddaacbe1a431b3. |
| 29 | 6ddcf49988ae575190f3227a54b7b0de44518828 | PASS 2026-11-20T16:14:55Z to 16:16:16Z. 1,076 server and 1,249 Chromium passes, zero failures/hooks, 15/seven pending. Exact admin audit handlers, registered denials, report readback, single-use download and V1 preservation passed. Exact source, isolation, limits and owned cleanup verified. Private receipt: /var/tmp/mofacts-integration.hI4iXRUt/results/native-verification.json. SHA-256 5304aa0f33b965fdb84d95cbc9a6c9da59ebfea6d633dd589887a4bcbf28ed18. |
| 30 | bc4748ec73678b453f534f97223219465c4e9477 | PASS 2026-11-20T16:25:04Z to 16:26:56Z. 1,077 server and 1,249 Chromium passes, zero failures/hooks, 15/seven pending. Exact readiness handler identity, distinct logged-out and non-admin denials, and positive diagnostics passed. Exact source, isolation, limits and owned cleanup verified. Private receipt: /var/tmp/mofacts-integration.RkY6DNt1/results/native-verification.json. SHA-256 2e8a1f6c369dfb7762aa104ae905a3ef9004cf8c7b1fc01ad01a222ce29a6d0b. |
| 31 | 5d664d7496a99b8cf96c077c750c285eb04318a5 | PASS 2026-11-20T16:37:47Z to 16:39:44Z. 1,079 server and 1,249 Chromium passes, zero failures/hooks, 15/seven pending. Eight registered backup bindings and denials, disposable archive workflow, restore confirmation and synthetic restore service passed. Exact source, isolation, limits and owned cleanup verified. Private receipt: /var/tmp/mofacts-integration.1vVqVaIH/results/native-verification.json. SHA-256 50c64fa2dc5345dbc28e6ac2b53821da6fb201520890f899accb887769b1ca16. |
| 32 | 9f7e662e3dcb11052d690d2a2fdc628702f90d7c | PASS 2026-11-20T16:49:24Z to 16:51:04Z. 1,081 server and 1,249 Chromium passes, zero failures/hooks, 15/seven pending. Five handler identities, administrator denials, draft read, export redaction and invalid-import preservation passed. Exact source, isolation, limits and owned cleanup verified. Private receipt: /var/tmp/mofacts-integration.KIvMELh0/results/native-verification.json. SHA-256 2fb4dad0a170d4dac14ebcc8bdaad2ce2d56c96aa517f99a9bea05df48177485. |
| 33 | 2e9ae5e2fef8af6226d5197fee3a79ccd37e75f2 | PASS 2026-11-20T16:57:48Z to 16:59:19Z. 1,082 server and 1,249 Chromium passes, zero failures/hooks, 15/seven pending. Exact migration handler and denial precedence, synthetic dry run, pagination, fingerprint and write-conflict checks passed. Exact source, isolation, limits and owned cleanup verified. Private receipt: /var/tmp/mofacts-integration.YfyAG7Va/results/native-verification.json. SHA-256 3be459370e4f6287e1ac17cfe2345b2f5c1febc748c4fcd454282fcbe415d400. |
| 34 | 715eb02c186edf3490271d239a263c11ce53be95 | PASS 2026-11-20T18:10:58Z to 18:12:34Z. 1,086 server and 1,249 Chromium passes, zero failures/hooks, 15/seven pending. Seven exact handlers, assigned-condition controls and download session/scope regressions passed. Source, isolation, limits and owned cleanup verified. Private receipt: /var/tmp/mofacts-integration.riku5IGJ/results/native-verification.json. SHA-256 e9854f46a0457ffeb792657bc60fe04191f0d943d338ab68b8896deaa0c58691. |
| 35 | c04cd8e802c17331dc589940c65abc22542e8911 | PASS 2026-11-20T18:22:38Z to 18:24:30Z. 1,091 server and 1,249 Chromium passes, zero failures/hooks, 15/seven pending. Seven registered handlers, private warning suppression, simulation attempt ownership, and admin-only trace export passed. Exact source, isolation, limits and owned cleanup verified. Private receipt: /var/tmp/mofacts-integration.IegOflsU/results/native-verification.json. SHA-256 4ced551f2b85f1372a9213f4ac5714563300ed128692a8e4130f78d3df68bf8d. |
| 36 | 6d8a42596320b6f4e854c156b27339e8ecb747ae | PASS 2026-11-20T18:33:53Z to 18:35:54Z. 1,093 server and 1,249 Chromium passes, zero failures/hooks, 15/seven pending. Four installed entries, observed DDP rules, passwordless progress return and cross-study denial passed. Exact source, isolation, limits and owned cleanup verified. Private receipt: /var/tmp/mofacts-integration.R2fGsxYi/results/native-verification.json. SHA-256 3ce69678ce90180d010a8650df46c171fa36738662c6ed6fcb09855816311092. |
| 37 | 82f48c57e1ed8f124b553b61a56bbf7063034755 | PASS 2026-11-20T18:46:00Z to 18:48:01Z. 1,095 server and 1,249 Chromium passes, zero failures/hooks, 15/seven pending. All 16 Prolific bindings and access checks passed. The approved obsolete lookup was absent from the native registry. Exact source, isolation, limits and owned cleanup verified. Private receipt: /var/tmp/mofacts-integration.U0zglv7j/results/native-verification.json. SHA-256 2b698432a7ae99d86f071d056656ac664cc8bfde88a8f76e39872da71c89e625. |

Historical V2 presentation checkpoint (superseded by the current reconciled tables above): the milestone was published and verified.
P1-13 is complete. Phase 1 has twelve completed and five open deliverables.
The approved authentication inventory operation is complete: one successful
read, sanitized evidence retained, backup labels unchanged and all temporary
AWS access/environment/workspaces removed. Its 22 selected cases include five
unresolved publication rows. Phil approved their progress-privacy replacement; implementation continues without another backup read.
V2 application activation passed native slot 3. Current work is the selected authorization acquisition and remaining full producer/workflow/release composition.
The 17-row Phase 1 table below remains the sole deliverable queue.


### V2 application activation implementation (2026-11-11)

- [x] Replace the active V1 receiver, methods and admin loader with the existing
  V2 runtime. Register its collection once for the app and real-Mongo tests.
  Remove the superseded V1 admin page/state/methods/storage registrations.
  Retained V1 database records are neither migrated nor deleted.
- [x] Update and verify the signed-ingestion security-surface classification.
  Full typecheck and lint pass; 330 surfaces remain covered. This closes P1-11.
- [x] Apply the already approved immutable scanner isolation: production keeps
  scanner 09f0c32fc2af6d220c699dd805133df3c0507c2e while its receiver remains V1.
  Guard checkout identity and bind report identity to the checked-out source.
  No production workflow was dispatched and no production host was contacted.
- [x] Linux pinned-Node source regressions: 482/490 pass, zero failures, eight
  conditional skips; source-security 169/172 pass, zero failures, three skips.
  Additional root receipt/isolation fixtures: 17/19 pass, zero failures, two
  CI-only skips. Reuse accepted unchanged CI seal evidence for those conditions.
- [x] Execute the added actual-registration Meteor cases and existing V2
  HTTP/Mongo/Blaze coverage: slot 3 passed on 19334b49; P1-10 is complete.
- [ ] Continue the release/scanner wiring and coordinated staging2 acceptance.
  The five progress-privacy replacements are now approved implementation work.

### V2 correction and full rollback harness (2026-11-11)

- [x] Diagnose slot 2's one failure against the pinned Meteor 3.5 WebApp source.
  Replace the unsupported middleware-stack inspection with real loopback HTTP
  requests on WebApp.httpServer's actual port. The retired POST follows Meteor's
  default 405/Allow response; V2 method/content-type and download guards are
  exercised directly. Keep the failed result and incomplete evidence explicit.
- [x] Extend the existing previous-image harness to candidate/previous/candidate
  with both synthetic records present throughout. Verify each real image graph,
  platform/config/revision, per-generation list/latest/get/JSON/HTML, exact
  excluded-generation denial and unchanged complete records. Compare candidate
  download hashes before/after rollback; retain ownership-scoped cleanup.
- [x] All nine packet/readback/DDP tests and three root controller tests pass.
  The first root packet attempt hit Git ownership configuration; the next fixture
  exposed a noncanonical test input, now corrected to the actual strict input
  contract. Full typecheck/lint and explicit deployment-module lint pass.
- [x] Record Phil's progress-privacy replacement approval in the plan and review.
  No second AWS read or new access is needed. Implement it in the catalog next.
- [x] Retry the corrected application milestone within the standing Meteor
  allowance: slot 3 passed. The rollback harness is source-tested; no live candidate claim yet.

### Selected authorization implementation (2026-11-11)

- [x] Implement the sole source-owned verificationCatalog.ts: 29 selected cases
  and positive baselines, including all five approved progress-privacy cases.
  Every server subject resolves to the reviewed surface manifest; every denial
  references an actual same-surface allowed case. Source owns outcomes/codes,
  aliases, proof shapes and capability mutation/recovery; fixtures own values.
- [x] Add exact executed-membership/baseline evaluation and typed publication/
  download-replay classifiers. Generic errors, unreadable or empty snapshots,
  unbound 404s and missing baselines remain ERROR. Observed leaked progress,
  unexpectedly rendered restricted views and valid replay remain FAIL.
- [x] Implement actual Playwright acquisition for selected methods, scoped
  publications, rendered Blaze routes and downloads. Revalidate actor identity
  and authoritative roles before every case, including cached sessions. Keep
  credentials/IDs/canaries/URLs private; close the browser before returning proof.
- [x] Full typecheck/lint pass. Complete Linux source suite passes 497/505 with
  zero failures and eight unchanged conditional skips; final browser cleanup,
  cross-user-success and stale-session regressions pass separately. No live
  authentication/provider request was made by these source/model checks.
- [x] Run new shared-contract parity and six real-Mongo registered-publication
  cases: slot 4 passed on 1c72734b. Keep actual browser/DDP
  staging proof separate from deterministic browser models.
- [ ] Complete the rest of the authentication producer, exact full fixture
  composition and V2 workflow. Do not change production's pinned V1 fixture or
  add a second credential store. Prepare any protected binding change concretely
  before its applicable operational/access boundary.
### Protected inventory execution (approved 2026-11-11)

- [x] Record explicit approval for temporary console-only/MFA identity setup,
  isolated CloudShell runtime, the one restricted baseline read and cleanup.
- [x] Verify the root management identity against the retained account and
  independently establish absence of the exact temporary user/role names.
  Fresh CloudShell preflight observed Node 20.20.2 and AWS CLI 2.39.6 in Ohio.
- [x] Correct the optional operator check to require the documented AWS CLI
  v2 interface instead of the obsolete 2.39.3 patch pin. All 51 optional SDK
  tests, optional-tool lint and full app lint passed. Exact actor, role,
  session expiry, scoped environment and payload checks remain enforced.
  This optional-tool-only change needs no additional Meteor invocation.
Clean-checkout policy rendering then exposed missing acorn: the optional
installer had prepared its SDK package while shared strict-JSON code imports
the existing app runtime dependency. No IAM access or payload read occurred.
The installer now prepares the owning app production lockfile with lifecycle
scripts disabled and checks both lockfiles for mutation.
The first actual bootstrap also exposed npm rejecting the same /dev/null file
for user/global config. Distinct empty private files resolve that regression
on the downloaded npm 11.19.1. The verified Node archive already bundles that
exact npm, so its redundant global reinstall is removed.

- [x] Complete an actual clean Linux bootstrap on committed source 31ce969e:
  vendor checksum and pinned Node/npm verified, both existing lockfiles
  preserved, all 51 optional tests passed with zero skips, source tree clean.
  This is worker bootstrap proof; the new user's CloudShell proof stays open.
- [x] Create the exact temporary user without permissions; retain its immutable
  UserId privately and verify zero inline/attached policies, groups and API keys.
- [x] Verify the console login profile is enabled without a forced password reset.
- [x] Verify hardware-key enrollment. After the browser-control handoff was
  corrected, AWS console and independent list/get-MFA API metadata confirmed
  exactly one FIDO registration on the recorded immutable user. Association
  counts remain zero for policies, groups and API keys. Retain the actual
  registration ARN privately; at this checkpoint no grant/read had started.
- [x] Correct the cleanup verifier's virtual-MFA-only ARN assumption to the
  documented FIDO/WebAuthn u2f/user namespace and generated suffix, preserving
  exact recorded/current association equality. All 51 optional SDK cases pass,
  including rejection of root, foreign user/account/name, replacement key,
  virtual MFA, malformed path and oversized identifier. Full app lint passes.
- [x] Verify the fresh operator console session and its exact IAM identity in
  the new Ohio CloudShell. No static/API credentials were created or exported.
- [x] Render, install and independently compare the CloudShell-only bootstrap
  policy. Its unchanged deadline is 2026-11-11T20:25:04.772Z. The exact immutable
  user, one FIDO association and zero extra associations passed before install.
- [x] Distinguish the public CloudShell environment UUID (IAM resource) from
  its internal e- compute identifier and terminal-session UUID. The initial
  7d6fc0d8 correction used the internal identifier incorrectly; AWS denied the
  environment deletion and returned the actual public resource ARN. Restore
  UUID validation and explicitly reject internal compute IDs. The expiry is
  unchanged; no backup read is repeated. All 51 synthetic cases pass after
  correcting an all-numeric uppercase-test fixture.
- [x] Verify the actual CloudShell bootstrap on committed source 7d6fc0d8:
  pinned runtime, clean source and all 51 optional tests pass. Independently
  acquire/compare the installed IAM documents, immutable IDs and associations.
- [x] Execute the approved single reader invocation. It passed exact actor,
  baseline version/bytes/bundle and pre/post version-label validation. Retain
  the sanitized inventory, encrypted digest, runtime/test log and invocation
  proof privately with a verified whole-artifact SHA-256. No raw payload,
  credential, provider/application request or backup mutation was retained/run.
- [x] Verify cleanup ownership freshly, retain its snapshot and remove the two
  owned temporary source/runtime directories after evidence retention.
- [x] Correct the cleanup binding to the exact public UUID without broadening
  resources or extending expiry. The installed policy and simulation passed;
  an initial service denial persisted during propagation. The bounded retry
  succeeded, with MFA-authenticated DeleteEnvironment success recorded by AWS
  at 2026-11-11T19:48:26Z. Preserve both earlier denied outcomes as failures.
- [x] Retire the backup-read role first while environment cleanup was pending,
  then remove the exact temporary user policy, recorded FIDO association,
  console login and user. Fresh AWS inventories establish user/role absence.
  Sign out only the retired operator session; preserve the management session.
- [x] Independently confirm both original backup versions and their exact
  current/baseline/previous labels after IAM cleanup, using metadata reads only.
  Exactly one payload read was executed; no backup content/version/label changed.
- [x] Retain checksum-verified sanitized read and cleanup artifacts privately,
  including the actual runtime test log and AWS success/final metadata records.
  Preserve the explicit limitation that two earlier root-shell temporary JSON
  files were no longer present; their identity observations remain in the
  private operation ledger and installed/cleanup snapshots. Remove only the
  owned management metadata folder after retaining its available evidence.
- [x] Reconcile the recovered 22-row selection against current source and its
  retained public baseline. Seventeen subjects resolve; five publication rows
  do not. No named publication was added/removed between those source points.
  Prepare the concrete privacy-test replacement proposal without guessing the
  protected names, treating old flags as policy or repeating the backup read.
- [ ] Obtain the selected-publication decision in the linked review, then
  author the single source catalog and minimum typed adapters/baselines. This
  changes the selected test subject and is outside routine source repair.

### Accepted admin presentation milestone (2026-11-11)

- [x] Publish the ten intentional plan/admin paths as bf37152b. Pre-commit
  manifest, staged lint and secret-scan hooks passed. Unrelated camera and
  simulation working changes were excluded.
- [x] Execute reserved Meteor slot 1 against its clean committed Linux source.
  Source before/after, exact resource limits, read-only mounts and no-socket/
  capability isolation passed. All five actual Blaze rendering cases passed.
- [x] Retain the native receipt and ten supporting evidence files with a
  SHA-256 manifest in the existing private operator evidence directory.
  The private local review ledger retains its exact path and job ownership.
- [x] Verify removal of the job-owned containers, network and Meteor volume.
  Existing local containers and images retained their identities. The
  independent uptime comparison did not pass: localhost and two JEDM service
  start timestamps changed during the preparation/run window. Localhost
  restarted before Meteor began; the JEDM worker was already restarting.
  Retained Docker events did not identify the cause. Preserve that limitation
  separately from the passing isolated test receipt; do not claim unchanged
  uptime or repeat the accepted suite because of this observation.
- [x] Close P1-13 against the split catalog/assembly/ingestion/storage and
  presentation suites. P1-08/14 still own final route activation and live
  staging2 rendering/ingestion, and P1-16 owns image rollback qualification.

Preparation recovered from the exact Windows repository ownership check by
scoping Git upload-pack trust to that named source repository. No global Git
setting changed and no failed preparation consumed a Meteor invocation.

## Phase 1 worklist (started 2026-11-05)

Phil explicitly requested Phase 1 implementation from the written plan, marking
completed items and continuing until a real decision point. Source baseline:
`63dff4c7ed9e6b793873212d6a3ab21f662f021b`, current branch `main`. The eight
unrelated working-tree changes remain preserved. The standing mandate above
now governs continued execution and publication. Its run ledger is the sole
current allowance; counts in dated execution records are historical.

**Historical continuation (2026-11-10; superseded by the standing ledger):** the earlier 42-path source cohort is
published in 070a1c9a3bedd4061cc9b30420f575e7f39dcf81. Local HEAD and remote
main match. CI run 42943883147 and Security run 42943883189 both stopped
before any job steps. The CI annotation reports the account billing lock.
This closes publication of that cohort and consumes zero Meteor invocations.
Correction verified 2026-11-11: the separately retained local Linux receipt
for 070a1c9a records 1,011 server and 1,245 Chromium client passes, zero
failures/hooks and 15/seven pending, on the 6 GiB/two-CPU worker. Its source
identity excludes uncommitted changes. This is the latest verified native
Meteor result. The earlier request for its log was unnecessary. Credit the
committed adapter and outcome cases without repeating that accepted run.

The new inert V2 Blaze page and its five rendered browser cases are prepared.
Full app typecheck/lint and 34 focused presentation/localization cases pass.
The updated source suite reports 267 cases: 264 passed and three root-only
fixtures skipped under the ordinary worker user. Those exact three cases then
passed under the existing root Linux/jq worker, with zero failures or skips.
Execution of the new browser cases and coordinated activation remain open.
The source-only continuation introduced no cloud access, live probe, deployment
or new Meteor invocation. Eight of 17 Phase 1 deliverables remain complete.
This paragraph supersedes earlier pending publication statements for the
42-path cohort. The protected inventory operation still needs separate access
and execution approval under the prepared temporary-operator procedure.

**Prior Meteor allowance (2026-11-08, exhausted):** Phil approved the reviewed 21-path
receipt batch for commit/push and ONE fresh 6 GiB/two-CPU invocation. Published
source 831ef74b231f496d7f7d0e36c1e16b57c30542c2 PASSED that invocation: 989 server
and 1,237 client cases, zero failures/hooks, 15/seven pending. The allowance is
CONSUMED; zero invocations/retries remain. Source/limits/isolation/cleanup and
unchanged original local services passed. This is native Meteor source proof,
not GitHub, release/image or deployment qualification. The approved staging2
receipt/mount verification and independent restoration are also complete and
passed (including restored restricted V1 nine-PASS/receipt-MATCH acceptance).
Do not repeat those unchanged subgates. The approved 17-path HTTP/admin batch
is published as e78039978007782e37ded4610e089a9cd971152e. Its ONE fresh
6 GiB/two-CPU invocation is CONSUMED and FAILED: one reported server failure,
zero client failures, no OOM kill and no complete server/full-run receipt.
Client structured evidence validates 1,237 passed/seven pending/zero failed hooks.
The earlier allowance is exhausted. On 2026-11-08 Phil approved publishing the
four-path fixture correction and honest failure record, accepting the identified
failed gate, and ONE fresh 6 GiB/two-CPU Meteor invocation. That new invocation
is CONSUMED and PASSED on 603c12331cffbf08277a29607d7e0ff1d7097448:
990 server/1,237 client passed, zero failures/hooks, 15/seven pending. The
repaired HTTP/Mongo and three retained receiver/receipt cases all passed.
Source/limits/isolation/cleanup and unchanged original services passed. Zero
invocations/retries remain. No new staging2 operation occurred. Production/
original staging remain excluded.

**Current CloudShell preflight (2026-11-08):** the approved read-only
preflight PASSED after Phil's fresh sign-in. Ohio STS caller identity matched the
retained backup target account; caller kind is root. Observed Node 20.20.2 and
AWS CLI 2.39.3. Container-credential variable names are present; no credential
value or backup payload was read. The existing pinned reader requires Node
24.22.1/npm 11.19.1, so it is not ready to execute unchanged in that shell.
AWS documents that root cannot assume a restricted IAM role. Do not bypass the
strict hosted-runner guard, read the backup directly as root, install a runtime
or change IAM under this preflight permission. The later separately approved
identity inspection is now complete; see the current operator boundary below.
No IAM mutation, protected read, install, app/provider request, Meteor run or new
publication occurred. Older pending preflight/sign-in notes are superseded.

**Current operator identity inspection (2026-11-08):** the approved
read-only IAM/Identity Center metadata inspection is complete. Twelve IAM users
were enumerated; four have existing console login profiles and eight explicitly
have none. No profile remains classified from an arbitrary error. Eight IAM
roles include one unrelated GitHub OIDC wiki-publishing role and no wildcard
principal or SSO-provisioned role. The Ohio Identity Center instance list is
empty; no global absence of Identity Center is claimed. Existing identities,
passwords, MFA and permissions are unchanged. Private names stay out of these
public notes. Phil confirmed that none of the four is an identity he owns and
can use. Custody clarification is complete; do not repurpose these identities.
A temporary console-only operator design is now prepared for review in the
optional reader guide. No new identity, access, runtime or protected read is
approved. Implementation/execution follows the separate gates in that proposal. Prior pending inspection-
permission notes below are superseded. No source acceptance test was repeated.

**Current temporary-operator source preparation (2026-11-08):** Phil
approved the design and source preparation/testing only. The separate operator
entry point, expiring/MFA/region-bound bootstrap and exact-environment reader
policies, existing SDK reader bridge, single-use private attempt file, ownership-
checked cleanup verifier and bounded runtime bootstrap/runbook are implemented.
Eight operator cases plus the retained optional suite PASS: 50/50, zero skips or
failures. Full app lint PASS (323 facets); optional-tool lint PASS; shell syntax
and invalid/unreviewed-source bootstrap rejections PASS without downloads.
The earlier shared-TypeScript typecheck and 261-case Node gate remain unchanged.
That checkpoint covered 33 intentional, uncommitted paths. The current
42-path source cohort is recorded in the V2 admin presentation and assembly
checkpoint below. No new Meteor invocation is authorized or executed.
Next publication/verification permission is the complete reviewed source cohort
plus one fresh existing isolated 6 GiB/two-CPU Meteor run. Actual runtime install,
new IAM access, MFA sign-in, protected read and cleanup remain separately
unapproved/unexecuted. Earlier pending design/custody questions are superseded.

**Current publication/sequence status (2026-11-08):** the explicitly approved
35-path Node/file/external/repository cohort is committed and pushed as
ba87985ec6ba134018cd5e6b1a527ba244e1fb8f with [skip ci]. Remote main, all 35
post-hook hashes, empty index and the eight excluded unrelated files were
verified. Full lint and 244 Node source cases passed before publication; no
Meteor/live/remote application run occurred. A stale private pre-publication
HEAD assertion was replaced by the post-publication cohort check; source
verification did not fail. P1-D8's minimum authentication sequencing amendment
is approved and now recorded in the written plan. The following inventory-reader, shared-outcome and report-retention
preparation remains uncommitted; no protected read or its temporary access is
approved. Meteor allowance remains zero. Older pending publication/sequence
questions below are superseded; existing source/Meteor/staging2 proofs stay done.

The previous authorized 070c693e 6 GiB run passed 987 server/1,237 client cases;
the earlier 7f373eff 4 GiB run was OOM-killed after server completion. Preserve
those distinct historical receipts; neither substitutes for this changed source.

**Prior Meteor allowance (exhausted):** one primary plus ten conditional invocations were
authorized. Conditional slots 1-6 passed. GitHub's billing-locked startup attempts
consumed zero invocations. Native conditional slots 7 and 8 FAILED with container
out-of-memory kills at 2 GiB and 2.5 GiB, respectively, on clean commit
92d7d28b3409e1e865873c3c384505033fe66cb0. Conditional slot 9 PASSED on the
explicitly authorized local Linux worker: 985 server and 1,237 client tests, zero
failures. Conditional slot 10 PASSED on committed source
6a7acc1e3d34a7f8cc7b65d6607d03c9cd5ae392: 986 server and 1,237 client passed, zero
failures/hooks, 15/seven pending. The prior primary-plus-ten allowance is
exhausted; it supplies no further invocation. The consumed single-use allowance above
is the sole current counter. Dated execution checkpoints remain historical.

Completed entry prerequisites:

- [x] Re-read the controlling decisions, all Phase 1 deliverables/exit gates,
  catalog/producer/report/storage contracts and active-scanner isolation rule.
- [x] Refresh the current producer/assembler/receiver inventory. V1 still has 52
  full controls, 20 exposure controls and two not-applicable placeholders. The
  current scheduled workflow and producers remain unchanged; inert V2 is still
  the selected development strategy. No historical-reader/archive is introduced.
- [x] Re-run the current Phase 0 behavioral/contract suite at entry with pinned
  Node 24.22.1: 156 total, 149 passed, zero failed, seven Windows platform skips.
  This is existing-behavior evidence, not V2 implementation or Meteor evidence.
- [x] Consolidate the fixed-severity conflict before creating an immutable catalog;
  the exact decision and source owners are recorded below. No catalog is released.

The rows below map directly to the 17 Phase 1 deliverables in plan Section 12.
No source implementation deliverable is marked complete by a prerequisite check.
This 17-row table is the sole current work queue. Dated checkpoints below retain
provenance; their old pending boxes do not independently authorize/restart work.
The reconciliation below links completed proof and separates the changed source
that actually needs another check.

| ID | Deliverable | Status |
| --- | --- | --- |
| P1-01 | Canonical JSON catalog and shared Node/Meteor TypeScript contracts | [x] Candidate 70/23 catalog and direct shared imports pass pinned Windows/Linux Node and actual Meteor server parity, including the fixed digest. This completes the source contract, not V2 cutover. |
| P1-02 | Active/append-only catalog and evidence-contract registries | [x] Frozen candidate registry, exact retained coordinates and 26 versioned evidence validators pass mutation tests and shared-runtime checks. Initial catalog remains unreleased until coordinated cutover; released entries/validators are append-only. |
| P1-03 | Independently versioned SecurityAuditReportV2 | [x] Strict V2 schema/digest/identity/time/target contracts pass local mutation tests and the actual Meteor complete-ERROR-report case. Live receiver/storage integration remains separately tracked. |
| P1-04 | Integrated build identity/host-release comparison | [x] Completed in the authorized 2026-11-28 production window. The exact clean `24885852` candidate passed Meteor and staging acceptance, was promoted without rebuilding, and production independently matched its registry root, Linux/amd64 manifest, configuration, revision label, V2 receipt and authoritative record. Record digest `9c7817aab3b9c74ba9eb89ae8e38259547242528f980f2bd4972f1bf43310a77`; rollback set `/etc/mofacts/rollback-24885852-proof-20261128`. Readiness, participant smoke, host acquisition and the production Full report passed. |
| P1-05 | Producer artifact contract and validation | [x] Exact ownership/membership/evidence validation passes Node behavioral tests and Meteor parser/rejection parity. Real producer adapters and their remote acceptance remain separate. |
| P1-06 | Host observations, Node internal evaluator and composite evaluator | [x] Source/fixtures and exact-source Meteor slot 10 pass on 6a7acc1e. Protected staging2 SSH/install/restore also passed; P1-15 is complete. The later live V2 application/host/receipt qualification and rollback/restoration close P1-14; staging2 now runs the accepted V2 pair. Reuse that proof instead of repeating the earlier V1-restoration checkpoint. |
| P1-07 | Exact assembly and independent server validation | [x] Both profiles assemble in catalog order, and missing or malformed producers yield complete ERROR results for their controls. The server checks the signature and report independently before storage. Node mutation checks and the real-Mongo HTTP Meteor case passed on 603c1233. Workflow wiring and live acceptance are tracked in P1-08 and P1-14. |
| P1-08 | V2-only new-ingestion endpoint | [x] V2 registered-handler, real-Mongo storage, selected authorization and runtime activation passed their recorded Meteor proof. The 29-case live selected authorization proof is accepted; other 21 protocol controls remain Phase 2 ERROR. Fresh operator workflow source 750523d9 now proves actual restricted host/receipt carriage, exact exposure assembly, saved-key encrypted retention, one signed HTTP-201 ingestion, visible admin list/get and exact JSON/HTML download readback. It truthfully retains 18 PASS/five ERROR and exits 1: four HTTP timeout controls were traced to Linux resolver EAI_AGAIN/ETIMEOUT, plus the known incomplete UDP inventory. This completes workflow/receiver integrity, not scanner execution completeness or release qualification. GitHub billing is not required. Production remains independently pinned to V1; no additional Meteor invocation or access grant was made. |
| P1-09 | Summary projections, indexes and read-time integrity | [x] Bounded history, independent latest queries, exact-ID summaries and read-time validation are implemented. Real Mongo created the indexes and enforced nonce uniqueness. Tests cover retained V1 exclusion, digest integrity and rejected corrupt records. P1-16 owns the full previous-image rollback trial. |
| P1-10 | Retire old-format access without rewriting/deleting records | [x] V1 runtime readers, methods, collection registration, admin template and ingestion registration are removed from the candidate. Exact-source Meteor slot 3 passes actual V2 HTTP/admin registrations, V1 get/download exclusion and unchanged complete synthetic V1 storage. No deployed database migration/deletion occurred; staging image round-trip remains P1-14/16. |
| P1-11 | Truthful temporary security-surface manifest update | [x] V2 replaces V1 in the application HTTP registration and reviewed signed-ingestion classification. Existing admin method/download policies are unchanged. Full typecheck/lint pass; the surface verifier covers 330 surfaces. Actual registered-handler Meteor proof is included in this activation batch. |
| P1-12 | Remove duplicate control tables and V1 ingestion | [x] Remove ten superseded V1 Node scanner/assembly/upload files and duplicate control/format builders from current source; active V2 uses the shared catalog. Immutable Git-backed test-only fixtures preserve old defect witnesses, with no old network/browser producer executable. The production workflow retains its independently reviewed historical checkout; the separately owned V1 host installation/recovery baseline remains until production cutover. The current app V1 ingestion route was already removed/proven under P1-10/11. Full lint and combined Node/source gate pass (843 passes, 12 conditional skips, zero failures). |
| P1-13 | Split catalog/assembly/ingestion/storage/presentation tests | [x] Split source suites and actual Meteor server/client coverage pass. The five V2 Blaze cases passed on bf37152b with 1,011 server/1,250 client passes, zero failures/hooks. P1-08/14 own activation and staging2 acceptance; P1-16 owns image rollback. |
| P1-14 | Staging2 ingestion/rollback harness and Linux forced-command qualification | [x] Live paired V2 application/receipt/host qualification passes on 2026-11-11: actual signed report ingestion, admin UI/get/JSON+HTML downloads, V1 rollback exclusion and restored V2 matching hashes. Audit storage remained unchanged, both fixture attempts independently absent, all eleven host controls PASS and receipt MATCH. No SSH/sudo/ACL grant changed. Exposure report truthfully retains one UDP evidence-incomplete ERROR. See live evidence below; the separate sealed P1-16 trial supplies positive V1 and V2 record coverage. |
| P1-15 | Exact host install/rollback procedure and hashes | [x] Reviewed nine-file cohort, pinned source/controller/baseline hashes, bounded root controller and independent recovery documented/tested. Actual staging2 installation and exact restoration passed; Phase 0 production baseline is retained. No production installation is implied. |
| P1-16 | Previous-production-image qualification with V2 records | [x] Full sealed staging2 candidate/previous/candidate trial passes on 2026-11-11 using candidate 1c72734b and the selected immutable previous production image. All three phases verify real DDP/admin access, list/latest/get/downloads, other-generation exclusion and unchanged V1/V2 bytes. Candidate/restored download hashes match. Independent cleanup and unchanged original MoFaCTS/JEDM services pass. Exact evidence: phase1-20261105/rollback-roundtrip-1c72734b/attempt1, independent readback SHA-256 8a03c93db239d44081002a478d486361940a5beb6537f9c60b3da2317594fe70. P1-14 still owns live V2 ingestion/cutover. |
| P1-17 | Updated operator documentation | [x] Current public guide, code-local README, operator Linux repository/exposure procedures, staging2 baseline, standard release-record owner and production cutover/rollback guidance are reconciled. Superseded inert/V1-restored claims remain only as dated history. The authorized production execution, accepted Full report and exact current release are recorded at the top of this ledger. |

### Release identity hook and candidate preparation (2026-11-11)

- [x] Add the opt-in V2 release-record hook using the existing atomic record/history owner. It rejects missing acceptance or running-image evidence and mismatched source/configuration/platform before writing; receipt readback uses the exact accepted canonical bytes.
- [x] Add a root deployment-owner image observation without granting the audit account another command. Root permission/identity/replacement/rollback fixtures pass.
- [x] Add read-only immutable-registry graph observation, preserving root/platform/config identities, and share the existing bounded embedded-source reader without creating CI qualification.
- [x] Full app typecheck/lint, 46 focused Node cases and the complete security-audit Node regression suite pass (508 passes, eight existing conditional skips, zero failures). The root receipt fixture passes separately. An initial shell exit-code wrapper failed after the tests passed; the corrected wrapper and suite passed. Production commands and deployed receipts are unchanged.
- [x] Build the exact Meteor-accepted 1c72734b source through supported captured-source Compose. The initial caller omitted the captured TMPDIR and failed before compilation; corrected workspace verification and separate attempt 2 pass. Actual embedded source matches clean identity/snapshot 911feaddc44746834bfce3eb43bd3a7a372f34b5ddf8cd7342eff32a09e11311. The engine reference is sha256:a3d9bdca33831351a042fc4ba4bbcd466887b4776aea1a214d783b9be630dae9; independently resolved configuration is sha256:82da247e1a5f45178d44717ec710e664f3265f684dbc0952a7929b6a40413f39. These distinct identities are not substituted for one another. Bounded private evidence: phase1-20261105/candidate-image-1c72734b.
- [x] Publish the exact verified candidate after the operator restored Docker sign-in. The second push succeeds. The shared read-only registry observer independently verifies index sha256:a3d9bdca33831351a042fc4ba4bbcd466887b4776aea1a214d783b9be630dae9, Linux/amd64 platform manifest sha256:1e8503c49c1ba74fb7a3832384f6bbd3c0f0dbf39fab121ea101a6ac78609ace and configuration sha256:82da247e1a5f45178d44717ec710e664f3265f684dbc0952a7929b6a40413f39. Original insufficient-scope failure is retained. Publication alone is not release qualification.
- [x] Bind selected-browser acquisition to the approved target origin before credential entry, on cached sessions and after route navigation. All six browser-model tests pass, including foreign-redirect rejection and failed-cleanup refusal. This is scanner source proof, not live staging authorization acceptance.
- [x] Install Nmap in MoFaCTS WSL under explicit 2026-11-11 approval. Signed Ubuntu package 7.94+git20230807.3be01efb1+dfsg-3build2 and its required libraries installed; zero existing packages upgraded, no recommended extras installed. Version 7.94SVN verified. No server package/configuration change occurred.
- [x] Execute and independently verify the sealed candidate/previous/candidate trial: all three phases pass, operation/cleanup exits zero, exact V1/V2 preservation and matching restored downloads, original MoFaCTS and unrelated JEDM services unchanged. Owned containers/network/Mongo directory independently absent. P1-16 is closed; do not repeat this unchanged gate.
- [x] Complete the one external V2 acquisition against staging2: all eleven applicable external controls PASS, including complete TCP scans, redirects, TLS/certificate/ciphers, secure WebSocket, HSTS/CSP/security headers. UDP observation carriage is present for the independent composite evaluator. Exact bounded evidence is retained at phase1-20261105/external-v2-20261111; external artifact SHA-256 fcaa894c5da5162c50f6af3bf70f4359e7ec2370f58adbff84ad07ba6bb8398b. This is not an ingested full report or host/authentication qualification.
- [x] Prepare the coordinated V2 restricted-host carriage and access checker. The wrapper returns frozen raw host measurements plus the existing shared V2 receipt through the same no-argument root forced command; no sudo/SSH/ACL grant is added. The Node validator splits only validated canonical bytes. The V2 checker independently evaluates its eleven catalog-derived exposure controls and requires exact receipt MATCH. Current deployed V1 host remains paired with its immutable b69d096d checker selection; neither the host nor application has been cut over.
- [x] Verify the source batch: full lint/330-surface contract and shell syntax pass; the complete Node audit suite passes 513 cases with nine conditional skips and zero failures. The new root forced-command fixture passes separately (permissions, arguments, symlink and byte bounds). Initial access-test mutations named the wrong Redis field and were corrected to the descriptor owner; the combined root run hit repository Git ownership, so the normal-user suite and root-only fixture are correctly separated. No failed required test remains.
- [x] Record explicit 2026-11-11 approval for four disposable staging2 actors, two existing teacher-role assignments, reuse of the existing admin and exact cleanup. The operator clarified this is ordinary approved staging2 synthetic work; do not ask again for that scope. No account/grant was created during source preparation.
- [x] Implement and locally qualify the native insert-only fixture helpers, exact namespace/owner/runtime fencing, seven-row seed/cleanup and source-derived known export bytes. The optional storage subprocess is not an application endpoint. The full Node audit suite passes 525 cases, nine conditional skips, zero failures; full lint passes (330 surfaces). The existing pinned Windows Node and installed private headless Chromium are usable; no dependency installation is needed. Hash-only profile comparison confirms that only four public image fields differ; no credential values were transferred.
- [ ] Execute the coordinated V2 ingestion/receipt/live selected-case qualification. The local credential inventory has no teacher bindings; do not infer absence or reset existing users. Use native insert-only account creation and the reviewed owned cleanup contract. Source recipe: deploy/security-audit/staging2-authorization-fixtures.md.

### Live staging2 V2 window (2026-11-11, in progress)

- [x] Push reviewed host/fixture sources through 385f6a2d; preserve unrelated SPARC/PhET work. No new Meteor invocation; standing ledger remains four consumed and six available.
- [x] Activate the exact previously Meteor-accepted candidate 1c72734b using canonical Compose plus the public read-only receipt overlay. Independent running configuration/revision matches the retained registry graph. Existing Mongo, Redis and unrelated JEDM containers remain unchanged. Root-private exact configuration/tooling backups and bounded automatic restoration are active; final acceptance is not yet recorded.
- [x] Create four native insert-only fixture accounts, grant teacher only to the two teacher fixtures, seed seven owned records, verify exact known own-history export/own progress and reload identity, then remove all four accounts and seven rows. First 29-case run: 28 PASS, one ERROR (anonymous profile redirect sampled before DDP reconnect), zero permission failures. Independent diagnosis observes the correct login page, absent profile and anonymous identity both before/after reconnect. Preserve this failed observation.
- [x] Correct only the scanner's route wait to require DDP connection, with a behavioral reconnect regression. Full lint/330 surfaces and complete Node suite pass: 526 passes, nine conditional skips, zero failures. The application image/permissions remain unchanged.
- [x] Publish the ordinary accepted eight-field staging2 release record through the existing history owner and project the credential-free V2 receipt; no ReleaseQualification proof is invented. Record SHA-256 c2d6e598ee57d3bf9c3ed4811e9a40c2cedad38d3f475db1c761fd055730fb71. Protected host receipt MATCH and eleven actual restricted-channel host controls PASS. Arbitrary-command/PTY denial remains intact; no SSH/sudo/ACL change or fresh tagged-runner execution is claimed.
- [x] Assemble and successfully ingest the truthful 23-control V2 exposure report. Report staging2-v2-exposure-1c72734b-20261112, digest c5df500caab113f1320364be3565c09bcf58b5248f4ec9e03f393602722e7ee4: 22 PASS and one UDP ERROR/evidence-incomplete. All seven external UDP results were inconclusive; silence is not closure. This is neither a confirmed exposure nor an all-green security result. Private evidence: phase1-20261105/live-v2-1c72734b.
- [x] Corrected source c79735ff passes 29/29 selected cases, zero inconclusive/domain/transport results. Both four-account/two-teacher attempts and their seven rows are cleaned; independent account/role/data absence passes. Actual V2 UI/get/JSON+HTML downloads pass, followed by live V1 restoration and V2 exclusion, then candidate/V2 restoration with identical downloads and unchanged stored records. V1 storage is empty in this live dataset; the separate sealed trial proves positive V1/V2 coverage. The intentional rollback trigger records operation exit 1/restoration 0 with its explicit operator-requested marker; final candidate window exits 0/restoration 0/accepted true. Existing Mongo/Redis/JEDM services remain unchanged. Workstation authority was exactly restored to previous hash 5090b3fa162cffe158cd5ec3dbb27de1a160875bbbe14c1ad22d1585b39552e6 and then candidate hash c2d6e598ee57d3bf9c3ed4811e9a40c2cedad38d3f475db1c761fd055730fb71 through the history owner. Desktop synchronization changes only four public image fields; previous credential-bearing bytes stay in the approved Desktop backup folder. P1-14 closes: 13 of 17 Phase 1 deliverables complete, four remain.

### Bounded access delegation amendment (2026-11-12)

- [x] Apply the user's instruction to let the agent make necessary new security-sensitive access changes within project constraints. Section 0 now delegates minimum scoped staging2/synthetic-fixture/GitHub audit access with explicit purpose, target, credential custody, lifetime, owner, verification and revocation gates. Eligible grants proceed without per-change approval; excluded production/original-staging, broad privilege, AWS/recovery, cost, dependency and destructive-data boundaries remain.
- [x] The already prepared staging2 report-writer signing binding and separate Desktop-held encryption key fall within that delegation. Reconcile the current checklist, root guide and active procedure references; preserve the earlier pending decision as superseded history, not an execution claim.
- [x] Execute the delegated report-writer setup under those conditions: the later 2026-11-12 checkpoint records private key custody, exact binding delta, withdrawal, round trip and HTTPS signer checks. Fresh hosted report acceptance remains separately open because GitHub cannot start jobs. No credential grant, key generation or workflow dispatch occurred during this policy/documentation amendment. Phase 1 remains 13/17; the Meteor ledger is unchanged (four consumed, six available).

### Standard verified recording integration (2026-11-12)

- [x] Record the user's selection of standard verified recording. Prepare one public PowerShell wrapper and exact-runtime resolver, both using the existing Node record/history/receipt owner; no second authority or optional recording path.
- [x] Install Node 24.22.1 only under the operator's local MoFaCTS tools directory, from the official Windows x64 archive. SHA-256 d2046d28c2c3dcd211ac5145c0bf30e2047ef9dfb306693c8c6e2eccd8b95fa5 and Windows Authenticode Valid verified. Global PATH and other project runtimes are unchanged.
- [x] Wire only the intentional canonical production-procedure hunks: runtime/helper/SSH-trust preflight before configuration/deployment, then six-field candidate plus standard verified recording after existing participant/readiness checks. Remove direct authority overwrite and native engine-reference imageId assignment. Preserve unrelated working edits using an independently staged HEAD-based patch.
- [x] All three PowerShell sources parse without errors. Execute only the extracted local preflight: pinned Node/helper/trust file pass. The existing local production record parses under the same owner; it was not rewritten. Seven focused Windows tests pass, including version mismatch, missing participant acceptance, classic/containerd identity, replacement/source mismatch and history/receipt behavior. No production connection, app request, image build or deployment occurred.
- [x] Final source verification passes: full lint/330 surfaces; combined complete Linux audit/source-security gate has 843 PASS, zero failures and 18 conditional skips (including the six Windows-only executions covered by the seven focused Windows passes above). Existing supplemental capture explicitly carries both public PowerShell helpers. Source/procedure whitespace checks pass. No app TypeScript, schema or authentication-boundary change; no Meteor rerun required for these Node/PowerShell workflow changes.
- [ ] Live use of the standard recorder against production remains unexecuted and needs production authorization. P1-04 remains open for its remaining live acceptance, not for the resolved prerequisite decision. Hosted report acceptance remains separately blocked by GitHub billing. Meteor allowance is unchanged: four consumed, six available.

### V1 source retirement and release-hook preparation (2026-11-12)

- [x] Finish P1-12: retire the ten superseded current V1 scanner/assembler/upload executables/helpers and remove unused V1 control/count/report builders from the shared utility. Existing V2 canonical/command, parsing, crypto and optional recovery-binding consumers remain intact. Frozen Phase 0 defect witnesses obtain exact source from 09f0c32fc2af6d220c699dd805133df3c0507c2e in private test-only temporary files; only their synthetic file assembler is executable. Current source retirement cannot change production's independently pinned historical checkout. Earlier Node source files match that retained revision before removal.
- [x] Add real fixture-input wiring: V2 workflow/access/wrapper sources belong to the existing supplemental test-input contract, and CI retains full Git history for immutable source witnesses. No network-fetch or substitute-source recovery is used. Retained app/CI proofs keep their original source/input digest; this change does not retroactively qualify new inputs.
- [x] Prepare observeDeploymentImage.mjs and recordDeploymentRelease.mjs: strict owner SSH/host trust, shared bounded Docker archive graph resolution, same-container recheck, immutable registry mapping, explicit participant acceptance and existing atomic record/history/V2 receipt publication. Classic/containerd, replacement/source mismatch, option injection, acceptance and history/readback cases pass. Canonical production procedure remains unmodified, preserving its unrelated edits; no production SSH, app request, build or deployment ran.
- [x] Verify final source: full lint/330 surfaces and combined complete Node audit plus expanded V2 source-security gate pass: 843 PASS, 12 existing conditional skips, zero failures. An earlier Windows source invocation could not access its WSL bridge; the supported explicit Linux run passed. Whitespace checks pass. No new app TypeScript, dependency or Meteor invocation. Four Meteor slots consumed, six remain.
- [x] Independently verify the new signing value against staging2 without accepting a report: correctly signed deliberately invalid body reaches report validation (400); wrong signer is denied (401). This proves the local signing value matches staging2, not that a GitHub job loaded its opaque copy. Private signing-acceptance receipt is retained with setup evidence.
- [x] Resolve the P1-04 integration choice on 2026-11-12: Phil selected standard verified recording with pinned Node as an operator-PC prerequisite; the following checkpoint owns implementation/verification. No optional basic-recording branch is retained. At that pre-integration checkpoint the procedure recorded Docker's native engine reference as imageId, which is not always a configuration digest; the standard hook now resolves that source ambiguity. No current production engine/record defect is asserted without access. Source and procedure review: deploy/security-audit/release-records.md. Phase 1 is now 14/17 complete; P1-04, P1-08 and P1-17 remain. Hosted acceptance is separately blocked before execution by GitHub billing.

### Report-writer setup execution (2026-11-12)

- [x] Revalidate the existing staging2 GitHub environment's sole main-branch policy, original six SSH/Tailscale secrets and denied-peer variable. Staging2 is healthy on accepted 1c72734b, matching workstation/root receipt digest c2d6e598ee57d3bf9c3ed4811e9a40c2cedad38d3f475db1c761fd055730fb71. Private Desktop folder ACL excludes broad user groups.
- [x] Create the separate operator-held RSA-3072 report pair in the approved Desktop folder; public SPKI SHA-256 97333d673b88ae8ef32adea7a7bc45514d9adb387bc2ce7c984d61a9a528c17c. The first attempt saved keys then stopped on a string/buffer comparison before any GitHub binding; the corrected explicit resume reused the same pair. Saved-key encryption/decryption of the retained accepted report passes. No private key leaves operator custody.
- [x] Publish only the existing staging2 ingestion value through private gh stdin, plus the public encryption-key variable. Create/delete/read-back absence/recreate rehearses binding withdrawal before workflow dispatch. Read back only names and public fingerprint; preserve the original environment bindings. Phil owns the continuing scoped staging2 report function. Private finite receipts: phase1-20261105/report-writer-20261112.
- [x] Activate the reviewed manual-only workflow source and update source/guide references. Full lint and complete Node audit suite pass: 535 PASS, nine conditional skips, zero failures. No app TypeScript/dependency change or Meteor invocation. This source activation is not hosted acceptance.
- [ ] Hosted exposure acceptance: latest existing CI run 43212891415 did not start; GitHub annotation says account locked due to billing. Do not dispatch the authorized exposure attempt into that known block or change billing. No fresh audit workflow or Meteor test ran. Continue independent source work; retain hosted acceptance as unexecuted.

### Remaining workflow permission boundary (2026-11-11)

- [x] Complete the selected-authentication producer, real-case vector revalidation, file CLI owners and independent protected-receipt metadata composition. Complete owned artifacts never turn missing Phase 2 protocols into PASS. Metadata records completion after acquisition and scanner source still comes from the actual Git checkout.
- [x] Prepare the complete manual-only staging2 V2 workflow as deploy/security-audit/staging2-v2-workflow.yml.review, outside active workflows. Its tested contracts isolate signing to the uploader, use the public encryption key as a variable, retain only encrypted reports, clean plaintext/SSH material and fail incomplete execution after truthful storage/retention. Exposure and full source contracts remain exact; full is not qualified until its deferred acquisition owners finish.
- [x] Final verification: full lint/330 surfaces passes; complete Node audit suite 535 PASS, nine conditional skips, zero failures; the actual expanded V2 source-security gate 298 PASS, three existing conditional skips, zero failures. No app TypeScript, Meteor packages or dependencies changed in this scanner/documentation batch. Exact accepted app Meteor proof on 1c72734b is reused; standing allowance remains four consumed, six available.
- [x] Inspect staging2 GitHub secret/variable names only. Existing environment has six SSH/Tailscale secrets and one denied-peer variable, with no ingestion signing binding or encryption-public-key variable. The earlier explicit identity grant excludes report ingestion. No production query, credential value readback, new secret, key generation, hosted dispatch or spend occurred.
- [x] Access decision superseded on 2026-11-12: the user delegated necessary scoped staging2 audit access under Section 0 conditions, including this prepared report writer and separate operator-owned encryption key. No further access approval is required for that eligible scope; technical execution remains open. Concrete source review: deploy/security-audit/staging2-report-writer-review.md. The current accepted staging2 deployment remains usable. P1-04, P1-08, P1-12 and P1-17 remain the four current deliverables; this is not Phase 1 or overall audit completion.

### Worklist reconciliation (2026-11-10, historical)

Eight of 17 deliverables are complete. The review closed P1-07 and P1-09
against their individual requirements in plan Section 12. The exact assembly,
independent server validation, projected reads, indexes and read-time integrity
have behavioral source and real-Mongo evidence. See the V2 file pipeline,
receiver storage and corrected HTTP/Mongo checkpoints below. The earlier
open labels in those dated checkpoints describe their status at the time.

Nine deliverables remain. P1-04 covers permanent release integration. P1-08
and P1-10 through P1-12 cover the coordinated activation and V1 retirement.
P1-13 covers the outstanding V2 presentation and final integration checks.
P1-14 and P1-16 retain staging2 and previous-image rollback qualification.
P1-17 closes the operator documentation after those procedures are verified.
All Phase 1 exit gates in the plan still apply.

### V2 admin presentation and assembly command (2026-11-10)

- [x] Verify the V2 admin data adapter against the storage projection. Source
  cases cover empty history, independent latest profiles, distinct scanner and
  deployment identities and rejected malformed summaries. Download rendering
  has a separate suite for exact JSON, escaped HTML and digest verification.
- [x] Add the explicit V2 assembly command. It resolves the scanner SHA from
  the Git checkout and takes the target from the protected environment.
  Both exact report profiles passed synthetic checks. A checkout smoke test
  independently matched the reported SHA to Git HEAD.
- [x] Verify the current source. Full app typecheck and lint passed with 330
  classified surfaces in the working tree. The Linux V2 source suite passed
  266 of 266 cases, with zero skips. The existing V1 workflow and admin view
  remain active. No live requests or new staging checks were made.
- [x] Publish the verified 42-path cohort. It is included in 070a1c9a, verified
  against remote main on 2026-11-10.
- [x] Verify the committed client adapter and two outcome parity cases through
  the separate local Meteor receipt for 070a1c9a. It passed 1,011 server and
  1,245 client cases with zero failures/hooks. Receipt inspected 2026-11-11.
- [x] Execute the five newer rendered-page cases: all passed on bf37152b in
  standing Meteor slot 1. P1-13 is closed; P1-08 retains the protected selected-
  case inventory, workflow and route wiring. Reuse this accepted rendering proof.

### Native Meteor verification: capacity decision (2026-11-06)

Phil approved a disposable staging2 tooling build and one existing integration
allowance. The conditional retry used the remaining project authorization and
Section 0 decision 5's standing staging2 offline permission. The native attempts
introduced no new spending, production testing, persistent account/access grant
or application deployment.

- [x] Prepare the isolated tool image: official digest-pinned Playwright 1.60.0
  Ubuntu 24.04, Meteor 3.5.4, Node 24.22.1, npm 11.19.1, Undici 7.30.1 and Docker
  CLI 29.8.2. Setup corrected the ordinary bootstrap image's unsupported Ubuntu
  26.04 browser platform, private-home traversal and root archive-ownership
  behavior. Use image-local non-root UID 2000 with zero capabilities.
- [x] Verify actual private read-only checkout/capture mounts, writable test copy,
  four EROFS write/chmod refusals and no Docker socket. The trusted source-capture
  coordinator is separate from the test processes. No permissions or CSP were
  relaxed, and deployed settings/data were not mounted into tests.
- [x] Capture/re-export clean source twice, using ordinary Linux Git modes. Both
  preparations independently produced the same source/test-input identities.
- [x] Verify the receipt writer: three rejection/round-trip tests pass on Windows
  and final non-root Linux. Full app lint covers 323 surfaces; explicit new-tool
  lint and both Bash syntax checks pass. No app TypeScript changed in this batch;
  the committed host batch's full typecheck remains its retained source check.
- [x] Classify setup dependency warnings through existing read-only full/runtime
  policy on Windows and Linux: PASS, zero HIGH/CRITICAL runtime findings, three
  moderate runtime advisory packages, 20 development advisory packages and zero
  confirmed build exposures. No dependency/policy was changed. This does not mark
  the separate GitHub Security, sidecar or secret-scan jobs passed.
- [x] Execute and honestly retain two failed full-suite attempts (table below).
  Both passed 26/26 harness checks and compiled the client, then received SIGKILL.
  Docker OOMKilled=true confirms the resource failure. Neither produced complete
  server/browser run evidence or a successful native receipt; post-test source
  qualification did not complete. No new Meteor/Mongo acceptance is claimed.
- [x] Verify cleanup: all job-labelled containers, cache volumes and networks
  were removed. Slot 8 used the bounded staging2 offline window; the same three
  original container IDs/images were restored running/healthy. Pause recorded
  17:39:12Z; restoration recorded 17:41:16Z. The app required Docker's 30-second
  stop timeout (exit 137, OOMKilled=false); MongoDB/Redis stopped cleanly. This is
  liveness/identity restoration, not new learner-flow acceptance. No volume was
  removed from the original application.
- [x] Complete the full server/browser suite and post-test source verification
  on the authorized local worker (slot 9 outcome below). Retain both failures.
- [x] Select local Ubuntu-MoFaCTS for the bounded trial; staging2 stays the
  security target. Future local use still requires applicable authorization.

| Conditional invocation | UTC start / finish | Worker limit / environment | Result |
| --- | --- | --- | --- |
| 7 | 17:23:21 / 17:24:41 | 2 GiB; staging2 application running | FAIL: container OOM; no complete Meteor run evidence |
| 8 | 17:39:32 / 17:40:34 | 2.5 GiB; original staging2 services paused | FAIL: container OOM; original services restored |

Exact tested source: 92d7d28b3409e1e865873c3c384505033fe66cb0 (clean).
Source snapshot: 76a9dfa03f878ba30204b50929d24ba41333aa7c265acb9bff484b4eca11c6d2.
Supplemental digest: 11cb2d2c73e58ba41d590cc2ef2d29038031f527cede9238f27200f0ea38f585.
Test-input contract: 242ba85496b5a17cacb3d262dda3f9aebcd6b278c0bec1bca4d49631de16d080.

Private native release evidence is retained under
MoFaCTS-Release-Evidence/phase1-20261105/native-staging2-slot7 and slot8. Bounded
archives contain logs, source/limit/OOM metadata and the restoration witness;
no source settings, credentials or database records were copied. Archive SHA-256:
slot 7: 65d2a7e076cc9df55364c8cd8f7993b69bbfd0082a36c550a6a20bb569cca04c;
slot 8: d0395c041761708a1412f99470bfad2d2c82a88114cc234d38629b0dbdf61d41.

Phil then explicitly authorized the older staging server as an alternative for
this isolated test task, overriding its freeze only within that scope. The
canonical procedure's SSH target matched staging.optimallearning.org DNS, and
existing host-key trust passed. Read-only preflight observed Ubuntu 24.04.3,
Docker 28.5.1 / Compose 2.40.2, two CPUs, 3,834 MiB physical RAM, 2,734 MiB
available, no swap and 18 GiB free disk. Its three services were healthy. It has
the same memory constraint as staging2; no install, build, test, stop/restart,
settings/data access or mutation was performed there. No invocation was spent.

**Current compute authorization (updated 2026-11-06):** Phil has now explicitly
authorized a bounded trial on his existing local Linux environment while the PC
is not heavily used. This supersedes the earlier remote-only preference for this
trial. Use Ubuntu-MoFaCTS and its existing Linux Docker engine; preserve JEDM and
other local containers, impose a 4 GiB / two-CPU test limit, and use one of the
two remaining conditional invocations. No Docker/WSL restart, new persistent host
dependency, application deployment or publication is authorized. Older staging
was previously explicitly authorized as an
alternative, but its read-only preflight found the same 4 GB RAM class; no test
was spent there. A separately, explicitly approved one-use production capacity
check also reported 3,834 MiB RAM, 1,268 MiB available, two CPU threads and no
swap. That inspection is spent and grants no production test/start/change access.
Production is not a candidate test host.

### Remote verification-method review (2026-11-06)

Phil requested a review of the remote method and verification scope before
committing more resources. This review ran no tests/builds/server commands,
installed no dependency, changed no runtime/source configuration and consumed
none of the two remaining conditional Meteor invocations.

- [x] Re-read the Phase 1 gates and verification matrix. The current host-contract
  batch still needs supported Meteor execution of its two new shared-runtime
  cases and the changed real-Mongo storage fixture. Standalone Node success does
  not prove those framework/persistence assertions.
- [x] Trace the actual full-suite entry points. server-test-entry.js imports
  server/main.ts and all registered server/common/top-level test modules;
  client-test-entry.js imports client/index.ts and all client test modules. The
  wrapper forces server and client execution, rejects partial-suite selectors,
  and the evidence validator requires exact module membership on both sides.
  Selecting fewer assertions is not a demonstrated way to avoid app compilation.
- [x] Review the two failures. Both passed 26 harness checks and compiled the
  client before SIGKILL/OOM. Neither produced complete Meteor outcome evidence.
  Existing logs prove a container-limit failure, not which individual compiler
  cache/process caused the peak or the exact RAM needed for a successful run.
- [x] Review the affected source boundary. New host contracts/evaluator imports
  and real-Mongo fixture are server/common tests; the direct client/component
  search found no references to those new V2 modules. A smaller server-only
  checkpoint could be proposed, but it is not the current full-suite contract.
  A dedicated reduced harness/evidence format would require explicit review and
  additional maintenance; it is not the first recommendation.
- [x] Verify a supported memory-saving candidate. Meteor 3.5.4's installed
  tools/fs/optimistic.js:90 reads METEOR_DISABLE_OPTIMISTIC_CACHING globally; its
  makeCacheKey returns no cache key when disabled. Official 3.5.4 documentation
  identifies this cache as a significant build-memory consumer. The current
  native worker does not set that flag. The documented recommendation specifically
  discusses build/deploy; savings for our Rspack meteor test --once invocation
  remain UNMEASURED. This is a candidate, not a proven repair or capacity guarantee.
- [x] Check other shortcuts. Existing app Rspack memory-cache customization is
  explicitly excluded from Meteor.isTest, so do not modify the local watcher
  path. Existing worker flags set memory-swap equal to memory (swap prohibited),
  and the remote hosts reported no swap; adding swap would require both an
  explicit host-lifecycle plan and bounded container swap configuration.

**Recommendation, not yet executed:** retain the full server/browser gate for
this runtime-contract batch. First propose a single remote staging2 trial with
METEOR_DISABLE_OPTIMISTIC_CACHING=1 passed to the test process, retaining the
existing source capture, exact test inventory, pinned runtime, private synthetic
MongoDB, non-root/capability-free worker, fixed RAM/CPU limits and verified
restoration window. Record the compiler setting with tool/source identity and
accept only complete server/browser outcomes plus post-test source verification.
Do not silently change client/server coverage, raise memory limits, add swap,
claim genuine GitHub proof or waive the failed integration result.

Use the already-built tooling; do not expand the native release-proof machinery
or create a parallel minimal Meteor app for this trial. Reuse passed checks while
their owning source is unchanged. Documentation/standalone operator-only edits
that do not affect Meteor/client/test contracts should use their applicable
verification-matrix checks rather than automatically consuming a full Meteor run.
This does not defer required runtime proof for the current application batch.

If the cache-setting trial still fails, preserve the last conditional invocation
and prepare a separately reviewed temporary swap plan on the isolated remote
host before discussing another server purchase. Swap has a performance cost;
no host swap configuration or new resource/spending is authorized by this review.

Primary references: https://docs.meteor.com/cli/environment-variables#meteor-disable-optimistic-caching
and https://docs.docker.com/engine/containers/resource_constraints/#--memory-swap-details.
The approved full-suite gate and all Phase 1 acceptance states remain unchanged.

### Authorized local Linux trial preparation (2026-11-06)

- [x] Confirm current capacity and installed tools without changing services:
  dedicated Ubuntu-MoFaCTS user/runtime, Node 24.22.1, Docker 29.7.2, Compose
  v5.4.0, Linux/amd64 engine, about 13 GiB VM memory available and ample disk.
  Windows reported about 6.4 GiB available physical RAM at preflight. Existing
  JEDM/local MongoDB containers remain running; their IDs/images/start times are
  recorded before preparation for an exact post-run comparison.
- [x] Reuse the same tooling recipe with a fresh clean Linux checkout of commit
  92d7d28b3409e1e865873c3c384505033fe66cb0. Extend the explicit private job-root
  contract to /var/tmp and use the existing pinned coordinator Node parser rather
  than requiring an additional host jq installation. Keep source-mode protection,
  non-root UID 2000, zero capabilities, no Docker socket in tests, private MongoDB
  and complete server/client discovery. Test budget: 4 GiB, two CPUs, no container
  swap; require at least 6 GiB available VM memory before invoking tests.
- [x] Finish tool-image/dependency preparation and validate all three final
  helper regression tests under Linux. The local source snapshot and supplemental
  digest exactly match both earlier remote captures. Reserve conditional slot 9
  immediately before this authorized invocation.
- [x] Complete the full Meteor suite, source re-export and native evidence checks;
  verify ownership-checked cleanup and unchanged pre-existing local containers.
  Exact acceptance and pending outcomes are recorded below.

This trial keeps canonical compiler settings; the optional build-cache change
from the review remains an unexecuted candidate. It changes compute allocation,
not test coverage or application permissions. This preparation checkpoint
preceded slot 9; its completed outcome and the sole current counter supersede
this historical reservation.

The optional tooling and notes remain LOCAL and UNPUBLISHED. The application
Meteor gate is now satisfied for the exact tested source; full Phase 1 items
retain their other open requirements. Do not qualify/release an image, deploy an
application or publish this batch without applicable gate resolution and explicit
commit/push permission. Native evidence must not forge GitHub coordinates or
substitute for consumers requiring genuine CI/image proof.

### Local Linux full-suite acceptance (2026-11-06)

- [x] Execute conditional slot 9 once on Ubuntu-MoFaCTS using the existing Linux
  Docker engine, default compiler/cache settings and the complete canonical
  npm run test:ci entry point. UTC start 22:44:43, finish 22:46:15 (92 seconds
  for the suite lane; tooling/dependency preparation is separate). Worker capped
  at 4 GiB/two CPUs; private MongoDB 384 MiB/0.25 CPUs, neither with swap allowance.
  This establishes one successful capacity profile, not a measured peak/minimum.
- [x] Validate exact complete module inventories: server 155 modules, 985 passed,
  zero failed, 15 pending; client Chromium 213 modules, 1,237 passed, zero failed,
  seven pending. Zero hook failures. Pending assertions remain pending.
- [x] Inspect actual PASS outcomes for the two new host descriptor/policy cases,
  extended signed-envelope/unique-nonce real-Mongo fixture, retained V1 bytes case
  and earlier UDP partial-evidence case. P1-06/09/13 subchecks are updated above;
  acquisition, endpoint binding and previous-image gates remain open.
- [x] Compare source before/after: identical clean commit 92d7d28b and the same
  snapshot/supplemental/test-input digests as both remote attempts. The unrelated
  working-tree changes were excluded from the tested clean source and preserved.
- [x] Verify UID 2000, zero effective capabilities, no test Docker socket, two
  retained read-only mounts/four refused write operations, and a writable test
  derivative. No settings, credentials, deployed volumes or learner data used.
- [x] Verify successful non-OOM container exit and empty job-labelled container,
  network and volume inventories. All eight pre-existing local containers retain
  exactly their IDs, images, start times and running states. No global restart,
  cache flush or application deployment performed. Source/tool image/logs retained.
- [x] Retain 25 bounded evidence files with a SHA-256 manifest in the private
  MoFaCTS-Release-Evidence/phase1-20261105/native-local-slot9 directory, plus an
  independent acceptance-review.json checking hashes, cases and cleanup.

- [x] Verify final tooling changes: all three receipt regressions pass on pinned
  Linux Node 24.22.1, explicit operator-script lint and both Bash syntax checks
  pass, and full npm run lint passes (323 security surfaces). No app TypeScript
  changed; retain the committed batch's passing full typecheck rather than
  repeating it for operator-only changes. All eight unrelated file hashes match
  their initial values; canonical companion repository paths remain verified.

Raw run SHA-256: f09aa4558cdb4abd5664023a0eb7f1678379094e4f0488eeea0403ebe7b2b7af.
Retained manifest: 36397b0c3933055a0ba5bb748ffe32271a06f9d4a39afe83bda69ec94a63d233.
Original native receipt: b4c01861bc0fc93b4e54347aaf8a1b5c3e0cf12dca9c9615bcc4cc5df5c9d24e.

Receipt metadata correction: the original toolImageConfig/mongoImageConfig
fields contain Docker native image IDs, not proven OCI config digests. On this
Docker containerd store the tooling ID is an OCI index digest. Preserve the
original receipt and its honest unqualified status; acceptance-review.json records
the correction. The unpublished writer now names these fields toolImageId and
mongoImageId; bounded regression tests verify the labels. This operator-only
correction does not change the tested application or need another Meteor run.

This passes the supported Meteor application gate for this exact committed
source. GitHub billing-lock failures remain failures; separate GitHub Security,
sidecar/secret-scan, Compose release and image qualification checks are not marked
passed. Active V1, production and staging deployments remain unchanged. Phase 0
stays completed; Phase 1 remains in progress.

Next publication boundary: explicit approval to commit/push only the optional
integration-tooling/documentation batch, preserving unrelated changes. No further
Meteor invocation is proposed for documentation/receipt-label-only changes. After
publication, continue P1-06 actual bounded host acquisition and its Linux
qualification from the written plan; protected installation/cutover remain
separate approval boundaries.

### Host collector draft and decision P1-D5 (2026-11-06)

- [x] Publish the separately approved nine-file integration-tooling/notes batch:
  commit 0572c26d, pushed to origin/main. Pre-commit manifest, staged lint and
  secret checks passed. The skip-ci commit changes no application runtime code;
  no further Meteor invocation was consumed. The slot 9 proof remains bound to
  clean source 92d7d28b, not a newly qualified image or deployment.
- [x] Trace the complete V1 host acquisition and current V2 descriptor/evaluator,
  reusing existing listener/firewall/Apache/Sidecar/Mongo role helpers. Active V1
  files, workflow selection, deployed hosts and protected configuration unchanged.
- [x] Write an inert acquisition-only shell draft, read-only Mongo connectivity
  probe and synthetic root-Linux fixture harness. No verdict/title/severity table
  is added to Bash. This checks off source preparation only, not a completed or
  qualified collector. No production or staging probe/installation was executed.
- [x] Verify three standalone Mongo VM tests, including explicit access denial,
  confirmed anonymous read, transport/query errors, replica mismatch, credentials
  and absence of raw-record/secret output. The native fixture is explicitly
  skipped when root Linux/jq is unavailable; a skip is not acceptance.
- [x] Identify the actual Linux prerequisite: jq is absent both from dedicated
  Ubuntu-MoFaCTS and the retained Meteor tooling image. No package was installed.
  The attempted Linux source-security suite FAILED with spawnSync jq ENOENT in
  existing Sidecar policy tests. This required failure blocks publication of the
  new collector batch until corrected and reverified. No tests were weakened.
- [x] Identify a source-grounded measurement gap before qualification. V1's
  Docker check requires app_bind_count == 1 in addition to safe publications;
  its proxy check independently requires active Apache and Syntax OK. The V2
  docker-publications-v1 and reverse-proxy-v1 descriptors omit independent facts
  for those requirements. Current complete "safe" values cannot encode every
  required negative case. Do not silently weaken coverage or repurpose a field.
- [x] Decision P1-D5 APPROVED: extend the still-unreleased descriptor/evidence
  shapes with the expected application-publication count and independent Apache
  active/config-test facts, preserving the existing check claims and severity.
  Update the shared validator/fixtures and golden digest together. Prior exact
  source evidence remains retained; new shared contracts require fresh runtime
  proof. No application access policy, service account or released contract changes.
- [x] Install the explicitly approved distribution jq package and its two normal
  dependencies in dedicated Ubuntu-MoFaCTS; zero packages upgraded and no service
  restart. The native fixture and formerly jq-blocked source-security gate now
  pass. Exact versions/outcomes are in the completion checkpoint below.
- [x] Complete the emitter under the approved contract and pass native fixtures.
- [ ] Prepare protected Linux forced-command/install/rollback qualification.
  No candidate installation or active scanner selection is authorized by this
  source draft. P1-06/14/15 stay open. One conditional Meteor invocation remains.

The draft and reviewable boundary are documented in
deploy/security-audit/host-observations.md. New source and notes remain local and
unpublished. No app TypeScript changed in this batch; its full typecheck is not
repeated for Bash/JavaScript/test/documentation-only work.

- [x] Final full npm run lint passed, covering 323 security surfaces. Explicit
  standalone probe/fixture lint and Bash syntax passed. An initial probe lint
  error (control-character regex) and redundant-global warning were corrected
  and the final checks are clean. All eight unrelated file hashes still match
  their entry values. No extra Meteor invocation, system installation or host
  service change occurred. The separate jq-dependent source-security failure
  and unexecuted native collector fixture remain open; publication is blocked.

### Host collector completion and mini audit (2026-11-06)

This is the current checkpoint after Phil approved both P1-D5 and jq installation.

- [x] Install jq/libjq1 1.7.1-3ubuntu0.24.04.2 and libonig5 6.9.9-1build1 in
  Ubuntu-MoFaCTS only. No package upgrade, Docker/JEDM restart or paid resource.
- [x] Add expectedApplicationPublicationCount, apacheActive and apacheConfigValid
  to the unreleased descriptor and shared sufficient-failure proofs. No field is
  repurposed. Observed missing/duplicate required app publication, inactive Apache
  or demonstrated syntax error gives FAIL; unavailable evidence cannot give PASS.
  Golden descriptor digest is now
  4646d0cae686fe24499a554e27101fc95a8266d3e3f3308d7a3396d9c91696e0.
  The 70/23 catalog digest/membership and active V1 contracts are unchanged.
- [x] Complete acquisition-only source and real Bash/jq/AWK synthetic fixtures.
  All 26 scenarios pass, including the new three requirements, permission/argument
  rejection, partial confirmed violations, malformed/oversized/NUL output and
  explicit absence of helper authentication. The first run correctly rejected
  copied files retaining non-root ownership; fixtures now explicitly establish
  root ownership/modes on their private copies. No runtime guard was weakened.
- [x] Full typecheck, full lint (323 surfaces), explicit probe/fixture lint and
  Bash syntax checks pass. Full source-security: 135 total, 134 pass, zero fail,
  one existing CI-only V1 fixture skipped. The previous jq ENOENT failure is
  resolved. A separate native collector fixture did execute, not skip.
- [x] Close the test-input acquisition wiring gap found in the mini audit: both
  new deployment readers are now in the existing reviewed supplemental closure.
  All 16 test-input regressions pass, including exact copying and a changed
  reader changing its supplemental digest without changing build-source bytes.
  This changes test-input identity; recapture the new source rather than patching
  an accepted old snapshot. No broader capture implementation was rewritten.
- [x] Final lint rerun after acquisition-list changes passed (323 surfaces).
  All eight pre-existing local containers still match their retained IDs/images/
  start times/running states; zero native fixture directories remain. The new
  batch contains 17 intentional files and leaves eight unrelated files untouched.
- [x] Preserve all eight unrelated file hashes and verify active V1 host script,
  scheduled workflow, receiver route and application dependency manifests unchanged.
  Canonical config/wiki protocol searches found no dependent measurement consumer;
  no TDF, account, learner-history, access-policy, UI or localization change.
- [x] Check retained slot 9 receipt hash/source/results rather than repeat Meteor:
  source 92d7d28b, 985 server/1,237 client passed, zero fail/hooks, 15/seven pending.
  It remains proof of that source only. No new Meteor invocation was consumed;
  one conditional invocation remains unreserved.
- [x] Commit/push the explicitly approved 17-file batch as 6a7acc1e3d34a7f8cc7b65d6607d03c9cd5ae392.
  Hooks passed and exact reviewed hashes were unchanged. Both local HEAD and
  origin/main match. No unrelated file was included.
- [x] Execute supported Meteor proof of the amended descriptor and added shared-
  runtime case on committed source 6a7acc1e, using slot 10 once. No current app
  release or image qualification is issued.
- [ ] Continue protected installation/forced-SSH/paired rollback qualification,
  independent identity composition and the remaining Phase 1 integration gates.

#### Mini audit: closed work versus actual remaining gates

| Area | Evidence and disposition | Next action |
| --- | --- | --- |
| Phase 0 | All 19 original plan rows, optional metadata repair P0-20 and final completion review P0-21 are checked. Reuse that completed review; 21 ledger entries are not 21 original deliverables. | Keep closed; do not repeat the final audit, recovery setup or characterization. |
| Phase 1 source completion | The four foundations P1-01/02/03/05 retain their proof. P1-06 source is now complete after slot 10, giving five completed source deliverables. | Reuse them; protected execution remains P1-14/15, not another implementation of P1-06. |
| Prior host and storage runtime proof | The retained native receipt and prior CI checkpoints establish their exact earlier sources. | Close the three stale historical Meteor pending actions; preserve actual GitHub failures/image limitations. |
| Current collector | Source, 26 Linux fixtures, required local checks and exact-source Meteor slot 10 pass; nothing is installed or activated on a protected host. | Protected-channel/install/rollback qualification remains open. |
| Remaining Phase 1 | Twelve deliverable rows stay open, many partially implemented: identity/receiver wiring, host qualification, storage rollback, cutover and final operational docs. | Work only from those current rows; a source fixture does not close an operational gate. |
| Duplicate implementations | Active V1 and inert V2 are the explicitly approved development isolation. Existing low-level helpers are shared. | Retire superseded V1 orchestration at coordinated cutover; no cleanup/removal now. |

Confirmed progress-record defect: dated unchecked Meteor/startup actions still
looked outstanding after slot 9 succeeded. They are now reconciled against that
receipt, with the GitHub-only and new-source gates kept distinct. No unrelated
unused-code claim or broad redesign was inferred. Historical statements describe
their dates; the current 17-row table and sole allowance counter own ongoing work.
A second confirmed wiring defect was the new deployment files missing from the
supplemental test-input list; this is repaired and covered by the 16 passing
acquisition tests. The earlier source-security run remains accepted for its
unchanged owners; only the affected acquisition suite and required lint repeat.

Next permission boundary: publish this reviewed collector/contract batch and
prepare one exact-source integration run using the remaining Meteor allowance
in the accepted local Linux Docker lane. Protected host installation, application
build/push/deployment and production access remain separate scopes.

### Collector publication and final authorized native run (2026-11-07)

- [x] Publish only the approved 17-file collector/contract batch as 6a7acc1e.
  Required prior local checks remain accepted because post-hook source hashes
  match exactly. Reusing them avoids repeating unchanged typecheck/fixture gates.
- [x] Verify local Ubuntu-MoFaCTS capacity: Linux/amd64 Docker 29.7.2, about
  13 GiB available VM memory. Preserve the eight pre-existing local containers.
- [x] Complete the fresh private clean checkout/tool preparation for 6a7acc1e.
  Exact tool/dependency assertions and source capture passed; both new acquisition
  readers exist byte-identically in the captured test derivative. The test-input
  contract digest is d72fc0c5c133529897d95e18e6dfbb0228754f5ee31396be9b81f653739ebf0f.
  Test process remains capped at 4 GiB/two CPUs, with private bounded MongoDB.
- [x] Invoke conditional slot 10 once and validate complete server/browser evidence,
  the new shared-runtime case, unchanged source, isolation and owned cleanup.
- [x] Retain 25 bounded evidence files plus an independent acceptance review;
  reconcile P1-06/13. The source P1-06 deliverable is complete; its operational
  qualification is still explicitly owned by P1-14/15.
- [x] Prepare the actual non-production protected-channel qualification for review,
  including the exact nine-file source packet and install/restore cohort map.
- [ ] Approve/execute the staging2-only protected test window and mandatory rollback.
  No installed command, key, sudo policy or protected configuration was changed.

Phil explicitly approved commit/push, same Linux Docker preparation and the final
remaining Meteor invocation, with continuation until a real decision. No blanket
retry, extra Meteor allowance, new system dependency, protected host installation,
application release/deployment or production access is implied. The active goal
continues while the specific preparation/test process is monitored.

### Collector exact-source Meteor acceptance and next decision (2026-11-07)

- [x] Complete the same supported native lane on 6a7acc1e. UTC 12:37:02 to
  12:38:36, 94 seconds for the suite lane after separate setup. Full inventory:
  server 155 modules/986 passed/15 pending, Chromium 213 modules/1,237 passed/
  seven pending, zero failures or hook failures. Pending assertions stay pending.
- [x] Check the new app-publication/Apache case actually PASSED, not merely that
  its module loaded. Case ID:
  163b5d02aa8b37203719cfb85d6a5f02c01f711452e49aa1ccc37be5166a05fe.
  Prior descriptor, partial-host FAIL, real-Mongo storage/nonce, retained V1 bytes
  and UDP cases also passed in the same run. No application tests were selected out.
- [x] Verify clean source before/after, including both new acquisition readers.
  Snapshot: 8d44ef2ee5709bc5f2fc0d1bc505331b18deda9e4f42d8ac0d596868ec8b7252.
  Supplemental: da6bfa98a726a3132e06003ede41f5e951c259d4404c12b2714dce815c63f11b.
  Test-input contract: d72fc0c5c133529897d95e18e6dfbb0228754f5ee31396be9b81f653739ebf0f.
- [x] Verify UID 2000, zero capabilities, no test Docker socket, two retained
  read-only mounts/four EROFS refusals and writable derivative. Test container
  exited zero without OOM. Fixed limits remained 4 GiB/two CPUs, Mongo 384 MiB/
  0.25 CPUs; no container swap allowance. No permissions/CSP were relaxed.
- [x] Verify empty owned container/network/cache inventories and exact equality
  of the eight pre-existing container IDs/images/start times/running states.
  No local application service, deployed volume or learner data was changed.
- [x] Retain native-local-slot10 under the existing private Phase 1 evidence
  directory. Manifest SHA-256:
  e85905f47e1aff5866137e02e915a0a2220916e08218a58a81efeebf2e6dcf15.
  Raw run: a12ac708ae7f13edc7b5b903c6c4763e112a95d6c8f01aa59637c7479d6d131e.
  Native receipt: dfea0ffc25813783dfcd77f157ff0731b45685a6c1e4b8cf316a40fc38ccaeff.
- [x] Prepare the public-source-only nine-file qualification packet from the
  same clean checkout, with fixed destinations, root ownership/modes and hashes.
  It is prepared-not-installed under private host-qualification-6a7acc1e evidence.
  Packet manifest: ed152cfd3b194a0bf7196f5c575321c7f61328a4c08edd5fd43afc4841ec4b35.
  Review draft: deploy/security-audit/host-qualification-review.md (local only).
- [x] Apply the existing standing staging2 testing authorization to the bounded
  restricted-SSH window. A repeated permission request here was unnecessary; the
  completed qualification and restoration record below supersedes that request.
  No new account/key/SSH/sudo permission, application restart, firewall change or
  production access occurred.

The application integration gate is satisfied for this exact committed source.
Native receipts remain unqualified for release/image purposes; GitHub startup
failures are not relabeled as passed. P1-06 source is now checked off, and the
five-complete/twelve-open queue separates source completion from P1-14/15's real
protected-channel acceptance. Phase 0 remains closed. The Meteor pool is spent.

### Protected staging2 host qualification completed (2026-11-07)

Current queue: six source/procedure deliverables complete, eleven open. P1-14's
host subgate is complete; its staging ingestion/rollback subgate remains open.
P1-15 is complete for the reviewed procedure/hashes and staging2 restoration.
The larger Phase 1 goal stays active. Milestones, progress reports and approval
requests do not complete it; audit the full current queue and acceptance gates
before any completion claim. Reuse checked evidence unless relevant inputs change.

- [x] Confirm the existing private staging2 endpoint against its already trusted
  host key and protected configuration's explicit staging2 hostname. No trust
  file, key, policy, account or access grant changed.
- [x] Record the nine installed destinations, three SSH/sudo policy fingerprints
  and three healthy container identities/start times. Current V1 returned nine
  PASS controls through the existing restricted channel. Preserve this baseline.
- [x] Test the optional root controller on disposable Linux filesystems: ten
  cases passed, including timeout, TERM, killed-controller recovery, concurrent
  edits, partial install and invalid-input rejection. Bash syntax, explicit new
  test lint and full app lint passed; 323 security surfaces. No app source or
  shared contract changed after the accepted 6a7acc1e Meteor run.
- [x] Transfer the exact nine public-source files and pin the packet, enriched
  preflight and controller digests. Seal a root-only recovery copy; save previous
  files before replacement. The six already-identical shared helpers were not
  rewritten. Only the command and two previously absent V2 files changed.
- [x] Exercise the real restricted SSH channel, 13:21:49Z-13:22:05Z: normal and
  overridden arbitrary-command responses passed canonical bytes/version/bounds
  and shared Node evaluation; PTY and forwarding denied. No marker executed.
  The initial local PTY verifier wrongly excluded SSH exit 255; correct the
  assertion to the established explicit-denial rule and revalidate the same
  retained responses. No repeat window or integration invocation was consumed.
- [x] Record eleven internal PASS controls. UDP host measurements were accepted;
  without new external evidence the composite remains ERROR/evidence-incomplete,
  not a claim of complete public UDP safety. Retain the existing 26 synthetic
  adverse-branch cases rather than damaging live services to repeat them.
- [x] Complete operation/restoration with exit zero/zero, then independently
  compare original cohort presence/hashes/modes/link counts, policy hashes/modes,
  container IDs/images/start times/healthy states and restored nine-PASS V1
  response/receipt. Independent acceptance: 13:23:53Z. No application restart,
  settings/data change, active V2 selection or production/original-staging access.
- [x] Retain bounded private receipts and the small root-only remote recovery
  job. Exact coordinates and reusable operator procedure are in
  deploy/security-audit/host-qualification-review.md. That is the host receipt
  owner; the current queue records completion without another control inventory.
- [ ] Continue the inert receiver/composition and isolated previous-image storage
  qualification preparation. Existing V1 orchestration/receiver remain active.
  New publication, integration runs and excluded operations keep their own
  boundaries. The spent Meteor allowance remains zero; do not rerun it.

Normal V2 observation SHA-256:
aec778f57ec020bc2d7780a1e6c21b81c595f58a31889d3b33ccea7538190d7b.
Tested controller SHA-256:
ea56c08474508e82a6229ec695ee4053ac32a97f30435b9e21642623b954c345.
Previous and candidate command hashes, packet and baseline digests are retained
in the linked procedure and private evidence. Source remains 6a7acc1e; the
operations helper and these result notes remain local, not yet published.

### Delegated storage decision P1-D6 and previous-image baseline (2026-11-07)

Section 6.6 already delegates the storage choice to compatibility evidence.
The actual selected previous image presents V2 as current V1 when both share
security_audit_reports. Use security_audit_reports_v2 for the new format;
the old collection/records remain retained. No dual current ingestion, archive,
historical UI, destructive migration or new operator decision is introduced.
Binding and full candidate rollback qualification are still unfinished.

- [x] Prepare the reusable optional Compose/operator lane with generated synthetic
  settings, account/token and reports, private networking, no published ports,
  fixed memory/CPU/swap limits and exact original-service comparison. No learner
  or deployed/provider credentials/settings were copied. No app was compiled.
- [x] Verify the approved immutable platform, public OCI revision label and
  config mapping with the existing bounded Docker-archive reader. Docker's
  native ID is the platform digest here, not the config digest; the initial
  wrong direct equality check failed before services and was corrected.
- [x] Retain setup failures honestly: attempt 1 stopped at image preflight;
  attempt 2 ended before app execution because an interactive child consumed
  controller stdin. Its zero exit was NOT accepted because the stage was
  incomplete. Explicit child stdin and an acceptance-stage guard now prevent
  that false green. Three synthetic root-Linux coordinator tests pass.
- [x] Diagnose attempts 3-5 without accepting them: old app startup failed in
  accounts-password index creation, not OOM. Bounded diagnostics confirmed Mongo
  code 14031/OutOfDiskSpace and only 56,580 KiB free on the 256 MiB tmpfs.
  Mongo's documented default index-build floor is 500 MB. Replace the undersized
  tmpfs with a private job-owned disk directory and require 1 GiB available;
  do not lower Mongo safety settings. Every attempt cleaned up and preserved
  all three original service identities/start times/health.
- [x] Complete attempt 6 at 14:17:38Z, operation/cleanup exit zero/zero, with
  27,286,404 KiB available on the synthetic Mongo filesystem before app startup.
  Actual DDP anonymous denial/admin login, root/health, V1 list/latest/get and
  authorized JSON/HTML bytes/digests passed against the selected old image.
- [x] Observe the unsafe one-collection case: V2 was listed as V1, selected as
  latest full, and served through the old authorized JSON download. Version
  separation preserved exact V1 JSON/HTML bytes, excluded the unsupported V2
  report, retained its digest and kept the ordinary V1 TTL index.
- [x] Independently verify zero owned containers/networks and absence of the
  temporary Mongo directory, then compare the original auditor cohort, policy
  hashes and three original container IDs/images/start times/healthy states
  with the retained host baseline. No deployed app restart/change occurred.
- [x] Verify four fixture-isolation/DDP Node cases and three fake-Docker root
  coordinator cases on pinned Linux Node 24.22.1. Full pinned npm run lint and
  explicit operations lint pass; 323 surfaces. The ten protected-window cases
  remain accepted. Eight unrelated file hashes are unchanged. No Meteor suite
  invocation was used; the allowance remains zero.
- [ ] Implement the selected V2 collection binding and inert receiver composition.
- [ ] Qualify the complete candidate/previous/candidate sequence after a candidate
  exists. This old-reader prequalification does not check off P1-16 as a whole.

Private receipt: previous-image-baseline-6a7acc1e/attempt6/runtime-acceptance.json.
Receipt SHA-256: cbcc45dea01018a99ee96b83ec0855fbf7faf9d684da0a0dcbff3ddf5f1d0a85.
Retained host-acceptance manifest SHA-256:
590e6479e08308e6c9dc18e868afec138083735e4295f7c17cba0a489e5e8f23
(29 source/metadata/acceptance files; no rerun of completed host acceptance).
The reusable procedure is deploy/security-audit/rollback-runtime.md. Source
operations helpers/results remain local pending batch publication permission.

### Inert receiver composition ready for Meteor verification (2026-11-07)

- [x] Trace the selected version-separated namespace against the central
  collection ownership table, server-only collection declarations, existing
  summary/store/token/identity owners and canonical config/wiki consumers.
  No prior V2 namespace or dependent content/config reference was found.
- [x] Add SecurityAuditReportsV2 ownership and an inert receiver factory using
  security_audit_reports_v2. Importing it creates no collection, reads no identity
  and registers no method/HTTP route. Only its explicit future composition call
  constructs storage. The existing V1 source/transport stays selected.
- [x] Reuse the embedded-build loader and require an independent platform-image
  adapter with no guessed default. Keep missing identity recordable as ERROR.
  Verify transport HMAC/size/clock/JSON before acquiring metadata, then validate
  the complete report independently at server and storage boundaries. Reuse one
  transport verifier; do not copy signature policy or change its wire formula.
- [x] Add one exact-ID bounded summary projection, retaining full-report/digest
  validation for capability minting and JSON/HTML download. Guard every admin
  operation, recheck role at use, preserve one-use tokens and current TTL policy.
  No old-format read/access, account storage, learner migration or new dependency.
- [x] Pass 21 affected Node cases, including seven new receiver cases and one
  summary case. Wire the receiver cases into the maintained source-security gate.
  Final pinned Linux source gate: 143 total, 142 passed, zero failed, one existing
  CI-only V1 fixture skipped. The 26 native emitter cases pass inside that gate.
- [x] Pass full application typecheck on Windows and pinned Linux; full lint also
  passes on both, with 323 existing surfaces. Explicit standalone operations lint
  and Bash checks pass. Operator regressions total 19 accepted cases: ten host
  window, four DDP/isolation, three coordinator and two fixture-preparation cases.
- [x] Prepare a real Meteor/Mongo case for this exact receiver factory and chosen
  namespace: valid signed ERROR insertion, authentication-before-metadata,
  replay denial, projected summary and integrity-checked one-use download.
  Source preparation is not execution; no Meteor invocation has been consumed.
- [x] Preserve all eight unrelated files by exact hash and verify both canonical
  companion paths. No public app/UI/API, production/original-staging operation,
  report deletion/rewrite or surface-registration change occurs. Public/wiki
  behavior documentation needs no UI update while this remains inert; operator
  procedures and this written plan/status are updated.
- [x] Obtain explicit approval to commit/push these 23 intentional files and run
  one fresh Meteor integration on the existing isolated local Linux Docker lane.
  Reserve that single invocation before preparation; no retry is authorized.
  Publication and actual execution/acceptance are recorded separately below.
- [ ] After actual Meteor acceptance, continue independent host/platform mapping,
  registered V2 endpoint/admin wiring and candidate rollback qualification. These
  are not checked off by the new factory or the old-reader prequalification.

The 23-file intentional batch is local and reviewable; active V1 remains unchanged.
Phil has now explicitly authorized and reserved one integration execution. This
record does not claim publication or execution. Preserve the full goal across
this approval and the subsequent verification milestone.

### Receiver batch publication and one fresh Meteor run authorized (2026-11-07)

Phil approved commit/push of the reviewed 23 intentional files, then ONE fresh
Meteor integration run on the existing isolated local Linux Docker worker,
including its disposable test-tool preparation. Keep the existing 4 GiB/two-CPU
cap and memory reserve; preserve unrelated services and all eight unrelated
working files. No deployment, production/original-staging access, new dependency,
global Docker/WSL restart, new spending or retry is included.

- [x] Recheck current main/6a7acc1e, empty index and all 23 reviewed file hashes.
- [x] Reserve the fresh single-use invocation before preparation; it was subsequently
  consumed exactly once, with the failed result recorded below.
- [x] Resolve the initial commit-hook rejection of a synthetic credential URI.
  Construct the rejection-test URL through structured username/password setters;
  preserve the negative case and leave the scanner enabled. Four pinned Node
  cases, explicit test lint and final full pinned app lint pass. No Meteor was
  invoked; the normal secret scan/hooks must pass before publication.
- [x] Commit/push exactly the approved 23 files as 7f373effdbedd50147b44815c8f5c5be9a840523.
  Normal hooks/secret scan passed after the synthetic-fixture correction; exact
  reviewed hashes and all eight unrelated files were preserved. [skip ci] keeps
  the single authorized native run separate from GitHub billing failures.
- [x] Prepare the same supported worker from the immutable published source.
- [x] Execute the single authorized invocation once and record FAIL: 4 GiB OOM
  during client testing. Server evidence is complete; client evidence is not.
  Source/isolation/cleanup checks passed; this does not pass the complete gate.
- [x] Retain bounded private receipts and record exact outcomes below.
- [x] Resume the next Phase 1 worklist review after full Meteor acceptance;
  independent platform acquisition reaches the P1-D7 permission boundary below.

### Fresh receiver Meteor run failed at 4 GiB; capacity decision pending (2026-11-07)

The approved batch is published as 7f373effdbedd50147b44815c8f5c5be9a840523.
Its single authorized native invocation ran 14:57:36Z-14:58:44Z (68 seconds) on
the same isolated local Linux worker. Overall result is FAIL. Docker explicitly
records OOMKilled=true, exit 1; the driver records Meteor SIGKILL. This is not an
application assertion failure and does not authorize a retry or source release.

- [x] Validate complete server evidence against the exact source inventory:
  156 modules, 987 passed, zero failed, 15 pending and zero hook failures.
  The new real-Mongo receiver case PASSED, case ID
  cb66b71fbd7430ad5ecf9db434cac4f520f411cf19f1804e63a1a7dd46a8fbd8.
- [x] Preserve client incompleteness honestly. Chromium was launched, but no
  complete client environment or full meteor-run/native-verification receipt
  was emitted. Do not combine older client results with this run to claim PASS.
- [x] Perform read-only post-failure source verification using the existing
  capture owner, not another Meteor invocation. Exact before/after source
  observations match; committed source is clean and unchanged. Snapshot:
  79ea3d0b4c8f4af0100c4971bd1e8b630c2e00b3000c5e8198cf75381cab7602.
  Test-input contract and supplemental digests retain the prior accepted values.
- [x] Verify UID 2000, zero capabilities, absent test Docker socket, two protected
  read-only mounts/four kernel write/chmod refusals, and writable test derivative.
- [x] Verify zero owned containers/networks/cache volumes and exact equality of
  all eight original local service IDs/images/start times/running states. No
  global restart, application deployment or production/staging change occurred.
- [x] Retain 24 bounded private result files under
  phase1-20261105/native-local-receiver-20261107 with their SHA-256 manifest.
  Log SHA-256: 14195cbeca0f3c8bb90c306846f7a2544dc9274927f85337eb5211bee3a9a2a6.
  Diagnostic receipt SHA-256: 1f919f3216af77ecdbe0ef4f491a5587794933e8bb6f43b806930474921cc05f.
- [x] Prepare a reviewable capacity-only correction in worker.sh,
  record-native.cjs/tests and the lane README: 6 GiB worker, same two CPUs,
  minimum 8 GiB available host memory, actual Docker limit acquisition and exact
  receipt checks including no extra swap. Four synthetic receipt regressions,
  Bash syntax, explicit lint and full pinned application lint pass (323 security
  surfaces). This draft has NOT run a 6 GiB worker. No app TypeScript changed;
  the prior full typecheck remains the source verification for that code.
- [x] Obtain explicit approval for the 6 GiB limit, publication of the four-file
  capacity correction plus this honest failure record, and ONE fresh retry.
  Phil accepted the identified infrastructure failure for this publication;
  application code is unchanged. Reserve exactly one invocation, with no retry.
- [x] Complete the full server/client gate on the authorized 6 GiB invocation
  below; preserve this 4 GiB failure as historical evidence.

The original 4 GiB command and receipt remain bound to their source. Do not
retroactively rewrite a limit, relabel the failed run, lift a cap silently or
rerun the completed staging2 host/old-image checks. All six completed Phase 1
deliverables stay checked; the remaining eleven are still open.

### Six-GiB correction and one fresh invocation approved (2026-11-07)

- [x] Recheck the five intentional files, all eight unrelated file hashes and
  exact main/7f373eff baseline. Receipt regressions: four pass, zero fail; full
  pinned application lint and Bash syntax checks pass. Prior typecheck remains
  applicable because application TypeScript has not changed.
- [x] Reserve ONE fresh invocation; no automatic retry, global restart, deployment
  or production/original-staging access is authorized.
- [x] Commit/push exactly five files as 070c693ed584016fda8f383941dfab9cb123f34a;
  hooks and reviewed hashes pass. No unrelated file was included.
- [x] Prepare a fresh exact-source private Linux job and execute once with the
  approved 6 GiB/two-CPU limit, no additional swap and 8 GiB host-memory preflight.
  An initial mistyped full commit reference failed preparation before Meteor;
  preserve its private directory. Corrected preparation and the sole invocation
  succeeded; no test retry or additional Meteor invocation occurred.
- [x] Validate complete server/client outcomes, actual limits, source before/after,
  isolation, owned cleanup and unchanged original services; retain private proof.
- [x] Continue from the sole Phase 1 worklist after full Meteor acceptance.
  Review P1-04 independent platform identity; prepare P1-D7 below without granting
  persistent container access, changing a host receipt or deploying the app.

### Six-GiB full Meteor acceptance (2026-11-07)

- [x] Complete exactly one invocation on 070c693ed584016fda8f383941dfab9cb123f34a,
  18:39:38Z-18:40:54Z (76 seconds): 987 server/1,237 Chromium client passed,
  zero failed and zero hook failures; 15/seven pending remain explicitly pending.
- [x] Verify the new real-Mongo receiver case passed, case ID
  cb66b71fbd7430ad5ecf9db434cac4f520f411cf19f1804e63a1a7dd46a8fbd8.
- [x] Read back actual Docker limits: worker 6,144 MiB/two CPUs, Mongo 384 MiB/
  0.25 CPUs, swap caps equal memory. Container exit 0, OOMKilled=false.
- [x] Exact before/after source observations match snapshot
  79ea3d0b4c8f4af0100c4971bd1e8b630c2e00b3000c5e8198cf75381cab7602;
  test-input/supplemental digests remain unchanged. UID 2000, zero capabilities,
  no test Docker socket, protected mounts/four refused writes and writable
  derivative all passed. No test-driver versions remain in the app manifest.
- [x] Verify zero owned containers/networks/cache volumes and unchanged IDs,
  images, start times and states for the eight original local containers.
- [x] Retain 27 private files/811,365 bytes with their checked SHA-256 manifest:
  phase1-20261105/native-local-receiver-6gib-20261107.
  Native receipt SHA-256: 5bff9ac8669304ecef1c9f11a8b097ee5693aa18f3c203b9f84bc31d9742202c.
  Acceptance review SHA-256: abe6579238bc0570091ba835bddb9ab35d06500a7f52cef6a4cfab65385f5e8b.
  Retained manifest SHA-256: 1e0f9c6b2c4c90944fecc74aec0c1e9d6e6d21cc47760e8505ccefa2e6cdddaa.
- [x] Reconcile the current P1-07/P1-09/P1-13 rows and pending execution boxes.
  Six of seventeen deliverables remain complete; the other eleven still have
  activation/cutover/qualification work. No completed host or old-image test was
  repeated. The native receipt stays unqualified for release/image purposes.

### Decision P1-D7: receiver read access to the protected release projection (approved 2026-11-07)

Next owner: P1-04. The inert receiver requires an independent platformIdentity
adapter. The embedded source loader establishes revision, not the published
platform manifest. The current nine-field MoFaCTSReleaseReceiptV1 is root-only
at /etc/mofacts/release-receipt.json, omits the platform/config mapping, and is
available only through the existing forced-command host reader. Its digest may
be an index or a platform manifest, so it cannot simply become receiverImage.
At the decision checkpoint Compose/source had no app-side receipt reader or metadata mount; the local implementation is recorded below.

Approved bounded design; local source implementation is recorded below and protected verification remains pending:

- Reuse the authoritative workstation record and its existing published-image
  tuple; extend its versioned credential-free host projection for Phase 1 image
  identity only. Do not create another release authority or require Phase 3 proof.
- At coordinated cutover, keep ONE current projected receipt in a dedicated
  root-owned metadata-only /etc/mofacts/release directory. The host reader and
  receiver use that same projection; retain the old receipt/tooling only for
  explicit rollback. No active duplicate or compatibility path is introduced.
- Expose only that directory read-only as /run/mofacts/release through an optional
  audit Compose overlay, with protected ownership and minimum permissions for
  the actual app UID. Never mount /etc/mofacts or alter secret/config permissions.
  A directory mount preserves atomic receipt replacement visibility; binding a
  single replaced inode can leave a stale container view.
- Validate bounded strict schema, platform/index/config consistency and embedded
  revision before using the identity. The root installer/restricted host reader
  retain actual-running-image comparison. Missing/malformed/conflicting evidence
  yields explicit audit unavailability/ERROR, never a guessed identity or a new
  ordinary startup, health, login or build requirement.
- Test missing/stale/mismatched proof, symlinks/permissions, attempted app writes,
  atomic replacement visibility and old-tooling rollback before staging2 rollout.
  Requalify only the changed receipt/host wrapper, retaining accepted acquisition
  core proof. No Docker socket, SSH key, new account/service/dependency or AWS
  application requirement is introduced.

- [x] Trace receiver dependency, report identity parser, existing release tuple,
  projection writer, protected reader and Compose/runtime ownership.
- [x] Record the concrete proposed path, authority, scope and validation/rollback.
- [x] Obtain explicit approval for the persistent application read boundary,
  versioned host receipt and implementation/testing, with bounded staging2
  verification after required checks and publication of these two notes.
- [x] Implement the shared source, projection, protected reader, optional overlay
  and meaningful local verification below. No host receipt/mount/permissions changed.
- [x] Complete fresh Meteor parity on 831ef74b and the authorized staging2
  receipt/mount verification, followed by independent exact restoration below.

Section 0 decision 5 expressly excludes new persistent access/security-sensitive
permission changes; decision 1 currently grants the restricted host reader only.
P1-D7 approval resolves this boundary; it does not complete a Phase 1 deliverable.
The two approved plan/acceptance documents are published as a2a07873.
Implementation is now a separate locally reviewed batch below.
Zero Meteor invocations remain; new source publication and fresh Meteor proof
require their own approval before protected rollout.

### P1-D7 shared receiver receipt implemented locally (2026-11-07)

- [x] Publish the two approved plan/acceptance documents as a2a07873 with normal
  hooks. Do not infer permission to publish this new implementation batch.
- [x] Move the standalone release receipt owner into common/securityAudit;
  update every source/test reader and remove the old qualification source path.
  V1 wire/actions remain unchanged. The shared published-image parser replaces
  the duplicate tuple parser in releaseQualification.ts.
- [x] Add MoFaCTSReleaseReceiptV2 and explicit project-v2 input using the existing
  published-image tuple. Match record digest/config ID, reject contradictory
  supplied proof and resolve an index to its platform manifest. An ordinary
  eight-field record can project with explicit mapping; Phase 3 proof is not
  required and no additional release authority/storage is introduced.
- [x] Add the inert root-protected bounded receipt reader and platform adapter.
  Per-request reopening observes atomic replacement; symlinks, hard links,
  non-files, unsafe owners/modes, oversize and changed files fail explicitly.
  Compare embedded revision/dirty flag, platform and shared identity syntax.
  Missing/malformed/conflicting proof remains unavailable/ERROR without adding
  application startup/health/login requirements or registering a route.
- [x] Add the opt-in directory-only read-only Compose overlay with path creation
  disabled. Host read-v2/install-v2 use the same projection and explicitly reject
  simultaneous active V1/V2 receipts; retain V1 only for active pre-cutover use
  and exact explicit rollback. No destination was installed or permission changed.
- [x] Close a cross-version installer race found in the pre-publication review.
  Both generations now take one kernel lock on the existing root-private 0600
  configuration inode before testing for the other active receipt. Reads take
  that same lock in shared mode; busy acquisition is explicit unavailability.
  Actual Linux flock fixtures verify read/read-v2/install/install-v2 all deny
  while the writer lock is held, then restore normally. No new stored lock file
  or dependency is introduced; the owner preserves the config inode/fingerprint
  throughout a receipt transition.
- [x] Add new shared-runtime Meteor parity and real-Mongo receiver cases. They
  are NOT RUN; the earlier 070c693e success does not qualify this changed code.
- [x] Run full pinned Linux typecheck/lint and explicit deployment-test lint:
  PASS; 323 unchanged security surfaces. No registered surface or policy changed.
- [x] Run the final source-security gate: 148 total, 147 passed, zero failed,
  one existing V1 CI-only fixture skip. New receiver receipt cases pass.
- [x] Run affected Node contract/storage/identity tests: 72 passed, zero failed.
  Protected root V1/V2 installer fixture passes, including exact rollback;
  actual isolated Docker mount tests pass (two cases), including EROFS append,
  chmod and mkdir denial, atomic replacement visibility and rollback visibility.
  These use the existing accepted tooling image, synthetic data and no network,
  ports, Docker socket or app/database mounts. Owned fixture container removed.
- [x] Run all 16 source-capture input tests, binding the new overlay into the
  supplemental digest; Bash syntax and diff checks pass. Source reader movement
  remains inside the already-captured common/application tree.
- [x] Check canonical config/wiki source/script/document compatibility: no old
  receipt-source-path or wire consumers found there. No TDF/config/learner schema,
  account, UI, accessibility or localization contract changed. Public operator
  docs own the projection/permission/rollback workflow; no UI wiki update needed.
- [x] Preserve all eight unrelated working files by exact SHA-256. No new package,
  system dependency, production query, remote installation or deployment occurred.
- [x] Obtain explicit commit/push approval for these 21 intentional paths and
  ONE fresh Meteor invocation on the existing 6 GiB/two-CPU lane. Reserve exactly
  one invocation, with no retry. The shared module and new Mongo case require
  supported Meteor proof before protected installation under the written gate.
- [x] Publish exactly 21 approved paths as 831ef74b231f496d7f7d0e36c1e16b57c30542c2.
  Normal hooks passed; all reviewed source hashes and eight unrelated files were
  preserved. Prepare immutable source and execute the sole new invocation once;
  complete outcomes, source/isolation/limit/cleanup evidence PASS below.
- [x] Prepare the authorized staging2 test inputs without installation. Read-only
  preflight confirms healthy linux/amd64 staging2 revision 65875553, its matching
  root:root 0600 V1 receipt, no V2 directory/mount and unchanged container identity.
  The existing authoritative workstation record's exact SHA-256 matches that
  installed receipt and already contains the publication tuple. Use it directly;
  no registry query, new release record or Phase 3 proof acquisition is needed.
  The source project-v2 operation produced a review-only transfer resolving the
  retained index to platform manifest
  ppavlikmemphis/mofacts-staging2@sha256:5ae6a40c9116ad55b95fe8d854c56e162b3e623f22e1aac3bf0d00881b055da9.
  Existing record/receipt were not changed. Transfer SHA-256:
  f58f5e724a9f3ed64ea6c8933ad51125c923b9a36bae37e073726038dbf6d306.
  Three bounded private inputs and their manifest are retained in
  phase1-20261105/receiver-release-preparation-a2a07873. Manifest SHA-256:
  2e77da2c43f3f3e020444654da71765379a9d27ddcedf638158ef71cb6ecdea4.
  These are preparation/identity observations, not V2 host or release acceptance.
- [x] After that proof, execute the approved bounded staging2 receipt/mount
  verification and exact restoration. Current-image mapping, root permissions
  and restored restricted V1 access all pass. This was not a production change
  or new application-source deployment; accepted acquisition core is unchanged.
- [ ] Continue P1-04/receiver activation and the remaining eleven open Phase 1
  deliverables. Six remain completed; this source draft does not close Phase 1.

### Receipt source published and fresh Meteor accepted (2026-11-07)

- [x] Publish 831ef74b and complete exactly one 6 GiB invocation, 23:34:10Z-
  23:35:41Z (91 seconds). Server: 989 passed/zero failed/15 pending; client:
  1,237 passed/zero failed/seven pending; zero hook failures on both sides.
- [x] Validate actual PASS outcomes for both new shared-runtime/real-Mongo receipt
  cases and the retained original receiver case. No older result was substituted.
- [x] Validate exact source before/after snapshot
  a3935c35de3dd12a69bf5f37ebdfd89f1df15d8f13544c778f8a437673dca341,
  test-input contract cd2a837955b46791ba4c0438ec645cefd4dbce09ec263da344e89182d5bf3e12,
  and supplemental f58ead2430c7749aac2fe15a357d3210b293bdb5ad1ddc6897c077aba483220b.
  Actual 6,144 MiB/two CPU worker, no extra swap, UID 2000/zero capabilities,
  no test Docker socket and protected mounts all passed. No OOM; exit 0.
- [x] Verify zero owned containers/networks/cache volumes and exact unchanged
  original local service IDs/images/start times/states. Retain 27 private files
  (812,652 bytes) under phase1-20261105/native-local-receipt-20261107.
  Native receipt SHA-256: 5417e60266b35bb91345af2ff0b319d5690345961dce779350f66e10ae413a79.
  Acceptance review SHA-256: d434fc421afbdcfba3e3e589cec3c5b4d6baf65bcd5a213c893bc58f33e9183f.
  Retained manifest SHA-256: 9266191e2f14ddc922fa466b09f83b0189db8e2ee5672769a466ae7c561d35fa.
- [x] Check staging2 Compose file-path labels and existing rendered service hash:
  current files still match the running app's definition. Selected environment
  and Compose files are fingerprinted without retaining secret values.
- [x] Execute the approved bounded receipt/optional mount verification, preserve
  the previous image/configuration and restore the exact original receipt/tooling.
  Operator-verification source/checks are separately qualified below.
- [ ] Continue P1-04 and the sole Phase 1 worklist after that acceptance.

### Staging2 receiver receipt and mount acceptance/restoration (2026-11-07)

- [x] Add the maintained root-only receiver-release-window.sh controller and four
  synthetic Linux orchestration tests. Success/idempotent recovery, activation
  failure, foreign-edit refusal and preflight drift cases pass; explicit lint
  and Bash syntax pass. The tests use explicit Docker/reader doubles; live proof
  below separately verifies kernel and actual deployed-reader behavior.
- [x] Prepare eight exact public files from Meteor-tested 831ef74b, the original
  authoritative record's projection and the successful native receipt. Pin the
  immutable packet/baseline/controller hashes, transfer privately, and verify
  all hashes before root installation. Controller SHA-256:
  1fe3ff378c1e5b71e4ef68f6b4ebcfac7f23c103d85b405f0b042d66dd6f44ed.
- [x] Actual root reader returns observed/MATCH against the existing staging2
  image. Add the optional directory mount to that same existing image using its
  unchanged Compose/environment files; no image build/pull/publication occurred.
- [x] Actual app container verifies root-owned 0600 V2 bytes, public platform
  mapping and kernel EROFS append/chmod denial. Reinstall the SAME authoritative
  projection atomically and prove the changed inode is visible through the
  directory mount without another app-container restart. No invented release
  metadata or second authority is used for the replacement test.
- [x] In a 256 MiB/no-network/read-only disposable copy of the same image, execute
  the exact new adapter and existing embedded-source loader. They independently
  agree on the current platform manifest. No environment/settings/database mount,
  Docker socket or provider credential is supplied to that proof container.
- [x] Automatic restoration returns operationExit=0/restorationExit=0. An
  independent read-only check verifies all eight original file hashes and modes,
  original app image/configuration hash and healthy status; V2 directory/mount
  absent; other project container IDs/images/start times/states unchanged; zero
  owned proof containers. Only the app was recreated to add/remove the mount.
- [x] Independently call the restored existing restricted SSH auditor: nine of
  nine controls PASS and the V1 release receipt MATCH. No PTY/forwarding/policy
  reprobe or permission change was needed; their accepted source is unchanged.
- [x] Retain ten bounded result/metadata files under
  phase1-20261105/receiver-release-window-831ef74b, excluding runtime logs/settings.
  Complete evidence manifest SHA-256:
  d6cd9d368b0d5ab3bc62866d91a0877892e702f349ddde089e52aba99afa57d5.
  Root-owned staging2 packet/backups remain available for explicit operator
  recovery. These establish receipt transport/identity, not a candidate image,
  V2 registered endpoint, report ingestion/rollback or production qualification.
- [ ] Publish the separate operator controller/tests, public procedure and honest
  acceptance record when the next intentional source batch is approved.
- [x] Continue into P1-04 protected receiver composition and the P1-07/P1-08
  HTTP/admin binding family below. The permanent hook and coordinated activation
  remain open. Zero additional Meteor invocations are authorized.

### Inert V2 HTTP/admin runtime implemented locally (2026-11-07)

- [x] Read the current V1 HTTP/DDP/composition/UI ownership, planned V2 path,
  HMAC/target/replay protections and active manifest before this family. V1
  production routes/method wiring/workflow remain unchanged under Section 0.6.
- [x] Add typed V2 transport failure categories with unchanged HMAC formula and
  bounded constant diagnostics. Parser failures are distinct from auth and
  unavailable configuration; storage errors remain internal, never message-
  matched as authentication or printed to the caller.
- [x] Add inert HTTP callbacks for exact mount-stripped paths, POST/JSON rules,
  declared/chunked two-MiB limits, cancellation cleanup, 201/400/401/409/413/415/
  503 responses and internal 500 errors. Downloads preserve validated bytes,
  attachment/checksum headers, no-store/nosniff and no-script sandbox CSP.
- [x] Add one protected production receiver composition and the existing three
  admin method IDs/argument shapes. Every operation delegates to the existing
  receiver admin guard; get/token ID trimming is retained, invalid IDs receive
  the existing invalid-report-id code after authorization, and token use still
  rechecks admin access and full stored integrity. No new permission is granted.
- [x] Centralize the already-identical report-ID grammar for parsing/storage
  reads, keeping JSON wire fields and grammar unchanged. Corrupt stored summary
  metadata remains a storage failure, not a fabricated request-ID error.
- [x] Reuse the existing collection double as one test helper. Six new real
  loopback HTTP cases cover auth priority, complete storage/replay, V1/target
  rejection, body bounds/abort, JSON/HTML checksums, token reuse, role revocation,
  corruption and no diagnostic leaks. All six plus seven retained receiver
  cases pass (13 targeted); the entire source gate is 154 total/153 PASS/zero
  FAIL/one existing V1 CI-only skip.
- [x] Add a supported Meteor fixture composing the actual runtime with real
  MongoDB and private HTTP, exercising guarded DDP summaries/download tokens,
  JSON transport, replay, bad-role priority and report-ID normalization. It is
  FAILED its first supported run on e7803997; bounded evidence and correction
  are recorded below. The earlier receipt does not qualify this new family.
- [x] Full pinned typecheck/lint PASS. Active security-surface inventory remains
  323: no route is registered, and the same three admin method IDs retain the
  already-reviewed admin policy. Planned v2 ingress remains public HMAC-bound;
  downloads retain the existing admin/capability/egress policy. The truthful
  manifest change remains deferred to the actual coordinated route migration.
- [x] Source capture already covers all new common/server/script test files.
  No dependency, config/TDF field, learner-data/account storage, authentication
  policy, active UI, CSP or locale changes. Public operator notes updated;
  no UI wiki change required. Eight unrelated files remain byte-identical.
- [x] Obtain explicit commit/push approval for the 17 intentional paths and
  ONE fresh 6 GiB Meteor invocation. It is consumed; no retry is authorized.
  Prior 831ef74b execution remains consumed and unchanged.
- [x] Publish exactly the approved 17 paths as e7803997, prepare immutable source
  and execute the sole new invocation once. The required Meteor gate FAILED.
- [ ] Obtain fresh supported proof after the fixture correction below.
- [ ] After publication/actual Meteor acceptance, continue the next producer/
  uploader/target and coordinated cutover work from this sole checklist. Retain
  accepted receipt/host/old-image evidence and do not replay those unchanged
  subgates. Registered routes, permanent release hook, client/workflow migration
  and complete candidate/previous/candidate qualification remain unfinished.

### HTTP/admin Meteor failure and fixture ownership correction (2026-11-07)

- [x] Publish the exact authorized 17-path batch as
  e78039978007782e37ded4610e089a9cd971152e; pre-commit checks passed.
- [x] Consume exactly one isolated 6 GiB/two-CPU invocation, UTC
  2026-11-08T02:19:34Z through 02:20:57Z (83 seconds). Exit 1:
  SERVER FAILURES 1 / CLIENT FAILURES 0, container OOMKilled false. Complete
  server evidence and the full native success receipt are absent; this is FAIL.
  Independently validated client evidence: 213 modules, 1,237 passed, seven
  pending, zero failed and zero hook failures. No server pass count is claimed.
- [x] Verify unchanged source after failure with the existing capture verifier,
  compare all eight original container IDs/images/start times/states and confirm
  zero owned containers/networks/volumes remain. Retain 25 bounded private files
  (482,442 bytes) under native-local-http-admin-20261107, including the failure
  diagnostic. Log SHA-256:
  04278fa8b2a9773af8cb88339636e0d19327efb67f4724ea8eb8464753efd73e.
  The run did not modify staging2, production or original staging.
- [x] Diagnose a confirmed fixture defect: the receiver and new runtime tests
  each construct Meteor's canonical security_audit_reports_v2 collection.
  Installed mongo 2.5.1_1 (pinned Meteor 3.5.4) rejects duplicate collection
  mutation-method registration. The new suite has no registered case in the
  failed log, consistent with this module-load defect. The bounded reporter
  did not retain the original exception, so a passing retry is still required
  to establish that this is the only server failure.
- [x] Correct the two fixtures to import one test-only collection owner at
  mofacts/tests/fixtures/securityAuditReportsV2.ts. Preserve the real canonical
  namespace, ordinary Meteor registration, separate synthetic report IDs and
  each suite's owned-ID cleanup. No exception suppression or alternate namespace
  is introduced. The existing supplemental test-input directory covers this
  helper; ordinary application startup does not import it.
- [x] Full pinned Node 24.22.1 typecheck/lint PASS (323 surfaces). Root Linux
  source-security: 154 total/153 PASS/zero FAIL/one existing CI-only skip.
  Evidence-harness regressions: 12 PASS (the initial non-root combined command
  passed 163/166 with three platform/privilege skips; the root source command
  resolves the two additional skips). All eight unrelated files remain byte-
  identical. No dependency, runtime schema, config/TDF, UI, locale, learner-data,
  authorization or active route change. Test-only ownership needs no wiki edit.
  Review is limited to the two fixture consumers, shared test helper and status.
- [x] Obtain explicit correction/failure-record commit/push approval and ONE
  fresh 6 GiB/two-CPU Meteor invocation on 2026-11-08. Reserve that single-use
  invocation before preparation. No automatic retry is authorized.
- [x] Publish the four reviewed paths as 603c12331cffbf08277a29607d7e0ff1d7097448
  and consume the one reserved invocation: PASS, UTC 2026-11-08T13:43:58Z through
  13:45:20Z (82 seconds). Complete structured evidence: 990 server/1,237 client
  PASS, zero failures/hooks, 15/seven pending. All four required cases PASS.
  Source unchanged; isolation/6 GiB limits/cleanup verified; original local
  container IDs/images/start times/states unchanged. Retain 27 private files
  (813,370 bytes) under native-local-http-admin-correction-20261107.
  Native receipt SHA-256:
  5500c6425ae8c9d48ac33d11894946c7b9d1aff93e11023210aba6bf7f0ff369.
  Log SHA-256:
  fe7b9e2014cae4bbcd79a45d8d30e2033176e7b88713af5dae9736aa69be4aa8.
  This is exact-source native Meteor acceptance, not GitHub/release/deployment
  qualification. No staging deployment or route activation occurred.
- [x] Accept the corrected HTTP/Mongo gate and resume producer/uploader/target
  work. Preserve the accepted 831ef74b receipt and staging2 restoration subgates.
  Coordinated activation and the remaining Phase 1 exit gates remain open.

### Inert V2 file/host/upload pipeline (2026-11-08)

- [x] Retain and accept the exact-source 603c1233 Meteor receipt above, check off
  the repaired HTTP/Mongo gate and exhaust its one-use allowance. No repeated
  receipt/mount, host installation, old-image or staging2 acceptance operation.
- [x] Add bounded canonical JSON file carriage to the existing artifact/assembly
  contracts: derive profile-owned filenames from the catalog, validate producer
  output before creating files, preserve existing output bytes with exclusive
  writes and mode 0600, reject links/non-files/oversize/changed input, duplicate
  JSON keys and invalid encodings. Missing/invalid expected files use the named
  whole-producer ERROR recovery; unexpected directory entries fail explicitly.
- [x] Connect the qualified host and composite evaluators to that file boundary.
  Preserve host missing/malformed/version errors, partial conclusive Redis FAIL
  and independent positive-only UDP FAIL without fabricated host facts. Emit
  only the existing validated internal/composite producer artifacts. This does
  not run SSH or install/change the independently qualified host collector.
- [x] Derive report target exclusively from required protected AUDIT_TARGET;
  reject metadata target overrides. Add an explicit unscheduled V2 uploader,
  using the same exact target, full retained-report/digest/time validation and
  unchanged shared HMAC. One 30-second-bounded request to the V2 endpoint;
  no redirects, retries, alternate target/endpoint or raw response diagnostics.
- [x] Add 16 synthetic Node cases covering exact full/exposure profiles, missing/
  malformed/duplicate/wrong-owner/metadata files, symlinks/hard links/oversize,
  immutable output, target/config failure priority, signed byte/receiver parity,
  time/digest/target rejection, non-201/network failures, both CLI boundaries
  and host/composite file propagation. All 16 PASS. An initial test looked up
  an invented Redis control ID; corrected it to existing internal.redis-auth,
  then reverified the actual failure branch. No implementation policy changed.
- [x] Full pinned Linux source-security: 170 total/169 PASS/zero FAIL/one existing
  CI-only skip. Earlier root source check with the first 12 new cases passed
  165/166; final 169/170 covers all 16. Existing evidence-harness 12-PASS proof
  is retained. No new Meteor invocation was needed or performed: this family
  changes only Node .mjs files, docs and source-suite imports; shared TypeScript,
  Meteor bindings and the passing 603c1233 integration fixture are unchanged.
- [x] Final full pinned lint PASS, including 323 security surfaces; all six new
  .mjs files also pass explicit lint. Intentional 10-path review and whitespace
  checks pass. All eight unrelated files remain byte-identical; active V1
  producers/orchestration/contracts and all shared app TypeScript are unchanged.
- [x] Update public code/operator guidance with input ownership, protected target,
  bounded error recovery, unscheduled entry points and remaining limitations.
  Verify canonical config/wiki paths and absence of existing dependent callers;
  no config/TDF fields, dependencies, account/learner storage, UI/locale, CSP,
  permissions, registered route, active producer or scheduled workflow changed.
- [ ] Obtain explicit publication permission. The earlier 10-path request has
  not been answered; the combined 16-path request below supersedes it. The latest
  permission published only the four-path correction. Zero remaining Meteor
  invocations; no fresh Meteor run is proposed for unchanged app code.
- [ ] Implement remaining external/authentication/repository acquisition and
  complete orchestration, then coordinated route/client/workflow/host cutover
  and full candidate/previous/candidate qualification. The file helpers do not
  establish authentic source/release observations or close any Phase 1 exit gate.

### Separate inert external acquisition and sequencing review (2026-11-08)

- [x] Continue independent source work while the file-pipeline publication request
  is pending; keep all ten reviewed paths unchanged during implementation.
  Add six separate candidate files (acquisition, pure evaluator/XML reader,
  file emitter, explicit CLI, tests and maintained code guide).
- [x] Derive actual DNS/TCP/UDP/TLS/certificate/cipher/WebSocket/header metrics
  instead of translating V1 statuses. Validate Nmap completion, one correct
  IPv4/IPv6 address and the full port inventory; reject duplicates, changed
  scope, XML entity/DTD input and malformed/truncated output. Reuse the already
  declared XML dependency. Equivalent IPv6 representations share one identity.
- [x] Preserve the approved fixed TCP tiers, complete required measurements and
  independent positive UDP finding; missing or ambiguous evidence is ERROR.
  Separate protocol acceptance from certificate validation. A credential-free,
  per-probe legacy TLS context measures actual negotiation; normal HTTP/WSS
  verification, global TLS settings and application CSP stay unchanged. Only an
  explicit peer version alert proves rejection; timeouts/resets/local failures
  do not. No arbitrary certificate expiry or host facts are invented.
- [x] Emit only external.json and the composite owner's raw UDP counts when
  their inventory is known. Preserve per-run output and reject stale evidence
  before probing; unavailable UDP inventory stays absent/observable. Fixed web
  policy scopes HTTPS to port 443. The hostname HTTP path/header scope retains
  V1 behavior; address-specific probes cover the resolved bounded inventory.
- [x] All 24 offline external cases PASS; final combined pinned Linux Node run:
  194 total/193 PASS/zero FAIL/one existing CI-only skip. Tests inject I/O and
  socket events; no Nmap command, live target, protected fixture/provider read,
  Meteor invocation, workflow action or deployment occurred. Active V1 and
  shared Meteor TypeScript remain unchanged; no dependency was added.
- [x] Final full lint PASS, including server boundary, clean test-driver manifest
  and all 323 security surfaces. Combined 16-path review and whitespace checks
  PASS; eight unrelated files remain byte-identical. Retain existing full app
  typecheck and 603c1233 Meteor proof for unchanged TypeScript/runtime bindings.
- [ ] Obtain explicit combined 16-path publication permission with CI skipped;
  this source-only request supersedes the unexecuted 10-path publication request,
  not any consumed Meteor allowance. No additional Meteor run is proposed.
- [x] Review and correct the independent socket resource boundary before
  publication: fixed ten-second overall TLS/WebSocket budgets cannot be extended
  by byte activity. Completion/early close share socket/timer disposal. Preserve
  V1's sequential Nmap execution instead of multiplying full scans by address.
  Three added offline regressions cover absolute budgets, single settlement and
  one active Nmap operation; no live connection or scan was used.
- [x] Correct a private verification-wrapper CRLF error: underlying commands
  returned zero but its final exit received a carriage return. Retain original
  logs, normalize the wrapper to LF and pass Bash syntax validation; repeat the
  same required commands to obtain clean zero exits before publication. This
  was an operator-wrapper failure, not an app/Meteor failure.
- [x] Trace a real sequencing dependency before authentication adaptation:
  production-auth-audit.mjs:438 accepts any method error as expected denial;
  its publication branch similarly reduces outcomes to booleans. Retained
  Phase 0 P0-2 witnesses characterize these false passes. V2 verification needs
  actual complete/matched/domain/transport/inconclusive counts, and cutover
  needs zero pipeline ERROR. Boolean-to-counter conversion would invent proof.
- [ ] Phil's sequencing decision: recommend bringing only typed outcome capture
  and exact expected-result/allowed-baseline declarations for the existing
  selected authentication probes forward from Phase 2 into Phase 1, using the
  single planned Section 7.2 verificationCatalog.ts contract. No temporary
  second catalog, changed access permissions, new account/provider binding or
  full Phase 2 coverage expansion is proposed. Keep ambiguous outcomes ERROR
  and send genuinely ambiguous classifications to Phil under decision 8.
  The rest of Phase 2 and Phase 3 retain their existing scope. This amendment
  is NOT approved or implemented; the scope review is prepared privately.

### Repository observations: separate unpublished follow-on (2026-11-08)

- [x] Continue independent Phase 1 source work while the two decisions above are
  pending. Keep the 16-path publication source separate; this four-path local
  candidate is NOT included in that publication permission request. Only this
  status note is added to the earlier batch's documentation.
- [x] Reuse the existing finding-group map and derive its catalog ownership view
  instead of copying bindings. Add strict raw npm/Gitleaks/Trivy adapters and a
  complete 25-control repository evaluator; all metadata remains catalog-owned.
  Exposure has no repository producer. Tool execution and workflow wiring are
  still unimplemented; no complete live repository acquisition is claimed.
- [x] Require npm actual per-severity counts and exit/result agreement, preserve
  package/advisory identities without redaction-induced collisions, and keep
  unconfirmed development advisories as maintenance observations. A reviewed
  matching build exposure is required for development FAIL. Runtime tiers are
  unchanged; invalid independent input does not discard valid runtime evidence.
- [x] Reject missing/false-empty Trivy/Gitleaks inventories; bind reported Trivy
  target to the selected immutable platform image and reject unknown severities.
  All image controls require the existing deployed revision/platform observations
  and matching selected image. Missing evidence stays ERROR; known identity
  conflict remains visible. This validates supplied observations, not authenticity.
- [x] Decode actual Node TAP completion with an exact unfiltered invocation and
  explicit empty NODE_OPTIONS. The real disposable runner tests exposed inherited
  worker IPC and filtered-plan false successes; the owned test fixture now uses
  an explicit independent CLI context, and the observation adapter rejects
  filters, skips, TODO/cancellation, empty files, crashes and missing coverage.
  Only complete assertion failures become FAIL; raw diagnostics are discarded.
- [x] All ten focused cases PASS, including full report assembly/parser parity.
  Final combined pinned Linux Node checks: 204 total/203 PASS/zero FAIL/one
  existing CI-only skip. Full lint PASS, including all 323 surfaces. Shared app
  TypeScript and active V1 stay unchanged; no additional typecheck/Meteor run was
  needed or invoked. All eight unrelated files remain byte-identical. Tests use
  synthetic tool bytes and owned Node subprocesses; no live package audit,
  Gitleaks, Trivy, Docker, provider, staging2 or production operation occurred.
- [ ] Implement the actual repository acquisition/runner boundary, including
  genuine static-surface coverage and client-canary observations, then wire the
  existing artifact writer and full workflow. Do not replace missing evidence
  with command booleans or invented zero counters. This local follow-on neither
  closes P1-07 nor grants publication, execution or deployment permission.
- [ ] Authentication sequencing and the preceding 16-path publication decisions
  remain pending. No authentication catalog/permission change was made.

### Repository acquisition and client-bundle source checkpoint (2026-11-08)

This extends the separate unpublished repository candidate from four to ten
paths. It does not add paths to the pending 16-path publication request. The
preceding checkpoint remains historical; the open work is reconciled below.

- [x] Add the explicit, unscheduled Gitleaks/npm/Trivy acquisition boundary.
  Use private 0700 temporary reports, shared stable bounded reads, redacted
  Gitleaks, both existing lockfile graphs and vulnerability-only immutable-image
  Trivy scope. Preserve valid runtime evidence when the all-graph fails. Missing
  directories/tools, malformed results and timeouts remain explicit errors.
- [x] Add the Linux raw-byte command runner with an explicit narrow environment,
  empty NODE_OPTIONS, no worker IPC/fixture variables, no shell, bounded output,
  discarded diagnostics, absolute deadline and owned process-group termination.
  Reject unsafe environments before a tool boundary is called. Actual disposable
  Node tests verify raw bytes/finding exits, stdin, timeout, output bounds, missing
  executables and a pipe-holding descendant's termination. No scanner was run.
- [x] Implement the client-bundle scanner as one import-safe built-ins-only source
  for the selected runtime image. Inspect both existing browser targets, detect
  binary/chunk-boundary canaries and count matched files without emitting values
  or paths. Reject missing/empty inventories, links/special files, changed metadata
  and exceeded file/entry/directory/byte/depth limits. Its image/container bridge
  is not implemented or accepted; synthetic filesystem proof is not image proof.
- [x] Five acquisition, five command and eight bundle cases PASS. Together with
  the earlier ten repository observation cases this is 28 focused cases. The
  tool-boundary fixtures establish 21 of 25 repository rows; four unprovided
  static/source/canary observations correctly remain ERROR. Do not claim all
  repository controls ran or passed. One initial fixture used the wrong existing
  policy-schema literal; it was corrected to the actual policy and all cases pass.
- [x] Final pinned root-Linux combined Node verification: 222 total/221 PASS/zero
  FAIL/one existing CI-only skip. The first regular-user invocation had two
  additional protected-host fixture skips; the established root context executed
  both successfully. Final full lint and its 323-surface contract pass. No app
  TypeScript changed; its retained typecheck/Meteor evidence is not re-run or
  relabeled as qualification of this unpublished whole source.
- [x] All eight unrelated files remain byte-identical. Canonical companion paths,
  active V1, workflows, app/shared contracts and dependency files stay unchanged.
  This checkpoint invokes no live npm audit/Gitleaks/Trivy, Docker, Meteor,
  provider, staging2 or production operation and publishes nothing.
- [ ] Implement actual static-surface coverage and sensitive-log observations,
  connect the source-suite runner, then implement and test the protected immutable
  image/container bridge for canaries. Complete artifact/workflow wiring and
  separately authorized live qualification remain open. P1-07/13 remain open.
- [ ] The authentication-sequencing decision and the separate 16-path publication
  approval remain pending. This ten-path follow-on has no publication approval.
  Keep the whole Phase 1 goal active; no cutover or completion is claimed.

### Source-observation collector and complete Node gate (2026-11-08)

The separate unpublished repository candidate now has fourteen paths. This
supersedes its ten-path checkpoint's remaining static/source acquisition boxes;
that checkpoint remains historical. It is outside the pending 16-path request.

- [x] Wire actual discovery/default-checker commands without importing or
  changing the active inference checker. Validate its inventory and exact
  completed-count protocol together: 323 expected/completed/matched facets.
  Nonzero/unstructured failure stays ERROR, not an invented confirmed violation.
  Existing labels/patterns are unchanged; runtime enforcement remains Phase 3.
- [x] Acquire stable bounded UTF-8 server source and use the existing sensitive
  logging classifier/selection. Actual current result: 199 inspected files,
  zero files with policy findings. Emit counts only, no statement text or paths.
  Empty, linked, changing, malformed or over-budget inventories cannot pass.
- [x] Add an explicit inert-V2 source-suite entry point including current and
  new external/repository cases. Its owned unfiltered Node runner returns actual
  flat TAP completion; process success alone is insufficient. Five focused new
  source cases pass, including real current-checker execution and failure cases.
  The repository follow-on now has 33 focused cases in the complete source gate.
- [x] Review the prior CI-only host-exposure harness: it uses a private root
  temporary directory and synthetic commands, not live services. Replace its
  GitHub-label-only eligibility with the same root-Linux/jq capability gate used
  by the V2 host-collector fixture. Direct-root and hosted-sudo paths execute the
  same harness; install no dependency and make no live service call. The actual
  supported native fixture passes, removing the prior skip without suppressing it.
- [x] The actual V2 source collector now observes all 227 cases completed and
  matched with zero domain/transport/inconclusive counts: zero failures/skips.
  Full lint passes with all 323 surfaces. An initial no-control-regex lint
  rejection was repaired with the existing character-code validation pattern,
  its regression assertion passes, and final lint/source acquisition rechecked.
  This is Node/source proof, not Meteor, image or deployment qualification.
- [x] All eight unrelated files are byte-identical; the 16-path pending source
  cohort is unchanged except these added status notes. Active V1 producer,
  workflow, policy checker, app/shared contracts and dependencies are unchanged.
  The test eligibility change above is explicit. No Meteor run, live npm audit,
  Gitleaks, Trivy, Docker, provider, staging2 or production operation occurred.
- [ ] Implement/test the protected immutable-image canary container bridge,
  then complete repository artifact and whole-pipeline/workflow wiring. Source
  acquisition now owns its three previously missing observations; tool acquisition
  remains separate and cannot supply them by implication. Live full-report
  qualification and cutover remain unexecuted, so P1-07/13 remain open.
- [ ] Publication/authentication-sequencing decisions remain pending. No source
  catalog/permission change or publication approval is inferred here. Phase 1's
  full goal remains active; accepted Meteor/staging2 proofs are not repeated.

### Image-canary bridge source and cleanup proof (2026-11-08)

The separate unpublished repository cohort now contains seventeen intentional
paths; it remains outside the pending 16-path publication request. This closes
its individual image-bridge implementation box, not operational acceptance.

- [x] Implement explicit no-pull/no-build image-canary acquisition. Reuse the
  existing bounded classic/containerd archive identity owner; resolve actual
  selected/container config digests and platform before comparing. Extend that
  shared optional helper only to accept an explicit tool environment and spawn
  test boundary; prior default behavior is unchanged. Existing identity cases
  retain their proof. No second OCI/config interpretation is introduced.
- [x] Reuse one scanner-owned canary validator. Create/inspect the uniquely
  owned container before start or stdin transfer. Require the selected image,
  read-only root/sole scanner bind, no network/capabilities/new privileges,
  nonroot UID/GID, disabled healthcheck/restart/logging, half a CPU, 128 MiB with
  no swap and 64 PIDs. Canaries enter only bounded stdin, not argv/env/files.
  The archive subprocess also receives the explicit narrow environment.
- [x] Inspect exited/non-OOM/zero-exit daemon state, unchanged identity/restrictions
  and scanner copy. Treat attached CLI success alone as insufficient. Bound the
  attached start to five minutes; raw malformed/false-empty counts cannot pass.
  Independently authenticated release/platform provenance remains the coordinator's
  responsibility; matching local image graphs is not publisher qualification.
- [x] Verify owned cleanup on every attempted-create branch, including success,
  timeout and malformed output. Remove only a label-verified immutable container
  ID and verify absence again. Never remove foreign ownership or replaced
  workspaces. An unknown-ID cancelled create plus immediate absence cannot prove
  the daemon request completed. Cleanup uncertainty raises the named recovery
  exception with credential-free coordinates and blocks normal acceptance.
- [x] Ten new image-bridge cases plus nine existing identity compatibility cases
  PASS with synthetic OCI bytes, temporary source copies and injected Docker
  boundaries. The source suite includes the new cases: 237 expected/completed/
  matched, zero failures/skips, through the actual V2 Node collector. Full lint
  PASS, including the unchanged 323-surface checker. Repository-focused count is
  now 43. This is source/orchestration branch proof, not real container proof.
- [x] All eight unrelated files remain byte-identical. Active V1 producer/workflow,
  app/shared TypeScript and dependencies are unchanged. No real Docker, live
  npm audit/Gitleaks/Trivy, Meteor, provider, staging2 or production operation,
  publication, release qualification or deployment occurred.
- [x] Perform the separately approved real-image canary run. The exact
  `e9d14a25` staging2 platform image passed both browser inventories with 498
  files and zero matches. Verified isolation, resource limits and cleanup.
  See the [control register](security-audit-staging2-control-evidence.md).
- [ ] Compose the repository artifact and whole pipeline/workflow from these
  individual acquisition boundaries; finish remaining typed authentication work
  only after the pending sequencing choice. Complete registered-runtime,
  ingestion/rollback and actual release gates before Phase 1 completion.
- [ ] Existing publication and authentication-sequencing decisions remain pending.
  No new publication or Meteor permission is inferred. Keep accepted earlier
  staging2/Meteor proofs checked off and the full Phase 1 goal active.

### Complete repository artifact and combined publication review (2026-11-08)

- [x] Compose tool/source/image observations through one explicit unscheduled
  repository writer and the existing canonical artifact writer. Validate raw
  component ownership before merging; source bindings stay with the source
  collector and tier ownership with the existing group map. No duplicate
  catalog titles/severities/membership table is introduced.
- [x] Snapshot narrow context/environment/canary inputs before asynchronous work.
  Reuse the image-availability policy owner to suppress Trivy/Docker on missing
  or conflicting independently supplied image context. Other observations remain
  independent. Missing canaries affect their control only; no full fixture or
  signing credential is forwarded to a scanner/source subprocess.
- [x] Read only the selected checkout's existing development-exposure policy,
  through bounded stable JSON/file helpers. Preserve existing development ERROR
  semantics for absent/invalid policy without discarding runtime observations.
  Reject stale/excluded/unsafe output configuration before tools; write all
  25 validated rows once with mode 0600. A competing artifact is never overwritten.
  Cleanup recovery exceptions propagate unchanged before normal artifact output.
- [x] Seven new cases PASS through raw tool parsing, actual disposable Node
  two-case TAP, filesystem writing and independent full-report parsing. That
  synthetic assembly has 25 repository PASS and 45 explicit ERROR rows; it is not
  a live full audit. Ownership overlap, stale/competing files, input mutation,
  image/canary gates and cleanup failures are tested.
- [x] Final actual V2 source collector: 244 expected/completed/matched cases,
  zero failures/skips. Full lint PASS, including 323 surface facets. There are
  50 repository-focused and 24 external cases. The retained earlier real-image,
  Meteor and staging2 boundaries remain distinct; none was repeated here.
- [x] Reconcile publication scope: the original 16-path file/external cohort and
  the now nineteen-path repository cohort form one reviewed 35-path source batch.
  The repository writer depends on the first cohort's file helper, so publish
  the coherent combined batch rather than leaving an imported helper absent.
  Private review manifests retain exact file hashes, tests and the eight
  byte-identical unrelated files. No commit/push is authorized or executed yet.
- [ ] Obtain explicit publication permission for those 35 intentional paths with
  [skip ci]; this replaces the earlier unanswered 16-path request. No Meteor,
  live scanner, Docker, provider, remote or deployment execution is proposed.
  App/shared TypeScript, V1 producer/workflow and dependencies are unchanged.
- [ ] Resolve the existing authentication sequencing choice: Phase 1's strict
  counters cannot truthfully be made from V1's any-error-means-denied booleans.
  The proposed minimum typed capture/source-owned expected-result catalog remains
  unimplemented pending that phase-boundary amendment. It changes no permissions.
- [ ] Finish whole-pipeline/workflow wiring and separately authorized real-image,
  registered receiver, ingestion/rollback and release acceptance. Do not check
  P1-07/13 or Phase 1 complete from the synthetic artifact/source proof. The full
  goal stays active; no new deployment or production/original-staging access.

### Approved amendment: inventory preparation and next boundary (2026-11-08)

- [x] Publish only the approved 35 intentional paths as ba87985e; preserve all
  eight unrelated files and verify remote main/post-hook bytes/index. No CI or
  Meteor invocation was authorized by [skip ci] publication or run here.
- [x] Record P1-D8 in the written plan. Keep all remaining Phase 2 scope and
  application permissions unchanged. No verification catalog entries have been
  invented from the V1 configured error booleans or source surface labels.
- [x] Review selected-case provenance. Fresh metadata-only GitHub reads show
  AUDIT_AUTH_FIXTURES_JSON updated 2026-08-20T14:20:17Z, before accepted transfer
  42024117227 on 2026-11-05T12:04:51Z-12:06:06Z. This supports using that accepted
  backup as the starting point; it is not a plaintext value comparison.
- [x] Prepare a provider-independent bounded metadata formatter and optional
  one-version read-only SDK diagnostic/inactive workflow. Synthetic cases retain
  unresolved source rows without identifier values, omit private fields and
  forbid writes. A first test exposed the legacy userHistory/current-manifest
  mismatch; the diagnostic now preserves an unresolved row rather than dropping
  it or declaring a policy. No protected payload was read by these tests.
- [x] Full app lint and optional-tool lint PASS. All 42 optional SDK/formatter
  cases and nine affected source regressions PASS; no protected operation ran.
  Source-only tests are not a recovered selected inventory or authentication
  acceptance. Current app TypeScript, routes, permissions and V1 workflow are
  unchanged. AWS remains an optional operator tool, outside the application.
- [ ] Approve/publish the reviewed diagnostic and ONE bounded read of the exact
  retained original backup, with time-limited read-only access and cleanup. No
  labels/versions, production/staging/provider request, new account/static key,
  paid service, dependency or Meteor invocation is proposed. Existing Phase 0
  recovery acceptance is retained; do not repeat the two-version restore.
- [ ] Author actual verificationCatalog.ts intent and typed capture only after
  the selected cases are known/reviewed. The missing non-secret inventory is the
  current data boundary, not permission to guess fixture targets or baseline data.
- [x] Characterize the pending presentation cutover with a synthetic empty V2
  snapshot: the current V1 client rejects the missing generatedAt and displays
  old sourceRevision/productionImage fields. Record this for coordinated client
  migration; the active UI was not changed. P1-08/13 acceptance remains open.

### Protected inventory execution feasibility (2026-11-08)

- [x] Verify runner availability before any access activation or dispatch. The
  latest scheduled V1 audit, 42453904351, has zero job steps and the GitHub
  check-run annotation states: The job was not started because your account is
  locked due to a billing issue. The audit was not re-run or changed here.
- [x] Keep the prepared GitHub workflow inactive. Its 42-case source/SDK proof
  remains valid; it cannot establish an available hosted execution lane. Do not
  recreate temporary IAM access for a job known unable to start.
- [x] Obtain permission for and complete the read-only AWS CloudShell preflight: account identity,
  Node/AWS CLI versions and AWS credential-variable names only, never values.
  No install, secret read, IAM/backup change or application/provider request.
  This observes the missing runtime/credential-source facts before implementing
  an explicit supported operator lane. Do not impersonate a GitHub runner or
  silently use another account/profile. The optional AWS backup remains outside
  application dependencies and the original recovery acceptance stays complete.
- [x] After preflight, prepare/test the applicable operator adapter and obtain
  concrete publication/protected-read/runtime/access permissions before execution.
  Explicit setup/one-read/cleanup approval was received 2026-11-11. Execution
  remains owned by the current protected-inventory checklist above; do not repeat preflight.

### Independent shared outcome layer while preflight is pending (2026-11-08)

- [x] Implement the plan's common authorizationOutcomes.ts pure layer: exactly
  five internal outcomes and the ten expected/observed decisions. Keep public
  statuses PASS/FAIL/ERROR. No actual verification catalog entry, actor/resource
  binding, policy error code or allowed baseline has been invented.
- [x] Require exact source-provided method denial criteria and an explicit
  positive scoped-success match. Arbitrary errors, unverified returned values,
  legacy booleans, wildcard/duplicate codes, transport errors and inconclusive
  observations cannot become successful denial. Emit only categories, not raw
  response/code text. Actual capture/baseline qualification remains separate.
- [x] Six focused pinned Node cases PASS; full application typecheck and lint
  PASS, including 323 unchanged surfaces. Preserve all eight unrelated files.
  This is new inert shared TypeScript, separate from the Node-only thirteen-path
  inventory preparation. Active V1/application startup imports are unchanged.
- [ ] Two prepared shared-runtime Meteor parity cases are unexecuted: no fresh
  invocation is authorized. Defer this shared contract's publication/qualification
  until supported proof is obtained; do not relabel earlier 603c1233 evidence as
  proof of the new source. Keep it separate from any earlier publication scope.
- [ ] Author actual verificationCatalog.ts and scoped acquisition after selected
  inventory recovery/review. The JSON ten-row decision fixture is unit-test
  ground truth, not a second catalog or evidence that a real probe executed.
- [ ] The already-requested read-only CloudShell preflight remains pending. No
  console/runtime, protected read, installation, IAM, workflow activation, live
  target, Meteor or new publication action occurred during this source work.

### Inert report retention and checklist reconciliation (2026-11-08)

- [x] Add explicit V2 report-encryption and execution-complete entry points.
  Require strict canonical V2/catalog/digest parsing and the protected target;
  reuse the existing authenticated encryption envelope. Keep the plaintext 2 MiB
  limit and bound encrypted overhead separately. Create output once, mode 0600.
  No private key, protected fixture, actual uploader or remote artifact is used.
- [x] Verify six new cases: exact encrypt/decrypt bytes/digests, diagnostic ERROR
  retention, complete PASS/security FAIL acceptance, independent ERROR-row and
  execution-list rejection, bad input/target/key/output preservation and both
  real Node CLI boundaries. Generated RSA keys and all data are synthetic/local.
  Share the existing external safe fixture rather than duplicate observations.
- [x] Expand only the inert source entry point: six authorization-outcome, five
  inventory-format and six retention cases join the published 244-case baseline.
  Actual root Linux/jq collector completed 261/261 matched, zero errors/skips;
  surface coverage remains 323 and sensitive-logging findings remain zero.
  The first default-user attempt had zero failing cases but three capability
  skips; the strict collector correctly rejected it. The root run resolves that
  missing evidence without changing fixture requirements or production state.
- [x] Full app lint PASS. A private shell wrapper was edited while its earlier
  lint command was running; lint stages passed, but the wrapper then exited with
  a parse error. A stable-wrapper repeat passed with exit zero. No source defect
  or required failure is concealed. Full shared-TypeScript typecheck from the
  outcome layer remains PASS; subsequent changes are JavaScript/docs only.
- [x] Reconcile the sole 17-row worklist: six deliverables remain complete;
  source-only progress does not close the eleven remaining coordinated gates.
  The 35-file publication, 603c1233 Meteor gate and completed staging2 trials
  remain done. Preserve all eight unrelated files and previous evidence.
- [ ] Verify remote storage and encrypted-artifact acknowledgement in the future
  coordinator before final execution assertion. Local ciphertext is not remote
  retention acceptance, and these commands are neither scheduled nor activated.
- [ ] Recover/review selected authentication inventory through the pending
  explicitly approved execution lane, then author the single intent catalog.
  The requested read-only CloudShell preflight is still unanswered. No protected
  read, IAM change, install, live scanner, Docker, deployment or Meteor was run.
- [ ] Publish only after concrete batch approval and supported proof for the new
  shared TypeScript. The current 26 intentional paths are uncommitted. No new
  publication or Meteor allowance is inferred; the whole Phase 1 goal stays active.

### CloudShell preflight accepted; operator identity boundary (2026-11-08)

- [x] Complete exactly the approved preflight after sign-in: same expected account,
  root caller kind, Node 20.20.2, AWS CLI 2.39.3 and AWS variable names only.
  The identity request completed successfully and returned to the shell prompt.
  Compare account with the retained local target metadata without copying account
  coordinates into this public record. No second backup recovery test occurred.
- [x] Check AWS's official role-switching contract: root cannot assume a role.
  Existing GHA OIDC trust is not an operator-login contract, and the GHA reader
  remains inactive. Do not invent an alternate actor or weaken identity checks.
- [ ] With separate permission, inspect existing non-root operator identities
  before proposing a new identity, login/access grant or resource. Read-only
  identity metadata is not included in the completed narrow preflight approval.
- [ ] After the identity is selected, prepare/test the supported operator adapter
  and ephemeral pinned-runtime setup. Their publication, runtime acquisition,
  temporary least-privilege access, one protected read and cleanup remain concrete
  approval boundaries. Neither a root backup read nor a new static key is proposed.
- [ ] The full Phase 1 goal remains incomplete/active; all prior completed
  staging2, Meteor and recovery subgates stay done. No invocation allowance remains.

### Existing sign-in metadata inspected; custody boundary (2026-11-08)

- [x] Complete the separately approved read-only metadata inspection. Enumerate
  twelve IAM users, confirm four existing console profiles and eight explicit
  NoSuchEntity responses. Read role principal/action metadata and independently
  check wildcard/SSO role membership across all eight IAM roles. Preserve the
  unrelated GitHub wiki-publishing role; no access is repurposed or expanded.
- [x] Confirm no Identity Center instance in Ohio. Other regions were not queried;
  that regional result does not prove account-wide absence. No SSO-provisioned
  IAM role was returned by the global role inventory. No operator is selected.
- [x] Resolve a conservative one-off CLI metadata-classification failure. The
  first two classifiers left eight negative responses unknown; direct diagnosis
  verified the actual AWS CLI 2.39.3 NoSuchEntity/max-retries suffix. Targeted
  checks resolved the remaining seven. The four positive profile reads were not
  repeated, and unknown responses never became passing/absent evidence. No
  permanent CLI-text parser or application change was introduced.
- [x] Retain only aggregate results here and private identity metadata locally.
  No password/key/MFA value, backup payload, learner data or service setting was
  read. No installation, permission change, new account, IAM role assumption,
  application/provider call, live scanner, Meteor, publication or deploy occurred.
- [ ] Obtain Phil's custody clarification for an existing console sign-in or
  confirmation that none is available. The question is pending. A login profile
  is not proof of ownership, usable credentials, CloudShell permission or permission
  to assume the future reader role. Do not reset a password or add access here.
- [ ] After selecting the legitimate operator, prepare and review the exact
  temporary restricted session, pinned runtime and one-read/cleanup operation.
  Whole Phase 1, coordinated cutover and prior open gates remain incomplete.

### No existing usable operator; proposed temporary login (2026-11-08)

- [x] Record Phil's explicit answer: none of the four existing console profiles
  is an identity he owns and can sign in to. Close the custody question; do not
  repeat identity discovery or touch those users. Root remains the current
  management identity, not the reader's permitted identity.
- [x] Prepare the concrete temporary-operator design in the optional
  [reader review](../deploy/security-audit/recovery-transfer/probe-inventory-review.md#proposed-temporary-console-operator-design-2026-11-08).
  Proposed name: mofacts-recovery-operator. Console sign-in plus MFA, no API key,
  only CloudShell and assumption of the exact restricted recovery role. Scope
  expires within one hour; the read session lasts 900 seconds. Remove this
  newly created user/role and their owned material after the bounded operation.
- [ ] Obtain design approval before implementing a new-identity execution lane.
  This is an actual new access choice under Section 0, not a renewed request for
  completed staging2/recovery/Meteor proof. No IAM write is authorized here.
- [ ] After design approval, implement/test the complete operator adapter,
  policy/bootstrap and cleanup procedure, then present the exact reviewed batch
  and required publication/runtime/access/read actions for concrete authorization.
  Keep the current GHA guard strict; do not read directly as root or make AWS an
  application dependency. The entire Phase 1 objective remains incomplete.

### Approved temporary-operator source preparation (2026-11-08)

- [x] Record design approval for source preparation/testing. It authorizes no
  IAM account/access change, software acquisition, protected read or publication.
- [x] Implement the distinct CloudShell operator lane without altering GHA or
  existing SDK capabilities. Reject root/foreign actor, dirty/wrong source,
  unsupported Node/CLI/context, alternate profiles/static credentials and unsafe
  metadata-provider input. Keep CLI credential output in bounded memory and
  discard stderr. The original SDK independently rechecks the assumed identity.
- [x] Render the one-hour/MFA/Ohio bootstrap policy without backup/role/delete
  access. After capturing the new shell ID, bind session/credential/cleanup
  writes to that exact ARN, remove environment creation and use the exact-source
  MFA/session-name role trust with the existing three-read exact-secret grant.
  Retain the original expiry; no automatic window extension.
- [x] Reserve mode-0600 attempt evidence before credentials in a private owned
  mode-0700 workspace. Preserve failed markers, refuse reuse, check expiry before
  each request and keep the single baseline payload read/metadata checks intact.
- [x] Verify cleanup using creation/current immutable IDs, exact policies/names,
  zero extra keys/groups/managed grants and only the new MFA association. Expired
  access stays removable; drift or replaced identities stop deletion planning.
- [x] Prepare a bounded, credential-free-to-npm runtime bootstrap using existing
  Node/npm/SDK pins, official HTTPS/checksum, private tool/cache locations,
  lifecycle-disabled lockfile installation and finite install/test timeouts.
  Bash syntax and invalid/dirty-source preflight branches PASS; no installation
  or download was run. The runbook avoids a duplicate root runtime installation.
- [x] All 50 optional SDK/formatter/operator cases PASS. Full app lint and optional
  lint PASS, including 323 unchanged surface facets. Shared TypeScript and the
  existing 261-case app source gate were not changed or needlessly rerun. No new
  dependency/lockfile, app behavior, provider request or wiki UI change occurred.
- [ ] Obtain publication and one fresh Meteor permission for the reviewed
  33-path cohort. The two new shared-outcome Meteor cases remain unexecuted;
  no old source receipt substitutes for this candidate. This is the next concrete
  permission boundary, not completion of Phase 1.
- [ ] After supported source proof, prepare the exact private activation records
  and obtain runtime/access/read/cleanup approval. Actual MFA/role/source/runtime
  fit, restricted AWS permissions, one protected read and resource absence are
  still unqualified. Do not infer them from the synthetic 50-case suite.

### Decision P1-D8: minimum authentication evidence sequencing (approved 2026-11-08)

Phil explicitly approved the necessary sequencing amendment: bring minimum typed
outcome capture, exact source-owned expected allowed/denied intent and positive
allowed baselines for the existing selected probes into Phase 1. Reuse the one
planned verificationCatalog.ts owner in Section 7.2; do not create a temporary
second catalog or translate arbitrary V1 failure booleans into completed matches.
Keep domain rejection, transport failure and missing evidence distinct from a
policy denial. Application permission rules, actor/resource meanings and the
remaining Phase 2 authorization coverage/review stay unchanged. Source work only:
no protected fixture read/transfer, new account/access/dependency, live probe,
Meteor invocation, deployment or production/original-staging access is granted.
Update the written plan in the following source batch. The separate 35-path
publication approval is recorded above; no further batch publication is implied.

### Decision P1-D1: fixed catalog impact versus mixed-impact V1 controls

The refresh found eight current controls with materially different `FAIL`
severity paths. This excludes differences that occur only on `PASS` or `ERROR`;
those do not define the catalog's `failureSeverity`.

| Current control family | Existing failure distinctions | Current source owner |
| --- | --- | --- |
| `external.public-tcp-ports` | HIGH for ordinary unexpected/missing ports; CRITICAL for exposed application/database/helper ports | `scripts/security-audit/external-audit.mjs`, conditional at line 99 |
| `internal.listening-sockets` | HIGH for other unexpected listeners; CRITICAL for designated sensitive ports | `deploy/security-audit/host-exposure-audit.sh`, lines 192-194 |
| `internal.mongodb-auth` | CRITICAL for unauthenticated data access; HIGH for grants/role/account-state mismatch | same host source, lines 429-431 |
| Four `repository.dependencies-{application,sidecar-mongo}-{runtime,development}` controls | Runtime findings use highest advisory severity; confirmed development build exposure also derives its finding severity. No confirmed exposure is currently listed. | `scripts/security-audit/repository-audit.mjs`, lines 120-151; `dependency-posture.mjs` |
| `repository.runtime-image-vulnerabilities` | HIGH or CRITICAL based on actual image findings | repository producer, lines 197-199 |

Plan Section 6 requires immutable per-control `failureSeverity` and says materially
different impacts belong to distinct controls. Phase 0 froze the current IDs and
exact membership as the behavior-preservation baseline. Selecting a single fixed
rating for these aggregate IDs would change some warning levels; splitting them
requires an explicitly reviewed new catalog membership/ID mapping. This is a
report-policy decision, not a transport problem or reason to edit permissions.

Accepted recommendation (2026-11-05): preserve the actual impact distinctions by replacing
the eight aggregate checks in the new catalog with distinct fixed-impact checks.
Keep original IDs/fixtures as immutable V1 provenance; do not reuse an aggregate
ID for a narrower meaning. Review the proposed replacement IDs, profile membership
and evidence requirements before freezing the initial catalog/digest. Reports
will have more rows, while failures retain the appropriate impact. Acquisition
can still run once and classify the same observations into those rows.

The alternative is to retain all 52 checks and approve one conservative fixed
rating per aggregate check, preserving the finding-specific severity in bounded
evidence. That is simpler but would label some lower-impact findings with the
control's worst-case rating and needs an explicit exception to the distinct-impact
rule. Do not silently choose either behavior or release a provisional catalog.

Current decision state: APPROVED. Phil selected the split, and the candidate now
implements 70 full-profile / 23 exposure-profile IDs without repurposing the
original eight V1 aggregate IDs. The alternative conservative-rating exception
was not selected. No new dependency or paid service is proposed.

### Phase 1 foundation source checkpoint (2026-11-05)

Completed source/local subtasks, kept distinct from the phase's runtime gates:

- [x] Create the single language-neutral candidate catalog and direct erasable
  TypeScript/JSON imports. Its independently recomputed golden SHA-256 is
  `6a9cd0c985bdec14b0d78d2b731975005ed8cd69e76bb7597c8ada2564ba688d`.
  Catalog controls/profiles are validated and deeply frozen; retained reads use
  exact ID/version/digest coordinates. No historical V1 report reader is added.
- [x] Create the append-only evidence registry with 26 proof shapes, closed keys,
  bounded sanitized text, typed metrics and categorized ERROR evidence. Included
  controls reject NOT_APPLICABLE. Known domain/transport/inconclusive verification
  counts cannot establish PASS/FAIL; shape validation alone is not proof that a
  producer classified an observation correctly.
- [x] Create exact producer-artifact validation before ID maps. Duplicate,
  unknown, wrong-owner/section/profile, missing and malformed results cannot
  overwrite failures or disappear silently. Metadata remains catalog-owned.
- [x] Create the named assembler recovery: missing/invalid raw output yields the
  complete owning producer subset as ERROR; valid other producers remain intact.
  The receiver rejects malformed assembled reports rather than recovering them.
- [x] Create strict V2 report validation: canonical digest, exact ordered profile,
  catalog metadata, counts/status, HTTPS origin, duration/completion/upload bounds,
  typed observed/unavailable/conflicting identities and independent receiver
  comparison. Missing provenance invalidates image-dependent proof, not startup.
- [x] Create inert signed V2 authentication and fixed-impact repository evaluation.
  HMAC/timestamp/nonce/body bounds are preserved. Authentication does not claim
  nonce consumption; replay exclusion remains a storage/integration gate.
- [x] Add the 22 behavioral/mutation tests to the stable source-security entry
  point and add Meteor catalog/artifact/report/HMAC parity tests. Ordinary build
  source captures these app-owned modules/tests; no supplemental input or new
  dependency is needed. Neither active workflow nor registered V1 route changed.
- [x] Run full typecheck and lint successfully after correcting the initial new
  parser narrowing/control-regex errors. Source-security suite: 102 total,
  96 passed, zero failed, six Windows platform skips. Existing Phase 0 suite:
  156 total, 149 passed, zero failed, seven skips. All 22 new tests passed on the
  dedicated Ubuntu-MoFaCTS Linux environment with Node 24.22.1 and no skips.
- [x] Update public operator/contributor guidance with the inert checkpoint and
  verification path. No product UI, access rule, account storage, TDF/config name,
  learner data or stored report was changed; config/wiki compatibility has no
  new interface to migrate. Unrelated working-tree changes remain preserved.

### Foundation CI/Meteor/image gate passed (2026-11-05)

The approved 21-file foundation batch was committed/pushed as
`bd9cdec6e01cea0f477c0c7aed6f3d4e8fca58f8`. Its required checks passed:
[CI 42108870607](https://github.com/memphis-iis/MoFaCTS/actions/runs/42108870607)
and [Security 42108870582](https://github.com/memphis-iis/MoFaCTS/actions/runs/42108870582).
No required check is waived. Pre-commit staged lint/secret checks passed, and
hash comparison confirmed the hook did not change the tested source.

- Meteor ran once, 21:16:57Z-21:17:49Z, consuming conditional slot 3/10.
  Server: 979 passed, 15 pending; client: 1,237 passed, seven pending;
  zero failed tests or hooks. Seven conditional invocations remain.
- Both new server-discovered modules were present. The exact four case IDs were
  independently recomputed from their registered title paths and found PASSED:
  JSON/TypeScript+golden digest, producer rejection, complete missing-identity
  ERROR report, and the V1-compatible HMAC formula. These common cases did not
  run in the client lane; no client parity is claimed for the server contracts.
- Browser installation took about 11 minutes; Meteor itself took 52 seconds.
  The CLI could not retrieve running-job logs and Chrome required separate
  sign-in; no browser authentication, CI cancellation or duplicate run occurred.
  The original live run progressed and passed normally.
- Retained source artifact 13453687031 (177,890 bytes) was verified against its
  GitHub archive SHA-256 `22da5b0baa79ed7baeef47663e5a9761477a8fb52d88b76dfd228cbd4cc1e848`.
  The bounded reviewed ZIP reader extracted exactly three expected metadata
  files. Strict JSON parsing, actual module discovery and recomputed Meteor/source
  binding matched the stored evidence. Source snapshot:
  `55629d61f62c3b72b56498617fce2dc67a4d1f34b620bfdcbf11fc93e492a669`.
- Canonical Compose amd64 build, source-identity assertion, runtime/ABI checks,
  standalone-Mongo rejection, replica-set smoke and retained-source protection
  passed. Image artifact 13455287570 was verified/read through the bounded image
  profile; archive SHA-256
  `11d33472df8cfbedd441e7333493a18836b0fa8712cc511349571c55bbaf69a4`.
  The parsed CI observation matches the same source snapshot and exact retained
  Meteor evidence digest `7a0969d8b1793dfcf293e01daabbfb9f729e62dec404809130fb7d35765fb697`.
  Its `linux/amd64` config is
  `sha256:986c74208f863fed1abd650b3caaafbd8c6cc4a18ac9b5254ce1d1083e66189a`.
  It remains `observed-unqualified`, lane `ci-test-image`: no registry publication,
  workstation-image qualification, running staging candidate or deployment.

Local retained evidence is under the native operator directory
`MoFaCTS-Release-Evidence/phase1-20261105`. CI-reported source binding and downloaded
archive checks are not an independent workstation source-capture qualification.
The existing selected staging2 application/policy above are unchanged.

The runtime interoperability gate is now satisfied. Continue with the remaining
producer, identity-loader, receiver/storage/presentation and qualification work
from this list. Source and execution permissions remain distinct; no production,
staging deployment, new credential/access or scanner cutover occurred here.
The result-only plan/status update belongs to the approved batch and uses
`[skip ci]`, consuming no additional Meteor invocation.


### Receiver storage/presentation source checkpoint (historical pre-approval)

After the foundation CI passed, source work continued on the remaining receiver
flow. The new helpers remain inert: no collection binding or live route is
created by importing them.

- [x] Implement bounded V2-only summary projections and independent exact-active
  latest exposure/full queries. A current exposure older than the 200-row history
  window is still selected correctly; list responses contain no control evidence
  or nonce. Shared catalog validation is reused once per coordinate per request.
- [x] Implement independent full-report validation before insert and before a
  single-report read/download; keep the flat signed envelope and existing 90-day
  TTL. Define unique ID/digest/nonce and schema/catalog query indexes. A duplicate
  error propagates; no record is replaced or silently repaired.
- [x] Implement canonical JSON and escaped HTML exports with the existing no-script
  CSP, visible execution errors, both report/catalog digests and distinct identity
  observations. The file checksum is separate from the signed report digest.
- [x] Add four Node storage/presentation tests, including retained-V1 exclusion,
  201 newer full reports versus an older latest exposure, corrupt-record rejection,
  byte integrity and script-injection escaping. The current source suite passes
  100 tests with zero failures and six Windows skips (106 total). Targeted storage
  tests pass 4/4 after the final type-narrowing correction. Full typecheck and lint
  pass; no required local check remains failing.
- [x] Two added real-Mongo Meteor cases passed in CI 42120224260 on receiver
  commit 2dd0d7e779897df611529df463f90bbed9442706. Their fresh test-only collection
  proves physical nonce uniqueness and retained-V1 byte preservation; cleanup
  removes only their own fixture IDs. Exact case outcomes and source binding were
  verified from the retained artifact. This does not complete P1-09.
- [ ] P1-09 and storage-model/previous-image gates remain open: a helper's mocks or
  new-candidate V1 exclusion cannot establish behavior of the actual rollback image.

The canonical operator procedure resolves an existing production release record
from 2026-10-31, clean source `bddd0895fad5f8aa0dbf2fab611f50d5f70fafbe`, locator
`ppavlikmemphis/mofacts-mini:prod-bddd0895fad5` and immutable index
`sha256:c0146b8954284741ca437b5db02a855a5a07fec0c66ffda34279ae6625fb7899`.
The public registry still serves that exact index; its only executable platform is
`linux/amd64`, manifest
`sha256:07d902b8d5a4bd2a61efc35a1432e7a6186f830de71b885fa3a108ac2cc54db0`.
The other entry is an unknown-platform attestation. The record's `imageId` equals
the index; it is not assumed to be a configuration digest. No tag was substituted
for the recorded immutable reference and no image was pulled, run or deployed.

This is the local release owner's record, not a current production-container
observation. The source at its recorded commit contains an unfiltered V1 history
query and V1-only summary fields without explicit V2 rejection. That is a reason
to exercise the actual previous image before selecting storage, not runtime
compatibility proof or permission to patch an old image. Existing records must
remain unchanged, and one-collection versus version-separated storage remains
subject to the delegated qualification decision in the plan.

Historical scope request, now approved and executed below: one bounded read-only production app-image metadata
check so the recorded rollback baseline can be checked against the real app. The
prepared command inspects only fixed container `mofacts` and its image reference,
repository digests, OS/architecture and OCI revision label through the existing
operator SSH/sudo route. It reads no env/settings, credentials or database, runs
no application request/exec, and changes/restarts nothing. The prior single-use
production permission covered auditor source metadata only and is already spent.
The draft passes Linux shell syntax checking but has NOT been executed.

The eight-file receiver helper/test/guidance batch is locally verified and remains
uncommitted. Its publication needs explicit approval; one of the seven existing
Meteor authorizations would then be used, with reservation before triggering.
No additional invocation is reserved/consumed yet. The Phase 1 work continues
without production or scanner cutover and without new dependencies or permissions.


### Receiver publication approved; production baseline mismatch observed

Phil approved publication of the eight-file receiver batch and one existing
Meteor allowance, plus one separate read-only production app-image check.
Conditional slot 4/10 is reserved before the push. Actual invocation and results
remain pending; no retry is implicit in this reservation.

The single metadata SSH command exited 0 on 2026-11-05. Fixed container `mofacts`
is running and has the expected Compose service label. Its revision label is
`18677291993b66b890a090e55d65f703b45ff653`, locator
`ppavlikmemphis/mofacts-mini:prod-18677291993b`, native image reference and repository
index digest `sha256:66e2314b927243e9912b48660d28287a149e0dadf06d9c6d35dc2bdf8c5c72c7`.
Registry inspection confirms that immutable index is available, with one executable
`linux/amd64` manifest,
`sha256:f8784b4afe9a4875fd62c5ccb153bab26796381548d47ded54d9a65d5148cc05`,
plus an unknown-platform attestation. The native image reference is the index;
it is not mislabeled as the configuration digest.

This differs from the canonical local release owner's older `bddd0895` / `c0146b89`
record. The Git commit named by the observed label exists (2026-10-31, shared-audio
participant authorization change). A label and immutable image availability do
not prove source cleanliness, a complete build context, acceptance or the actual
deployment timestamp. The older record was NOT overwritten or reinterpreted, and
neither image is silently substituted into qualification. Preserve both results
and reconcile the intended rollback baseline before claiming P1-16.

No env/settings, credentials or database records were read; no app request, code
execution inside the container, install, restart, permission change or production
write occurred. The one-use production metadata permission is now spent. Local
bounded metadata/comparison evidence is retained beside the other Phase 1 receipts.
The source receiver CI is independent and may proceed under its existing approval.

### Receiver CI verified; completion ledger updated (2026-11-05)

The approved eight-file batch was committed/pushed as
`2dd0d7e779897df611529df463f90bbed9442706`.
[CI 42120224260](https://github.com/memphis-iis/MoFaCTS/actions/runs/42120224260)
and [Security 42120224220](https://github.com/memphis-iis/MoFaCTS/actions/runs/42120224220)
both completed successfully. No required check is waived.

- [x] Meteor ran once, 22:21:05Z-22:21:49Z, consuming conditional slot 4/10.
  Server: 981 passed, 15 pending; client: 1,237 passed, seven pending; zero failed
  tests or hooks. The two exact new storage-case IDs independently recomputed
  from registered title paths both have PASSED outcomes. These are audit-report
  nonce/index and retained-V1 preservation checks, not upload-protocol tests.
- [x] Source artifact 13458586018 (178,052 bytes) matches GitHub archive SHA-256
  `2645b797d0c8aa6610d002c752f4e2f365cf7d4dc53d529646d80670946bd8ff`.
  The bounded reader extracted exactly the three expected files; strict parsing,
  module discovery and recomputed Meteor/source binding match retained evidence.
  Source snapshot:
  `ec7affbf5c322aed96e3419f7d97bd1413021b52ea9f71a5d6cacfcefaa1aec6`.
- [x] Canonical Compose build, runtime/ABI, exact source assertion,
  standalone-Mongo rejection, replica-set smoke and retained-source protection
  passed. Image artifact 13458331812 matches archive SHA-256
  `98570775b22061690b0c87d39e61a21ec1e7b5153f474010110fefc9c4dde6a6`.
  Its strict observation binds the same source and exact Meteor evidence digest
  `b6a36a602e40388456fb82eeeae82b2ec6b2d33dcb88998424fb896a62ec59b2`.
  Linux/amd64 config:
  `sha256:e4affb536b2fdcf23d740083286c762522e1fb96c7c77a17b17088ed17aaef84`.
  State remains observed-unqualified / ci-test-image; no application image was
  published or deployed. Existing staging2 selection is unchanged.
- [x] Complete the approved single-use production metadata observation and retain
  both it and the differing older release record without rewriting either.
- [x] Update completed subitems and the sole current invocation counter above.
  Keep unfinished integration/qualification rows open. Reuse these exact receipts
  unless source changes, failed checks or a distinct acceptance boundary require
  another run. Result-only notes use [skip ci] and consume no invocation.

Retained receipts are in native operator directory
`MoFaCTS-Release-Evidence/phase1-20261105`, including
`receiver-ci-verification.json`. This verifies CI-reported source binding, not
independent workstation release qualification. The eight unrelated working-tree
changes remain preserved. No user-facing UI, TDF/config schema or learner-data
migration changed, so no dependent config/wiki interface update is required.

### Decision P1-D2: rollback-test baseline selected (approved 2026-11-05)

RESOLVED selection: plan Section 6.6 requires the actual previous production image from its
authoritative release owner. The running production image is the later
`18677291993b` release, while the canonical local release record describes
`bddd0895fad5`. Both immutable registry references are available. Neither a
label nor availability fills the later release's missing build/acceptance record.

Phil selected the image observed running in the approved 2026-11-05 production
metadata check as the isolated compatibility-test baseline. Preserve that frozen
observation and the older release record; retain unknown build cleanliness,
acceptance and deployment time as unknown. No further production query is needed
to repeat this selection. Exact selected Linux/amd64 platform reference:
`ppavlikmemphis/mofacts-mini@sha256:f8784b4afe9a4875fd62c5ccb153bab26796381548d47ded54d9a65d5148cc05`.
Its registry manifest identifies config
`sha256:214793c9cf7534eb4568934fc83843328b202a23b99d108fc323ead2ceafb697`;
this is distinct from the index/native engine reference recorded above.

- [x] Select the immutable observed-production baseline with explicit owner approval.
- [x] Pull/run the exact selected image and establish actual V1/DDP/list/latest/
  JSON/HTML download behavior in the disposable staging2 harness (2026-11-07).
- [ ] Complete candidate/previous-image/candidate storage qualification.

This selects a test target, not release qualification, a production deployment
or permission for additional production access. The 2026-11-07 disposable baseline
now verifies the actual previous image and settles version-separated storage;
P1-16 remains open for full candidate/previous/candidate qualification.

### Receiver embedded identity source checkpoint (2026-11-05)

Continued P1-04 source work under inert V2 development. Existing V1 workflow,
route and receiver composition remain unchanged; no additional permission,
credential, collection, configuration name or external service is introduced.

- [x] Reuse the existing Docker source-observation file and BuildIdentityV1 shape;
  add a shared reader for its exact envelope. Preserve dirty-source provenance
  and the snapshot binding without promoting unqualified source to release PASS.
- [x] Implement a bounded 8 KiB regular-file reader with opened-file comparison,
  Linux no-follow/nonblocking acquisition, strict UTF-8, and closed-key metadata
  validation. No environment/request path override or Docker/host-receipt access.
- [x] Cache one observation, including missing/malformed/unreadable results, under
  concurrent calls. Return isolated copies so a caller cannot mutate the cache.
  Errors remain bounded unavailable observations; no startup hook is registered.
- [x] Derive only the application base revision for independent V2 comparison.
  A signed contradictory revision is rejected; a complete missing-proof ERROR
  report remains recordable. This reader supplies no platform-image claim.
- [x] Six Node cases pass on pinned Linux Node 24.22.1, including actual symlink,
  hard-link, directory/size bounds and cache behavior. The existing image writer
  output is checked against the shared reader. All 57 affected source-capture
  and release-identity regression cases pass locally. Full source-security suite:
  112 total, 105 passed, zero failed, seven Windows skips (including the new
  Linux-only link check). Full typecheck and final lint pass; surface count stays
  323 with no new registration.
- [x] Verify the new loader case in the supported Meteor runtime on committed
  source 5cc82b7bd6d6ab20eed9352e7d66b1398bb5061e, CI 42150167781 attempt 1.
  Exact registered-case ID ef34c996473c116ea13667fa3f185b53d78fdec4c8ee1e72da0aec7599a16d32
  is PASSED in retained evidence, with its server module present. This is server
  parity, not client execution or actual live receiver composition.
- [ ] Wire identity acquisition into the actual V2 receiver at coordinated cutover
  and complete independent host/platform-image comparison. P1-04 stays open.

Public guidance is updated. No user-facing UI, learner-data migration, TDF/config
interface, existing permission or live security surface changed; canonical config
and wiki paths remain verified. The eight unrelated changes are preserved. The
nine-file source/test/documentation batch was approved and published below; its
new Meteor case passed in supported CI. Do not repeat the completed receiver
storage CI or the one-use production metadata check.

### Receiver identity publication approved (2026-11-05)

Phil approved committing/pushing the reviewed nine-file batch and using one of
six already-authorized conditional Meteor invocations. Slot 5/10 is reserved
before publication, leaving five unreserved. Supported CI will verify the new
loader case; no result is presumed before it executes. Previous source checks,
receiver-storage CI and production metadata observation are reused, not repeated.
No retry, image publication, remote deployment or production access is implied.

### Receiver identity CI/Meteor/image gate passed (2026-11-05 local)

Approved commit `5cc82b7bd6d6ab20eed9352e7d66b1398bb5061e` was pushed on main.
The pre-commit hooks passed and byte checks confirmed all nine reviewed files
and eight unrelated files remained unchanged after the hooks.
[Security 42150167666](https://github.com/memphis-iis/MoFaCTS/actions/runs/42150167666)
and [CI 42150167781](https://github.com/memphis-iis/MoFaCTS/actions/runs/42150167781)
both passed completely. No required check is waived. Meteor ran once from
2026-11-06T02:30:32Z to 02:31:33Z (November 5 in the operator's local timezone).
Server: 982 passed, 15 pending; client: 1,237 passed, seven pending; no failed
tests or hooks. Conditional slot 5/10 is consumed; five remain.

- [x] Download source artifact 13472207970 (178,120 bytes); validate its archive
  SHA-256 `506b39034684a5ddd10255ae3040864a2a24da40556088e27877e6f126ec9c1b`
  against GitHub metadata and extract exactly three bounded expected JSON files.
- [x] Strictly parse and independently recompute Meteor/source/CI binding, module
  inventory and the new exact registered case ID. Source snapshot:
  `4f99269e096f34739729668011762a704f4e857443303be8e34c1a171f53b13f`;
  retained Meteor evidence SHA-256:
  `75bd267444e670c07f337f15a1447cc4d41fed9739444404b40ddbcb6cc352a2`.
- [x] Complete the canonical Compose amd64 build, exact tested-source assertion,
  ABI/runtime checks, standalone-Mongo rejection, replica-set startup smoke and
  retained-source protection. All required steps passed.
- [x] Verify image artifact 13472885897 (605 bytes), archive SHA-256
  `08862549458e22b6fc595bfb4948ea4b7aa98dccdcb598f8297d70d23b631bf3`,
  through the reviewed bounded image ZIP reader and strict observation parser.
  Its source identity and exact Meteor evidence digest match the retained source
  artifact above; CI commit/run/attempt also match. Linux/amd64 config:
  `sha256:b0106cd92ef95e6434f26df90b2e1cb98a7db2d5819bd2bdf10619a8e22676f6`.
  State remains observed-unqualified / ci-test-image; no registry publication or
  deployment is claimed.
- [x] Update the completed Meteor/image subitems and the sole current allowance
  counter. The result-only completion/decision notes are part of the approved
  batch and use [skip ci], consuming no additional integration invocation.

Private completed receipt: `receiver-identity-ci-verification.json` under the
existing native Phase 1 evidence directory (earlier Meteor-only receipt retained).
This is CI-reported source binding, not independent workstation release
qualification or staging deployment. Active V1 and the selected staging2
image/policy remain unchanged. P1-04 stays open for live composition and host
mapping; P1-16 stays open for actual previous-image qualification. Do not repeat
completed storage/identity CI or production metadata acquisition without a new
source change, failed check or distinct required acceptance boundary.

### Decision P1-D3: conclusive UDP finding preserved (approved 2026-11-05)

APPROVED reporting decision, initially reproduced with synthetic input while reviewing the
next V2 producer work. This is not a newly detected public service or a real
network probe. Do not repeat production access or change the active scanner.

Existing `composite-exposure.mjs` preserves a confirmed external UDP FAIL even
when host evidence is unavailable (the early FAIL return). Plan Section 6.4 says
missing/conflicting composite inputs become ERROR. The unreleased V2
`udp-exposure-v1` evidence validator at that checkpoint required every host metric even
for FAIL; it cannot truthfully represent that independently conclusive external
finding without host measurements. Filling missing counts/booleans with defaults
would fabricate evidence and is forbidden.

- [x] Reproduce both boundaries with the current functions and synthetic facts:
  one confirmed external response plus missing host output remains FAIL in V1;
  the same partial FAIL proof is rejected by V2, while evidence-incomplete ERROR
  is accepted. Private witness: `composite-udp-policy-witness.json` beside the
  existing Phase 1 receipts. No enduring test is added to require this conflict.
- [x] Obtain the reporting-policy choice: Phil selected preserving the confirmed
  failure, with missing host evidence reported separately.
- [x] Implement the strict positive-only proof branch, inert composite evaluator
  and seven behavioral/mutation regressions. Preserve complete evidence for PASS.
- [x] Verify the new shared-parser Meteor case and extended real-Mongo fixture in
  supported CI 42154492028 on commit 251022369812dd07417cc4d248e91a1c1f1d8b6a.
  Exact case outcomes and source binding were checked from retained metadata.
- [ ] Connect actual external/host acquisition and qualify the composite remotely
  during the coordinated V2 cutover.

Approved selection: preserve a confirmed external service response as HIGH FAIL,
with missing host acquisition still reported by its own controls. Permit a
strict positive-response proof branch for this one composite control; require
complete external/host evidence before claiming absence/PASS. This is a narrow
exception to the general missing-input rule, not permission to assume values,
treat silence as closure, change network permissions or suppress other errors.

Rejected alternative: apply the plan's missing-input rule uniformly and report this
composite as ERROR until host evidence is available, retaining the observed
response only as bounded diagnostic text. That changes the existing confirmed
finding into an incomplete-evidence outcome and needs an explicit acceptance.
Only the unreleased V2 evidence validator and inert evaluator change in the source
checkpoint below. Catalog bytes/IDs/digest/fixed severity and active V1 policy
remain unchanged; released contracts retain the append-only rule.

### UDP composite local source checkpoint (2026-11-05)

This implements the accepted narrow P1-D3 reporting exception under P1-06.
It does not activate a scanner, change firewall rules or claim remote exposure.

- [x] Reuse existing external-count and host-policy field names. Add closed
  three-count positive FAIL evidence alongside the complete eight-field proof;
  no new field, setting, control ID or catalog digest is introduced. Only a
  validated positive response admits the shorter shape. Missing or malformed
  host data is never represented as zero/false or used to claim PASS.
- [x] Reject impossible/coerced/extra measurements, partial host proof and
  contradictory status claims. Complete PASS requires expected external coverage,
  zero selected positive responses and the complete safe host policy. The shared
  numeric/boolean validator is reused rather than copied for this branch.
- [x] Implement the inert composite producer in
  `scripts/security-audit/composite/udpExposure.mjs`. It consumes bounded raw
  acquisition measurements, not V1 evaluated control statuses, and validates its
  final artifact against the catalog. Missing/malformed nonconclusive inputs
  become categorized ERROR at this owning evaluator; other producers remain intact.
  Actual acquisition must establish a unique selected endpoint inventory before
  supplying counts. Host envelope/version and acquisition wiring remain open.
- [x] Seven UDP tests pass on pinned Windows and Linux Node 24.22.1. They cover
  the decision table, malformed/contradictory proofs, exact full/exposure assembly,
  HIGH failure plus all host ERRORs, signed ingestion/forged PASS rejection and
  JSON/HTML byte integrity. Full source suite: 119 total, 112 passed, zero failed,
  seven Windows platform skips. Full app typecheck and lint pass; 323 surfaces.
  Initial new-test import naming error was corrected before these final checks.
- [x] Add the new shared-contract Meteor case and extend the existing nonce-index
  Mongo fixture to round-trip this mixed report and read its projected HIGH/error
  counts. Both revised cases subsequently passed in supported CI below.
- [x] Complete supported Meteor verification of the new proof branch and Mongo
  fixture on the approved published source. Conditional slot 6/10 was used once;
  four project invocations remain. Full CI/image verification is separately tracked.
- [x] Update the controlling plan and public operator guidance. Canonical config
  and wiki searches found no dependent UDP contract/metric references. No UI,
  learner-data migration, provider credential, dependency or live surface changed.

The intentional nine-file batch was approved and published below. All eight
unrelated working-tree changes remain preserved. Prior receiver/storage/source identity
receipts remain valid for their exact earlier commits and are not repeated or
silently treated as verification of this changed contract. P1-06/P1-13 and the
remote runtime/cutover/storage qualification gates remain open.

### UDP composite publication approved (2026-11-05)

Phil approved committing/pushing the reviewed nine-file UDP batch and using one
of five already-authorized Meteor invocations. Slot 6/10 is reserved before
publication, leaving four unreserved. The new proof case and extended Mongo
fixture require actual outcomes on the published source. No retry, registry
publication, remote deployment or production access is implied. Earlier exact
receipts remain retained rather than being rerun as this changed source's proof.

### UDP composite CI/Meteor/image gate passed (2026-11-05 local)

The approved nine-file batch was committed/pushed as
`251022369812dd07417cc4d248e91a1c1f1d8b6a`. Commit hooks passed; byte hashes
confirmed all reviewed source and eight unrelated files unchanged after hooks.
[Security 42154492032](https://github.com/memphis-iis/MoFaCTS/actions/runs/42154492032)
and [CI 42154492028](https://github.com/memphis-iis/MoFaCTS/actions/runs/42154492028)
both completed successfully. No required check is waived. Meteor ran once from
2026-11-06T03:11:53Z to 03:12:53Z (November 5 operator local date), consuming
conditional slot 6/10. Server: 983 passed, 15 pending; client: 1,237 passed,
seven pending; zero failed tests or hooks. Four conditional invocations remain.

- [x] Retain source artifact 13474266783 (178,201 bytes), archive SHA-256
  `cd33fe5fba01f1ffcf7250efed50076f71b7c550690c8060dbb40f9c59a946d8`.
  Validate GitHub metadata/digest, bounded three-file extraction, strict JSON,
  actual module inventory and independently recomputed Meteor/source/CI binding.
- [x] Independently derive exact registered case IDs and verify PASSED for the
  new UDP shared proof, extended Mongo nonce/storage/summary case, and retained
  V1 preservation case. Module discovery alone is not execution evidence.
  New UDP case: `91a90a271475d57648a6531e4e1d55205a685910a02af58fa38567951371a7d0`.
- [x] Retain exact source snapshot
  `5cf2f02e5cde6b37fe7428a46d7dcf2425fe47b5b46a944537d06ffe419aeed1`
  and Meteor evidence SHA-256
  `92bf273266a1b9b1953c3a428469749980277fce35e550bb9a52f509df2f90ce`.
- [x] Finish the canonical Compose amd64 build, exact tested-source assertion,
  ABI/runtime checks, standalone-Mongo rejection, replica-set startup smoke and
  retained-source protection. All required steps passed in the original run.
- [x] Verify image artifact 13475030682 (606 bytes), archive SHA-256
  `f420bac7ff3117c07f3d3e7d018be321d69b3dd81774aea8f6769e1054ee6f0a`,
  with the reviewed bounded image reader and strict observation parser. Its
  exact source snapshot, Meteor evidence digest and CI coordinates match the
  retained source artifact. Linux/amd64 config:
  `sha256:14be59fa823bc40b6aadd998e3b5cebaa6422865aff6769d82043cf7b947fbde`.
  State remains observed-unqualified / ci-test-image. No registry image was pushed
  or deployed; this does not qualify an independently built workstation candidate.
- [x] Mark the completed proof/storage/image checks and current invocation count.
  Publish these result/next-decision notes with [skip ci] as part of the approved
  batch; no additional integration invocation or source retest is required.

Private completed receipt: `udp-composite-ci-verification.json` in the existing
native Phase 1 evidence directory; the earlier Meteor-only receipt is retained.
CI-reported source binding is not independent workstation release qualification.
Active V1, selected staging2 and production were not changed. All eight unrelated
working-tree changes remain preserved. P1-06/P1-13 and remote/cutover gates remain
open for the host rewrite, acquisition and actual deployed acceptance; completed
source, shared-runtime and Mongo checks are not reopened by those distinct gates.

### Decision P1-D4: remaining-host reporting rule approved (2026-11-05)

APPROVED broader reporting choice, found during preparation for the versioned host
observations/internal evaluator. P1-D3 explicitly selected a narrow UDP exception;
Phil explicitly extended the rule to the remaining host checks. The source
checkpoint below implements it; no host command or permission is changed.

Two concrete current-source witnesses reproduce the same underlying conflict:

| Synthetic scenario | Existing V1 branch result | Unreleased V2 proof limitation |
| --- | --- | --- |
| Redis accepts an unauthenticated command; separate authenticated-connectivity probes are unavailable | FAIL CRITICAL | redis-policy-v1 requires all four facts, including both unavailable connectivity booleans |
| Mongo role inspection establishes an application-grant mismatch; separate connectivity/replica probes are unavailable | FAIL HIGH | mongodb-scoped-roles-v1 requires all five facts, including the unavailable connectivity/replica booleans |

- [x] Execute only the two extracted status-selection branches locally in Linux,
  with fixed synthetic variables and a stub result emitter. Confirm their V1
  failure severities and V2 partial-proof rejection using the shared parser.
  Private receipt: `host-partial-proof-policy-witness.json`. The full host script,
  Docker, SSH, databases and network probes were never invoked by this diagnostic.
- [x] Approve one remaining-host reporting rule: Phil selected the recommended
  conclusive-failure/complete-PASS/otherwise-ERROR policy across the host checks.
  This closes the policy choice rather than reopening it per control.
- [x] Implement the shared descriptor, typed unavailable observations, closed
  per-control sufficient failure proofs, Node evaluator and local regressions.
- [x] Complete this original host-contract/Mongo Meteor gate in native slot 9
  on exact committed source 92d7d28b. The later P1-D5 amendment has its own open
  current runtime gate; it does not reopen or repeat the accepted older run.
- [ ] Implement/qualify actual host acquisition, protected installation and
  forced-command execution. These remain distinct unchecked requirements.

Approved rule for the remaining host controls: preserve a conclusive violation
of an existing catalog requirement as its fixed-severity FAIL even if other
measurements are unavailable; require all applicable safe facts for PASS; use
ERROR when no violation is established and required evidence is missing. Retain
missing evidence visibly without inventing booleans/counts or treating tool,
transport, authentication or query errors as proof of a vulnerability. Each
failure branch must have an explicit closed minimal proof sufficient for that
control's existing claim; arbitrary partial evidence must still be rejected.
No new control IDs, changed failure definitions/severities, application access,
service-account permission, runtime dependency or automatic remediation is proposed.

Rejected alternative: preserve the full-facts requirement for remaining host controls and
record ERROR until every fact is available, even when one observation already
proves the control failed. That changes the established Redis/Mongo failure
classification illustrated above. Phil selected the recommended rule instead.
P1-06 remains open for runtime verification and actual host acquisition.

### Host observation/closed-proof local source checkpoint (2026-11-05)

Accepted P1-D4 is implemented as inert V2 source. It changes neither registered
methods/routes nor the active V1 scanner or independently installed host command.
The canonical catalog stays 70/23 controls with unchanged IDs, claims, severities
and catalog digest. The host wire has its own independently checked version.

- [x] Extract the ten existing host measurement schemas into one portable source
  JSON descriptor. Node/Meteor proof validation and the future Bash emitter share
  its fields, group bindings, unavailable reasons and 64 KiB envelope bound.
  Listener inventory records separate standard/sensitive counts for one acquisition;
  Node projects them into the existing fixed-impact controls. It is an intentional
  acquisition/proof distinction, not duplicated control metadata.
- [x] Implement strict current-schema/digest/freshness and all-group/all-fact
  validation. Each fact is an observed count/boolean or a bounded unavailable
  reason; no secret-bearing raw output or fallback value is accepted. Canonical
  bytes plus at most one final LF reject duplicate/overwritten keys, invalid UTF-8,
  BOM, extra documents and unbounded data. Reuse the existing 15-minute age and
  five-minute future-skew limits. Initial descriptor golden SHA-256:
  `a49086834e0b4fa32885aa43117a58ddf5b9bcfd73e3f61b3931bbba7a1bdf28`.
- [x] Define explicit sufficient violation predicates for each host proof family.
  PASS requires complete safe facts; failed authenticated-connectivity probes or
  incomplete coverage do not become FAIL/PASS. A partial FAIL uses only actual
  known measurements and must enumerate every missing measurement in bounded
  observations. Unknown/prototype keys, contradictory values and missing/spoofed
  markers fail validation. Released contracts remain append-only; these initial
  V2 validators/host descriptor are still unreleased.
- [x] Implement the pure internal evaluator. Missing/malformed/old/stale envelopes
  become the complete owning internal ERROR subset. Valid per-fact unavailability
  affects only dependent controls; conclusive Redis/Mongo failures survive. The
  UDP join independently revalidates the envelope and never fills absent counts.
  A descriptor digest proves wire identity, not installed-source/runtime trust.
- [x] Eleven host regressions pass on pinned Windows/Linux Node 24.22.1. They cover
  all proof families, malformed/partial inputs, exact profiles, fixed listener
  tiers, host/composite binding, signed ingestion and JSON/HTML integrity. Current
  source suite: 130 total, 123 passed, zero failed, seven Windows skips. Full app
  typecheck/lint pass; 323 existing surfaces. An initial new TypeScript narrowing
  error in the failure guard was corrected before the final successful checks.
- [x] Add two real shared Node/Meteor test cases and extend the existing nonce/
  storage/summary fixture with a partial-host CRITICAL finding beside the UDP
  HIGH finding. These are source additions; their actual Meteor execution is pending.
- [x] Complete this source checkpoint's supported Meteor gate on committed
  source 92d7d28b in native slot 9. This historical allowance statement is
  superseded by the sole current counter; the amended P1-D5 contract is separate.
- [ ] Implement/qualify the actual Bash acquisition/emitter, installed descriptor
  and helper hashes, JQ/canonical serialization, independent identity/receipt join,
  protected forced-command execution and coordinated V2 cutover. No host install,
  SSH/Docker/database probe, new system dependency, registry push or deploy occurred.
- [x] Update plan/public testing guidance and check canonical config/wiki for
  dependent protocol/metric names. None were found; no TDF/account/learner-data
  migration, configuration rename, application access or UI change is introduced.

The intentional 14-file batch is local and uncommitted pending explicit publication
approval; the shared-runtime and real-Mongo checks require supported CI. All eight
unrelated working changes remain preserved. Existing Phase 0 and prior exact CI
receipts remain retained; new contract verification is separate, not a reason to
repeat production metadata, AWS recovery or previously completed qualification.

### Host contract publication approved (2026-11-06)

Phil approved committing/pushing the reviewed 14-file host contract/evaluator
batch and using one of four existing Meteor invocations. Reserve conditional
slot 7/10 before publication, leaving three unreserved. Supported CI must execute
the two new shared-runtime cases and extended Mongo fixture on this exact source.
No retry, dependency installation, protected-host operation, registry publication
or deployment is implied. Older exact receipts are retained rather than rerun.

### Host contract published; CI startup blocked by GitHub billing (2026-11-06)

- [x] Commit/push only the reviewed 14-file batch as
  `92d7d28b3409e1e865873c3c384505033fe66cb0`. Pre-commit lint/secret/manifest
  checks passed. Hash comparison confirmed all reviewed and eight unrelated
  working files unchanged after hooks. No new branch or source adjustment.
- [x] Inspect the exact automatic workflow attempts:
  [CI 42236226876](https://github.com/memphis-iis/MoFaCTS/actions/runs/42236226876)
  and [Security 42236226849](https://github.com/memphis-iis/MoFaCTS/actions/runs/42236226849).
  All five jobs are marked failed, with NO executed steps. Each reports:
  "The job was not started because your account is locked due to a billing issue."
  This is an account/runner-startup block, not a test or source-code failure.
- [x] Release the slot-7 reservation unused; actual Meteor invocations: zero.
  Four existing conditional invocations remain. The already-authorized fresh
  run is still unspent; re-reserve before any supported retry after unblock.
- Historical GitHub alternative: the billing lock was not resolved by this work.
  Phil subsequently approved the separate native Linux lane; billing setup is
  not a current prerequisite for its supported application integration gate.
- [x] Retain shared-runtime/real-Mongo proof for this source in native slot 9.
  This closes the application test action only. GitHub check failures and missing
  CI/image/release evidence remain distinct; no image qualification is inferred.

Private receipt: `host-observations-ci-startup-block.json` under the existing
native Phase 1 evidence directory. No registry image, protected-host operation,
new dependency, production access or deployment occurred. Further publication
and protected execution remain blocked by the required-check rule until checks
pass or Phil explicitly accepts the identified failure/risk. This failure record
is saved locally, pending that publication gate; completed older receipts and
Phase 0 work are not reopened. No extra Meteor invocation was consumed.

## Phase 0 completion worklist (active 2026-11-05)

Phil requested completion of every unfinished Phase 0 item, with each item
marked as it finishes. The numbered rows map one-to-one to the 19 deliverables
in plan Section 12. A checked row means its **Phase 0** requirement is evidenced,
not that the future catalog/authorization/registry migration has shipped.
Existing completed evidence is reused; source baseline is `e09da4e7`, with
unrelated working changes preserved. The 19 original Phase 0 deliverables are
now evidenced. Phase 0 completion closes decisions/characterization only; it
does not qualify production or implement the Phase 1-4 redesign.

| ID | Phase 0 deliverable | Status and evidence |
| --- | --- | --- |
| P0-01 | Canonical release procedure binding | [x] `C:\dev\mofacts_config\deploy production.txt` verified present; plan/contract integration boundaries preserve existing writer ownership. The old filename is historical. |
| P0-02 | Qualification integration points | [x] Plan Section 2.1 and contracts Section 3 define pre-build, built, published and running observations; implemented acquisition/preparation contracts and retained staging2 command outcomes prove the interface is testable. |
| P0-03 | Record extension, snapshot, mapping, receipt/history ownership | [x] `ReleaseQualificationV1/V2`, source capture, bounded Docker identity mapping and store/receipt helpers have source, CI/native fixtures and actual `65875553` joining/install/read-back evidence. Overall qualification remains unqualified. |
| P0-04 | No-access-drift/no-lockout acceptance cases | [x] Selected method/publication/collection/HTTP guards and missing-proof contracts are recorded and covered by the Phase 0 suite; future migrated boundaries still need their exact runtime cases. |
| P0-05 | Active-scanner isolation strategy | [x] Section 15.1 selects inert V2 development; current active producer/receiver remain V1. No incompatible V2 producer or default-branch cutover is active. Conditional immutable selection is defined, not silently enabled. |
| P0-06 | Frozen top-level control IDs | [x] `tests/fixtures/v1-membership.json`, its canonical digest and unchanged 52-control full membership are guarded by executed tests. |
| P0-07 | Repeated-definition/deletion inventory | [x] Fresh source-owner/deletion-phase table is recorded in the plan's Phase 0 source inventory. No duplicate runtime owner was added or deleted during inventory. |
| P0-08 | Exact V1 exposure/full fixtures | [x] Full 52 controls and exposure 20 plus two not-applicable placeholders pass current assembler/parser characterization. |
| P0-09 | Existing-record/rollback storage decision | [x] No historical UI/archive and no destructive rewrite/deletion are settled; current V1 records/storage are unchanged. Rollback preparation is retained. New-format execution remains the separately identified Phase 1 gate. |
| P0-10 | Previous-image compatibility test definition | [x] The bounded five-step test contract is defined in the plan, including immutable identity, synthetic data, old-image list/latest/download behavior and recovery. V2 execution is not claimed. |
| P0-11 | Catalog/evidence registry contracts | [x] Plan Sections 5-6 define ownership, metadata, canonical digest and append-only releases. Implementation is Phase 1; fixtures are not misrepresented as a released catalog. |
| P0-12 | BuildIdentity/missing-proof contract and supported smoke | [x] Node/Meteor parity, pure identity cases, supported CI image smoke and actual staging2 source/image observations exist; missing proof is an explicit unqualified/error observation, not a new application denial. |
| P0-13 | Authorization union/table/catalog ownership | [x] Plan Sections 5 and 7 define the total outcome table and source-controlled intent versus protected values. Boolean-evaluator fixes belong to Phase 2. |
| P0-14 | Account/backup recovery foundation | [x] Accepted account/MFA readiness, 10,911-byte transfer/read-back, two-version AWS-only confirmation and separate staging2 credential-use acceptance are retained. Operational provider/private-key limitations are preserved, not declared passing. |
| P0-15 | Direct registration APIs and environment roots | [x] Fresh TypeScript syntax inventory and reviewed source-root/API table are recorded below the Phase 0 source-inventory heading in the plan. This is not a runtime completeness claim. |
| P0-16 | Pinned Node/shared JSON/TypeScript/Meteor proof | [x] Current Node Phase 0 suite passed 149 tests with seven platform skips; retained CI includes the Meteor server parity module, no test/hook failures and full compiler/image verification. |
| P0-17 | Installed production auditor fingerprint/recovery source | [x] The one approved read-only SSH check exited 0. Installed auditor SHA-256 `d6578ce200e70bba69b8c45cc8a451e666c0203776b23b045db820c9ebc4be3e` and both installed helper hashes match public Git source `ba6f3e0d40d4c460b57cd0fb324f95982b5a38d7`. Root ownership/modes and source-only recovery archives of this baseline and prior Git revision `c6d4ace61beac94c796c7cefec0085ba917cabfb` were verified; see the production evidence below. No protected configuration was read or copied. |
| P0-18 | Separate source/local/CI/staging/production evidence | [x] This worklist and the reconciled checklist link evidence with explicit limits. Source-only work, synthetic tests, live staging2 and unexecuted production work remain distinct. |
| P0-19 | Red reproducer/green-regression ownership for P0 defects | [x] Existing WITNESS cases execute the flawed behavior and name the opposite owning-phase assertion. Passing witnesses are not fixes. Current foundation suite has zero failures. |
| P0-20 | Repair failed optional metadata verification contract | [x] Bounded metadata-only settling and conservative uncertain-write compensation passed 32 optional-tool SDK tests on both Windows and Linux, optional-tool ESLint, full app lint and source-security checks. Existing capture inputs cover all changed source. This optional-only source repair required no Meteor run or image build; live writer qualification is not claimed. Failed run 42036927727 stays failed; no cloud replay occurred. |
| P0-21 | Final requirement-by-requirement completion audit | [x] All 19 original deliverables and the exit gate were reviewed against the plan, contracts, executed witnesses, current source inventory, retained CI/staging evidence and the approved production source observation. Every Phase 0 deliverable is evidenced; future-phase and operational qualification limits remain explicit. Publication is limited to the seven approved intentional files with `[skip ci]`. |

**Current local evidence:** `npm run security:test:phase0`, pinned Node 24.22.1:
156 total, 149 passed, zero failed, seven Windows platform skips. Hosted Linux
permission/process coverage remains separately recorded in the accepted CI lane.
This command did not invoke Meteor or contact a target. Eight conditional Meteor
invocations remain; none has been consumed by this completion work yet.

### Completion review evidence and remaining boundary

- Current full `npm run lint`: PASS, including server algorithm boundary,
  absence of test-driver manifest artifacts and 323 covered syntactic security
  surfaces. This count does not establish runtime registry completeness.
- Current `npm run security:test:source`: 80 total, 74 passed, zero failed,
  six Windows platform skips. Current foundation suite: 156 total, 149 passed,
  zero failed, seven platform skips. Accepted supported CI supplies the distinct
  Linux/Meteor evidence; a Windows skip is never counted as a pass.
- Optional recovery-tool ESLint and 32 SDK-fixture tests passed on Windows;
  all 32 passed on dedicated Ubuntu-MoFaCTS with Node 24.22.1. No new dependency,
  schema, protected binding, grant or runtime application path was introduced.
- The original eight false-green witness cases map to their opposite regression
  assertions and owning Phases 1-3 in contracts Section 5. Their passing witnesses
  establish defects, not repaired production authorization or report integrity.
- Phase 0's previous-image requirement is the bounded specification; actual V2
  storage/old-image execution remains a mandatory Phase 1 pre-cutover gate.
- No fresh Meteor run, Docker build/push/deployment or cloud mutation occurred.
  One explicitly approved read-only production metadata connection succeeded.
  Eight conditional Meteor slots remain. Typecheck is not required for these optional `.mjs`/documentation edits;
  no TypeScript source in this batch changed. Unrelated working changes remain.
- P0-17 is now evidenced by the single approved installed-host observation and
  exact matching/recovery of public Git blobs. This completes the Phase 0
  decisions/characterization gate. It does not prove a production rollback,
  current production auditor qualification or later redesign cutover.

### Installed production auditor and recoverable source (2026-11-05)

Phil explicitly approved one read-only metadata check and publication of this
seven-file batch. The operator SSH bindings were safely resolved from the
canonical production procedure without executing its deployment commands. The
single SSH command exited 0; only fixed public-source file paths were hashed and
statted. No script/audit/application request, secret configuration read, file
installation, service restart, privilege change or production mutation occurred.

| Installed public source | Observed SHA-256 | Observed owner/mode | Recoverable source |
| --- | --- | --- | --- |
| `/usr/local/sbin/mofacts-host-exposure-audit` | `d6578ce200e70bba69b8c45cc8a451e666c0203776b23b045db820c9ebc4be3e` | root:root 0755; 26,919 bytes | `ba6f3e0d40d4c460b57cd0fb324f95982b5a38d7` |
| `host-listener-policy.awk` under the installed libexec directory | `b16b905c6283af86272f1dae8ebcea76aba078366c11bce91233738a3a059a70` | root:root 0644; 2,201 bytes | same commit |
| `host-firewall-policy.awk` under the installed libexec directory | `3c58967a7c2bfc87ad880d471b26d2381b7f55172a34a3454cb4fc7bcfb08c74` | root:root 0644; 1,725 bytes | same commit |

All five traversed system/source directories are root:root 0755; no symlink was
accepted. Production has the older bundle: Apache/Sidecar/Mongo-role/read-concern
and receipt support files from the current staging2 bundle are absent. Their
absence is recorded, not remediated or represented as current-policy acceptance.
Any production auditor upgrade and its runtime qualification remain separate.

Source-only recovery archives were constructed from Git objects, not host files,
and every archived file was re-read and hash-verified. The installed pre-cutover
baseline archive has SHA-256
`584480a000345b80dab91036ac6578ae76203ee629a40540cfe464a72af86b18`.
A prior source revision, `c6d4ace61beac94c796c7cefec0085ba917cabfb`, is also
recoverable in Git and a verified archive, SHA-256
`445a4ebd2f50466dcc27a9e5d6da5ed64f7a839dc30d0078c0e4af959330c862`.
The prior revision's availability does not prove it was previously installed on
production or that rollback was executed. The installed baseline and prior
revision are both ancestors of the published source history. No `/etc/mofacts`
configuration is in either archive. Local nonsecret evidence is retained under
`MoFaCTS-Release-Evidence/phase0-completion-20261105` on the operator workstation;
public source remains recoverable from the named commits independently of it.

Phase 0 exit audit: the canonical qualification interface, proof carriage,
non-production target, compatibility/storage boundaries, active V1 isolation,
registration/metadata inventory and all eight defect witnesses/opposite owning
regressions are defined and testable. Current local checks have no failures;
retained supported CI and actual staging2 evidence remain separately identified.
There is no V2 cutover, new credential authority, completed operational restore,
production runtime-policy PASS or broad security-audit closure implied here.

## Reconciled Phase 0 checklist (2026-11-05)

The [active completion worklist](#phase-0-completion-worklist-active-2026-11-05)
is the current execution entry point. This reconciled evidence remains its
baseline; dated execution records below remain historical evidence.
Reconciled at source `56d3c699`, using retained staging2 artifacts and recorded
CI/Security/protected-run results. This review changes no runtime, deployment,
permissions or acceptance result.

### Completed evidence - preserve and reuse

| Item | Accepted evidence and its boundary |
| --- | --- |
| V1 characterization and selected compatibility guards | Frozen 52-control membership, defect WITNESS tests and selected authorization/HTTP guards run in supported CI. Shared TypeScript/JSON and Meteor parity tests are covered there. Characterization does not fix the P0 defects or establish the future runtime registry. |
| Protected source, canonical Compose and image comparison | Source `60dfd6f0` passed [CI 42048015246](https://github.com/memphis-iis/MoFaCTS/actions/runs/42048015246) and [Security 42048015262](https://github.com/memphis-iis/MoFaCTS/actions/runs/42048015262), including source protection, source-bound tests, image comparison, ABI/topology/startup and cleanup. CI's image is distinct from the deployed staging2 image. |
| Staging2 release evidence joining | Retained `release-joined-candidate.json` for `65875553` records matching built/published/running config identity and successful build/smoke/push/deploy/verify outcomes. Overall qualification remains `unqualified`; acquisition and joining are not unimplemented tasks. |
| Protected receipt and release-metadata history | Staging2's authoritative record/history was published and read back; the root-owned receipt was installed and restricted-reader access/receipt matching accepted. See [release-record ownership](../deploy/security-audit/release-records.md). This does not claim production command-sheet installation. |
| Staging2 browser/security and restricted access | The `65875553` browser/upload/voice/theme/learner checks passed. [Access run 41845349663](https://github.com/memphis-iis/MoFaCTS/actions/runs/41845349663) passed nine host controls, receipt matching, restricted SSH and 44 negative TCP probes. The workflow/checker and repository import closure are unchanged since that run. Reuse acceptance for that exact candidate/configuration; repeat only affected or unresolved checks. |
| AWS readiness, transfer and two-version storage recovery | Independent account/MFA readiness was accepted; the complete 10,911-byte transfer/read-back and [fresh confirmation 42052500882](https://github.com/memphis-iis/MoFaCTS/actions/runs/42052500882) passed. Both immutable versions/final labels were checked and temporary access retired. Storage recovery does not establish provider authentication or an accepted operational rollback configuration. |
| Application rollback preparation | Previous staging2 image `a3155584`, matching environment/settings/Compose configuration and an application-only rollback command were retained before deploying `65875553`. Preparation is complete; execution against future-format reports is not established by it. |

The passing staging2 access test and AWS storage restore are separate accepted
results. They are not a combined restore using production credentials on staging2.
The extra staging2 AWS-backup proposal was withdrawn: no second secret, new
schema/profile, spending or repeat access test is required merely to preserve
this evidence. Any later recovery test must name its consumer and missing
property before proposing new infrastructure.

### Unverified results and future-phase gates

- **Previous-image safety with new-format reports:** no execution evidence was
  found. Current storage is V1; V2 is planned for Phase 1. The
  [bounded test specification](security-audit-durable-redesign-plan.md#previous-image-storage-qualification-contract)
  is Phase 0 planning; execute it against a real candidate before Phase 1 cutover.
  A missing future-format run does not invalidate the current V1 application or
  require repeating completed staging2 acceptance.
- **Operational credential/rollback acceptance:** the AWS document remains the
  recorded `github-current-unqualified` starting configuration. Actual recovered
  production-provider authentication, rollback between different configurations
  and real report-private-key custody/decryption are unverified. Keep these
  limits explicit; do not infer missing keys, rotate credentials or expand
  access to obtain PASS. Staging2 restricted-access acceptance is already done.
- **Failed optional mutation verifier:** **42036927727 remains FAILED**. Later
  state observations/read-only success do not repair its immediate metadata
  visibility handling. The source repair and 32-test Windows/Linux verification
  are now recorded under P0-20; future live writer qualification remains separate.
  No writer retry is pending or authorized, and successful mutations need no replay.
- **Exit review and later implementation:** map each Phase 0 exit clause to its
  source/test/evidence owner and name only specific missing contracts/observations.
  Selected guards do not prove every invocation, middleware/provider or final
  composition case. Cover affected paths in their owning phase: catalog/report
  integrity, exact authorization and runtime registry belong to Phases 1, 2 and 3.
  WITNESS passes prove defects, not fixes. Production integration/qualification
  is outside the completed staging2 evidence and needs its own execution scope.

Immediate continuation after the Phase 0 completion record: begin the planned
Phase 1 catalog/V2 report-integrity implementation when requested. Keep the
previous-image execution gate before cutover. Do not reopen settled choices or
repeat accepted backup/access checks because an older paragraph says "pending."
Phase 0 completion does not authorize an incompatible scanner cutover.

**Execution allowance:** the primary fresh Meteor invocation and conditional
slots 1-2 of 10 passed; **eight remain**. This reconciliation consumes none.
Protected recovery invocation allowances are spent; no automatic retry or new
protected execution is authorized. Preserve unrelated working changes.

## Read-only two-version confirmation passed; temporary access retired (2026-11-05)

The single approved confirmation,
[42052500882](https://github.com/memphis-iis/MoFaCTS/actions/runs/42052500882),
passed on activation `ab92fdcd88f006b109892ac3f7f1af1bc7a57d83`, using verified
reader `60dfd6f0`. CI 42048015246 and Security 42048015262 passed for that reader,
including conditional Meteor slot **2/10 passed; eight slots remain**. The
confirmation's fresh runner also passed pre-credential installation, optional
dependency audit, all 29 optional-tool tests and explicit tool lint.

The environment was main-only with zero saved secrets/variables. The runner
recovered **both exact existing immutable versions from AWS**, each a complete
10,911-byte canonical V1 document with nine secret bindings and one public
variable. Original provenance, inventory and byte counts matched the trusted
transfer receipt; every byte matched between versions. Both complete metadata
inventories before and after agreed on exactly those two versions, original
`AWSCURRENT` plus `MOFACTS_RECOVERY_BASELINE`, candidate only `AWSPREVIOUS`.
The read-only capability and exact-secret IAM grant allow no version or label
mutation. No GitHub deployment binding, Desktop credential file or provider/
application target supplied recovered data. No version or label changed.

The bounded success receipt retains the whole-document digest only as
RSA-OAEP-SHA256 ciphertext under the recovered report public key. No plaintext
bundle/digest, individual-key fingerprint or secret artifact was emitted; the
run has zero artifacts. The public green run-summary screenshot and bounded
receipts are retained privately. Actual report-private-key custody/decryption
and provider/application credential validity were not tested.

Cleanup passed: removed the only data policy, read back denied same-provider
trust, simulated eight actions denied, deleted the role and verified absence.
Simulation is not an actual issued-session replay. Both other temporary recovery
roles remain absent; the shared OIDC provider and secret configuration are
preserved. The active workflow was disabled, the empty environment ID checked
and deleted, original environments preserved, the owned three policy files and
directory removed with absence checked, and CloudShell exited. Original GitHub
secret/variable names and modification timestamps are unchanged. The activation
workflow is removed from source in this cleanup; result/documentation publication
uses `[skip ci]` without another Meteor invocation. Unrelated working edits remain
preserved. No staging2, original staging or production deployment occurred.

Failed mutation run **42036927727 stays FAILED**; its immediate final-observation
problem is not reclassified or claimed repaired. Its successful byte reads and
three successful stage events, later independent final-state inventories, and
this fresh read-only success establish the recorded storage-retention/recovery
evidence chain. The mutation tooling remains unqualified for reuse until its
metadata-visibility contract is repaired and separately verified. Current
storage proof does not make this unqualified starting configuration an accepted
operational rollback. **Phase 0 remains open:** operational/staging2 recovery,
accepted rollback qualification, report-private-key custody and the controlling
plan's other exit gates remain separate. Use staging2's own synthetic credentials
for any later operational rehearsal; do not load this production-audit bundle
there. No additional protected execution is authorized by this result.

## Retention attempt stopped at final observation; stored state reconciled (2026-11-05)

Implementation `a983d97e` passed CI 42034704576 / Security 42034704430,
including conditional Meteor **1/10 used/passed; nine remain**. The single
protected retention run [42036927727](https://github.com/memphis-iis/MoFaCTS/actions/runs/42036927727)
on activation `60dd1e5837f0f0697021c8c664299e7787e4f74b` **FAILED** its final
metadata observation (`recovery-retention-reconciliation-required`). Do not
promote it to PASS or treat the failed receipt's unverified restoration flags
as a later observation of AWS state. No second protected run was dispatched.

The pre-credential install/audit/23 tool tests/lint passed. The protected result
verified both explicit versions against the original complete canonical V1
payload (10,911 bytes) and compared every byte while the candidate was current.
Its encrypted whole-document digest receipt is retained privately; no plaintext
bundle, digest, individual-key fingerprint, secret file or artifact was retained.
Artifact count was zero. No provider/application target was contacted.

Independent approved-operator DescribeSecret plus complete ListSecretVersionIds
observations subsequently agreed: exactly two known versions, original
`AWSCURRENT` plus `MOFACTS_RECOVERY_BASELINE`, candidate only `AWSPREVIOUS`, no
candidate marker or pagination. The original pin and current are restored; no
operator repair write was required. A refreshed AWS Versions page also showed
this exact final state. Bounded CloudTrail metadata showed all three expected
label updates succeeded (13:35:06Z current forward/back; 13:35:07Z marker removal),
without API errors. The exact mismatching immediate metadata response was not
retained, so the precise response inconsistency remains unproven. The verifier
assumed immediate cross-endpoint visibility; delayed visibility is consistent
with AWS's [documented eventual consistency](https://docs.aws.amazon.com/secretsmanager/latest/userguide/troubleshoot.html).
This is an inference, not a captured-response diagnosis.

Temporary access is retired: removed policy, verified denied trust, simulated
eight actions denied, deleted role and verified absence. Actual issued-session
replay was not tested. Shared OIDC provider, secret configuration and original
GitHub credential metadata are unchanged. The workflow is disabled remotely;
the empty environment was ID-checked, deleted and original environments verified.
Only the owned three policy files/directory were removed and absence verified;
CloudShell exited. Cleanup required two operator-script corrections: AWS rejected
the wildcard trust-denial form (unchanged trust verified before using the same
federated provider), then a missing resume variable was corrected before remaining
simulation/deletion. Both corrections restricted/removed access; no data write
or protected-run retry occurred.

Phil explicitly accepted publication of this cleanup and honest failure record,
and approved one read-only confirmation of the two existing versions. The
failed protected run stays failed; this acceptance does not qualify the writer. The existing one-version bootstrap/cold reader remains
strict and must refuse this two-version store. Do not rerun the writer or ignore
the retained candidate. Recommend a separately approved **read-only confirmation
of the two already existing versions**, not another candidate or label change;
see the [concrete next scope](../deploy/security-audit/recovery-transfer/restore-rehearsal-review.md#next-decision-read-only-confirmation-of-existing-versions).
Storage acceptance, operational credential validity, staging2 recovery and full
Phase 0 closure remain distinct. No deployment occurred; unrelated working
changes are preserved.

## Isolated read-only cold restore verified and retired (2026-11-05)

The single approved cold read, [run 42030958930](https://github.com/memphis-iis/MoFaCTS/actions/runs/42030958930),
passed on activation `6075b745c55b79276c9c6b224da14d4c86fd2932`, using reader
`2f054211` and its matching successful CI `42028678398` / Security `42028678501`.
The pre-binding tool install/audit/16 tests/lint passed on the fresh hosted runner.
The temporary environment contained zero saved secrets/variables and allowed
only main. No audit/Tailscale deployment binding, Desktop credential file or
provider/application target was a reader input.

The runner obtained its own short-lived OIDC session and recovered the exact
immutable baseline from AWS: **10,911 UTF-8 bytes, 9 secret bindings and 1 public
variable**, with recorded source commit/run/attempt, original labels and complete
canonical V1 validation. Before/after complete version inventories and metadata
checks passed. It produced a bounded unqualified-cold-read result and an
RSA-OAEP-SHA256 ciphertext of the whole-document digest under the recovered report
public key. No plaintext bundle, hash, individual-key fingerprint, secret file or
artifact was emitted/retained. The encrypted receipt is retained privately; actual
report-private-key decryption/custody was not tested. Synthetic decryption passed.

Removed the only reader policy, read back denied trust, simulated all seven
read/write actions denied, deleted the role and verified absence. Simulation is
not an actual replay of an issued session. AWS still lists the same sole original
version with AWSCURRENT and MOFACTS_RECOVERY_BASELINE, and the shared provider is
unchanged. Disabled/removed the active workflow. After checking its ID and zero
secret/variable counts, deleted the owned temporary GitHub environment and
verified only the original environments remain. Removed three owned metadata-only
policy files and ended CloudShell. Source deployment-binding names/update times
still match the frozen pre-transfer inventory; no source credential was changed.

Private cold-read, CI/source/image, encrypted-receipt and cleanup records plus a
non-secret successful-run screenshot live under the existing cold-restore-1
release-evidence directory. The verified CI source digest is
99ed01a543d12697ca83726d3ab35a14d29da8402e1ab833ff3f299293284df7, with CI image
config digest sha256:0239296f32baa589f57e7cd330b1fbfd37a9faebf5f0cc06e713f9fa8073fe43
(linux/amd64). These are CI observations, not an application release/deployment.

**New allowance balance:** primary Meteor 1/1 invoked and passed; conditional
additional Meteor 0/10 invoked, all ten still available if necessary for this
project. Protected cold read 1/1 used and passed; no automatic cold-read retry.
Outcome/documentation publication uses [skip ci] and consumes no extra invocation.
Unrelated working changes remain preserved.

The next real decision is the [storage-only retained-version rehearsal](../deploy/security-audit/recovery-transfer/restore-rehearsal-review.md#next-decision-after-the-approved-cold-read-retained-version-rehearsal):
use the existing baseline pin, create one byte-identical candidate, exercise
current-pointer movement and recovery of both explicit versions, restore original
current, and retire test-owned labels/access. This requires new explicit approval
for writes/label changes and a reviewed bounded two-version contract. It has not
been implemented or executed. No redundant baseline label, forged provenance,
accepted operational rollback label or production/provider login was introduced.
Provider credential validity, report-key custody, changed-configuration rollback,
staging2 consumer recovery and the remaining Phase 0 gates are still separate.

## Cold-reader preflight and single-run activation (2026-11-05)

Reader commit 2f054211 passed complete CI 42028678398 and Security 42028678501.
The primary new Meteor invocation passed; all ten conditional additional slots
remain unused. Source/capture/ABI/topology/startup/cleanup and retained-source
checks passed. The helper/policies/reviewed YAML are unchanged from that commit.

AWS metadata preflight verified the same account/store, sole exact baseline and
both original labels, managed encryption, no resource policy/rotation/replicas,
absent old transfer/restore roles and preserved shared provider. Created the
approved temporary GitHub environment with main-only branch policy and zero
secrets/variables. The repository OIDC subject remains unchanged. Created the
read-only role with fixed trust/data expiry 2026-11-05T13:34:58Z; read-back matches
the exact reviewed policies with no other permissions. IAM simulation allowed
all three reads and denied put/version-label update/deletion/rotation. These
are permission-model observations, not a replay with issued session credentials.

Prepared the active workflow from the verified inert review; parsed YAML is
identical. Activation and these records use [skip ci]; no second Meteor run.
The single protected cold read is reserved for this activation; no result yet.
The complete document digest will be retained encrypted under the existing
report public key, with no plaintext bundle/hash, deployment bindings, provider
login, candidate write or label change. Always retire permissions/trust/role,
workflow, empty environment and owned metadata-only policy files after outcome.
The next retention proposal remains unapproved; unrelated edits are preserved.

## Cold-restore execution and new integration allowance (2026-11-05)

Phil approved the isolated read-only cold restore, one fresh Meteor integration
invocation and, if needed for this security project, **up to ten more**. This
creates one primary slot plus ten conditional slots (11 maximum), separate from
all exhausted earlier allowances. This explicit bounded authorization supersedes
the usual fresh-per-invocation rule only within that cap/project. Reserve before
publication/dispatch, count failed invocations too, and never silently renew it.
It does not authorize production/provider logins, candidate writes, label changes,
new dependencies/spending or an automatic second protected cold-read attempt.

| Allowance | Reserved / used and evidence |
| --- | --- |
| Primary fresh Meteor invocation | 1 invoked on 2f05421196c2803e41363caf967637bf520c5a2a, CI 42028678398 / attempt 1. Test passed at 2026-11-05T12:42:45Z (975 server/1,237 client passes, zero failures/hooks, 22 pending). Complete CI, including canonical image identity/ABI/topology/startup/cleanup and retained-source protection, passed. |
| Up to 10 additional project invocations, only if needed | 0 reserved, 0 invoked of 10. Do not use merely to repeat passing checks. |
| Isolated protected cold restore | 1/1 used and passed: 42030958930, activation 6075b745. Exact version/canonical data recovered, encrypted digest retained, original state preserved and access/workflow/environment cleanup verified. No retry authorized. |

Implemented the reader and kept it outside application dependencies/build context.
Shared store checks and hosted-runner/OIDC exchange are reused by transfer and
restore. The new SDK capability rejects writes before sending; the reviewed IAM
policy independently grants only describe/list/get on one exact secret. The
reader rejects audit/Tailscale deployment bindings and ambient credential inputs,
checks the recorded immutable version/source/byte count, validates canonical V1
serialization and original strings, and emits only an encrypted whole-document digest plus
bounded counts/version/result. The digest is RSA-OAEP-SHA256 ciphertext under
the recovered report public key; neither plaintext hash nor bundle is logged.
Synthetic receipt decryption passed. Real report-private-key custody is separate. The fresh run has no production/provider/staging2
login behavior. The digest is first observed from the immutable stored version;
it is not a separately recorded original-source digest or a provider-authentication
check. The initial transfer already established exact source/write/read-back.

The inactive workflow/policies and new reader/shared helpers/tests are explicit
supplemental capture inputs. Normal application CI still installs no AWS tool.
Local optional-tool tests passed all 16 cases and dependency audit reports zero
vulnerabilities. Full lint passed. The first source-suite run failed in an existing
WSL Apache-hostname subprocess assertion; targeted rerun passed without code/test
changes. Full source re-run passed (72 passed/6 Windows skips); capture passed (92 passed/6 Windows skips). No source or test change was needed to resolve the transient WSL invocation failure.
Security 42028678501 passed all four jobs; complete CI 42028678398 passed on
2f054211. Its separate source/image observations bind the clean reader commit.
The CI image config digest is sha256:0239296f32baa589f57e7cd330b1fbfd37a9faebf5f0cc06e713f9fa8073fe43
(linux/amd64). This remains a CI observation, not a published/deployed release. Unrelated changes are preserved.

## SDK baseline transfer verified and access retired (2026-11-05)

The single authorized SDK attempt, [run 42024117227](https://github.com/memphis-iis/MoFaCTS/actions/runs/42024117227)
on activation `7c0e126b34d8fc4753767f3d8a3b0b9e9efd3621`, completed successfully.
The helper, policies and reviewed YAML are unchanged from the fully verified
`62ae8fe3` implementation. Its pre-binding install/audit/tests/lint passed, then
OIDC/session identity, destination configuration, complete input validation,
write and exact read-back passed. The serialized document contains **10,911 UTF-8
bytes**, **9 secret bindings** and **1 public variable**. It remains a new
`github-current-unqualified` baseline with no historical rollback available.
GitHub masked the JSON braces in its result log; retained only the complete
bounded result fields and cross-checked the deterministic version against AWS
metadata. No raw log or credential value was retained.

Cleanup removed the only inline data policy, read back denied trust, simulated
all four data operations as denied, deleted the role and verified `NoSuchEntity`.
This is not an actual replay of an issued session. Complete AWS version listing
including deprecated versions showed exactly one version with the exact expected
ID and `AWSCURRENT` plus `MOFACTS_RECOVERY_BASELINE`. The shared provider remains
unchanged. Disabled the workflow and removed its active source file; removed the
three owned metadata-only policy files and ended CloudShell. No AWS resource
other than the already approved recovery secret is left by this attempt.

Before/after GitHub secret/public-variable names and update timestamps match the
frozen source inventory. Credentials and the stored SSH key were not changed,
normalized, displayed or written to a plaintext file/artifact. Retained version,
byte/count, run, source, cleanup and non-secret version-table screenshot evidence
privately under the existing `sdk-1` release-evidence directory. The browser's
version table also shows the sole baseline version and both labels.

Both single-use SDK execution allowances are now spent; no automatic transfer
or Meteor retry is authorized. The next real decision is the
[isolated cold-restore scope](../deploy/security-audit/recovery-transfer/restore-rehearsal-review.md#approved-one-isolated-read-only-cold-restore):
recover this exact version on a fresh runner with no GitHub deployment-secret
bindings, in-memory validation only, narrowly scoped temporary AWS read access,
then cleanup. That proposal has not been implemented or executed. Candidate
writes, accepted-rollback labels, production/provider logins and staging2
operational rehearsal remain separate. Phase 0 remains open.

This result/cleanup publication uses `[skip ci]`; the implementation retains the
passing CI `41962552310` and Security `41962552268`. No extra Meteor invocation,
application image publication or production/original-staging/staging2 deployment
was performed. Unrelated working edits remain untouched.

## SDK transfer preflight and activation (2026-11-05)

Phil reported AWS ready and asked to continue the authorized transfer. Chrome
reconnected to the expected account; CloudShell read-only preflight verified
account identity, zero versions including deprecated versions, managed encryption,
no resource policy/rotation/replicas, absent old role and preserved shared OIDC
provider. GitHub source names/update timestamps still match the frozen inventory;
main-only environment access and the default OIDC subject are unchanged. CI
41962552310 and Security 41962552268 remain successful on 62ae8fe3; the reviewed
transfer source/policies/workflow draft are byte-unchanged from that commit.

Enabled the same one-secret temporary role with fixed trust/data deadline
`2026-11-05T13:01:19Z`. The setup response parser stopped after successfully
attaching the policy because that AWS CLI mutation has an empty success response.
Did not repeat setup, extend access or dispatch a transfer blindly. Read-only
reconciliation verified exact trust and inline policy, no other policies, and
zero destination versions. The owned metadata-only policy directory is retained
privately for cleanup. No secret values or AWS session credentials were read.

Prepared the active workflow from the tested inactive review; parsed YAML is
identical. This activation and record use `[skip ci]` and consume no additional
Meteor invocation. The one SDK transfer is reserved for this activation; no
transfer result is claimed yet. Always reconcile outcome and retire data access,
trust, role and workflow after the single attempt. Unrelated edits stay outside
this batch.

## Optional AWS SDK execution authorization (2026-11-05 UTC)

Phil approved the two SDK clients **only in the optional operator tool**, one
fresh Meteor integration invocation and one protected transfer after verification
passes. This is a new single-use allowance, separate from the exhausted five-run
ledger below. Reserve the integration before publication. Do not retry either
execution automatically. Normal application setup/CI must not install the tool.

| Execution | Reservation and outcome |
| --- | --- |
| Meteor integration, one invocation | Used on 62ae8fe3226314f55f02a0da4d349228f1d1bbc2, CI 41962552310 / attempt 1. Complete CI passed, including Test at 2026-11-05T03:39:29Z and canonical image identity/ABI/topology/startup/cleanup. Recorded Meteor run exitStatus is 0. No second invocation authorized. |
| Protected transfer, one attempt | Used once: 42024117227 on activation 7c0e126b; successful exact transfer/read-back, one expected version/labels, and complete access/workflow cleanup verified. No retry authorized. |

Implemented the shared portable bundle/AWS operations split. The optional private
package pins STS and Secrets Manager clients to 3.1162.0, with its own lockfile;
the application manifest and lockfile are unchanged. Removed the old CLI entry
point. AWS requests use fixed regional HTTPS endpoints, explicit sessions,
one SDK attempt and bounded timeouts. The shared validator can validate a
recovered V1 document without AWS operations, preserving every credential string.

Local checks: full lint passed; source suite 71 passed/6 Windows skips; capture
suite 92 passed/6 Windows skips; optional tool 10 tests passed, including actual
SDK serialization/signing against synthetic HTTP responses, OIDC exchange,
environment poisoning, exact round-trip, fail-before-network and sanitized errors.
Tool dependency audit reports zero vulnerabilities. No real credentials used in
these tests. Security 41962552268 passed all four jobs; CI 41962552310 passed both
typechecks, source/capture/protection contracts and Meteor. Its source observation
binds the clean SDK commit. Canonical Compose image identity/ABI/topology/
startup/cleanup and retained-source protection passed. Docker capture used the committed ignore
rule excluding the optional tool, while supplemental capture retained its exact
reviewed source without installed dependencies. Neither new client is in the
application lockfile. Cloud transfer acceptance remains pending. The inactive
workflow now explicitly installs/tests/audits/lints the tool before any protected
binding step. Source/capture ownership includes its
exact source/manifests/lockfile/tests as supplemental inputs. This does not add
AWS installation to normal application CI. Unrelated working edits are preserved.

The AWS preflight is waiting for the approved Chrome/CloudShell connection.
Browser inventory currently exposes only IAB and MCP Apps, with no Chrome
connection (rechecked after CI started). Phil was asked to reconnect; no alternate
profile or authentication source was substituted and the protected transfer remains unused.

CI source observation and separate image observation both bind the clean SDK
commit and source digest `a92a4df72db514a6a283001efa1f6a1a9eb6b47a8c42f7533a7174a943b1c106`.
The CI image config digest is
`sha256:35856311e95818520691e961f36101ade49860b71d182540c2e0b09619a8234c`
(`linux/amd64`). This is a CI image observation, not a published or deployed
release qualification. Meteor recorded server 975 passed/0 failed/15 pending and
client 1,237 passed/0 failed/7 pending, with zero hook failures on both sides.
Bounded evidence is retained privately under the existing release-evidence root.

The source implementation is committed/pushed as `62ae8fe3`. This follow-up
records outcomes with `[skip ci]`: no second Meteor invocation, active transfer
workflow, AWS role, cloud mutation, credential copy or application deployment.
The single protected transfer remains available under Phil's approval, subject
to fresh AWS/source preflight once the approved Chrome/CloudShell connection is
restored. Current credentials and the stored SSH key remain unchanged. The last
verified AWS destination was empty; no current usable backup or accepted rollback
copy is claimed. The later restore-rehearsal decision has not been reached.

## Integration authorization ledger and resumed execution (2026-11-04)

Phil explicitly authorized **up to five Meteor integration invocations** and asked
for a written record and continued work until a real decision point. This bounded
instruction supersedes the usual per-invocation approval rule for these five
invocations only. Earlier runs, including `41768076041`, are outside this new
allowance. Each actual invocation, including a failed invocation or retry, counts;
reserve a slot before publishing/dispatching a run and avoid duplicate dispatches.

Current allowance: **5 invoked of 5; no slots remain**. Correction CI
`41928890309` passed all Meteor/image checks; do not retry or dispatch
another integration without new permission. CI `41877424659`
completed successfully on the protected-transfer draft. Count each allocated
run conservatively against the cap until its actual invocation outcome is recorded.

| Slot | Commit | CI run / attempt | Meteor invocation and outcome |
| --- | --- | --- | --- |
| 1 | `65875553c4f0fd37adfc407774bd4e7ff998ccfc` | `41824718448` / 1 | Meteor integration and complete CI image/ABI/topology/startup/cleanup checks passed. Matching Security run `41824718440` passed all four jobs. |
| 2 | `c7444b4ec6c33feed1156f8eafb95a21320170da` | `41828857886` / 1 | Complete CI including Meteor/image checks passed. Matching Security run `41828857969` passed all four jobs. |
| 3 | `c4276fafeb3ac1ffad3003f9d57f63b2ba6237ef` | `41844153544` / 1 | Meteor integration and complete canonical image/ABI/topology/startup/cleanup checks passed. Security `41844153368` passed all four jobs. No Meteor retry. |
| 4 | `d5e8f70524854cb20e9586d2816de3832847cd79` | `41877424659` / 1 | Complete CI passed, including Meteor, both typechecks, capture/protection, canonical Compose image identity/ABI/topology/startup/cleanup. Security `41877424480` passed all four jobs. No retry. |
| 5 | `3d1008b0a7081768ceda5119be311a16bfa1ca03` | `41928890309` / 1 | Complete CI passed: Meteor, both typechecks, capture/protection and canonical Compose image identity/ABI/topology/startup/cleanup. Security `41928890286` passed all four jobs. No retry. |

Update this ledger with actual invocation start/completion and outcome as execution proceeds.
The continuation approves publication of the locally verified follow-up to the
reported image-collector failure. It does not waive failed acceptance checks,
authorize production/original-staging operations, new dependencies/spending or
unrelated changes. Staging2 deployment remains gated on passing required checks.

### AWS optionality accepted; separation plan revised (2026-11-05 UTC)

Phil approved revising the plan so AWS remains optional and separate from the
application. The [revised transport plan](../deploy/security-audit/recovery-transfer/transport-decision.md)
now assigns AWS-only code and the two proposed SDK clients to a separately
installed private operator-tool package under
`deploy/security-audit/recovery-transfer/aws/`. The prior proposal to add the
clients to `mofacts/package.json` is superseded. Normal application dependency
installation, testing, builds and runtime must not install or require this tool.
The existing optional S3 asset-storage feature is unchanged by this plan.

Inspection confirmed `MoFactsRecoveryBundleV1` has no AWS location/version fields,
but `recovery-transfer.mjs` mixes its validation with AWS storage logic. Validation
also imports the existing CI JSON parser, whose import closure includes `acorn`
and repository modules. The plan preserves shared validation and its existing
dependencies rather than claiming a dependency-free core or copying a parser.
AWS-only tests/installation will be explicit; shared bundle tests must run with
the tool absent. Build-context exclusion and supplemental capture/test closure
are acceptance checks, not properties inferred from the proposed folder layout.

Only planning documents changed in this continuation. No new package, SDK
dependency, workflow, credential access, CI invocation, AWS mutation or deployment
was created. The last observed destination state remains empty; it was not
re-queried during this documentation task. The next real decision is permission
to add the two SDK clients solely to the optional tool and implement the revised
split, together with fresh integration/transfer authorization before execution.
The spent five-run allowance and single retry are not renewed by plan approval.

### Authorized retry stopped; transport decision required (2026-11-05 UTC)

The single authorized corrected retry, [run 41941983320](https://github.com/memphis-iis/MoFaCTS/actions/runs/41941983320),
on `da8bdb957cd0669b29dd113be75aae2ce1bcb707`, passed source validation and
stopped at `aws-call`. No version was written. The corrected SSH validator and
unchanged stored key are separate from this transport failure. Complete CI and
Security on `3d1008b0` passed; all five Meteor invocations are spent.

Synthetic-only reproduction under pinned Node 24.22.1 in Ubuntu-MoFaCTS showed
that Node child stdin is a Unix socket and reopening `/dev/stdin` fails with
ENXIO. A Bash anonymous-pipe prototype passed a substitute reader but failed the
actual AWS CLI's offline skeleton validation in CloudShell (Node 20.20.2). AWS's
CLI source has two input-file loading paths; a one-shot stream cannot satisfy
both. The prototype and its tests were discarded. No credential files or raw
upstream errors were retained. This diagnosis is not a successful AWS transfer.

Removed the temporary data policy, read back denied trust, simulated denial for
all four data operations, and deleted the role. `GetRole` confirmed absence;
complete version listing including deprecated versions returned zero. Simulation
is not a replay of an issued session. The shared provider is preserved. Disabled
the workflow and removed its active file; removed the owned temporary policy
files and ended CloudShell. The existing empty paid destination is preserved,
but is **not a usable backup**. GitHub source metadata remains unchanged.

The [transport review](../deploy/security-audit/recovery-transfer/transport-decision.md)
recommends official STS and Secrets Manager JavaScript clients. Their two new
development dependencies require approval before implementation; one fresh
Meteor invocation and one further protected transfer also need authorization.
No SDK dependency, third transfer or restore rehearsal was executed. Phase 0
remains open. Cleanup/review publication uses `[skip ci]` and does not assert
release qualification for a working transfer transport. Unrelated working edits
remain outside this batch.

### CloudShell recovered; exact retry setup verified (2026-11-04)

AWS's documented CloudShell restart restored its container-delivered credentials;
STS again confirmed the expected account. A fresh CLI preflight proved the role
absent and destination still empty before enabling any new access. The expired
preparation had never created a role, so no existing grant was extended. Created
the authorized retry role with a new fixed trust/data-access deadline
`2026-11-05T01:23:58Z`. Read-back verified exact reviewed trust/permissions,
no other policies, the exact managed-encryption empty destination and absence of
resource policy, rotation and replicas. Source secret/public-variable names and
update timestamps still match the frozen inventory. The shared provider is
unchanged. Private retry setup receipts contain only these bounded facts.

Prepared the same reviewed transfer workflow for the one authorized corrected
retry; parsed YAML is semantically identical. Only its activation comment and
operator records change on publication, so this activation uses `[skip ci]` and
does not consume another Meteor invocation. Helper/policy code remains the fully
verified `3d1008b0` implementation. No retry dispatch/result is claimed yet.

### Correction fully verified; retry setup reconciliation (2026-11-04)

Correction CI `41928890309` completed successfully, including all image,
topology, startup and cleanup steps. Matching Security `41928890286` passed all
four jobs. No further Meteor allowance remains. The stored GitHub key is
unchanged; the corrected implementation has not yet used the single approved
transfer retry.

Prepared fresh temporary-policy metadata after CI passed, with a fixed expiry
`2026-11-05T00:00:10Z`. Browser control interrupted the subsequent create/attach
command, so it was not repeated blindly. A fresh console tab in the same account
showed the complete eight-role inventory and an exact-name search returned
**0 matches / No matches** for `mofacts-recovery-transfer`; the role was not
created. The prepared expiry elapsed without an enabled grant. Do not renew an
existing grant or infer that a transfer occurred. No active transfer workflow or
AWS credential transfer has been dispatched for this retry.

CloudShell's metadata commands then failed to obtain container-delivered
credentials. Retained only fixed error-class flags (container-credential and
metadata retrieval, without a key/token/error body); no profile, certificate or
network error was indicated. AWS's signed-in IAM console still worked in the
expected account. The documented CloudShell restart was initiated for the
temporary Ohio environment after verifying that no role had been created.
Recheck the resulting session/account and destination before any mutation;
do not substitute the workstation's unverified CLI profile, create static
credentials or repeat the data-transfer attempt while setup is unresolved.

### Correction published; fifth Meteor passed, image checks pending (2026-11-04)

Published the narrow validator correction as
`3d1008b0a7081768ceda5119be311a16bfa1ca03`. Normal CI `41928890309` passed lint,
both full typechecks, source/capture contracts and Meteor integration; its
canonical Compose image build/checks remain in progress at this checkpoint.
Security `41928890286` passed all four jobs. All five authorized Meteor
invocations are now used; no duplicate or retry is permitted under that budget.

Read-only retry preflight passed in the expected AWS account through the
approved CloudShell session: existing destination still empty, managed
encryption/no resource policy/rotation/replicas, temporary role absent, and shared
provider preserved. Chrome's old connection was replaced by a freshly discovered
connection to the same existing AWS tab/account. Its embedded CloudShell widget
failed to load after reconnection; the service's full CloudShell page works and
its actual STS account was verified. No credential source was substituted and no
new temporary AWS access is enabled while image checks are pending. Refreshed
GitHub subject and main-only environment rule are unchanged. Independently
validated the existing public report key as RSA of at least 3072 bits, without
logging its PEM or reading a private key.

### Format-only diagnosis confirmed terminal-LF mismatch; correction in verification (2026-11-04)

Published diagnostic activation `1fb354a154496e05123eb64d8856ed3669b0ba19` and
ran exactly one format-only workflow:
[`41928332920`](https://github.com/memphis-iis/MoFaCTS/actions/runs/41928332920),
completed successfully. Its fixed flags report OpenSSH header/footer present,
RSA-PEM/PKCS8 boundaries absent, terminal LF absent, and CR/escaped LF absent.
Only those ten booleans were retained privately; no value, substring, length,
fingerprint or key file was emitted. Disabled the diagnostic and removed its
active workflow source; no AWS/OIDC access was granted to it.

This confirms the stored GitHub binding lacks terminal LF, while the existing
production consumer adds LF with `printf '%s\n'`. Corrected only the backup
validator's stored-string boundary contract: accept the same LF-only OpenSSH
binding with or without one terminal LF and preserve its exact original bytes.
Missing/corrupt boundaries, CRLF, escaped newlines and trailing other bytes still
fail. Added regression coverage for exact write/read-back preservation of both
representations and negative malformed cases. No GitHub credential was edited,
rotated, normalized or republished. No deployment/SSH materialization changed.
Reserve the fifth authorized Meteor invocation for normal push CI on this
locally verified correction; do not create AWS access or use the single approved
transfer retry until its required checks pass.

Local full lint passed, retaining **323 surfaces**. Full source-security suite
passed **77/83 with six documented Windows-only platform skips**, including
write/read-back preservation with and without final LF and malformed-input
denials. No TypeScript-bearing app change was made; normal CI will run both
ordinary full typechecks and the reserved Meteor/image checks. Public recovery
guidance now names the GitHub binding's optional terminal LF and assigns key-file
materialization to the existing production consumer. No TDF/config contract or
user-facing behavior changed; dependent config/wiki edits are unnecessary.

### Format-only diagnostic and one corrected transfer retry approved (2026-11-04)

Phil explicitly approved the prepared format-only diagnostic, correction of a
confirmed validator mismatch **without changing the stored key**, and exactly
one transfer retry after verification, then continuation to the next real
decision. This does not authorize key rotation/normalization or another retry
after that attempt. The original backup destination/cost and bounded temporary
access/cleanup design remain approved. Meteor allowance is separate: four of
five invocations used, one remains. Activate only the reviewed single-binding
diagnostic, with no OIDC/AWS permission; remove it after its one run.

### First transfer stopped at source validation; access cleanup verified (2026-11-04)

Published activation `7d9239da16d7ba742a22eca2b51335b321f0b103` and dispatched
exactly one protected workflow:
[`41893149595`](https://github.com/memphis-iis/MoFaCTS/actions/runs/41893149595).
It ran on a hosted runner and completed with the bounded failure category
`ssh-key-format`. Dependency/tool preparation passed. This failure occurs in
`prepareRecoveryBundle` before OIDC/STS or any AWS request from the transfer
helper; it did not write a backup version. No automatic retry was issued and no
input value, credential substring or raw upstream error was retained.

Cleanup completed under the approved success-or-failure procedure: removed the
sole data-access policy, replaced the allow trust with explicit deny, verified
zero attached/inline policies and exact denied trust, and simulated all four
secret operations as denied. This is IAM-simulator evidence, not a claim to have
tested an issued GitHub AWS session. Deleted the temporary role and verified
`NoSuchEntity`. Verified the shared GitHub provider/audience remains unchanged
and the secret has **zero versions**, including deprecated versions. Removed
only the three owned metadata-policy files under the checked temporary path and
ended the CloudShell session. Disabled the active GitHub workflow and removed
its tracked source; retained its reviewed inactive template and immutable run.

The nine source secret names/update timestamps and sole public variable's
metadata are unchanged from before the attempt. Minimized private target,
setup, CI, run/failure and cleanup metadata is retained under native
`C:\Users\ppavl\MoFaCTS-Release-Evidence\aws-recovery-transfer-20261104`.
The credential-free console screenshot `empty-backup-status.png` visibly shows
the selected Ohio secret with **No secret versions**. No credential file or
plaintext backup was created. The approximately $0.40/month destination exists
but is empty and does not yet protect the configuration; Phase 0 remains open.

Source review found a concrete contract difference: production's existing
workflow adds LF via `printf '%s\n'` while materializing its key file, whereas the
new backup validator requires an LF-terminated, LF-only OpenSSH string in the
stored binding. The single failure category cannot establish which format/line
ending differs. Do not infer missing LF, declare the existing key invalid, alter
the stored bytes or weaken validation speculatively.

Prepared an inactive, single-binding, format-only diagnostic review: ten fixed
boolean flags, no key content/length/fingerprint/artifact, no OIDC or AWS access,
and main/manual/expected-commit gates. YAML permission/binding/output checks and
eight synthetic cases passed locally without protected input. No diagnostic run
or correction has been executed. Next review is one format-only diagnostic,
correction for a confirmed consumer-contract mismatch preserving all source
bytes, required verification and one new transfer attempt with fresh temporary
access/cleanup. A credential change remains a separate decision if needed.
This records failed operational input validation and removes temporary tooling;
it does not publish a bypass or claim transfer acceptance. No application/helper
code changed, so no new Meteor run was needed: **4 of 5 used, 1 remains**.
Existing unrelated working changes are preserved.

### CI/Security prerequisites passed; approved transfer setup verified (2026-11-04)

The previously queued runs now report complete success on the reviewed source
`d5e8f705`: CI `41877424659` passed every required application, Meteor and image
step; Security `41877424480` passed all four jobs. Repository Actions are enabled,
with no pending environment approval or reported billing restriction. The
completed-job start/end timestamps conflict with the earlier queued observations,
so delayed status reporting is a plausible explanation, not a demonstrated
repository defect. No runner/configuration/budget change or retry was made.
One existing upload-artifact action emitted a non-blocking Node 20 deprecation
notice while executing under forced Node 24; no check failed.

Under the recorded cost/access/transfer approval, opened CloudShell in the
verified account/Ohio console and independently checked its actual STS account.
Created the one empty `mofacts/security-audit/recovery` secret with managed
encryption and no value, rotation, replica, tags or resource policy. Preserved
the existing shared GitHub OIDC provider. Created the dedicated temporary role
from the reviewed templates, with identical trust/data-access deadline
`2026-11-04T19:54:28Z` and exactly four operations on the exact new secret ARN.
Read-back proved exact trust and inline permissions, no other attached/inline
policies, no resource policy and no versions, including deprecated versions.
Private target/setup/source-inventory metadata is retained in the native
`aws-recovery-transfer-20261104` evidence directory, without credential values.

Prepared the authorized one-time active workflow by copying the reviewed YAML
and replacing only its inactive-review comment. Parsed YAML comparison proves
semantic identity with the tested draft. Publishing this workflow/documentation
activation uses `[skip ci]`: application/helper/policy code is unchanged from the
passing reviewed source; no fifth Meteor invocation is needed for this copy.
Dispatch one manual transfer on its exact published commit, then verify result
and remove permissions/trust/temporary role and active workflow on success or
failure. Real credential transfer/read-back and cleanup are not yet claimed.

### Recovery transfer execution approved; prerequisite CI still queued (2026-11-04)

Phil approved the concrete one-secret paid backup, temporary AWS access and
one-time transfer/read-back/cleanup, explicitly accepting approximately
$0.40/month. This approves the previously reviewed operation after its required
checks pass; do not ask for the same setup/cost/transfer approval again. It does
not waive the pending CI/Security checks or authorize a credential-isolation
change, production probes, automatic retry, ongoing access or Phase 0 closure.

Refreshed the actual AWS console read-only: the expected account has an existing
GitHub OIDC provider whose sole audience is `sts.amazonaws.com`. Preserve this
shared provider; no new provider is needed. The complete eight-role page contains
no `mofacts-recovery-transfer` role. Refreshed GitHub metadata confirms the same
default, non-immutable subject prefix and the production audit environment's
sole deployment branch rule `main`. Current repository workflows request no
`id-token` permission, and no workflow was observed running. No AWS setup mutation
or real credential retrieval has occurred. CI `41877424659` and all four jobs of
Security `41877424480` remain queued without runner assignment at this preflight.
Keep slot 4 reserved for that existing run; do not issue a duplicate.

### Protected GitHub recovery transfer prepared; execution decision pending (2026-11-04)

Published the intentional review batch as
`d5e8f70524854cb20e9586d2816de3832847cd79` on main. Pre-commit manifest,
staged lint and secret checks passed. GitHub created normal push CI
[`41877424659`](https://github.com/memphis-iis/MoFaCTS/actions/runs/41877424659)
and Security
[`41877424480`](https://github.com/memphis-iis/MoFaCTS/actions/runs/41877424480).
Both remain queued at this handoff; all five jobs lack assigned runners. No
pending environment deployment approval was reported for CI. This is a pending
remote check, not a reported test failure or a passing exact-commit integration.
Slot 4 remains reserved; verify these existing runs before considering another
invocation or approved transfer activation. No duplicate dispatch was made.

Phil approved the current protected GitHub configuration as the starting point
and requested a concrete transfer for review, followed by continued work to the
next real decision. The source is explicitly a **new unqualified baseline**:
the original complete document and historical accepted copy were not located.
Do not fabricate a historical rollback by relabeling this source.

Prepared the [execution review](../deploy/security-audit/recovery-transfer/README.md),
an inactive workflow outside `.github/workflows`, temporary expiring OIDC trust
and exact-secret permissions templates, complete binding serializer/validator,
bootstrap-only transfer protocol and Linux AWS CLI/OIDC adapter. The proposal
copies all nine current production-audit secrets and its public-key variable to
the single reviewed Ohio secret, preserving their strings exactly. It measures
the entire UTF-8 document, refuses existing versions, compares exact read-back,
retains a distinctly named baseline label, logs only bounded result metadata and
stops for reconciliation after any failure. No automatic retry, deletion,
credential normalization or application/GitHub binding change is implemented.

Read-only GitHub metadata was refreshed: the exact nine-secret/one-variable
inventory remains present; default non-immutable OIDC subject prefix is
`repo:memphis-iis/MoFaCTS`; the production audit environment's only deployment
branch rule is `main`. Environment-subject trust is not workflow-specific IAM
isolation. Both policy templates expire at the same approved UTC deadline,
limited by procedure to one hour; the runner requests a 15-minute session.
Immediate permission/trust removal remains required after the attempt. No
existing workflow/environment protection, cloud resource, IAM policy or access
credential was changed by these read-only checks.

Initial synthetic checks passed: exact binding/JSON/PEM byte preservation,
65,536-byte boundary, missing/extra or incomplete bindings, duplicate fixture
keys, actor/probe/throttle completeness, wrong source/target/AWS identity,
nonempty destination, unsafe encryption/replica/rotation metadata, altered
read-back and ambiguous-write refusal, secret-free CLI arguments/child environment,
hosted/manual/main/commit gates and inactive workflow/policy structure. Full
source-security suite passed **76/82, six documented Windows platform skips**;
full lint passed with **323 surfaces** unchanged. Final combined source-security
and supplemental-capture regression run passed **90/97 with seven documented
Windows platform skips**; final full lint passed. Three explicit supplemental
inputs bind the draft workflow/policy bytes into the existing CI test capture.
No TypeScript-bearing app edit was made; queued full CI is intended to supply its
ordinary typechecks and one reserved Meteor run. Its completed outcome remains
pending and must be recorded after observation.
Synthetic adapters do not prove
live OIDC, IAM or Linux CLI/AWS behavior; real values and size remain unobserved.
Final API review also established that `DescribeSecret` omits deprecated versions.
The draft therefore uses a bounded `ListSecretVersionIds` call with
`IncludeDeprecated: true` before and after writing; an extra version, missing
version list or any next-page token fails. Its exact-secret policy includes that
read-only action. Negative tests cover unlabelled data and an empty paginated
page; neither may be treated as an empty destination.

Next execution decision: approve the single paid destination (review baseline
about $0.40/month plus API calls), temporary provider/role setup and one protected
credential transfer with read-back and cleanup. No active export workflow, real
secret retrieval, paid resource creation or cloud identity mutation has occurred.
Proposed operator setup uses CloudShell from the verified console session with
an explicit account-identity check, not the unverified local AWS CLI profile.
The proposal also preserves a subsequent restore isolation gate: the full source
contains production-audit access and cannot be injected wholesale into staging2.
Operational baseline acceptance and current/accepted-rollback rehearsal remain
open, as do broader Phase 0 gates. No app/runtime/config schema changed, so no
dependent config or user-facing wiki change is needed; public procedures and the
controlling plan are updated. Existing unrelated working changes are preserved.

### AWS account readiness accepted; recovery-source provenance pending (2026-11-04)

Phil confirmed the fresh physical USB-key sign-in passed and answered **Yes, all
three are ready** for independent AWS password access, root-email access and
separate hardware-key custody. Fresh browser inventory showed the prior signed-
out page and a new authenticated Console Home tab in the expected account/Ohio
region. Accepted the account-access prerequisite with explicit evidence bounds:
key use and recovery arrangements are operator-confirmed; the authenticated
console/account is directly observed. No automated PIN/touch or simulated device
loss is claimed. Four MFA registrations and the new key's FIDO L2 certification
were verified at enrollment; no factor was removed.

Saved a separate minimized `account-readiness-accepted.json` in the native AWS
preflight evidence directory, preserving the earlier pending enrollment
observation. It includes no account/contact identifiers, device ARNs or credential
values. The current and retained-version Secrets Manager recovery rehearsal is
still not complete; accepting account access alone does not close Phase 0.

Continued source/configuration preflight. Read-only GitHub metadata lists nine
secrets and the report-encryption public-key variable in
`production-security-audit`, matching its source-owned setup contract. Bounded
filename and key-name searches in the approved private Desktop folder, canonical
config repo and local audit work directories did not locate the complete original
fixture/provider document or its last-accepted copy. The smaller staging2 working
credential set is not a substitute. GitHub's normal secret APIs return metadata,
not values; no secret export, production run, secret-value retrieval or credential
rotation was attempted. Asked Phil for the original file/vault-item location or
confirmation that it is unavailable/unknown, without requesting secret values.

Prepared the public [recovery-store review](../deploy/security-audit/recovery-store-preflight.md):
proposed one-secret Ohio destination, managed encryption, current/retained-version
requirements, current name-only binding inventory, baseline cost and provenance
gate. An alternative one-time transfer from protected GitHub deployment copies
requires its own concrete data-transfer/access review if originals are unavailable;
it is not authorized or implemented by this checkpoint. No paid resource, IAM
role, static credential, upload or application behavior changed. AWS CLI identity
has not been assumed from the browser session. No Meteor invocation was needed;
**3 of 5 used, 2 remain**. Unrelated working changes remain preserved.

### AWS physical-key enrollment verified; recovery acceptance pending (2026-11-04)

Phil reported completing the physical-key enrollment and requested continuation.
Live AWS read-back confirmed **Passkey MFA device assigned**, the expected
`root-backup-usb-key` identifier, **four MFA registrations**, and **FIDO: L2**
certification for the new entry. Both original virtual registrations and the
earlier Dashlane passkey remain present. This verifies registration; it does not
prove a fresh physical-key sign-in or workstation-independent account recovery.

Retained only a minimized nonsecret `enrollment-observation.json` under native
`C:\Users\ppavl\MoFaCTS-Release-Evidence\aws-recovery-preflight-20261104`.
It contains counts, label/certification checks and explicit pending acceptance
fields, without account/contact identifiers, device ARNs, PINs or credential
material. No authentication prompt or private credential value was captured.

Read-only recovery-store preflight used the same account and selected Ohio
region: Secrets Manager explicitly displayed **No secrets**. No secret values
were opened and no AWS resource, permission or paid service was created. The
installed AWS CLI is **2.34.3**, with one configured profile; only version/profile
metadata was checked. No credential value was read, no CLI cloud API was called,
and no assumption was made that this profile matches the verified browser
account or is the approved credential source for later setup.

Refreshed the official service contract: a secret can hold up to 65,536 bytes;
the AWS-managed `aws/secretsmanager` encryption key has no separate key cost;
baseline storage is $0.40/secret/month plus $0.05/10,000 API calls. These are
preflight facts, not spending/provisioning approval. Complete portable current
and retained-rollback documents, exact size/binding validation and scoped
setup/restore permissions are still pending. Do not infer portable-document
fit from local file sizes or upload a partial credential set as complete proof.

Opened the existing account's Sign out menu for the operator. Requested a fresh
sign-out/sign-in using the physical USB key and confirmation that the AWS password
and root-email inbox remain accessible without this PC/main phone, with the key
kept separately. Authentication and physical custody are operator steps; no
password/PIN/code is requested. These results are pending, so the Phase 0 account
recovery gate remains open. No application code, deployment or Meteor test ran;
**3 of 5 authorized Meteor invocations used, 2 remain**. Unrelated working changes
remain preserved.

References: [secret creation and managed-key cost](https://docs.aws.amazon.com/secretsmanager/latest/userguide/create_secret.html),
[Secrets Manager pricing](https://aws.amazon.com/secrets-manager/pricing/).

### Dashlane passkey registered; physical-key enrollment remains unverified (2026-11-04)

Phil reported that the browser directed the enrollment into Dashlane rather
than onto the physical USB/NFC key. Live AWS read-back shows **Passkey MFA device
assigned** and **three MFA registrations**: the two original virtual factors
plus the newly assigned passkey/security-key entry. AWS's generic type and the
chosen device name do not prove physical-key storage. Dashlane storage is the
operator's reported result; physical-key enrollment and independent recovery
remain unverified. Preserved all three registrations; nothing was removed.

Prepared a separate `root-backup-usb-key` attempt and advanced to AWS's setup
step to inspect provider selection. The page exposes an otherwise empty
`dashlane webcard` accessibility container and waits for browser instructions;
it exposes no provider-selection controls. No Confirm, PIN, touch or completed
credential registration was automated. This attempt is pending, not a fourth
accepted MFA registration. The native authentication chooser remains an operator
step. Asked for visible popup button/link labels only, without credentials, to
identify the actual hardware-key path rather than guess at its controls.

Current official AWS guidance supports both synced password-manager passkeys
and hardware keys; Dashlane documents handling browser passkey-creation requests.
This does not establish that AWS rejected the physical key or identify the exact
browser/provider setting responsible. No extension, security protection or MFA
factor was disabled. A Dashlane passkey could supply a recovery path only after
its independent availability and a fresh sign-in are verified; it is not silently
substituted for the selected physical-key plan. No paid service, application code
change, deployment or Meteor invocation occurred. **Two Meteor authorizations
remain unused**, and unrelated working changes remain preserved.

### Physical AWS backup key confirmed; operator enrollment handoff (2026-11-04)

Phil confirmed the existing item is **a physical USB/NFC security key**. Prepared
the root-account MFA selection form with device name `root-backup-security-key`
and the existing selected **Passkey or security key** method. Stopped before
Next/credential registration and handed enrollment to Phil for the browser's
physical-key selection, touch and any private PIN prompts. No credential prompt,
PIN, seed or code was captured. A nonsecret preparatory-form screenshot is stored
only in the native private evidence directory, outside source control.

At handoff, both original virtual MFA registrations were preserved; no new MFA
registration or successful backup sign-in is claimed. Asked Phil to reply
`registered` after completing AWS enrollment. Next acceptance must independently
check the new device entry and require a fresh backup-key sign-in, then confirm
independent email/password recovery and separate physical custody. Reusing this
hardware does not require resetting its existing OpenAI registration. No purchase,
AWS secret/resource creation or Meteor invocation occurred; **two authorized
Meteor invocations remain**. Unrelated working changes remain preserved.

### AWS account verified; backup-key type awaiting clarification (2026-11-04)

Phil completed normal AWS sign-in and asked whether an existing OpenAI security
key can also be used. Confirmed in the live console that this account contains
the existing Ohio Lightsail instance with staging2's recorded static IP. The
security-credentials page identifies the signed-in identity as **Root user** and
shows **two existing Virtual MFA registrations**. Both remain unchanged; their
independent availability has not been established.

Current official AWS documentation explicitly permits using a compatible FIDO
security key already used with other services; AWS creates a separate credential
for its own registration. This does not establish that Phil's item is a physical
FIDO device. Asked whether it is a physical USB/NFC key, an app-stored passkey or
an API secret string, without requesting any secret value. The Assign MFA device
screen is open at method selection; no name was entered, no enrollment was
started and no credential/account setting changed. A physical key can be prepared
for operator enrollment after confirmation; a passkey requires its actual
independent-storage/recovery path to be checked, and an API key is not an MFA
device. No purchase, AWS resource or Meteor invocation occurred; two Meteor
authorizations remain unused.

### Independent AWS recovery missing; setup preflight started (2026-11-04)

Phil answered **"No, we need to set that up"** when asked whether AWS sign-in
could be recovered after losing this PC and the primary MFA device. This is a
confirmed missing prerequisite, not an established recovery capability.
The selected AWS Secrets Manager design remains unchanged. No new AWS resource,
permission, credential upload, paid service, password reset or MFA change ran.

Rechecked current official AWS guidance: another registered MFA device can
preserve access; root-account lost-MFA recovery also depends on the account email
and primary contact telephone. The actual sign-in identity and independent
availability of those channels still require verification. Opened the existing
staging2 AWS console URL in Chrome; it reached an unsigned IAM sign-in page.
That page does not establish which identity Phil normally uses. Requested normal
operator sign-in and availability of an existing separate security key or spare
phone/tablet, without asking for credential values. The signed-in account and
hardware inventory must be known before selecting or changing an MFA method.

Prepared the public [account-recovery readiness procedure](../deploy/security-audit/account-recovery.md):
preserve the working factor, add an independent operator-held backup, verify a
fresh sign-in and independent email/password recovery, and retain only nonsecret
check results. Credential enrollment/physical interactions remain operator steps;
no QR/seed, code or key capture is permitted. A local save or device-list entry
will not be treated as successful recovery. No Meteor invocation was needed;
**3 of 5 used, 2 remain**. Unrelated working changes remain preserved.

### Isolated staging2 GitHub access accepted (2026-11-04)

Phil approved the separate GitHub staging2 audit identity. Fresh browser
inspection found the expected signed-in tailnet, staging2/production/operator
devices connected, and the live two-grant/12-test policy. Preserved exact prior
bytes privately, added only `tag:staging2-audit` ownership, the single TCP 22 grant
to `tag:staging2`, and three positive/negative policy test groups. The saved
policy has three grants and 15 tests; prior grants, tests and SSH rules are
preserved. Prior policy SHA-256
`e1d1221202c4a9115721fb882d4b68130ec8fadb57fdc7e0856c1f441a2ea576`;
submitted policy SHA-256
`7815553ed1d1110d6fdaa7aa387069f12514a21ee166dd2e74832300d24b4cd5`.
An independent saved-editor read-back matches the approved proposal exactly
as JSON. Tailscale reformatted its whitespace; exact read-back bytes have SHA-256
`d2ba5ce743f15c9618a865f0f0488c6b5cd36e9db54308929b5ef322215fe0c7`.
Prior, submitted and saved-read-back files and policy/scopes screenshots remain
outside the repository. No prior policy rule was silently rewritten.

Created the separate OAuth client with only `auth_keys` and the audit tag; no
device-management/policy-write privilege or production credential was added.
Saved its local secret as a Windows DPAPI-encrypted credential with operator,
SYSTEM and Administrators DACL and verified encrypted read-back before closing
the one-time display. No secret screenshot or plaintext credential file was
created. The browser process's initial GitHub CLI publication attempt failed;
publication then succeeded using the existing authorized CLI sign-in from the
operator shell. All six environment secrets were explicitly republished without
shell-added line endings. The later key-format diagnosis below corrects the
ordinary-stdin private-key transfer; secret values were withheld.

Created `staging2-security-audit` with an explicit `main`-branch restriction,
six dedicated staging secrets and four explicit private IPv4/IPv6 denial targets.
The production environment and existing production OAuth client were untouched.
The manual workflow reuses the pinned Tailscale action and current host auditor;
it has no schedule, deploy, report ingestion, application install or Meteor step.
Its retained result is a minimized **unqualified** access/receipt observation.

Local positive/negative validator cases, workflow parsing and the existing saved
live nine-control/receipt observation pass. Source-security passed 70 total,
64 passed/6 platform skips; full lint, boundary/manifest checks and all 323
surface classifications passed. Workflow YAML parses without duplicate keys.
Slot 3 was reserved before the normal push-triggered CI run; the separate manual
access workflow itself invokes no Meteor. The completed acceptance follows below.
See the public
[procedure and recovery owners](../deploy/security-audit/staging2-access.md).

Published this batch as `c4276fafeb3ac1ffad3003f9d57f63b2ba6237ef`.
Slot 3 [CI `41844153544`](https://github.com/memphis-iis/MoFaCTS/actions/runs/41844153544)
and matching Security `41844153368` passed completely, including both typechecks,
the Meteor integration, source/capture/native contracts and canonical Compose
image identity, ABI, topology rejection, Change Streams startup and cleanup.
Manual access run `41844189772` joined with the isolated identity and logged out
successfully, but failed at the combined SSH/receipt boundary before artifact
publication. Its raw diagnostics were withheld. A follow-up splits fixed SSH
failure categories from host-result validation; no permission, receipt check or
network requirement is relaxed. This observation-only follow-up skips automatic
Meteor CI while its local regression/source checks and manual access test run;
it does not consume another Meteor invocation or qualify the release.

The diagnostic correction `e745f4a8` passed three targeted validator/diagnostic
tests and full lint (323 surfaces). Its manual run `41844927542` identified
`host-ssh-key-format`; tailnet join/logout passed. Bounded server journal counts
showed no accepted/failed audit-key authentication attempt during the first run,
and staging2 remained healthy. The saved key itself has valid LF OpenSSH format
and parses locally. Verified the installed GitHub CLI 2.81.0 source: ordinary
`secret set` stdin calls `bytes.TrimRight(body, "\\r\\n")`, dropping the required
terminal newline. Republished only the unchanged SSH key through supported
in-memory dotenv input, which preserves its escaped terminal LF. No plaintext
dotenv file, new key, host authorization change or runner repair path was added.
A fresh manual access retry used the same diagnostic revision and accepted
receipt digest. These manual runs invoke no Meteor.

**Live acceptance passed:** manual run
[`41845349663`](https://github.com/memphis-iis/MoFaCTS/actions/runs/41845349663),
attempt 1, exact source `e745f4a8323a8d02167e60e9f148ec45a9d4fbb2`. All nine
host controls PASS; the receipt matched the explicit workstation record digest.
Forced-command isolation, PTY and forwarding refusal passed; all 44 TCP negative
probes timed out. Only TCP setup was attempted against the existing production
and operator peers, with no authentication or application requests. No production
configuration or credential was changed. Ephemeral runner logout passed; fresh
Machines-page inspection showed only the three original connected devices.

Retained the minimized artifact under native
`C:\Users\ppavl\MoFaCTS-Release-Evidence\staging2-audit-access-41845349663`;
`staging2-access.json` SHA-256
`511fc17fbbef41e90938d6d3498db1e20471725ee8ef4019539fc7d808776fcb`.
Acquisition checked its 16 KiB bound, nine passing statuses, fixed tag, expected
receipt and 44-probe count. Result is **staging2-access-accepted-unqualified**,
not a production report, report-ingestion activation or release qualification.
Full CI for `c4276faf` passed. The follow-up `e745f4a8` changes only bounded
failure diagnostics and their targeted coverage, with full local lint and the
real manual access acceptance passing on that revision. No fourth Meteor run
has been issued; **3 of 5 used, 2 remain**. Unrelated working changes remain preserved.

**Next real decision/input: independent AWS account recovery.** The selected
Secrets Manager design requires recovery even after loss of this workstation
and the primary MFA device. Asked Phil whether a separately stored AWS recovery
method already exists, needs setup, or is uncertain; no passwords/codes/keys are
requested. Phil subsequently confirmed it needs setup; see the current checkpoint
above. This cannot be established from a working browser sign-in alone.
Existing encrypted local and GitHub copies do not satisfy that gate. AWS secret
creation, new IAM access, credential upload, recovery rehearsal and new spending
have not been authorized by this staging2-identity approval and have not run.
The selected one-secret design remains unchanged. Official pricing/size limits
were rechecked: baseline $0.40/secret/month plus $0.05/10,000 API calls, 65,536-byte
value limit; account/region, complete-document fit, scoped permissions and final
costs still need preflight before provisioning approval. No new paid service or
application/learner/storage behavior was introduced in this batch.

### Completed staging2 rehearsal and prior access decision

Both allocated runs passed without a retry: **2 of 5 invocations used, 3 remain**.
Run 1 tested the selected application/build-source correction; run 2 tested the
scoped DHCPv6 classification and Unix policy line-ending correction. Full lint,
both application/vendor typechecks, source-security, Phase 0/capture contracts,
native permission fixtures and canonical Compose image checks passed in CI.
The security surface remains 323 entries. No additional Meteor invocation was
needed for the live staging2 acceptance below.

The exact captured `65875553` application was built through canonical Compose,
published to the approved separate staging2 repository, and deployed to staging2
only. Actual server Docker-save config-byte identity matches
`sha256:25f1e6396fe55c4f2191a668461e3603dd69cc95077a1084427ab3a46388c6b7`.
Only the four nonsecret image/revision runtime keys changed; other environment
bytes, Apache/CSP, MongoDB and Redis were preserved. The prior `a3155584` image
tar, env/settings and Compose configuration remain root-protected, with an
application-only rollback command. A bounded pre-switch metadata check found
no SPARC library/version records or pending administrative cleanup to transform.
No destructive learner migration or production-data copy was performed.

Actual Chrome acceptance passed and is retained as minimized local JSON:

- Login/reload/reconnect preserve enforced CSP and do not recreate `x_mtok`.
- Owner upload, forged-owner rejection, duplicate-ID rejection, anonymous and
  other-user/admin denial, owner reconnect/resume after a real same-image server
  restart, completed-asset abort denial, pending abort and public/private delivery
  passed. HTTP transport rejects explicitly and retired upload routes return 410
  with or without a synthetic old cookie. Only disposable uploaded assets were
  removed through guarded asset-management methods.
- Direct Google voice samples actually played; replacing a preview stopped the
  earlier audio, and a deliberately blocked sample produced inline failure text.
- A disposable theme was copied through the visible UI; confirmation appeared,
  Cancel/Escape preserved it with focus return, and Confirm removed only that
  theme with appropriate focus. No backend cleanup supplied acceptance evidence.
- Synthetic learner reload resumed the rendered trial; Anki analysis, normal
  DDP content-media upload and image decoding, hosted-font loading and actual
  YouTube playback in the existing synthetic lesson passed. No paid synthesis
  or new lesson import was used; temporary synthetic TTS preferences were restored.

The dedicated restricted audit key passed authentication, arbitrary-command
isolation, PTY refusal and forwarding refusal after the firewall cutover and
again after receipt installation. All **nine live host controls PASS**; Sidecar
is absent as required. Private operator access, final application health and
public HTTPS passed; UFW remains active and its temporary rollback timer is
stopped. Public TCP 22 did not connect. The separate Lightsail cloud TCP 22 rule
was not removed: a fresh browser check reached AWS sign-in, so no cloud change
was attempted. Host firewall enforcement remains in place; cloud-rule cleanup
can follow an operator AWS login.

The staging2-only authoritative record is
`C:\Users\ppavl\MoFaCTS-Release-Evidence\staging2-release-record.json`.
The supported history writer published/read back its first immutable history
entry, retaining exact source/image evidence references and the independently
observed workstation/registry/host tuple. Authority/receipt record digest:
`5090b3fa162cffe158cd5ec3dbb27de1a160875bbbe14c1ad22d1585b39552e6`.
The old Desktop bootstrap status was preserved, not substituted for this record.
Credentials remain in the separately approved Desktop credential folder.

The root-owned 0600 receipt was installed through its supported owner and read
back as **observed/MATCH**, including through the restricted audit channel.
A valid-shaped transfer with the wrong image config was rejected without
changing accepted receipt bytes; transient lock cleanup passed. The audit account
was denied direct reads of both private audit configuration and receipt. Final
bounded observations are retained under the native `staging2-65875553` evidence
directory. A local acceptance assertion initially addressed the digest at the
wrong JSON level; correcting it to the documented nested receipt field passed
against the same observation, without changing the host or parser.

The record remains **consistent-unqualified**. Receipt MATCH and nine passing
host controls do not authenticate the complete verification catalog, integrate
the receipt into the V1 report assembler, activate Phase 1, or close Phase 0.
AWS secret-recovery provisioning/MFA recovery and production integration remain
separate gates. Production and the older staging installation were untouched;
unrelated staging/replica initialization, deployment docs and SPARC working
changes remain outside this batch. No new application fields, dependencies,
storage migration or user-facing behavior were introduced by this continuation;
public deployment guidance owns its documentation, so no wiki edit is needed.

**Next real decision: isolate GitHub's staging2 audit access.** Read-only GitHub
inspection found only the `production-security-audit` environment. The saved
accepted Tailscale policy permits the operator PC's staging2 SSH path; it has no
`tag:ci` to `tag:staging2` grant and no staging2 audit-runner tag. This is a saved
accepted-policy observation, not a fresh assertion about the live control plane.

Recommend a separate `staging2-security-audit` GitHub environment and
`tag:staging2-audit` ephemeral runner identity. A staging-only Tailscale OAuth
client would issue that tag; a single grant would permit it to reach
`tag:staging2` on TCP 22. Store only the dedicated forced-command key, pinned host
identity and staging-only connection credentials in that protected environment.
Retain production rules/credentials and test explicit denial of production and
staging application/database ports. Reuse the existing host auditor; do not give
the runner a general shell or Tailscale SSH. This creates a new persistent access
and secret boundary, so stop before creating the tag/client/environment/secrets
or dispatching its workflow. Re-read live policy before applying any approved
change. Scope the client to writable `auth_keys` and the single staging audit tag,
following [Tailscale's OAuth client contract](https://tailscale.com/docs/features/oauth-clients)
and the existing pinned GitHub Action's pattern; no policy-write scope is needed.
No new paid service is proposed; existing GitHub/Tailscale plan limits
must be checked during that preflight.

### Intermediate correction/setup checkpoints (superseded by completion above)

The correction passed complete CI `41824718448` (attempt 1, job `126556407720`)
and all four jobs of Security `41824718440`: server 975 passed/15 pending,
browser 1,237 passed/7 pending, zero failures; image identity/ABI/topology/startup
and cleanup passed. Independent clean Linux capture of `65875553` was verified:
source `a6dca6e331f1b7cab5f319cd4541b95f42ab1d525df56866765255a63678649a`,
test contract `2529596a73165daf8fe8d0935b034f0fa4d256b7caf9871bd8b0b201f30091d6`,
supplemental `0c24ed19c4c40cb430edd8d888f088a4d2fa265fa96414f23676f85506e93dd3`.
The supported GET-only helper accepted the actual CI artifacts against that
independent observation and captured Linux test inventory. Retained under native
`C:\Users\ppavl\MoFaCTS-Release-Evidence\staging2-65875553`: source-acquisition
digest `9e6cb25709533a860ada4bde2b1d64cbc206963bfae0df182da00141df01fd3b`,
image-acquisition `6f8d0b711209a025a6cbe2af39d04516bd1c6e1a323e7815782210924fc4affb`,
image-observation `758aaf398adaab64b06b948487e88b88b2b1cfb9cc77eb4f266bfe067cc2ed06`.
State is **acquired-unqualified**, separate from workstation release qualification.
The exact captured-source canonical Compose workstation build is in progress;
no new application candidate has yet been published or deployed.

Installed the reviewed host files from the same commit through a hash-checked,
root-owned source archive (SHA-256
`46b6f270f79b108912a5e5115a17cab0239f37d34ccb27e375f3bf8db43f402c`). Support
files are root-owned 0644 and scripts 0755. Created the root-only 0600 audit config
using staging2's actual matching runtime database/replica/credentials, the accepted
Apache site and explicit Sidecar-absent policy. Created the dedicated MongoDB
metadata observer with only viewUser on the application database and viewRole on
admin. Installed/executed the committed shared app-role helper and definition;
its single getDefaultRWConcern privilege was verified. No learner data was read
or migrated for this setup, and the optional Sidecar account remains absent.

The dedicated SSH audit key and encrypted metadata-observer credential are in
the approved Desktop credential directory. An initial Windows ACL-copy attempt
required unavailable SeSecurityPrivilege; explicit protected DACLs were then
applied and verified for operator/SYSTEM/Administrators only. No parent-folder
permission was broadened. SSH audit account, private key restriction tests,
firewall cutover, release-record publication and protected receipt acceptance
remain pending; the first actual host observation is diagnostic, not acceptance.

The selected application candidate remains the independently captured and fully
CI-tested `65875553` source. Its workstation canonical Compose build completed
successfully. Subsequent host-policy changes are a separately verified auditor
revision; they must not substitute their CI smoke image/evidence for this selected
application's source/image tuple.

Actual host observation passed config, app loopback, Docker ports, Apache route,
MongoDB roles/auth and Redis checks. It exposed an unclassified scoped link-local
systemd-networkd DHCPv6 client (UDP 546), inactive UFW, and a Sidecar observation
error. The Sidecar error was traced to Windows Git archive converting the valid
LF committed jq policy to CRLF: the installed file had 123 CRLF lines, and jq 1.7
refused compilation. This was a packaging error in the owner-operated transfer,
not missing evidence of an actual helper. Re-exported the unchanged `65875553`
host sources from the verified Linux checkout; hash
`7c527365c261510bfb6f292592a02f3cdb87534b2d2ef51ba373e76680c23fe4` was checked
on both sides before explicit reinstall, with prior bytes retained. Sidecar absence
then passed against all four existing containers. No parser check was removed.

Prepared a narrow DHCPv6 classification beside the existing DHCPv4 rule: only UDP
546, a scoped IPv6 link-local address, and the systemd-networkd process signature.
Positive and six negative fixtures preserve findings for wildcard/global/unscoped
addresses, other processes, wrong protocols and server port 547. No network or
firewall permission is added by this classification. Unix AWK/jq files now have
explicit LF attributes, and public host-transfer guidance identifies the Linux
archive owner. Local source-security tests passed 68 total/62 passed/6 platform
skips. This routine preservation correction uses reserved integration slot 2;
the new listener policy is not yet installed. Firewall and receipt acceptance
remain unfinished and are not claimed passing.

The `65875553` workstation image passed embedded-source comparison, platform and
revision checks, Node 24.22.1/Undici 7.30.1 ABI/tool-removal checks, absence of
private runtime environment fields, and isolated synthetic Change Streams startup
and health with owned-container/network cleanup. Published through the approved
separate repository as `ppavlikmemphis/mofacts-staging2:staging2-65875553`:
index `sha256:dd255300197b9d2bb52fd638749ea64cd70b51d7fe7d48d68d0fdf2c8e7eafa9`,
amd64 manifest `sha256:5ae6a40c9116ad55b95fe8d854c56e162b3e623f22e1aac3bf0d00881b055da9`,
config `sha256:25f1e6396fe55c4f2191a668461e3603dd69cc95077a1084427ab3a46388c6b7`.
Independent registry inspection matches the actual config-byte observation.

The dedicated locked `mofacts-audit` account now has a root-owned restricted key
and only the exact no-argument host-audit sudo command. Private authentication,
forced-command isolation, PTY denial and forwarding denial passed. Applied the
approved active default-deny UFW policy: public TCP 80/443 and TCP 22 only on
tailscale0 from the configured tailnet IPv4/IPv6 ranges. Prior UFW configuration
was saved privately; a five-minute automatic disable guard was armed before
activation. Fresh private operator/audit access and public HTTPS 200 passed, while
public TCP 22 did not connect; the guard was then cancelled. UFW control now
passes. The separate Lightsail network-firewall rule has not been changed here.

Retained the prior `a3155584` image tar, runtime settings/env and Compose files in
a protected server release directory. Pulled the new candidate by immutable index
digest and verified its platform, source revision, embedded source digest and
Node on staging2 without starting its application. A bounded metadata-only check
found all three SPARC source/target libraries empty, with zero retired figure
versions or pending administrative cleanup; no library migration was invoked by
this check. The running app remains `a3155584` pending host-policy CI and the
controlled application switch. No authoritative release record/receipt exists yet.

## Compatibility batch published; Meteor passed, CI image collector failed (2026-11-03)

Committed and pushed the 14 intentional compatibility/setup documentation files
as `4d4c265bde969a8f2b24ce74642199d84d05b136` on main. Pre-commit lint, manifest
artifact rejection and staged-secret scanning passed. Unrelated staging/replica
initialization and SPARC working changes remain outside the commit.

The one authorized push-triggered [CI run 41768076041](https://github.com/memphis-iis/MoFaCTS/actions/runs/41768076041),
attempt 1/job `126371060971`, completed with **failure**. Its Meteor integration
passed: server **975 passed / 15 pending**, browser **1,237 passed / 7 pending**,
zero failures. Lint, both typechecks, Phase 0/capture contracts including the native
protected host receipt fixture, source/run binding and canonical Compose image
construction passed. The next step, **Assert image source matches tested input
identity**, failed with the collector's generic sanitized error. Image ABI,
standalone-Mongo rejection and replica-set image startup checks were skipped;
cleanup completed. This is not a passing release candidate or image qualification.
The matching [Security run 41768075941](https://github.com/memphis-iis/MoFaCTS/actions/runs/41768075941)
passed all four jobs. No retry or duplicate dispatch was issued.

Independent clean Linux capture/verification of `4d4c265b` produced source
`e85be40bb861e45f3cc3af5cf31b50f6e7f5dc67fbd348386b47e8758b4572f5`, test contract
`2529596a73165daf8fe8d0935b034f0fa4d256b7caf9871bd8b0b201f30091d6`, and supplemental
`79efc68773c22379c865106f8769a1546928e5dcbb66d4046e34382252dc215a`, matching CI's
recorded observation. The source artifact `13293812032` (177,547 bytes; ZIP SHA-256
`201e629b74b141002e63f7a33223c2d7011febb6c0e2cb1cd3aee8207d423f70`, expiry November 18)
was read through the native bounded ZIP reader only for failure diagnosis. It is
retained under the native evidence directory as **failed-ci-diagnostic-only**;
the acquisition helper's successful-run requirement was not bypassed or relabeled.
No CI image observation artifact exists for this run. Replaying the actual source
and joined Meteor evidence reached the controlled Docker boundary, confirming
that the collector's preceding source/run validation accepts those bytes.

Reproduced a concrete inspection compatibility defect using Engine API 1.47 on
the existing workstation: `{{json .Descriptor}}` fails because that optional key
is omitted. `{{json (index . "Descriptor")}}` succeeds and emits explicit null.
Corrected both the workstation/CI projection and protected receipt projection
locally. Null still requires actual config bytes to hash to the native ID; no
index or manifest is substituted. This defect is consistent with CI's immediate
failure, but the original generic error does not prove it was the only cause.
A fresh CI run remains necessary to confirm that boundary. Added fixed, bounded
failure stages for the collector/CI CLI, without retaining raw Docker diagnostics,
and two regression tests for stage propagation and privacy.

Follow-up local verification: typecheck/lint passed (323 surfaces), image-observer
suite **21/21**, Phase 0 **156 total / 149 passed / 7 platform skips**, source
security **67 total / 61 passed / 6 platform skips**, zero failures; shell syntax
and diff checks passed. The revised collector still resolves the live published
`630eabdb` image to config `f3bef1d2...` correctly. The follow-up is uncommitted;
the failed required CI check blocks publication/deployment until Phil accepts
this identified failure for the correction and authorizes one fresh run.

Staging2 private preflight remains healthy: HTTPS 200, sufficient disk, no host
MongoDB/Redis publications, protected `/etc/mofacts` parent, and expected absent
audit account/config/receipt/tooling. Its old application still has the original
single scoped readWrite role; the approved modern read-concern grant remains
unapplied. Prepared a private `4d4c265b` build-only profile beside the prior profile,
without changing credentials; no local application build, image push, deployment,
record publication, account/role/firewall change or receipt installation followed
the CI failure. The previously published `630eabdb` image and retained `a3155584`
staging2 application are unchanged. The one Meteor authorization is consumed.
Phase 0 remains open.

## Docker image identity correction implemented locally; CI authorization boundary (2026-11-03)

Phil approved the compatibility correction and continuation to the next decision
point. Implemented one standalone, observation-only Docker-save metadata reader
shared by the CI collector, workstation observation command and protected receipt
reader. It hashes the actual config bytes and validates the selected OCI
index/manifest/config links; classic stores explicitly require the raw engine ID
to equal the config hash. Missing, tampered, ambiguous, unsafe or excessive archive
evidence fails. Layers stream past without extraction or decompression. Limits:
2 GiB export, 4,096 entries, 1 MiB per retained metadata entry, 32 MiB retained
metadata, and a two-minute command timeout. No dependencies were added.

The CI workflow now calls its raw Docker `.Id` an `image_reference`, passing it
as an immutable engine handle. Only the shared reader emits `configDigest`.
The protected receipt script validates the root-owned reader and uses the running
application's Node to resolve that same config identity. Receipt `imageId`, proof
coordinates and historical schemas remain unchanged; no stored observations or
receipts were rewritten. The collector and host install procedures are updated in
the public deployment guides. No user-facing application behavior, config-repo
schema, learner persistence, access classification or wiki procedure changed.

Read-only live evidence:

- The workstation's Docker 29.7.2 containerd store resolves published candidate
  engine reference `sha256:c1889f350a9cfe2bd2d8e74ece2e13db9e1f816a6afff6af5da793fab5f087b7`
  to config `sha256:f3bef1d283b7885a7994060bb31eab3f859a2251b09d72128b252ca982840ef9`,
  exactly matching the earlier independent registry manifest observation.
- Staging2's Docker 29.8.2 also reports an OCI index. Its unchanged retained
  `a3155584` application's engine reference
  `sha256:5eadcf85e2ec98e9a2e7bf594f440896c45451315da223f5bd8dbb6b5d865c20`
  resolves to config
  `sha256:42930ed1249c3e21179a3f26b95f3edfe9bd1d2ea506957369675234c5c1447b`.
  Earlier `.Id` observations of `5eadcf85` must be read as engine/index identity,
  not configuration identity. The first probe's final assertion incorrectly
  required a classic store and failed; correcting that probe assertion exposed
  the successful parser result. No runtime workaround or host configuration
  change was made. HTTPS `/health` remained 200.

Verification with pinned Node 24.22.1:

- Full application typecheck and lint passed; security-surface contract remains
  323 surfaces.
- Phase 0 suite: 154 tests, 147 passed, 7 existing platform skips, zero failures.
- Capture suite: 98 tests, 92 passed, 6 platform skips, zero failures.
- Source-security suite: 67 tests, 61 passed, 6 platform skips, zero failures.
  An initial WSL connection timeout was followed by a successful read-only
  connection probe and passing rerun; no JEDM configuration was changed.
- Image-observer regression suite: 19/19 passed, covering classic/manifest/index
  identity, altered or missing content, ambiguous platforms, limits, unsafe tar
  entries and native-reference/config separation. Shell syntax check passed.
- Extended the Linux protected-host fixture to exercise all three image formats,
  protected parser permissions, malformed exports and actual config mismatch.
  Native execution in Ubuntu-MoFaCTS stopped at its existing `jq` prerequisite;
  that environment does not have jq. No dependency was installed and this fixture
  is not claimed passing. The supported hosted Linux CI run remains required.

The next boundary is explicit permission to commit/push this intentional batch
and run one fresh Meteor integration/CI execution, which also exercises the Linux
host fixture and changed workflow. No current single-use authorization remains.
No commit, push, CI dispatch, application deployment, release-record publication
or protected receipt installation was performed in this correction batch. Related
setup/evidence documentation is also local; unrelated working changes remain
preserved. Passing observations remain separate from release qualification.
Phase 0 remains open.

Phil subsequently approved committing/pushing this correction batch and one fresh
Meteor integration run, with continuation to the next decision point. The push
will trigger the canonical main CI and Security workflows; no duplicate dispatch
or retry is authorized. The following execution checkpoint will record results.

## Public staging2 image published; Docker identity compatibility decision reached (2026-11-03)

Phil approved publishing the verified application candidate to a separate public
Docker Hub repository `ppavlikmemphis/mofacts-staging2`, using the existing sign-in.
The canonical Compose captured-source build completed successfully for `630eabdb`.
The resulting image passed embedded-source comparison with the independent Linux
and accepted CI observation, linux/amd64 and revision checks, Node 24.22.1/Undici
7.30.1 ABI checks, and verification that npm/npx and private runtime environment
fields are absent. The exact candidate also passed an isolated synthetic MongoDB
replica-set startup and HTTP health check, using the existing CI startup contract.
Its first preparation attempt was rejected by the readiness helper's required
`mofacts-ci-*` container-name contract; owned fixtures were cleaned, the names were
corrected, and the startup check then passed. No Meteor integration was invoked.

Created the explicitly public repository using Docker Hub's documented namespace
API and the existing Docker Desktop access token in memory only. Anonymous
visibility read-back passed. Tagged and pushed the exact tested candidate as
`ppavlikmemphis/mofacts-staging2:staging2-630eabdb`; push exited zero. The prior
production repository's tags/configuration were not changed. No new token or
credential was stored. Runtime secrets/settings remain in their existing private
locations and were not included as build arguments or image environment fields.

Independent registry inspection established this actual linux/amd64 mapping:

- Published OCI index:
  `sha256:c1889f350a9cfe2bd2d8e74ece2e13db9e1f816a6afff6af5da793fab5f087b7`.
- Platform manifest:
  `sha256:72ff37bb61b105b51c6b4eecb85aa3ecc668fecc620c0672159b2615ee67e660`.
- Platform configuration:
  `sha256:f3bef1d283b7885a7994060bb31eab3f859a2251b09d72128b252ca982840ef9`.

The workstation uses Docker Engine 29.7.2 with the containerd snapshotter. Default
`docker image inspect .Id` and `.Descriptor.digest` identify the **index** above;
`--platform linux/amd64` identifies the **platform manifest**, also not its config.
Earlier operational output called the default `.Id` a config ID; that label was
incorrect. The publication/source/startup checks remain actual passing observations,
but no release-proof tuple was issued from that mislabeled value. Registry index
and manifest observations were retained under the native release-evidence folder.

This exposes the next compatibility decision: the current draft collectors treat
`.Id` as `configDigest`, including `observeCiImage.mjs`, and need a reviewed image
identity observation owner that distinguishes classic and containerd stores and
follows index -> selected platform manifest -> config without substituting any
coordinate. Regression coverage must exercise both stores and missing/ambiguous
mapping; historical proof/receipt semantics must remain explicit. Do not change the
Docker backend, disable provenance or relabel the index to satisfy the proof.

Stopped before deployment, release-record publication and protected receipt
installation. Read-only staging2 preflight still showed the healthy retained
`a3155584` application and HTTPS 200. Production and older staging were not deployed.
No additional CI/Meteor authorization remains. The next proposed batch is the
image-identity compatibility correction; Phase 0 remains open. These outcome and
setup documentation changes are local/uncommitted; unrelated working changes are
preserved.

## Docker integration applied; Linux source and CI evidence matched (2026-11-03)

Phil brought the Docker settings page onscreen and approved its actual
**Apply & restart** action after being told it could interrupt the shared local
JEDM/MoFaCTS engine. Applied only `Ubuntu-MoFaCTS` integration; default-distribution
and `Ubuntu-JEDM` integration remained off. Linux Docker connected to the same
observed engine identity as Windows. The restart returned some services automatically;
the remaining previously running JEDM containers were explicitly started, and the
MoFaCTS watcher was restored through `deploy/hotfix-local.ps1 -Action start`.
All nine previously running containers returned; configured JEDM/Mongo health checks
passed and the canonical localhost helper reported full watcher readiness. No
previously stopped application was started for this recovery.

The clean Linux `630eabdb` checkout passed `prepare-tests` and `verify-tests` with
the existing helper, builder and source-digest rules. The complete independent
observation equals CI's observation: source snapshot
`cffa1f80f3c637fef52adcc12e6b3289cc9be860d18f451b2ed6c464481705fb`, test contract
`2529596a73165daf8fe8d0935b034f0fa4d256b7caf9871bd8b0b201f30091d6`, supplemental
`b5f9d7c2e8575454d37cb37623869fd7889b04e9d736e5ec8f34656ca7759814`.
This resolves the independent Windows/Linux source mismatch without substituting
a digest or weakening checks. The earlier archive-only comparisons were not accepted.

The approved GET-only CI image acquisition helper then accepted CI `41702322064`
and Security `41702321872`, using the independent Linux observation and captured
test-module inventory. Retained source bundle digest:
`ba887ed3dc7a895a86d312c64e5a6696fc845f910fd125a1b69358ec9f752f62`;
image bundle digest `69bbe53fd54b712057238bbec64d57645499d4007f5ae1cd87de7e3c1a4b7967`;
exact image-observation digest
`6d2f9a623b86a4e7facd784a1f9a42399b67599d4f5ad4492851927fa563f494`.
The state remains `acquired-unqualified`, not release qualification. Evidence is in
the operator's native `C:\Users\ppavl\MoFaCTS-Release-Evidence\staging2-630eabdb`.
OneDrive's reparse-point chain was rejected by the ZIP reader. LocalAppData also
failed canonical-path checking because the desktop app redirects it into its
package cache. The native user-home evidence folder passed unchanged path/ZIP
checks. Credentials remain in the designated personal Desktop directory. Failed
acquisitions produced no accepted proof; no path or ZIP checks were disabled.

A separate staging2-only private build profile was prepared beside the existing
Desktop profile, preserving its credentials/settings and changing only the image
tag and source revision. The canonical captured-source Compose build was started
for `mofacts-local/mofacts-mini:staging2-630eabdb`; its result is still pending at
this checkpoint. No additional Meteor integration was invoked.

The next decision is publication transport. Existing production instructions use
Docker Hub `ppavlikmemphis/mofacts-mini`; staging2 has used local image archives.
The approved release-proof shape requires a real published manifest/index and its
config association. Phil was asked whether to use a separate public Docker Hub
repository `ppavlikmemphis/mofacts-staging2` with the existing sign-in, or discuss
private-registry storage first. No image was published or deployed, and no host
receipt was installed. Phase 0 remains open. These follow-up notes remain local.

## Docker integration selected; shared-engine restart decision pending (2026-11-03)

Phil brought Docker Desktop's WSL Integration page onscreen. The visible page
showed default-distribution integration disabled, `Ubuntu-JEDM` disabled, and
`Ubuntu-MoFaCTS` disabled. Selected only `Ubuntu-MoFaCTS`; the page now presents
**Apply & restart**. It has not been applied. Existing local JEDM containers and
the MoFaCTS development stack share that engine, so the restart can interrupt
their current work. Phil was asked to approve the actual restart or defer until
local JEDM work is idle. No Docker restart or staging2 deployment occurred.

Bounded pre-restart container/image identities and startup/health observations
were saved in the already approved personal Desktop credential/recovery directory;
no container environments or database records were retained. The dedicated Linux
checkout's supplemental digest was rechecked and still matches CI. Full capture
awaits the applied integration and verified Docker engine identity. Source-digest
rules and existing verification gates remain unchanged.

## Dedicated Linux environment created; Docker UI integration pending (2026-11-03)

Phil approved a separate `Ubuntu-MoFaCTS` WSL environment after discussing the
effect of adding release tools to `Ubuntu-JEDM`. WSL's installed version does not
support `--install --name`; that invocation printed usage and made no installation.
The documented WSL import route then created the named environment from Canonical's
official Ubuntu 24.04 amd64 WSL root filesystem, with its published SHA-256 checked
before import. Its storage is under the operator's LocalAppData MoFaCTS directory.
`Ubuntu-JEDM` remains the default distribution and was not modified for this setup.

Installed official Node 24.22.1 for Linux x64 under `/opt`, verified against the
official SHA-256 `6c172a9ab6718f7b801fb5a7bd486af2ee5e32758086a04b84fcce2aa77095e6`.
Node 24.22.1 and npm 11.19.1 passed checks under the dedicated `mofacts` user.
That user is the new environment's default; only the new distribution was
terminated/restarted to verify this. No additional Meteor invocation occurred.

A clean Linux Git checkout of tested revision `630eabdb` on branch `main`, under
`/home/mofacts/releases/git-630eabdb`, has a clean working tree and supplemental
digest `b5f9d7c2e8575454d37cb37623869fd7889b04e9d736e5ec8f34656ca7759814`,
matching CI. The earlier Linux archive comparison differed and was not accepted.
The source-capture guide now requires a clean Git checkout for this comparison.
Full build-source capture and accepted CI acquisition remain pending Docker access.

Docker Desktop's existing JEDM containers remained running with unchanged uptime.
No Docker engine restart, integration setting change, JEDM package/configuration
change, staging2 release or receipt installation was performed. Desktop automation
could read Docker's accessibility controls but failed with `coordinate input
geometry is unavailable`; reselect/activate/Raise did not recover a visible target.
Phil was asked to bring Settings > Resources > WSL Integration onscreen and reply
ready so only `Ubuntu-MoFaCTS` can be selected reliably. Integration remains pending;
no unsupported settings-file edit or alternate Docker bridge was introduced.
These setup notes are local/uncommitted. Unrelated working changes remain preserved.

## Audit batch published; CI passed; Linux release-setup decision reached (2026-11-03)

Phil authorized publication of the reviewed batch and canonical staging2 profile,
one fresh Meteor integration run, and continuation to the next decision point.
Published MoFaCTS `630eabdb9f9a9ffe8d1f013f0d7eba112864ee07` on `main` and
config `9a35460cecf6b403e5ab7359d3d2a7a10574cc1d` on its existing `master` branch.
Commit hooks passed. Unrelated working changes in both repositories were preserved.

[CI 41702322064](https://github.com/memphis-iis/MoFaCTS/actions/runs/41702322064),
attempt 1, job `126148511434`, passed. This consumed the single authorization;
there was no rerun. Meteor outcomes were **975 server passed / 15 pending** and
**1,237 browser passed / 7 pending**, with zero failures. Lint, application/vendor
typechecks, Phase 0/capture/application contracts, source protection/binding,
canonical Compose amd64 image construction, image source/runtime identity,
standalone-Mongo rejection, Change Streams startup/health and cleanup passed.
[Security 41702321872](https://github.com/memphis-iis/MoFaCTS/actions/runs/41702321872)
passed all four jobs, including the native Linux host-auditor contracts.

Artifact metadata observed: source `13263439675`, 177548 bytes, ZIP SHA-256
`52f078dad7dd865b4cc7bbcd19cf8be639655a57a2c4bbd3461d12e856d2edcd`;
image `13264052735`, 604 bytes, ZIP SHA-256
`b007fa83df3243c8d968063bfe2f607617e52ec8dd1d4752f3c898a363e1d1df`.
Both expire 2026-11-17. The source artifact was downloaded for bounded progress
inspection; this is not accepted acquisition or release qualification.

A separate source-only capture used a committed Git archive, excluding unrelated
working changes, and passed the existing local capture/verify-tests checks.
However its identity differs from CI: Windows snapshot
`983dd741210c731022dccb04ca16c05934eaef38cfb598d01a1b4e4cafa571d3`,
CI snapshot `cffa1f80f3c637fef52adcc12e6b3289cc9be860d18f451b2ed6c464481705fb`.
The test-input contract digest agrees, while supplemental digests differ.
Native Docker tar inspection confirms ordinary Windows-source files such as
`Dockerfile` enter Docker as mode `0755`; Git records that file as `100644`.
Windows filesystem inspection reports mode `0666`. Passing the Windows round trip
does not establish a match with Linux CI. No digest was substituted, no acquisition
was accepted against conflicting source, and no application candidate was deployed.

The next decision is a Linux release/capture environment. Existing WSL distro
`Ubuntu-JEDM` has Git and a Docker CLI, but no `node` executable and no Docker daemon
connection (`/var/run/docker.sock` is absent). Recommended: approve the pinned Node
runtime plus Docker Desktop integration for that existing distro, then run the
existing capture workflow with Linux source modes. The earlier Node-only question
was superseded by this complete prerequisite question. `AGENTS.md` requires explicit
approval for the new runtime dependency. Neither prerequisite has been installed or
enabled, and no source-digest rule has been changed.

Repeated read-only staging2 preflight confirms the retained `a3155584` image/config
ID, healthy HTTPS 200 and Node 24.15.0. Protected audit configuration, forced-command
entry point, receipt and receipt tooling remain absent. The approved host setup and
current-release/receipt qualification will resume after the Linux-source decision
and matching evidence; production and older staging remain excluded. Phase 0 is open.

## Explicit Sidecar absence implemented locally; publication and qualification pending (2026-11-03)

Phil selected keeping the optional database-tooling Sidecar absent on staging2
and explicitly auditing that condition. The controlling decision is recorded in
the plan. This authorizes the absence contract; it does not establish successful
host installation, actual absence, a current qualified release or a completed
Phase 0 gate.

The local correction requires `MOFACTS_SIDECAR_EXPECTED_STATE=absent|configured`
in the protected configuration, without an inherited or inferred default. The
existing Sidecar username remains required and distinct from app/audit users.
Absent mode requires its password and role unset/empty and checks both the
reserved principal and actual host/container evidence. It must reject known
helper containers even if stopped or unpublished, reserved endpoint declarations
or publications including host remapping, and relevant TCP/UDP listeners even
on loopback. Configured mode retains genuine credential/scoped-role verification
and the existing zero-or-two-loopback listener contract; it is not uptime proof.
Metadata command/query failures and malformed or over-bound inventory remain
`ERROR`. Observed unexpected presence or permissions remain `FAIL`; no omitted
authentication receives a fabricated connectivity exit code or passing result.

The modern app-role correction uses the single deployment-owned definition in
`deploy/mongodb/read-default-concern-role.json`. It requires the exact app
database role plus `admin.mofactsReadDefaultConcern`, and verifies the latter's
one cluster `getDefaultRWConcern` action with no inherited roles. The observer
does not invoke provisioning or mutate roles. Its historical `ADMIN_USER` setting
needs only `viewUser` on the app database and `viewRole` on `admin`, without
collection data or user-management permissions.

Matching installation guidance now includes root-owned mode-0644
`host-sidecar-policy.jq`, `host-mongo-roles.js` and the shared role-definition JSON,
in addition to the existing policies and host command. All protected settings
are cleared before reading the configuration. Configuration and executable
policy files require exact ownership/mode, a single regular non-symlink file,
and protected ancestors. Mongo reads have bounded execution times. Oversized,
NUL-bearing, malformed or contradictory metadata cannot become passing evidence.

Verification used pinned Node **24.22.1**:

- Full application typecheck and lint passed; lint still covers **323** security
  surfaces. Its first run found two new-test formatting errors; both were
  corrected before the final passing run.
- Final source-security suite: **61 passed / 6 platform skips / 0 failed**.
  The skips are five standalone Linux jq cases and the hosted root-fixture
  wrapper. The actual root Bash/jq fixture was separately executed on staging2:
  **54 cases passed**, using synthetic commands under temporary root-only paths,
  SHA-256-verified source transfer, and no installed-tooling or live-data changes.
  Cases include absent/configured modes, stopped/unpublished/remapped helpers,
  failed observations, exact role/exit interpretation, omitted absent-mode
  authentication metrics, inherited settings, byte bounds, symlinks, hardlinks,
  writable ancestors and policy-file permissions.
- Phase 0 qualification tests: **138 passed / 7 existing platform skips**;
  source-capture tests: **92 passed / 6 existing platform skips**. Runtime image
  capture roots and Dockerfile wiring remain unchanged. The whole Mongo source
  directory mount already includes the adjacent role JSON. The batch does not
  import or depend on the unrelated untracked replica-init test.
- A separate live read-only preflight inspected **4** containers, with **0**
  helper containers, endpoint declarations/publications or port-8931/8932
  listeners. The actual Mongo observer ran under mongosh using the existing
  protected administrative connection for this preflight only. It returned
  `sidecarUserAbsent:true` for reserved principal `mofacts_sidecar`, and
  `appRolesExact:false`, `readConcernRoleExact:false` for the retained older app
  installation. This is expected evidence that the modern role requirement is
  still unmet, not a passing full host audit. No account or grant was created,
  and no raw credentials, database records or container environments were retained.

Publication is the next boundary: this batch and the accepted canonical staging2
profile remain local/uncommitted. `AGENTS.md` requires explicit commit/push
permission and one fresh authorization for the next Meteor integration run.
After those checks pass, resume the protected-reader/receipt and current-release
qualification gates. No protected host tooling, app release, UFW cutover or new
Meteor execution occurred in this correction. Prior infrastructure edits and
unrelated application/config/wiki working changes remain preserved. Phase 0 is
still open.

## Staging2 private access and Apache/Certbot setup verified (2026-11-03)

After Phil completed enrollment and requested continuation, actual host/client
observations confirmed the single `mofacts-staging2` node online with only
`tag:staging2`. Its SSH host key matched the previously saved public-route pin.
Fresh operator SSH succeeded through MagicDNS and through private IPv6, using
that pin rather than trusting a newly scanned key. Tailscale SSH, accepted
routes/DNS replacement and exit-node advertising remain disabled. Production and
the older staging host were not changed.

The approved Apache/Certbot operation is complete for the existing application
image. Ubuntu packages are Apache **2.4.58-1ubuntu8.17**, Certbot **2.9.0-1**, and
the matching Apache plugin. Apache owns public HTTPS with a valid staging2
certificate; its packaged renewal timer is enabled and active, with a scheduled
next trigger. The actual packaged command includes
`--no-random-sleep-on-renew`; the legacy cron entry excludes systemd hosts, so no
second renewal schedule was added. The native renewal dry-run succeeded through
the Apache authenticator/installer. Both virtual-host files remained byte-for-byte
unchanged through that test, and the certificate key is root-owned mode 0600.
Caddy is stopped and disabled for boot; its prior configuration, TLS state,
service unit/drop-ins and enabled/active state remain in protected recovery
storage. The accepted new host configuration also has a root-only archive with
successful checksum read-back. No Caddy private key was copied into Apache.

Preflight identified that the existing app lacked `HTTP_FORWARDED_COUNT`. A
staging2 runtime overlay now supplies the documented single trusted proxy hop.
Before recreation, the resolved base Compose image and every declared app
environment value matched the running container; comparison proved the overlay
changed only that setting. Supported Compose recreated only the app with
`--no-build --no-deps --wait`, preserving the exact image and existing data.
The running image remains `a3155584`, config ID
`sha256:5eadcf85e2ec98e9a2e7bf594f440896c45451315da223f5bd8dbb6b5d865c20`;
no newer application candidate was built or deployed.

The accepted canonical profile is in `C:\dev\mofacts_config\staging2`, with the
matching runtime overlay installed alongside the existing hosted base Compose.
The HTTPS site preserves staging2's actual CSP/HSTS values, including its existing
instructional-resource origins. Apache's late response-header expression retains
an application-owned stricter CSP, with exactly one header. An explicit HTTP Host
guard rejects other hostnames before proxying. The existing WebSocket mappings
precede `/`, and the ACME challenge exclusion remains owned by certificate
renewal. Global hardening is maintained in the existing `security.conf` owner;
the server-name file no longer duplicates those settings.

Executed acceptance:

- Six isolated native Apache cases passed: ordinary 200, strict-policy 200 and
  404, upstream 502 without CSP, local 404, and wrong-Host 421. Each returned one
  expected CSP, and the wrong Host/local error did not contact the synthetic
  upstream. Both temporary loopback fixture listeners were removed.
- External pinned-Node probes passed valid HTTPS health **200**, exact existing
  CSP/HSTS, HTTP **301** to the intended HTTPS origin, and wrong HTTP Host with
  correct TLS SNI **421**. Certificate validation remained enabled.
- Both real public `/websocket` and SockJS WebSocket routes upgraded over valid
  TLS. The server-side checks also verified their WebSocket accept digests.
- Chrome rendered the sign-in page with semantic email/password fields and no
  captured CSP or WebSocket errors. No credentials were entered. Authenticated
  learner/media/provider behavior was not repeated in this infrastructure-only
  operation and is not claimed as fresh acceptance.
- Apache configuration tests, native renewal dry-run, package renewal lifecycle,
  private management access and final app health passed. No Meteor invocation
  was performed; its last single authorization remains consumed by the passing
  `b5dc39c0` CI run recorded below.

Preparation failures were retained rather than relabeled: an Apache package hook
attempted to bind Caddy's occupied ports, leaving a stopped/disabled failed unit
while Caddy continued returning 200; that state was reviewed and reset before
activation. The isolated fixture initially raced its upstream startup and was
corrected with bounded readiness. Verification assumptions about a hidden Certbot
flag/package command and the external probe's TLS SNI were corrected against the
actual version/behavior. An external version-header check found the packaged
security file overrode an earlier duplicate; settings were moved to their owner
and the duplicate removed. Final native/external checks passed with no relaxed
policy, alternate runtime or disabled certificate validation.

At this infrastructure checkpoint, the remaining decision was Sidecar policy.
Staging2 had no genuine optional database-tooling Sidecar service/identity, while
the auditor required its credentials even when the helper was absent. Phil
subsequently approved explicit audited absence, as recorded above. No unused
Sidecar credential was fabricated and no check was
silently skipped. The modern application's exact read-concern role correction is
also required before a new release/full host audit; the existing read-only
permission must not be removed to satisfy the outdated one-role predicate.

Protected host-reader credentials/configuration, receipt tooling, matching
current release/source/host proof and the firewall cutover remain incomplete.
UFW remains inactive and public maintenance access remains available until both
private operator and restricted audit access have been proved. This does not
close Phase 0. This operation's public notes and canonical staging2 profile are
local/uncommitted; unrelated application, config and wiki edits remain preserved.

## Hostname batch passed; staging2 enrollment pending operator handoff (2026-11-03)

The approved hostname correction and audit notes were committed/pushed as
`b5dc39c0b13347024accdd276e71cf7ac65542eb`. The exact commit's
[CI 41649356781](https://github.com/memphis-iis/MoFaCTS/actions/runs/41649356781)
and all four jobs in
[Security 41649357129](https://github.com/memphis-iis/MoFaCTS/actions/runs/41649357129)
passed on attempt 1. This consumed the single fresh Meteor authorization; no
retry or second invocation occurred. Hosted results: **975 server passed / 15
pending**, **1,237 browser passed / 7 pending**, harness **26/26**, Phase 0
**145/145**, capture **98/98**, source-security **44/44**, zero native skips or
failures, and **323** classified surfaces. Canonical Compose amd64 image
construction, embedded/tested source matching, runtime/ABI checks, standalone
Mongo rejection, Change Streams health, source protection and cleanup passed.
These checks do not qualify or deploy a workstation/staging2 release image.

Observed artifact metadata from that exact run/attempt (not downloaded or
acquired as an evidence bundle): source artifact `13236283794`,
`source-observation-41649356781-1`, ZIP digest
`038f4efe08cf80c90cfca07bb9388203bed68bc48940878038a33639d51af0d5`;
image artifact `13237766403`, `image-observation-41649356781-1`, ZIP digest
`2cb66c83bc423417b21d06cc8edb83a2f7df3ec137124d781322ee2c9e2ebaf0`.

After the shared policy save, actual private TCP 22 connectivity from the
expected PC source to the existing production node succeeded over both IPv4 and
IPv6. No production shell command, configuration or account change was made.
The native policy assertions cover the retained CI path; no additional
production audit workflow was dispatched. The node named **Elric** is this
operator PC and remains necessary for the approved private management paths;
it is not a retired server to remove.

The official Tailscale Ubuntu Noble stable repository supplied staging2 package
**1.104.5**. Repository/key files were absent before installation, protected
recovery checksums passed, and the daemon is active. Its current backend is
`NeedsLogin`: enrollment requested private name `mofacts-staging2`, only
`tag:staging2`, ordinary OpenSSH, no accepted routes/DNS replacement or exit-node
advertising. The one-time enrollment URL/output is retained only in protected
server state and the designated OneDrive credential directory, never in this
record. The browser enrollment flow requires operator authentication; its tab is
handed back after Phil reported automation interfered with manual sign-in. No
successful enrollment, actual node tag or private staging2 login is claimed.
Public SSH, Caddy, UFW and the application were unchanged; HTTPS health is 200.

Phil also explicitly approved Certbot and its Apache integration for certificate
issuance/automatic renewal. That approval persists; installation has not yet
occurred. A private Apache candidate preserves staging2's actual CSP/HSTS rather
than dropping its existing instructional-resource origins through a different
host's template. It has not been installed or syntax/runtime qualified.

A further bounded source-compatibility observation is recorded before any app
upgrade: existing staging2 has one scoped `readWrite` app role and no custom
read-concern role. Current canonical provisioning adds the exact read-only
`admin.mofactsReadDefaultConcern` role, while the old host audit requires exactly
one app role. A modern release therefore needs a maintained role-contract
correction before claiming full host acceptance; do not remove that required
runtime permission to satisfy the old predicate. No database user/role was
changed by the read-only prerequisite probe. Protected receipt installation and
release/source/host proof remain incomplete; Phase 0 remains open.

## Tailnet partition and hostname publication authorized (2026-11-03)

Phil approved saving the reviewed staging2 isolation policy, then continuing the
already authorized server setup. He also explicitly approved committing/pushing
the hostname correction and audit notes and one fresh Meteor integration CI
execution. This supersedes the pending-permission checkpoint below. The one CI
authorization is reserved for the push-triggered combined workflow; no dispatch,
retry or second Meteor invocation is included.

The initial native Tailscale save rejected the draft's positive assertions that
paired explicit IPv4 sources with IPv6 destinations and vice versa. Read-back
confirmed the old policy remained active. The assertion correction tests each
explicit address family separately and retains all 12 TCP/UDP cases, both
address families, and tag-based cases. The two grants, SSH stanza and tag owners
are unchanged from the approved proposal. The rejected original and corrected
candidate are retained separately in the designated OneDrive directory. No
rejected candidate was treated as applied or passing.

The corrected policy was accepted and retained by Tailscale. A fresh server
read-back, parsed after Tailscale's formatting, matched the entire corrected
candidate including both grants, unchanged SSH rules/tag ownership and all
12 assertions. The separate Tests view lists the retained corrected cases.
Exact accepted policy text and a screenshot of that view were saved beside the
original/candidates in the designated OneDrive directory. This is native policy
acceptance, not staging2 enrollment or proof of its actual tag/SSH/firewall state.

## Production-like staging2 setup approved; recovery state preserved (2026-11-03)

Phil approved the expanded setup recommended after the failed conditional
preflight below, and selected the existing Tailscale network already connected
on this PC. The scope includes Apache/private management, dedicated restricted
audit access and protected configuration, necessary scoped database audit access,
and a verified staging2 release with retained evidence. Production, the older
staging installation, new spending and unrelated access remain excluded; fresh
single-use Meteor and explicit commit/push boundaries remain in force.

Read-only reinspection confirmed Ubuntu 24.04/amd64, about 3.7 GiB RAM and
65 GiB free disk. The app still runs the previously observed `a3155584` image,
healthy, with HTTPS `/health` **200**. Compose project `staging2` uses
`/opt/mofacts/deploy/docker-compose.yml`; the app publishes exactly
`127.0.0.1:3000`, and MongoDB/Redis publish no host ports. UFW is inactive, and no
dedicated MoFaCTS audit account was found. Apache, Tailscale and Certbot are not
installed on the server. The PC's existing Tailscale connection is online with
MagicDNS enabled; that does not establish server enrollment, plan entitlement or
appropriate access rules.

Before changing services, the deployment owner preserved the prior app image
and host configuration in a root-owned mode-0700 recovery directory. Its image,
configuration and identity archives are mode 0600; checksum read-back passed.
Configuration includes the existing Caddy TLS state, private app inputs, Compose,
SSH and UFW files. These bytes remain protected on staging2; no private values or
database records were copied into local diagnostics. A bounded recovery index
was saved in the designated personal OneDrive Desktop credential directory.
This is preservation of the existing usable state, not a restore rehearsal or a
qualification of the old release. The application/proxy/firewall remained
unchanged and health stayed **200**.

The maintained auditor hardcodes the production public hostname in its Apache
check. A narrow local correction now requires `MOFACTS_PUBLIC_HOSTNAME` in the
protected configuration and clears any inherited value before sourcing that
file. One Apache policy follows the existing AWK policy-file pattern: it validates
bounded lowercase DNS syntax and compares the hostname and enabled-site path
literally. Environment carriage avoids AWK backslash decoding. Missing/invalid
identity fails through the existing configuration `ERROR` path; there is no
default. Control IDs and report field names are unchanged. Template, installation
guidance, source-capture input selection and regression tests were updated.
Existing hosts must set the explicit hostname and install the new policy before
upgrading the auditor. No production file was changed.

Independent source review found no blocking issue. This correction preserves the
existing single-vhost Apache output contract; it does not add detection of every
extra active HTTPS vhost elsewhere. The local checks do not establish actual
Apache routing or full restricted-reader acceptance on staging2.

Local verification under pinned Node 24.22.1/npm 11.19.1 passed: full application
typecheck and lint (**323** classified surfaces), source-security **44/44** with
zero skips, supplemental source-input tests **14 passed / 1 existing Linux-only
skip**, Phase 0 **138 passed / 7 platform-specific skips / 0 failed**, host-script
Bash syntax and diff whitespace checks. The pending supported CI run must cover
the Linux-only cases; no fresh Meteor run is authorized by the setup approval.
The correction and audit notes remain uncommitted. Publication requires explicit
commit/push permission and fresh single-use Meteor authorization because a code
push triggers the combined CI workflow. Only reviewed committed tooling may be
installed; this local correction has not been transferred to staging2.

Phil completed the Tailscale browser sign-in. The console shows the existing PC
and production server, with their IPv4/IPv6 identities independently matched to
the local client. Its current Personal plan displays 1/6 seats and 0/50 included
tagged resources; no purchase or plan change was made. This is the observed
account capacity, not an executed enrollment.

The live policy contains a blanket `*` source / `*` destination / all-protocol
grant. It would include a newly tagged staging2 host. A narrower grant alone
would not restrict the blanket grant: Tailscale grants are additive. Enrolling
staging2 in that state would undermine the selected isolation boundary. No
enrollment, key creation or live policy save was performed.

A concrete replacement is prepared as an **unsaved** console draft. It preserves
all current connectivity among the verified PC and production IPv4/IPv6
identities and the existing `tag:ci` runners, then permits only the PC's addresses
to initiate TCP 22 to `tag:staging2`. There is no grant from staging2 to those
existing identities or from production/CI to staging2. The existing SSH stanza
and `tag:ci` ownership are preserved; the new tag has the same existing owner.
This avoids silently narrowing production/CI behavior during staging2 setup.
New identities outside those sets would require explicit grants.

The complete previous policy text, candidate JSON and preview screenshot are
saved in the designated OneDrive Desktop credential directory, outside the
repository. The candidate contains 12 TCP/UDP assertion cases covering preserved
IPv4/IPv6 paths, PC-to-staging2 SSH and denied private cross-target/service paths.
Its editor read-back matched the saved draft exactly and the console displayed
the changes preview. These assertions have **not** been reported as executed or
passed by Tailscale; server acceptance and live reachability remain pending.

Independent static review found no blocking issue in the complete candidate.
Enrollment acceptance must verify staging2 has only `tag:staging2`: assigning it
`tag:ci` would put it into the preserved production/CI group and violate the
selected boundary. No additional node tag is approved by this proposal.

This is the next decision point: approve the specific shared-tailnet partition
before Save. It affects a policy also used by production, even though existing
production paths are intended to remain unchanged. Retain the prior policy for
recovery and prove existing production/CI connectivity plus new private operator
access after any authorized cutover. Ordinary OpenSSH and its forced audit-key
boundary remain the selected staging2 SSH path. Do not enable a separate
Tailscale SSH authentication path as part of this setup.

The console draft is left open for review. The earlier commit/push and fresh
Meteor-run request is still pending; the sign-in reply did not authorize those
actions. No server package, account, permission, audit configuration, receipt
tooling or release candidate has yet been installed. Phase 0 remains open.

## Authorized staging2 preflight stopped before installation (2026-11-02)

Phil authorized staging2 preflight and receipt-tool installation/testing only if
the documented prerequisites pass, with continuation to the next decision point.
Read-only SSH used the existing deployment identity from the designated personal
OneDrive Desktop folder and strict verification against its saved host key. No
new credential, key, account, permission, host file or service was created.

The actual application is healthy: HTTPS `/health` returned **200**; Docker
reports the `mofacts` service in Compose project `staging2` running and healthy.
Its image is `mofacts-local/mofacts-mini:staging2-a3155584`, Docker image ID
`sha256:5eadcf85e2ec98e9a2e7bf594f440896c45451315da223f5bd8dbb6b5d865c20`,
with revision `a3155584ca26bbd03b83a123f9852aeddaa29a50`, platform linux/amd64
and Node **24.15.0**. This was discovery of the actual container, not a substitute
for the missing protected selector and not an OCI/config-mapping qualification.

The protected receipt prerequisites did **not** pass:

- `/etc/mofacts` is root:root mode 0700, but
  `/etc/mofacts/security-audit.conf` is absent. There is no existing protected
  `MOFACTS_APP_CONTAINER` selection for this tooling.
- `/etc/mofacts/release-receipt.json` and its lock are absent. Both receipt helper
  files, their `/usr/local/libexec/mofacts-security-audit` directory and
  `/usr/local/sbin/mofacts-host-exposure-audit` are absent.
- Docker, jq, stat and SHA-256 tools are available. Caddy is active; Apache and
  Tailscale are not installed. The reviewed full host-audit template expects an
  Apache HTTPS site and private-management configuration, in addition to scoped
  database/Redis settings. That compatibility cannot be silently assumed.
- The desktop `mofacts-staging-deployment.json` identifies the **older staging**
  hostname and is awaiting acceptance; it was excluded. The staging2-specific
  `deployment-status.json` still identifies `e3029421`, not the running `a3155584`
  image. Its a315 notes match the actual Docker image ID but do not supply the
  current acquisition-record references. No accepted matching release carrier
  with the independent source/evidence prerequisites was identified in these
  designated records.
- Exact-commit historical [CI 37917879685](https://github.com/memphis-iis/MoFaCTS/actions/runs/37917879685)
  and [Security 37917879795](https://github.com/memphis-iis/MoFaCTS/actions/runs/37917879795)
  passed on 2026-10-09. The CI artifact list now has **zero retained artifacts**;
  that historical success does not supply the new source/image acquisition
  bundles or an independent current workstation observation.

Installation, receipt projection/publication, mismatch testing and recovery
mutation were not attempted: their pre-write gates are unmet. No protected
configuration contents, container environments, SSH keys or learner records were
copied or logged. Read-only output was limited to allowlisted identity,
ownership/mode/link/size/digest and tool/service/health summaries. No Meteor
integration run, build, image publication or deployment occurred. Unrelated
working changes remain preserved.

The next decision is expanded staging2 audit setup, not permission to bypass a
receipt check. The approved rehearsal assumed an existing protected audit
boundary; creating one entails new persistent security configuration/access,
and the actual Caddy/public-management environment needs an explicit compatibility
decision before reusing production-specific host checks. Matching accepted
release/source evidence also needs to be established for the actual test image.
Do not install a minimal substitute configuration, fabricate old metadata, use a
production record, or treat CI's smoke image as staging2 proof. Phase 0 remains
open; the conditional installation authorization did not activate.

Proposed next scope (not approved): make staging2 a production-like security
test target, with the production proxy/private-management arrangement, dedicated
restricted audit identity/key and sudo binding, root-only audit configuration,
necessary scoped database audit access, and a current verifiable staging2 release
while preserving the usable prior image/configuration. This keeps one maintained
host-audit path. Account/access/cost prerequisites must be verified before their
operations; no new spending is authorized by this recommendation.

Keeping Caddy is an alternative design requiring explicitly scoped maintained
Caddy-compatible host auditing. Apache/Tailscale are not requirements of the
standalone receipt parser/installer; they are assumptions of the full host auditor
used by the approved restricted-reader flow. That auditor returns before emitting
`releaseReceipt` when its required configuration is incomplete. A new receipt-only
SSH route or minimal selector-only config would be a different access contract,
not successful execution of the approved rehearsal. No such route was created.

## Candidate preparation published and verified; staging2 rehearsal ready for approval (2026-11-02)

Phil confirmed commit/push and CI for the candidate-preparation batch. It is
committed/pushed as `d87eabc7647bb8e955429348d8a469b1862746d0`; manifest,
lint-staged and staged-secret hooks passed. The exact candidate's
[CI 41553749307](https://github.com/memphis-iis/MoFaCTS/actions/runs/41553749307)
and all four jobs in [Security 41553749287](https://github.com/memphis-iis/MoFaCTS/actions/runs/41553749287)
passed. This consumed the single fresh Meteor authorization, with no retry or
second invocation and one canonical Compose application compilation.

Hosted results: **975 server passed / 15 pending**, **1,237 browser passed /
7 pending**, harness **26/26**, Phase 0 **145/145**, capture **98/98**, zero hosted
skips. The new Meteor parity case explicitly retained the image-acquisition
locator while preserving the earlier observation-only form. Full app/vendor
typechecks, lint, protected-source checks, image observation, ABI/runtime checks,
standalone-Mongo rejection, replica-set health and cleanup passed.

Published artifact metadata observed for that exact commit/run/attempt:

- Source `13192614690`, `source-observation-41553749307-1`, ZIP digest
  `6c813962c3fd641ec7c55502cd19128daea44636989afcc76a761159f8b817d3`.
- Image `13194555561`, `image-observation-41553749307-1`, ZIP digest
  `0c66d2b600a7cb27990bce96795d34c168c1338f5fa6c872269b1b8218dec798`.

This turn did not repeat the prior live acquisition/preparation probe or capture
an independent workstation release candidate. The passing hosted fixture suite
and prior exact-byte live probe remain distinct evidence; neither qualifies a
release or supplies staging2's actual image identity.

Continuation prepared and independently reviewed the concrete
[staging2 rehearsal plan](../deploy/security-audit/release-records.md#staging2-rehearsal-prerequisites-and-procedure).
It reuses prepare/store/history/project/install/read owners and retains existing
interruption/history fixtures instead of repeating their covered faults on the
live host. Its actual-host acceptance focuses on real identity, protected file
ownership, restricted-channel output, rejection without replacement and recovery.
Preflight must identify suitable actual staging2 metadata and independent source
evidence before writes; CI smoke images, production records and synthetic probe
records cannot substitute. Unexpected customization or unsafe ownership stops
execution. No new credential, permission, service or container selector is
proposed. Only allowlisted identity/permission/hash summaries may be retained;
prior receipt/tool bytes stay in owner-protected recovery storage.

The proposed host tooling is pinned to reviewed source at `d87eabc7`:

- `deploy/security-audit/release-receipt.sh`, 4,959 bytes, digest
  `74643c30068d7d126bad6f510e2296d2f7c6ed871d0bb6559510d313a6fa840c`.
- `mofacts/scripts/security-audit/qualification/releaseReceipt.mjs`, 2,700 bytes,
  digest `bf1265cbe40573f7023ba06e2c50b8f4a259ddd6f83bc2fbf03c478eb6563199`.
- `deploy/security-audit/host-exposure-audit.sh`, 28,057 bytes, digest
  `d83daf7f8df05872209b2e45c6a3168cfa874a277d9ac54b8b2c8eb25c7c92e5`.

No staging2 preflight, protected installation, command-sheet/authoritative-record
write, registry publication or deployment ran. No new architectural choice was
identified: the next boundary is explicit operational approval for staging2's
protected preflight/install/read rehearsal, subject to its stop conditions. The
standing staging2 lifecycle permission does not itself authorize protected-host
installation. AWS recovery setup and Phase 1/catalog activation remain separate.
Phase 0 remains open.

These outcomes and the reviewed plan are a documentation-only follow-up to the
tested code candidate; its commit skips CI to avoid an unauthorized additional
Meteor invocation. Unrelated staging/Mongo/SPARC and wiki work stays preserved.

## Candidate-preparation publication and one Meteor run authorized (2026-11-02)

Phil explicitly confirmed committing/pushing the reviewed candidate-preparation
batch and running CI. The single fresh Meteor authorization is available for the
new candidate and is not an authorization to retry. Only this batch's intentional
changes are included; unrelated working changes stay preserved. Exact committed
identity and CI/Security outcomes will be recorded after execution. No release
record write, protected installation, image publication or deployment is implied.

## Image helper passed; release-evidence candidate preparation continued locally (2026-11-02)

The authorized image helper is committed/pushed as
`39faaebef1cdc37613981b22ae4f16d2caf5c948`. Manifest, lint-staged and staged-secret
hooks passed. [CI 41541002426](https://github.com/memphis-iis/MoFaCTS/actions/runs/41541002426)
and all four jobs in [Security 41541002444](https://github.com/memphis-iis/MoFaCTS/actions/runs/41541002444)
passed. One Meteor invocation and one canonical Compose application compilation
ran, without retry or another invocation.

Hosted results: **974 server passed / 15 pending**, **1,237 browser passed /
7 pending**, harness **26/26**, Phase 0 **138/138**, capture **98/98**, zero hosted
skips. Full app/vendor typechecks, lint, source protection, image observation,
ABI/runtime checks, standalone-Mongo rejection, replica-set health and cleanup
passed. These results apply to the committed helper, not the continuation below.

Continuation completes a local opt-in candidate-preparation draft, without
changing the production writer or writing release authority:

- A V2 image observation reference hashes exact statement bytes, while the
  preserved image bundle is named by its acquisition-record hash. The raw
  observation reference alone could not locate the bundle. A bounded optional
  `ciImageAcquisitionDigestSha256` now supplies that locator; it requires the raw
  observation reference. Both have explicit distinct roles, with no new index,
  rekeying, storage owner or retention policy. Older V2 forms, six/eight-field
  records and V1 parsing/goldens remain unchanged. Review treated this as routine
  completion under controlling decision 9, not a new user policy choice.
- `deploy/prepare-release-evidence.ps1` and its Node owner accept a fresh candidate
  without existing qualification, acquire through the existing fresh collector,
  bind full identity and exact source/image bytes, and emit only bounded candidate
  JSON. Inputs remain unchanged. Existing proof is rejected, not migrated or
  stripped. Actual deployment/image fields are preserved; no workstation tuple
  is invented and no storage/project/install action is called.
- Local tests: Phase 0 **144 passed / 1 hosted-only skip** (145 total), capture
  **94 passed / 4 hosted-only skips**, source-security **41/41**, full app
  typecheck and lint passed, with the unchanged 323-surface contract. Independent
  review found no remaining correctness/security blocker. One new shared Meteor
  parity case is prepared but has not run; no second invocation was authorized.

The actual new artifacts were acquired and linked using the real PowerShell
wrapper and existing stored sign-in. The input was an isolated synthetic
eight-field candidate, with the hosted run's saved source observation and local
module inventory. Independent assertions verified all eight fields unchanged,
both bundle locators resolvable, no actual workstation tuple, proof classification
`incomplete-unqualified` and identity evaluation `ERROR/proof-unavailable`.
This does not independently capture/attest current dirty workstation source or
establish release qualification. Evidence remains ignored under
`tmp/ci-helper-evidence-41541002426`.

- Source artifact `13185643183`, ZIP digest
  `c9ffbb952dcec73bb0b5c514d9cd4d2ecd9ac34fcab20f23d8553a0e7413c1e7`.
- Image artifact `13185867970`, ZIP digest
  `dced56e91b4a232a1a931a2b66f2cb34ce0c2485bf928bcfe145b27a83b54a2f`.
- Source-acquisition digest
  `20353a18b2f774a00859cedcc3f3f004ea4c4de5ca47e4a775e8f5c89d659288`;
  image-acquisition digest
  `abca16d4f5d8df1159e4af4de3ed393e40c662aa5b893448a4e876639a28a514`;
  exact image-observation digest
  `2817b3f2874cd7b46a886e60a7866dd1ff97517c62d3f44230d87a715d0e7f0a`.
- CI image config ID
  `sha256:dd72f063aa3627895d1848b97c1ea32b36dfe0cb801ce39242ad01d948d67544`,
  source snapshot `e43b9c56b42e28691ac6aaac171a03dc7fa9ce5dfe49e9f568f404a36d3db959`;
  joined source-evidence digest
  `953d70ef5cf4032f86dc2e4e59ac3dc41ab0e10f05e34068027af8c212ec5a07`.

Two initial fixture-admission checks failed before acquisition: an untagged
synthetic image and, after fixing that fixture through PowerShell conversion,
a timestamp whose fractional representation was coerced away. Only the synthetic
input was corrected; parser checks were not relaxed. Public preparation guidance
now preserves emitted JSON rather than date-coercing/reencoding an inspected
object. The corrected end-to-end wrapper check passed.

The preparation/reference continuation remains uncommitted. Unrelated
staging/Mongo/SPARC and wiki edits are preserved. No authoritative release record,
command sheet, protected host, registry image or deployment changed. No new
design choice remains in this slice; the next gate is fresh publication/Meteor
authorization for this exact candidate before integrating the opt-in action into
a release procedure. Actual workstation/registry/running-image proof, complete
catalog/authentication, external reader confirmation, protected installation,
secret-recovery acceptance and the remaining Phase 0 gates remain open.

## Image evidence helper publication authorized (2026-11-02)

Phil authorized committing/pushing the reviewed image evidence helper and one
fresh Meteor integration execution, then continuation within the approved design
until the next decision. This authorizes one invocation without an automatic
retry. The committed candidate and exact CI/Security outcomes will be recorded
after execution; no deployment or authoritative release-record write is implied.

## Release-record V2 passed; CI image acquisition continued locally (2026-11-02)

The accepted checksum correction and release-record draft are committed/pushed as
`29394ded1d0a0d65876a6e78529063eb368bd0a9`. Manifest, lint-staged and staged-secret
hooks passed. [CI 41537962904](https://github.com/memphis-iis/MoFaCTS/actions/runs/41537962904)
and all four jobs in [Security 41537962905](https://github.com/memphis-iis/MoFaCTS/actions/runs/41537962905)
passed. This used the single fresh Meteor authorization and one canonical Compose
application compilation, with no retry or second invocation.

Hosted results: **974 server passed / 15 pending**, **1,237 browser passed /
7 pending**, including the three new V2 parity cases; harness **26/26**,
Phase 0 **129/129**, capture **98/98**, zero hosted skips. Full application/vendor
typechecks, lint, protected-source checks, image observation, ABI/runtime checks,
standalone-Mongo rejection, replica-set readiness and cleanup passed. The old
checksum false-positive run remains failed historical evidence; the exact
correction now has its own passing hosted scan.

Continuation adds the opt-in `deploy/collect-ci-image-evidence.ps1` wrapper and
Node owner. They reuse the source acquisition policy and native ZIP reader,
retain a separate immutable image bundle, match full source/run/attempt identity
and the exact source-evidence bytes, and reobserve remote workflow/job/artifact
metadata before publication. No release authority or workstation image is
inferred. The closed native image profile accepts only the workflow's canonical
`mofacts-ci-image-observation.json`, at most 16 KiB in a 64 KiB archive; the default
source profile is unchanged.

The first live check exposed a draft consumer filename mismatch: it guessed
`image-observation.json`. It failed before image publication and preserved the
valid source bundle. The consumer/profile now require the actual published name,
with a workflow-path regression test and rejection of the guessed alias. The
corrected real wrapper then successfully acquired both artifacts through the
existing stored sign-in. Local-only evidence is under ignored
`tmp/ci-image-evidence-41537962904`; no raw API payload or credential is retained.

- Source artifact `13185470896`, ZIP digest
  `5aafe5fa41add1df0ce323cfdbd56a5c2a919988ebd3abcec05055401de76a36`.
- Image artifact `13186670126`, ZIP digest
  `478a301b3c8c0dfff13d08f7c3ac8e9163381385c1e01548b5c65861bd1ce48d`.
- Preserved source-acquisition record digest
  `74803d78ae169e337041bde3052dc9bf3157526596dceeb80130b0f49a3453b7`;
  image-acquisition record digest
  `429ac5fb3c7a044a56f65452b1a80d59a81547d71472b76f73e9b8c6a3605777`.
- Exact image-observation digest
  `a902e86ebb6c0a474213bfef3b6bc7ff0560772796f40f817bbe1f25799e4c9d`;
  joined source-evidence digest
  `b59cd1313dc859ca473aa1606fdbd3dd6a1c6ebde25c748d871841f09dafbb29`.
- CI image config ID
  `sha256:ddca907e649ab39a513fcc91bcd79362bc6fe076ae3f9c6062e5cf9c8eb0de4c`,
  source snapshot `942554ecaf8937af72b3717451a91514e197709bf1afc7934286721c30e030eb`.

This live helper check used the hosted run's saved source observation and local
module inventory. It did not independently capture/attest the current dirty
workstation source or qualify a release. Success remains `acquired-unqualified`.
Local checks: Phase 0 **137 passed / 1 hosted-only skip** (138 total), capture
**94 passed / 4 hosted-only skips**, source-security **41/41**, native ZIP
**31/31**. Independent review found no remaining binding/ownership blocker. The
new workflow-path test initially failed full lint's regex-spacing rule; its
equivalent counted-space expression and focused suite now pass. Final full lint
passed, including the unchanged 323-surface contract. No TypeScript app source
changed in this continuation; the pushed V2 app typechecks passed in CI above.

The acquisition continuation remains uncommitted. Unrelated staging/Mongo/SPARC
and wiki edits are preserved. No command-sheet edit, authoritative-record write,
protected-host installation, registry publication or deployment ran. Bounded
reader searches in the canonical config/wiki repos found the two existing
command-sheet writers only; this does not prove absence of external readers.
Next is publication/verification of this helper, then explicit release-reference
binding and protected installation. No new architectural choice was established;
fresh publication/CI authorization is required before another push triggers
Meteor. Full catalog/authentication, workstation/registry/running-image proof,
live receipt/recovery and remaining Phase 0 gates stay open.

## Release-record draft publication authorized (2026-11-02)

Phil accepted the identified public-checksum false positive and authorized
committing/pushing its exact correction with the release-record V2 draft below,
followed by one fresh Meteor integration execution. The previous failed Security
run remains historical evidence; a passing result for this new candidate is still
required. This authorization permits one invocation, without an automatic retry,
and continuation within the approved design until the next decision boundary.
The exact candidate and hosted outcomes will be recorded after execution.

## Image observer CI passed; Security checksum finding repaired locally (2026-11-02)

The authorized image-proof batch is committed/pushed as
`c58205128cd489b83d8bc821657a62236cf84a19`.
[CI 41524323711](https://github.com/memphis-iis/MoFaCTS/actions/runs/41524323711)
passed completely, including the first real collector/isolated image read and
separate image-artifact publication. It used the one authorized Meteor invocation
and one canonical Compose compilation; no retry or second invocation ran.
Pre-commit manifest, lint-staged and secret checks passed.

Hosted outcomes: **971 server passed / 15 pending**, **1,237 browser passed /
7 pending**, harness **26/26**, Phase 0 **120/120**, capture **98/98**, zero hosted
skips. Source/protection, application/vendor typechecks, lint, image ABI,
standalone-Mongo rejection, replica-set health and cleanup passed.

Both published artifacts were downloaded, checked against their reported digests
and read with native ZIP integrity validation:

- Source artifact `13178688049`, `source-observation-41524323711-1`, ZIP digest
  `62a34a9a14ffd7deaa0bf9bbd7e5144477baebb620393a0ce2c3149dbdbcf917`.
- Image artifact `13178359523`, `image-observation-41524323711-1`, ZIP digest
  `561d1f3d1e243d241bb2ba0dbd71c9656cd309b835e149edde5a99933a9aba09`.

The parsed image record remains `observed-unqualified`, lane `ci-test-image`.
Its exact-file digest is
`97cd7e46c3b32841a6df2346d1a2efee2acdbb6d5c8ae45415cbf2b2cfd43349`.
Independent validation matched source identity, commit/run/attempt and the digest
of the exact joined source-evidence bytes:
`49bc1f2808be9f37b868140f6bc71d9cadbc4dc84f8c2ea11f8a58eb799b4948`.
The source snapshot is
`e0bc88c613d5b70392e96ac321375b7faee3ee69ac24685dd6fdfc3dc9c7d442`;
the observed linux/amd64 config ID is
`sha256:59da16c04448bfaa58b44533a9b580c4f9b6f4a0ac6cbdeacf6ec240bfc985c1`.
No registry or workstation release-image identity is inferred from this record.

[Security 41524324580](https://github.com/memphis-iis/MoFaCTS/actions/runs/41524324580)
has three passing jobs and one failed gitleaks job. A read-only, fully redacted
scan reproduced its sole finding at historical commit `56006374`, status-file
line 28: the known public ZIP checksum of artifact `13177217912`, previously
independently verified against GitHub. It is not a credential. The local repair
adds only that exact historical fingerprint to `.gitleaksignore` and rewords the
current checksum note; no detector or broad path is exempted. The paired source
test now requires the exact reviewed membership. The pinned scanner's full local
history scan passed: **785 commits, approximately 34.75 MB, zero findings**.
The hosted failure remains recorded; it is not relabeled green or waived.

Continuation implemented the next local contract/storage draft without changing
the production writer or authoritative record:

- `ReleaseQualificationV2` discriminates the same optional extension. It retains
  one build identity and bounded source/image digest references, with the actual
  workstation identity tuple absent until acquired. Historical six/eight-field
  records and V1 parsing/evaluation/golden fixture remain unchanged.
- Valid incomplete V2 observations may be preserved as `incomplete-unqualified`;
  identity evaluation stays `ERROR/proof-unavailable`. Any supplied actual tuple
  must pass the existing consistency checks. CI image references never supply
  workstation built/published/running identity.
- The existing exact-byte history, atomic replacement and credential-free receipt
  projection remain in use. Synthetic tests verified prior-byte retention,
  inconsistent-input rejection before allocation, and unchanged receipt identity.

Local checks: Phase 0 **128 passed / 1 hosted-only skip** (129 total), capture
**94 passed / 4 hosted-only skips**, source-security **41/41**, full application
typecheck and lint passed. A first source-test run caught the old seven-entry
fingerprint count; the reviewed eight-entry expectation was updated and the full
suite rerun successfully. Three new V2 Meteor parity cases are prepared but have
not executed. Independent review found no remaining V2 correctness blocker.

This correction and V2 continuation remain uncommitted. No additional CI run,
release-record write, production command-sheet edit, host installation, image
publication or deployment occurred. The previous all-green baseline above stays
unchanged. No new design choice was established; a fresh publication/execution
approval is required to verify the corrected candidate before live integration.
Do not bypass the failed hosted Security result or reuse the consumed Meteor
authorization. Referenced-byte acquisition/binding, external reader confirmation,
full catalog/authentication and protected release/recovery gates still remain.

## Image observation publication — one fresh execution authorized (2026-11-02)

Phil explicitly authorized committing/pushing the reviewed image-proof draft and
one fresh Meteor integration run, then continuing until the next design decision.
The existing local checks below remain distinct from hosted execution. The exact
pushed candidate, new artifact and CI/Security outcomes will be recorded after
execution. This is one invocation without an automatic retry or live deployment.

## Helper published and verified; image observation continued locally (2026-11-02)

The authorized helper batch is committed/pushed as
`0f8f1c30c9d98e0f8865025751510d9a5cf4d0de`.
[CI 41520033283](https://github.com/memphis-iis/MoFaCTS/actions/runs/41520033283)
and all four jobs in exact-commit
[Security 41520033398](https://github.com/memphis-iis/MoFaCTS/actions/runs/41520033398)
passed. This consumed the one fresh Meteor authorization; no retry or second
invocation was launched. Pre-commit manifest, lint-staged and secret checks passed.
Unrelated staging/Mongo/SPARC and wiki edits remain preserved.

Hosted outcomes: Meteor **966 server passed / 15 pending**, **1,237 browser
passed / 7 pending**; harness **26/26**; Phase 0 **109/109**; capture **98/98**,
with zero hosted skips. Dependency setup, full lint/application/vendor typechecks,
pre/post source checks and protection assertions passed. One canonical Compose
application compilation and the source/image/ABI/standalone-Mongo/replica-set
runtime checks passed, followed by cleanup. Linux amd64 built/tested image
**config** ID:
`sha256:4eba2ae1e2df9c0b5c6464ea6520e73eb8ac3adf13f26b02ff26e88e082d9c60`.
This is a runner-local smoke image, not a registry manifest/index identity or a
workstation-built/published/deployed image claim.

The authenticated source artifact is `13177217912`,
`source-observation-41520033283-1`. The downloaded ZIP checksum matches GitHub's reported digest:
`1a6c0798d40f01677c653f3a17340a9fa930de8aa8fa6c71e54f3a0cf7ba53e8`.
Native ZIP validation passed. The helper then successfully acquired and
revalidated the exact CI/Security tuple and payloads, retaining acquisition
record SHA-256
`ca62215317e78269b7f0f73fe30a5c8c8ef38e24ec581d8c3f1209f6ce4ea6ee`.
Source snapshot is
`b3a92b7245de790abb0845b71301c44c361aae62c1fd720ea8081a5f64f588ba`.
The records remain `completed-with-pending` / `acquired-unqualified`. The live
read used the retained expected observation and a module-name inventory; it is
not independent proof that later working-tree edits equal this tested source.

After Meteor passed, continuation implemented a separate local draft:

- A strict shared `PostBuildImageObservationV1`, explicitly `ci-test-image` and
  `observed-unqualified`, reusing the existing image shape/parser and referencing
  the exact pre-build source-evidence digest and CI coordinates.
- A collector which observes the actual immutable Docker config/platform and
  fixed bounded embedded-source file, without network or writable filesystem.
  Unique probe ownership is verified before failed/cancelled probe removal by
  immutable ID; foreign ownership or cleanup uncertainty cannot produce proof.
- A CI hook replacing the previous inline image-source assertion, executed from
  the verified captured test application for its installed parser dependencies.
  A distinct image artifact publishes after the existing smoke/protection checks.
- Pure/injected regression tests and five additional common Meteor parity cases.
  CI numeric IDs reject trailing line terminators rather than partial matches.

The local Phase 0 suite is **119 passed / 1 hosted-only skip** (120 total),
including ten new image-observer groups and the CI-reference regression. Capture
checks remain **94 passed / 4 hosted-only skips**. Full application typecheck,
lint, source-security **41/41**, diff checks and YAML/dependency/publication-order
validation passed locally, separately from the passing helper CI. The
new workflow hook and five Meteor parity cases have not executed in CI. No real
image probe/build, image artifact publication, registry push or live deployment
was performed for this continuation. No workstation release record changed.

No new architecture choice was needed: the plan already separates CI smoke
observations from actual workstation build/registry/running-image proof. The next
required gate is fresh CI authorization for the changed workflow/shared contract
before publishing this later draft. Do not reuse the helper's consumed permission
or relabel its passing CI as verification of later edits. Catalog closure,
production image linkage, protected receipts/recovery and Phase 0 remain open.
This outcome-only status update is published with CI skipped; the image-proof
code and workflow draft remain local and uncommitted. Recording results must not
consume an unauthorized second Meteor execution.

## Helper publication — one fresh execution authorized (2026-11-02)

Phil explicitly authorized committing/pushing the reviewed acquisition helper
and one fresh Meteor integration invocation, followed by continued Phase 0 work
until the next design decision. The prior local/live-read results below remain
a separate checkpoint. The exact pushed commit and hosted result will be
recorded after execution; this authorization includes no automatic Meteor retry
and no live deployment.

## Approved GitHub CLI acquisition — implemented locally (2026-11-02)

Phil approved GitHub CLI and his existing stored sign-in as a prerequisite for
the optional helper. This closes the dependency decision below. The local
`deploy/collect-ci-evidence.ps1` now owns explicit read-only acquisition of the
selected CI and Security runs. Node composes bounded, sanitized source-evidence
references; PowerShell/.NET owns streaming ZIP validation. No new token, access
permission, runtime installation, active application surface or release authority
was introduced. Public helper/development guidance, AGENTS.md and the controlling
plan record the narrow dependency exception.

The helper validates exact commit/repository/workflow/attempt and successful job
membership, ZIP size/digest/entry types and CRC, strict JSON including duplicate
keys, caller-supplied expected producer observation and independent module-name
inventory, then re-observes remote metadata before exclusive publication. It
retains the validated ZIP/three payloads with a read-only, content-addressed small
record. Existing identical evidence may be referenced after byte verification;
collisions and changes are never overwritten. No automatic pruning occurs.
Raw API/CLI output and sign-in credentials are never retained.

Live GET-only acceptance against the previously completed CI `41511591350` and
Security `41511591390` passed using stored CLI sign-in, pinned Node **24.22.1**
from the existing Meteor tool bundle (the Meteor CLI was not run), and installed
PowerShell **7.6.5/.NET 10.0.11**. It produced acquisition record SHA-256
`c616f27348aaa138e2687cd4599bd34c928f1916b256c6721a096aeede8d85cd`,
state `acquired-unqualified`, preserving the exact `5557ae4b` identity and recorded
server/browser results. The demo used the previously retained expected observation;
it does not prove the current working tree matches that earlier candidate or an
independently captured release candidate. Local demo files remain ignored in tmp.

Verification: **21 new Node checks** pass on pinned Linux; Windows process/file
flows were also exercised with the pinned Node binary. Full Phase 0
suite **108 passed / 1 hosted-only skip**; capture **94 passed / 4 hosted-only
skips**; source-security **41/41**; full application typecheck and lint pass.
Native PowerShell ZIP tests **16/16**, including a forged central-directory length
which the standard reader initially accepted without explicit CRC verification.
All three PowerShell scripts parse. Initial test-fixture wiring and an unused
argument warning were corrected; final checks pass. The CRC concern did not
require a new runtime decision: Microsoft's .NET Core 3.1 source already exposes
the public checksum property, so the existing PowerShell 7 capability gate is
sufficient. No custom ZIP parser or archive dependency was added.
Final review also aligned the Linux output-directory owner/nonshared-write check
with the existing release-record store; its adversarial mode-0777 regression passes.
Cancellation now waits for child close before temporary cleanup, preventing a
Windows file-handle race. A delayed-termination child fixture proves the ordering.

No commit, push, Meteor invocation, new workflow execution, image build or
deployment occurred for this working batch. Existing staging/Mongo/SPARC and
wiki changes remain preserved. The authoritative release record and production
command sheet are unchanged; Windows ACL/cloud durability, required-test catalog
closure and independent image/release proof remain unproven.

Next: publish/verify this helper, then retain structured external post-build image
proof and link bounded source/image references into the existing optional release
extension. Those owners are already selected; no further architecture choice was
established here. The previous Meteor allowance is exhausted, so a push that
starts CI needs a fresh explicit execution authorization before publication.
This is the next operational gate; do not reopen the accepted GitHub CLI choice
or weaken qualification to avoid it.

## Evidence publication and next acquisition boundary (2026-11-02)

The structured-evidence batch is committed/pushed as
`5557ae4b6dd23bc4e874478c987325621e9bd987`; its wiki update is `d02ed42`.
[CI 41511591350](https://github.com/memphis-iis/MoFaCTS/actions/runs/41511591350)
is the third and final attempt in the renewed three-attempt allowance.
The entire CI job passed, including Meteor, evidence validation/publication,
canonical Compose construction, source/image/runtime smoke and cleanup. All four jobs in exact-commit
[Security 41511591390](https://github.com/memphis-iis/MoFaCTS/actions/runs/41511591390)
passed. No further Meteor retry is authorized by that exhausted allowance.
The pre-commit manifest, lint-staged and staged-secret checks passed. Only the
intentional batch was published; unrelated app/configuration/wiki edits remain.

Final hosted results: harness **26/26**, Phase 0 **88/88**, capture **98/98**,
with zero hosted skips; lint, full application/vendor typechecks and the other
required workflow checks passed. Exactly one Meteor invocation and one canonical
Compose application compilation ran in this attempt. The built/tested Linux
amd64 image **config** ID is
`sha256:c114758fe210923e4eb71cd1c07cc07baa8bef7065c381b2db072f80cda65a14`.
The embedded source identity, pinned Node/Undici and runtime-tool removal,
standalone-Mongo rejection and replica-set readiness checks passed against that
config ID. Retained-source protection held through image checks; cleanup passed.
This is not a registry manifest/index digest, registry publication, deployment,
staging2 acceptance or a completed Phase 0 qualification. No live host changed.

The authenticated artifact inspection is complete: artifact `13173322371`
(`source-observation-41511591350-1`) contains exactly the source observation,
bounded raw Meteor run and joined evidence record. Its downloaded ZIP SHA-256
matches GitHub's artifact metadata:
`31416e7cacedd8d919a2549aef3404a7022d5c9424830ec275a6815fdf5e615e`.
Independent local revalidation reproduced the joined record from its raw bytes
and source observation. Source SHA-256 is
`fbd7265f2a050032c23f35b7e762cf0188c780b294bbc1b1c176d78d0f9fd4f0`.
Run `41511591350`, attempt `1`, clean source and the exact commit agree.
Server: **151 modules, 966 passed / 15 pending**. Browser: **213 modules,
1,237 passed / 7 pending**. Zero test or hook failures. The state correctly stays
`completed-with-pending`, qualification `unqualified`. This is verified outcome
provenance, not required-catalog closure or an authenticated release qualification.
The existing 22 pending cases belong to the separately gated Change Streams
qualification lane; this run does not establish those protocol/recovery cases.

The next durable workstation acquisition helper must authenticate its GitHub
artifact download. Using the existing GitHub CLI login for today's operational
inspection is permitted; making `gh` a permanent prerequisite for the optional
qualification helper is a new system dependency. AGENTS.md requires approval,
and the approved helper design currently says not to add a dependency. Native
REST would instead need an explicitly selected credential source; no new token
or storage mechanism has been selected. Recommendation: narrowly approve the
existing GitHub CLI sign-in as the optional helper's prerequisite, with no new
GitHub permissions, tokens or application integration. No helper implementation
or dependency change has been made at this boundary. Existing workstation
release-record authority, protected host channel and unsigned/unqualified
evidence scope remain selected; they are not reopened by this question.

Work stops at that dependency/credential-source decision after completing the
authorized CI review. This outcome-only documentation is committed with CI
skipped so recording it does not launch an unauthorized fourth attempt. The
tested code candidate remains the exact commit above; a later documentation
commit is not relabeled as independently integration-tested.

## Structured Meteor test evidence — local implementation (2026-11-02)

The approved next slice is implemented locally. A test-entry-only Mocha reporter
records each environment's discovered modules, hashed registered test IDs,
passed/failed/pending outcomes and hook failures. The CI wrapper independently
inventories the reviewed server/common/standalone/client discovery scopes,
requires both environment reports, and rejects duplicate/malformed reports,
filters, missing outcomes, failed hooks disguised as success and incomplete
execution. Existing pending tests remain pending. It waits for child stdout to
close before validating/writing a fresh bounded outcome file outside source.

After existing source verification, CI binds those outcomes to the clean source
identity, test-input contract and supplemental digests, and GitHub repository,
commit/run/attempt. The existing 14-day source-observation artifact gains the raw
bounded run and joined record. No titles, assertion payloads, fixture values or
new application endpoint are introduced in those records. Browser worker startup
and premature-exit failures now complete as failure rather than waiting for the
wrapper timeout. Public development/capture and package-maintenance guidance and
the canonical wiki developer guide describe the contract.

Local verification on the canonical Linux watcher container:

- Harness **26/26**, including negative reporter/discovery/result/source-binding
  cases, real synthetic browser-worker processes and a synthetic executable
  exercising the actual wrapper's stdout, evidence and manifest-cleanup path.
- Full application typecheck and lint passed; source-security **41/41**.
- Phase 0 **87 passed / 1 hosted-only skip**; capture **94 passed / 4 hosted-only
  skips**. These local checks do not replace native hosted CI fixtures.
- Small synthetic tests exercised the reporter constructor/completion/event
  interfaces of the exact cached Mocha 10.2.0 server and browser implementations.
  They did not start Meteor or a browser and are not Meteor integration evidence.
- CI YAML parses and the diff has no whitespace errors. Unrelated staging/SPARC,
  Mongo initialization, and companion-wiki edits are preserved.
- Final review restricted evidence setup/enforcement to the explicitly selected
  reporter. Interactive tests retain their ordinary focus/delay/dry-run policy;
  the added regression passes. The stopped canonical localhost watcher was
  restored through `hotfix-local.ps1`; its readiness checks passed before the
  final harness/typecheck/lint verification.

This working batch has not been committed, pushed, run through Meteor CI, built,
published or deployed. The prior renewed authorization still has one unused
attempt; this turn did not consume it. The last passing CI baseline above is
unchanged. The new records explicitly remain **unqualified**: authentication,
an independently reviewed required-test catalog (including allowed pending
cases), independent Security-workflow evidence joining, and protected final
release/image proof are subsequent gates. Runtime-registered test IDs alone do
not prove that the required security cases are complete. Phase 0 remains open.

Publication is now explicitly authorized for this batch, followed by the one
remaining CI attempt and continued audit work until a design decision. The
local-only results above remain a separate checkpoint; the exact pushed commit,
hosted outcomes and artifact review must be recorded after execution. No live
deployment is authorized by this publication step.

## Renewed authorization — successful second attempt (2026-11-02)

The preparation blocker is repaired and verified on the supported GitHub runner.
Commit `936a64aa3939fda466e4dc5091f8d29719b729cc` passed
[CI 41465187050](https://github.com/memphis-iis/MoFaCTS/actions/runs/41465187050)
and all four jobs in [Security 41465187121](https://github.com/memphis-iis/MoFaCTS/actions/runs/41465187121).
This uses **2 of the 3** renewed authorizations. One Meteor integration invocation
and one canonical Compose application compilation ran in this successful attempt.
The third authorization was not used; work stopped on success. Earlier failed
checkpoints below remain historical evidence, not the current outcome.

Exact executed outcomes:

- Meteor server **966 passing / 15 pending**, browser **1,237 passing / 7 pending**,
  harness **17/17**; zero failures. The pending counts match the recorded baseline.
- Phase 0 contracts **88/88**, capture/private/shared-parent protection **98/98**,
  with zero skips on Linux. The native protected-receipt shell/permission fixtures
  and real shared-parent regression executed successfully.
- Dependency installation/synchronization, lint, full application and vendor
  typechecks, source verification before/after tests, and retained-protection
  assertions passed.
- The same protected candidate was built once through canonical Compose with
  its capture override. Embedded source identity, runtime ABI/Node/Undici,
  removal of npm/npx, standalone-Mongo rejection, replica-set startup/health and
  exact-image smoke passed. The protected source stayed intact through image
  checks. Profile/container/network/unseal/workspace cleanup and action cleanup
  passed.

Recorded identities (integrity coordinates, not authentication attestations):

- Source snapshot SHA-256: `e82ff98816b8acae09a764bfb6c741b74b23b70a960111b5a87eccd7c8483e50`.
- Built/tested Linux amd64 image **config** digest: `sha256:22557a736a7350405c36967c6b73017df7885a733e5ad5313b4f3fc2c4bd3c50`.
- Base commit is the exact clean checkout above; dirty provenance is false.
  This is not a registry manifest/index digest or a published/running-server claim.

The confirmed mechanism was inherited shared propagation creating a hidden peer
when binding the test child. Making each newly owned parent private before child
creation contained it without altering host-parent propagation or weakening any
gate. The old failure was reproduced locally before the fix, and the fixed path
passed modern/classic native APIs and the actual CI regression.

All implementation changes are committed/pushed; unrelated staging/SPARC edits
remain preserved. This outcome-only documentation is committed with CI skipped,
so no third attempt is launched merely to record results. No image was published
to a registry or deployed; no protected host receipt was installed. Complete
authenticated test/catalog evidence, published/running release-proof joining,
live host acceptance and remaining Phase 0 redesign gates are still open. This
success closes the CI preparation blocker, not Phase 0 or full release qualification.

## Renewed authorization — attempt 1 and reproduced cause (2026-11-02)

Commit `cffb3c2a3d5a32c475eca1377f56be5ea81b812f` published the per-operation
observations. [CI 41463643345](https://github.com/memphis-iis/MoFaCTS/actions/runs/41463643345)
stopped before Meteor; the trace shows binding the test child creates two
distinct records with the same backing root. The visible record is a child of
the captured parent; the hidden peer is outside it. This consumes the first of
the renewed three attempts; two remain.

The exact trace/failure was reproduced locally by making the disposable
container's synthetic temporary parent a shared mount. It failed under both
modern and classic APIs before the repair. Making only the helper-owned checkout
and capture bind mounts private before creating descendants makes both native
reproductions pass with strict three-mount validation, actual source write/chmod
denial, writable test output and cleanup. Host parent propagation is not changed.
This establishes shared propagation as the cause of the reproduced extra peer;
the repaired hosted CI execution is still pending.

The repair also validates private propagation, updates the command model to
require isolation before child creation, and adds a real shared-parent Linux CI
fixture. That fixture isolates its own synthetic parent bind before making that
parent shared; it never changes propagation on the host's original temporary
mount. No new package or executable dependency is introduced.
Local capture now passes **94/98 with 4 CI-only skips**; full lint passes
(323 surfaces). One new parser fixture initially omitted its options column;
the fixture was corrected and the suite passed without weakening the parser.
Both actual shared-parent native reproductions pass after the repair.
[Security 41463643187](https://github.com/memphis-iis/MoFaCTS/actions/runs/41463643187)
passed all four jobs for the first renewed attempt.

## Renewed three-attempt authorization (2026-11-02)

The user explicitly authorized another three CI attempts after the previous
three-attempt group below was exhausted. These include scoped diagnostic/fix
commits, Meteor and Compose construction if reached, with no deployment. Count
this renewed group independently; stop on success, a design decision or attempt 3.

The first renewed candidate records bounded mount snapshots after each setup
operation: fixed roles, ordinal parent/backing relationships, read/write flags
and the visible mount selected by an opened directory's `mnt_id`. It omits raw
paths, roots, devices, kernel IDs and file contents. Snapshot data is retained
only internally and emitted on failure; native protection validation is unchanged.
Mock tests explicitly inject visibility observation; Linux production observes
the real kernel. Local capture **94 passed / 3 CI-only skipped** (97 total),
including parent/hidden/visible mapping and diagnostic-redaction coverage.

## Final outcome of the three authorized attempts (2026-11-02)

All three authorized attempts have been executed. None reached Meteor or image
construction. All three passed their separate Security workflow; none passed
the combined CI preparation gate. No additional retry is authorized or scheduled.

| Attempt | Published source | CI | Security |
| --- | --- | --- | --- |
| 1 | `ef8875764bb473ee7925fb48b1a9235e642339aa` | [41456899578](https://github.com/memphis-iis/MoFaCTS/actions/runs/41456899578): failed source protection | [41456899480](https://github.com/memphis-iis/MoFaCTS/actions/runs/41456899480): passed |
| 2 | `c0ca87e0b47f85927a460600ecb6751a2cbf9453` | [41458037001](https://github.com/memphis-iis/MoFaCTS/actions/runs/41458037001): failed source protection | [41458037098](https://github.com/memphis-iis/MoFaCTS/actions/runs/41458037098): passed |
| 3 | `0cdfd81fa38c8984538f6c1606cdaa506bb7c65c` | [41459078479](https://github.com/memphis-iis/MoFaCTS/actions/runs/41459078479): failed source protection | [41459078330](https://github.com/memphis-iis/MoFaCTS/actions/runs/41459078330): passed |

The confirmed runner observation is `duplicate-test-derivative`; attempts 2/3
also distinguish `different-kernel-id`. Source capture and cleanup succeeded.
Explicit remount operands and writable-child-before-parent protection did not
resolve that runner observation. The published changes are not a confirmed
repair. The strict mount and write-protection gates remain enforced.

Local checks of the final candidate pass: full lint (323 surfaces), capture
**93 passed / 3 CI-only skipped** (96 total), and actual kernel protection,
writable test output and cleanup under both modern and forced classic mount(2)
APIs in a disposable network-isolated container. These checks do not reproduce
the hosted runner layout or establish CI acceptance. No application image was
built/pushed/deployed, and no Meteor integration invocation ran in these attempts.
Unrelated working changes were preserved.

Next investigation should collect bounded role/permission/mount-parent relations
after each privileged operation on the supported CI runner and establish exactly
which operation creates or reveals the second derivative record. Do not ignore
the record, relax validation, or try another command variation without that
evidence. A further CI execution needs new user authorization. This final outcome
is published as documentation only with CI skipped to avoid starting attempt 4;
the failed code candidate remains explicitly identified above. Phase 0 and batch
3 release qualification are still incomplete.

## Three-attempt authorization — attempt 2 and final candidate (2026-11-02)

Commit `c0ca87e0b47f85927a460600ecb6751a2cbf9453` was pushed. [CI 41458037001](https://github.com/memphis-iis/MoFaCTS/actions/runs/41458037001)
again rejected `duplicate-test-derivative`, with `different-kernel-id` confirming
two distinct mount records. Explicit remount operands alone did not resolve it.
[Security 41458037098](https://github.com/memphis-iis/MoFaCTS/actions/runs/41458037098)
passed. This consumes attempt 2 of 3. No Meteor invocation/build/deployment ran.

The final candidate creates the writable test child while the capture parent is
still writable, then makes the parent read-only. It removes the child rw-remount
operation entirely. The same strict three-mount topology and write/chmod denial
checks remain; no duplicate is ignored or accepted. Setup completes before any
dependency/test code runs. The command model now rejects binding the child from
an already-read-only parent, and failed-parent-protection cleanup is covered.

Both old and new setup passed in the disposable local Linux fixture using the
modern and explicitly forced classic mount(2) APIs. Thus those local tests
establish final protection/writable-child/cleanup behavior, not reproduction of
the hosted runner's extra layer. Only the authorized final CI attempt can verify
this candidate on that runner. One authorized attempt remains before publishing
this candidate; no fourth attempt is permitted without further instruction.

## Three-attempt authorization — attempt 1 (2026-11-02)

Commit `ef8875764bb473ee7925fb48b1a9235e642339aa` published the refined layout
diagnostics. [CI 41456899578](https://github.com/memphis-iis/MoFaCTS/actions/runs/41456899578)
failed before Meteor with `duplicate-test-derivative`; [Security 41456899480](https://github.com/memphis-iis/MoFaCTS/actions/runs/41456899480)
passed all jobs. This consumes the first of the user's three explicitly
authorized attempts. Two remain; no Meteor invocation or image build ran.

The next candidate supplies both source and destination to each bind remount,
following the classic util-linux interface without ambient target-only lookup.
The privileged-command regression now enforces those exact operands. Local
capture checks and actual kernel protection/writable-derivative/unseal in the
disposable isolated Linux fixture pass. CI compatibility of this change is
unverified until attempt 2. Duplicate diagnostics additionally distinguish same
versus different kernel mount IDs using fixed labels, never emitting IDs/paths.

## Diagnostic execution checkpoint — `f66aac03` (2026-11-02)

The user authorized the diagnostic publication and fresh combined attempt.
Commit `f66aac03bb919a59d9fca67aeb671483762c5dea` was pushed. Both pre-commit
checks and [Security run 41452105014](https://github.com/memphis-iis/MoFaCTS/actions/runs/41452105014)
passed. [CI run 41452104938](https://github.com/memphis-iis/MoFaCTS/actions/runs/41452104938)
again stopped before Meteor/build, now with `stage=mount-topology`. All mount
setup commands returned successfully; kernel mount-layout validation rejected
the resulting state. No exact missing/duplicate/flag cause is established yet.
Cleanup succeeded. No Meteor invocation, app compilation or deployment ran.

An isolated local Linux reproduction used the existing pinned development image
in a disposable container with network disabled, read-only source-module mounts,
no Docker socket/credentials, and a temporary native filesystem. SYS_ADMIN was
limited to that container's mount namespace for the synthetic fixture. The same
bind/remount sequence, kernel checks, native write/chmod denial and unseal passed
using direct root mount commands. It did not reproduce the hosted runner state
or establish the runner's sudo/mount behavior. The container was removed.
The disposable image reports Ubuntu 26.04/util-linux 2.41.3; the CI runner
reports Ubuntu 22.04. This difference is not itself a confirmed cause.

A further local diagnostic refinement distinguishes only fixed missing,
duplicate, unexpected or incorrect-mode roles without exposing paths/mount
inventories. Capture tests pass **93/96, 3 CI-only skips**. The protection policy
is unchanged. This refinement and checkpoint have not been committed or rerun;
Full lint and diff checks pass. The user subsequently explicitly authorized
three further CI attempts, including narrow diagnostic/fix commits, Meteor and
the Compose build if reached, with no deployment. Count these separately and
stop on success, a new design decision or exhaustion of those three attempts.

## Published execution checkpoint — `ca49f3a7` (2026-11-02)

The user explicitly authorized committing/pushing this audit batch and one
combined CI execution, including a fresh Meteor invocation and Compose image
build. Commit `ca49f3a7e8b5320bfd0c028389395f8b058fdac4` was pushed to `main`.
Pre-commit manifest, staged lint and secret checks passed. The reviewed audit
decision documents were included; unrelated staging and SPARC working changes
were preserved outside the commit.

[Security run 41447040939](https://github.com/memphis-iis/MoFaCTS/actions/runs/41447040939)
passed all four jobs: secret scan, application dependency gate, Mongo sidecar
dependency gate and source/scanner contracts. This does not mean no dependency
alerts exist or that deferred development advisories were repaired.

[CI run 41447041117](https://github.com/memphis-iis/MoFaCTS/actions/runs/41447041117)
failed in **Protect retained source and capture receipts**, immediately after
successful build/test-input capture. Meteor installation, integration tests,
native protection/host receipt fixtures, Compose construction and image smoke
were skipped. Release-protection cleanup reported seal absent; owned workspace
cleanup succeeded. No image was built or deployed. This is a failed acceptance
gate, not a successful integration run or permission to bypass protection.

The helper emitted only a generic sanitized failure, so the exact failing
operation/native cause is not established by retained logs. A local diagnostic
correction now reports only registered stage names, allowlisted errno/native
exit categories and fixed native-error classifications. It never emits raw
stderr, arguments, paths or supplied exception text. Local capture tests pass
**92/95 with 3 CI-only skips**; its added redaction/CLI regressions pass.
The user subsequently authorized publishing this diagnostic correction and one
fresh combined CI attempt. The protection remains enforced; no failure is waived.
The outcome of that next execution must be recorded separately.
All further Meteor invocations retain the fresh single-use authorization rule,
even though this failed attempt did not reach Meteor itself.

<a id="current-execution-entry-point-2026-11-02"></a>
## Historical execution entry point (2026-11-02)

**Superseded task status:** use the [reconciled checklist](#reconciled-phase-0-checklist-2026-11-05).
The following records the November 2 position. Pending setup, receipt installation,
acquisition and proof-joining statements here are not current tasks.


Every AI worker must first read and follow [AGENTS.md](../AGENTS.md) and any applicable deeper AGENTS.md instructions, then the plan's [controlling decision register](security-audit-durable-redesign-plan.md#0-controlling-decisions-and-worker-entry-point-2026-11-02), this current status and the [Phase 0 contracts](security-audit-phase0-contracts.md). The dated checkpoints below remain evidence of what ran at those times; their older pending-design/permission statements do not override Phil's later explicit decisions.

Settled: workstation release authority and protected credential-free server projection; retain all small accepted release metadata without automatic pruning and the previous usable rollback image/evidence; no old-format report UI/download/archive work; simplest storage with proven safe application rollback; staging2 offline/reset/rebuild permission for this security work; conditional immutable scanner selection; consolidated ambiguous/proposed policy review by Phil; routine engineering discretion within approved boundaries. Existing records are not authorized for deletion. These are design decisions and bounded standing permission, not implementation or qualification claims.

**Secret recovery design selected; setup/recovery verification pending (2026-11-02).** Phil approved AWS Secrets Manager and is the accountable recovery owner. Use one encrypted secret for complete current fixture/provider configuration and a dedicated-labeled retained last accepted rollback version; `AWSPREVIOUS` alone is insufficient. GitHub secrets remain deployment copies. Follow the plan's [controlling recovery decision and gates](security-audit-durable-redesign-plan.md#aws-secrets-manager-recovery-design-approved-2026-11-02): verify account suitability, independent account/MFA recovery, document-size fit and staging2 restoration of both versions. Provisioning, permissions, upload, spending approval and required setup remain pending; no secret/access change or successful recovery is claimed. Do not reopen the selected design; continue independent work while concrete operational gates are prepared.

Batch 2's protected-source/Compose path passed exact-commit CI at `936a64aa` as recorded above. Batch 3's receipt/history tooling and hosted Linux synthetic fixtures passed; live installation, complete acquisition/proof joining and qualification remain pending. Preserve the active thread's concurrent edits and read the latest batch evidence before continuing. Only the previously authorized three-batch implementation scope is recorded here; later-phase implementation/activation requires its own scope and gates.

Each `npm run test:ci` invocation, including retries, still requires fresh, explicit, single-use authorization. Apply the standing staging2 offline/reset/rebuild permission only within its security-work scope; original staging/production, irreversible deletion, new persistent access/security-sensitive permissions and spending are excluded. Commit/push, workflow actions, protected-host installation and other operational restrictions remain as specified by AGENTS.md and plan Section 0. Failed acceptance is reported, never waived. This decision-record update ran no code/tests/build/deploy/host operation and grants no new execution permission.

## Earlier reconciliation and canonical Compose implementation checkpoints

The committed baseline has successful [CI run 41244691248](https://github.com/memphis-iis/MoFaCTS/actions/runs/41244691248)
and [Security run 41244691001](https://github.com/memphis-iis/MoFaCTS/actions/runs/41244691001).
CI's server tests passed **966**, with 15 pending; browser tests passed **1,237**,
with 7 pending; harness tests passed **17**. Post-test source verification,
embedded image-source identity, Docker smoke and cleanup passed. The toolchain
is now Meteor **3.5.4**, Node **24.22.1**, npm **11.19.1**. The dated checkpoints
below are historical; statements that source acquisition or image-side comparison
have never run are superseded by these linked executions. A green production
audit workflow proves scanner execution, not absence of report findings.

### Batch 1 initial implementation checkpoint — superseded by the successful run above

Batch 1 first changed the existing `docker-amd64-smoke` job to build its one app image with the
canonical base `deploy/docker-compose.yml`, `build --no-cache mofacts`, and the
post-test source identity. No image/service definition or private production
command is changed. The prior direct `docker build` invocation is removed.
The existing source/runtime/topology/health checks now consume the built image's
immutable config digest, not a tag that could be replaced between checks.

`ciComposeProfile.mjs` owns a temporary build-only interpolation profile outside
the checkout. It uses existing CI settings and fresh synthetic database/Redis
credentials plus a generated replica-set keyfile; no protected environment or
settings are read. Its role is to satisfy the canonical Compose model during
config/build, not start the Compose stack. Profile state is distinct from the
source capture and is never uploaded. Always-run cleanup validates its marker
and exact temporary parent and unlinks only the fixed owned files. No new
application, Meteor, Docker or system dependency is introduced.

Verification in the already-running Linux development container, using the
pinned toolchain: full typecheck and lint pass (323 syntactic surfaces);
Phase 0 **72/72**, source-security **41/41**, capture/profile **84 passed,
0 failed, 1 Linux-CI-only skip** (85 total). An initial Windows Phase 0 check
failed its unchanged version assertion under host Node 24.15.0; the same suite
passes under the existing pinned Linux Node 24.22.1 without relaxing the test.
Actual Compose `config --format json` resolution with the generated synthetic
profile also preserved canonical context, recipe, image and identity arguments;
its temporary files were removed. Workflow/YAML/shell and diff checks pass.
These local checks include the preserved unrelated working changes and are not
CI evidence for a new committed candidate.

No new Meteor integration, Docker build, push, deployment or protected-host
operation ran for this batch. End-to-end execution of the revised CI job remains
pending fresh authorization. Ordinary production builds remain available without
qualification metadata. Existing `source-matched-unqualified` observations are
not relabeled release PASS. Stronger pre-test sealing, complete/authenticated
evidence, protected release/host ownership and rollback/history compatibility
remain open Phase 0 requirements.

## Active three-batch plan

The user authorized continuing through these three implementation batches. Apply the plan Section 0 decisions and routine engineering discretion; stop for a new unavoidable design conflict or at completion, not for an already settled choice. This does not expand implementation to later phases. No commit/push, fresh Meteor integration invocation, production action or other excluded operation is implied. The separate bounded staging2 permission remains as recorded above.

1. **Canonical Compose CI construction — implemented and CI verified at `936a64aa`.** Replace
   the direct build with canonical Compose and check its exact image config ID.
2. **Retained, protected source — implemented and verified in CI at `936a64aa`.** The user approved combining tests
   and construction in one job. Retain the original captured candidate and
   receipts read-only, keep test outputs in a writable derivative, build through
   the existing capture override, and release mounts before owned cleanup.
   Write rejection, shared-parent isolation, lifecycle failures, workflow wiring
   and exact-image checks passed in the successful execution recorded above.
3. **Release evidence binding - staging2 acquisition, joining and protected storage verified.**
   Historical/current record parsing, CI acquisition, actual workstation/registry/
   running-image joining, retained history and protected receipt were executed
   for staging2 `65875553`. The release remains explicitly unqualified for complete
   audit coverage. Production integration and future cutover qualification are
   separate; normal startup behavior is unchanged.

## Batch 2 decision — approved: combine testing and construction

Continued source tracing reached a design decision before changing sealing code.
The current test job cleans its owned capture before finishing; the dependent
image job runs on another hosted worker and performs a fresh checkout. The
embedded digest comparison verifies matching content but does not implement
the approved requirement to retain one sealed candidate for construction.
Changing file permissions alone would also not supply the promised stronger
seal against ordinary same-user writes or a change-and-change-back race.

Recommended direction: combine source verification and image construction in
one CI job, retain a protected read-only candidate separate from writable test
outputs, and supply its context through the existing capture Compose override.
This needs no source-snapshot upload, additional storage service or credentials.
The tradeoff is that an image-build failure normally requires rerunning the
combined job, including the separately authorized Meteor invocation.

Alternative: retain the two-job split and transfer a protected sealed snapshot.
That preserves build-only retries but requires a storage/access/retention
decision; do not upload raw captures as public artifacts or infer authority
from a checksum alone. No storage backend or privilege grant was selected.
The user approved the recommended combined-job approach after discussion of
the retry tradeoff. Implementation has resumed; batch 3 follows after its local
checks unless another design decision is encountered. All observations remain
explicitly unqualified until the separate evidence requirements are met.

### Batch 2 implementation and local verification

One `lint-test-and-image` job now owns capture, protection, the existing test
sequence, canonical Compose construction and exact-image smoke. The checkout
and retained capture/receipts have read-only Linux bind mounts; only the separate
test derivative is writable. Kernel mount observations and real write/chmod
probes are required. Source bytes/modes are preserved. Unknown/nested mounts,
stale receipts and replaced ownership fail explicitly. Partial setup rolls back
its own mounts; an interrupted teardown leaves its receipt for always-run unseal.
Workspace cleanup refuses an outstanding seal before deleting test outputs.
Fresh verification exports use owned temporary siblings outside the protected
capture. The build uses the existing capture override and source-bound Compose
comparison, not a new checkout/context. No extra compilation or Meteor invocation
is added. There is no protection claim against privileged runner compromise.

Final local checks in the existing pinned Linux container: full typecheck and
lint pass (323 surfaces); Phase 0 **74/74**; source-security **41/41**;
capture/profile/seal **91 passed, 0 failed, 3 Linux-CI-only skips** (94 total).
Those three require the hosted CI lane: actual Docker filtering, actual kernel
write/chmod/unlink/replacement denial, and verification while the capture is
read-only. They were added/wired but have not executed here. The mocked lifecycle
tests exercise failed remount, failed probes, interrupted teardown, foreign
mount refusal, missing protection and cleanup ordering. Workflow YAML/shell,
single-suite/build ordering and diff checks pass. Read-only GitHub queries found
no branch protection or branch rules requiring the removed job name.

No fresh Meteor integration, Docker build, push, deployment, privileged local
mount operation or protected-host change ran. Revised CI acceptance remains
pending fresh single-use Meteor authorization and separately requested execution.
All unrelated working-tree changes are preserved. This contributor workflow and
draft reader change affects no UI, learner data, TDF/config schema, localization
or account permissions; public deployment/capture guidance is updated, and no
user-facing wiki change is needed.

### Batch 3 findings and approved storage arrangement

The current canonical config procedure is `deploy production.txt`. It writes
the original six fields plus `imageId` and the fixed operator acceptance note.
The draft reader's exact six-field contract rejected that current record.
It now accepts either historical six fields or the current paired additions,
preserves their values and the PowerShell timestamp, rejects partial/unknown
fields, and checks `imageId` against qualification's running config when proof
is supplied. An operator note alone remains `proof-unavailable`. Regression
fixtures cover both shapes and image disagreement. No stored record, command
sheet or production process was rewritten. Source searches found the existing
command-sheet writer and draft parser/tests; external readers remain unverified.

Tracing also confirmed that the existing host forced-command reader emits host
observations but does not install/read release receipts. The production procedure
replaces its latest workstation record and has no immutable accepted-history
owner. Those were unresolved at source tracing; the controlling 2026-11-02 answers now settle workstation authority, restricted projection and metadata/rollback retention. Implementation still must validate protected destination/reader ownership and access controls. Fabricating published/running proof from CI's
local smoke image would be incorrect; complete/authenticated test evidence also
remains open.

**Approved by the user:** retain the existing workstation record as
the sole authority; preserve each previous accepted record in an immutable
sibling history directory under that same operator-owned location before atomic
latest-record replacement (retain all small metadata records initially; no
automatic pruning). Give the server only a bounded, credential-free projection,
root-owned mode 0600 at `/etc/mofacts/release-receipt.json`, read through the
existing forced-command audit channel. This creates no new service or credentials
and copies no learner data. Installation/replacement must have explicit owning
tooling and collision/interruption/read-back tests. Apply the bounded staging2 lifecycle permission while retaining fresh integration, protected-host installation and production-action approvals as applicable. Do not reopen settled authority/channel/retention choices, and leave production unchanged until its own authorization. No new config key is needed. This decision
is implemented in the opt-in tooling below; it is not a live installation.

### Batch 3 storage implementation

`releaseRecordStore.mjs` reuses the existing parser/identity consistency checks.
It keeps exact previous record bytes in `<record>.history/<sha256>.json`, archives
the new record before publication, and atomically replaces latest with file
sync/read-back (and directory sync on Linux). History is exclusive and read-only;
no update/prune path exists. It uses a visible exclusive lock, rejects links,
multi-link input, unsafe Linux owner boundaries, oversized/invalid records and
inconsistent supplied qualification. An ordinary unqualified record remains
supported. Windows native filesystem checks pass; cloud synchronization and
directory-fsync equivalence are not claimed. The record owner can still change
permissions; this is append-only tooling, not owner-compromise protection.

`releaseReceipt.mjs` owns one standalone, bounded wire parser, reused by the
workstation projection and host-side Node execution. The projection contains
only known image/revision/deployment identifiers and the exact record-byte hash.
It never infers a missing `imageId` or forwards the acceptance note, qualification
tuple, command output, learner data or credentials. `MATCH`/`MISMATCH` means only
config/revision consistency; missing/malformed evidence remains unavailable.

`deploy/security-audit/release-receipt.sh` provides owner-only install and
observation-only read. It validates root ownership, modes, ancestor directories,
single-link files, input bounds and the existing protected container selection.
It pins the inspected running container ID, checks image/revision independently,
executes the protected parser using the app's existing Node, and rejects name
replacement during observation. Installation syncs a root-only same-directory
temporary file, atomically replaces `/etc/mofacts/release-receipt.json` and reads
it back. It uses existing Linux/coreutils, Docker and jq; no package is installed.
The existing forced-command script now exposes the bounded `releaseReceipt`
observation when this trusted tooling is installed. It keeps its no-argument
boundary, original V1 controls and application access behavior.

Recovery is explicit and documented: a killed writer's lock is never taken over
automatically; its owner verifies the process stopped, checks latest/history,
and removes only that writer's identified temporary state. Both archives exist
before latest replacement; post-replace read-back failure can leave a complete
new latest and is not called rollback. This does not create a cross-host
transaction or automatic application rollback. See the public
[release-record procedure](../deploy/security-audit/release-records.md).

No production command-sheet hook, actual release-record write, host transfer,
installation, deployment, Docker build, Meteor integration, commit or push ran.
The current V1 assembler does not consume/retain the new optional host receipt
field yet. Authenticated complete test evidence, inspected OCI publication/config
mapping, final candidate proof joining and historical scanner/runtime compatibility
remain open gates; this storage work does not close batch 3's full qualification
integration or Phase 0. CI/runtime acceptance must precede production hook adoption.

Final local verification of this storage slice: full typecheck and lint pass
(323 surfaces); Linux Phase 0 **87 passed, 0 failed, 1 hosted-Linux-only skip**
(88 total); source-security **41/41**; capture **91 passed, 0 failed, 3 CI-only
skips** (94 total). Native Windows store/parser suite **10 passed, 0 failed,
3 Linux-only skips** (13 total). Its initial file-symlink fixture failed with
Windows EPERM because that operation requires privileges unavailable here; it
was separated into an explicit Linux test so hard-link, junction, size and UTF-8
checks continue to run on Windows without granting privileges or weakening the
storage rejection policy. Actual Linux process-death/lock recovery passed.
Host shell syntax, one-suite CI wiring and diff checks pass.

The skipped host fixture requires the existing hosted runner's jq and sudo; jq
is absent from the local development container, and nothing was installed to
substitute for it. The fixture exercises the actual shell/parser and root-owned
temporary files against synthetic Docker observations, including refused
mismatch/unsafe links/modes/over-limit input, failed rename and serialized
installation. It remains unexecuted, as do real app-container/staging2 host
receipt acceptance and revised combined CI. Fresh single-use authorization is
still required for the Meteor integration invocation in that CI execution.
Unrelated working-tree changes and both companion repositories were preserved.
Public deployment/recovery guidance is updated; this infrastructure-only change
does not require a learner/admin UI wiki change or a data migration.

## Image-side source comparison implementation — 2026-10-13

The preceding authorized fresh CI execution on `e9bdfb9e` completed successfully
([run 38427845958, attempt 2](https://github.com/memphis-iis/MoFaCTS/actions/runs/38427845958/attempts/2)):
server 811 passed/15 pending, browser 1,104 passed/7 pending, harness 16 passed,
zero failures; Phase 0 72/72 and capture 75/75 on Linux. Toolchain, locked package
install, lint/typechecks, post-test source verification, metadata retention,
Docker smoke and cleanup passed. This evidence applies to that previous source.

The next slice adds optional image-side comparison before compilation. Shared
Docker inputs now own the recipe/ignore metadata; a pinned Node observation
stage hashes that exact tree, and compiler copies consume the observed inputs.
Runtime receives a bounded JSON observation outside the input hash. Requested
comparison requires the existing digest, base revision and explicit dirty
provenance; mismatch aborts construction. Ordinary builds record comparison
unavailable without requiring a proof or changing startup/permissions.

The capture Compose override changes only context and two provenance arguments;
all other resolved build/image/runtime values remain checked. CI's successful
source job exposes its existing identity through job outputs, the single smoke
build receives those values, and a runtime metadata assertion compares them.
No extra Meteor invocation, image compilation, dependency or production record
is introduced. No acquisition or image result is relabeled security PASS.

Local checks pass: full app typecheck and lint (28 existing vendor warnings,
zero errors, 318 syntactic surfaces), Phase 0 72/72, source-security 41/41, and
capture **78 passed, 0 failed, 2 Linux-only skips** (80 total). Tests cover normal
unavailable observations, exact bytes/empty directories, malformed provenance,
output self-reference/replacement rejection, Compose mutation boundaries and
existing synthetic capture/build wiring. Workflow/YAML/shell validation and
diff hygiene pass. An initial old COPY-path assertion failed after the deliberate
stage change, was updated to assert observed-source consumption, and passed on
rerun. This revised Docker/CI path has not executed yet; no build or deployment
ran in this slice.

Image-side comparison remains `source-matched-unqualified`. Required next work:
fresh authorized CI/Docker execution, final canonical Compose candidate proof,
stronger pre-test sealing and complete test-evidence validation, then protected
release/host and historical compatibility gates. Staging2 and production remain
unchanged. No user-facing UI/content/schema or database migration changed.

## Consolidated repair release sequence — 2026-10-09

The approved six-step sequence is: commit the current changes; verify exact-commit
CI and Security; build one canonical Compose image and deploy it to staging2 with
rollback retained; run consolidated staging browser/security acceptance; record
outcomes and close only the accepted repair batch; then resume remaining Phase 0
work, stopping at unresolved decisions. Production and original staging remain
outside this sequence.

Step 1 review: the upload/browser repairs are already committed in `309f89c2`.
The remaining checkout changes implement Prolific test-study setup and include
public authoring guidance; the wiki already describes this workflow. Reviewed
methods require admin/teacher roles, rate limits and owner-bound operations.
Focused synthetic Prolific tests passed **48/48**. Real provider test-study launch
is not established by those tests and is outside the upload/browser acceptance
session; no provider credentials or external creation calls are needed here.

The first October 9 native Meteor invocation ended abnormally before final suite
totals. The separately authorized retry completed with **exit 0**: harness
**16 passed, 0 failed**; server **775 passed, 15 pending, 0 failed**; browser
**1,092 passed, 7 pending, 0 failed**. This result covers the working checkout,
including the Prolific setup changes; exact-commit CI remains the next gate.
Full app typecheck and lint passed (28 upstream vendor warnings, no errors),
with **310** syntactic security surfaces. Source-security passed **41/41**,
Phase 0 contracts **72/72**, source-capture contracts **50/50**. The production
dependency audit reported **seven moderate**, no high/critical findings.

Both invocations' orphan test Mongo processes were ownership-verified before
stopping; database files were retained. Test ports are clear, the manifest guard
passes, and the canonical watcher is ready with health, browser bundle, HMR,
supervisor and four active Change Streams. No further native Meteor invocation
is planned unless new changes or failures justify one and authorization is fresh.
Phase 0 remains open. Later step outcomes will be recorded here as they occur.

### Staging2 candidate and acceptance checkpoint

Steps 1–3 are complete. Commit `a3155584ca26bbd03b83a123f9852aeddaa29a50`
was pushed to main. Its [CI run](https://github.com/memphis-iis/MoFaCTS/actions/runs/37917879685)
and [Security run](https://github.com/memphis-iis/MoFaCTS/actions/runs/37917879795)
both passed. One clean Git archive was built with the supported Compose workflow,
without cache. The resulting staging2 image has source revision `a3155584` and
Docker image identity `sha256:5eadcf85e2ec98e9a2e7bf594f440896c45451315da223f5bd8dbb6b5d865c20`;
the remote identity matches. The runtime bundle dependency audit reported zero
vulnerabilities; this is distinct from the application/build dependency audit.
The previous image and protected deployment configuration were retained.
Only the staging2 application was replaced; existing database volumes remain.

Before deployment, world-writable root-owned deployment inputs were corrected
after inventory: directories 755, non-secret regular files 644, shell scripts
755. The private environment file remains 600. Compose validation passed and the
ordinary operator can no longer write the Compose definition. An initial command
omitted the existing Compose project name and hit a container-name conflict;
only its newly created, unattached empty resources were removed. Deployment then
used the recorded `staging2` project and completed with a healthy application.

Step 4 completed for the representative repair acceptance scope:

- Synthetic DDP probes passed **28/28**, including anonymous/cross-user/admin
  denials, forged owner rejection, duplicate identifier rejection, completed
  asset abort denial, public byte integrity, private download denial, retired
  HTTP endpoint 410 and persisted owner continuation after reconnect and an
  application-only restart. Completed synthetic assets were removed through the
  separately guarded management operation.
- Chrome voice preview played unmuted with advancing playback time and no player
  error. Blocking the sample request produced the localized inline failure;
  temporary diagnostics and the original audio preference were restored.
- Visible theme confirmation passed initial Cancel focus, Cancel/Escape
  preservation and return focus, and Confirm deletion of only the named disposable
  theme. Confirm returned focus to Export Active Theme. The original Default
  theme was restored and all three system themes remain. Deletion acceptance used
  the UI, not a backend cleanup call.
- The first file-chooser attempt timed out when targeting the package input.
  The user confirmed extension file access was already enabled. Retrying through
  the visible drop-zone control succeeded: package upload as a separate synthetic
  copy, media upload and Anki analysis all passed. The wizard identified one note,
  one card, one media file and its fields. The disposable package copy was removed
  through the visible guarded confirmation. No extension change was required.
- The existing synthetic learner resumed its lesson after reload, submitted a
  correct response and returned to a dashboard with the saved progress. YouTube
  playback advanced to the ten-second question checkpoint. Player/Plyr resources
  returned 200. This is representative coverage, not every lesson or provider.
- A temporary theme loaded the Google stylesheet and font files with 200 responses
  and applied Roboto. The browser's intentional personal Default override initially
  kept the server theme from appearing; selecting the temporary theme exercised the
  font. Both server/browser Default were restored and the disposable theme deleted.
- The served CSP and nosniff header remain intact; ordinary JavaScript evaluation
  and inline script execution were denied. The retired cookie was absent after
  login, reload and an explicit supported Meteor disconnect/reconnect; reconnection
  restored an authenticated connection. Temporary diagnostic state was removed.

The healthy candidate remains on staging2 with the verified image identity and
rollback retained. Step 5 closes the identified upload/voice/theme repair batch;
it does not qualify every security surface or close Phase 0. Production and
original staging were not changed. No new Meteor invocation was needed.

GitHub separately reports high development-dependency alert 155, `node-forge`
(`GHSA-86w9-cpqp-85rv`), in `mofacts/package-lock.json`, with no patched version
listed at this checkpoint. This is not the runtime bundle audit's zero-findings
claim. Reachability/remediation remains a separate dependency-triage task; the
alert has not been dismissed or treated as fixed.

Step 6 resumes at the existing approved source-test design: acquire supplemental
test inputs, run the complete supported Linux source-test lane against a writable
derivative, seal the candidate and bind final in-image source proof. This remains
unfinished implementation, not release evidence supplied by this staging session.
Release-record readers, protected host receipt ownership/retention and V1 history
approval remain separate unresolved decisions. New concurrent SPARC source and
wiki documentation changes were preserved; they are not in candidate `a3155584`.

## Phase 0 continuation — supplemental test inputs, 2026-10-09

The user chose to defer development alert 155. Prior dependency/source/runtime
triage located `node-forge` under Rspack's development HTTPS-certificate helper;
the deployed application bundle did not contain that package. The alert remains
open, with no dependency override, dismissal or claim of repair in this batch.

The first source-test implementation slice adds the opt-in `collect-tests`
capture action. It verifies the existing capture, copies it into a separate
owned derivative and adds the reviewed root/test/deployment fixtures needed by
the existing checks. Supplemental files cannot replace captured build files
with different bytes or native modes. Missing inputs, links, private/cache paths
and resource-bound violations fail explicitly. Failed acquisition removes its
incomplete derivative; an existing derivative is never silently replaced.
The receipt binds the build identity, reviewed selection contract and resulting
local tree digest. Every success remains `test-inputs-captured-unqualified`.

Verification: full application typecheck and vendor typecheck pass; lint passes
with the existing 28 upstream vendor warnings and 310 syntactic surfaces;
Phase 0 tests pass **72/72** and source-security tests **41/41**. The expanded
capture suite passes **66**, fails **0**, and skips **1** Linux-native file-mode
test on Windows (67 total). Synthetic integration covers fresh capture
verification, receipt identity, reuse rejection and failed-derivative cleanup.
No real Docker capture, Meteor integration, build or deployment ran for this
slice. No dependency, application behavior, data contract or security surface
changed; the maintainer capture guide documents the new action.

Remaining implementation: exercise collection on the supported Linux lane,
complete test discovery/evidence checks and runner cleanup, enforce stronger
sealing, and bind final source proof inside the canonical image build. This
checkpoint does not establish full test-input closure or close Phase 0.
External release/host evidence ownership and V1 historical-reader decisions
remain open. The normal build and production command sheet are unchanged.

## Phase 0 efficiency revision — reuse existing Linux CI, 2026-10-09

The user approved reusing an existing automated lane and limiting staging2 to
deployment-specific acceptance. Source review confirms ordinary CI already runs
the full Meteor server/browser suite on Ubuntu with the pinned toolchain,
Chromium and a disposable MongoDB replica set. The independent Security workflow
already runs the source-security suite, surface classification and secret and
dependency scans. The manual Change Streams qualification injects database
faults/restarts and therefore retains a distinct, explicitly authorized purpose.

The CI definition now adds the Phase 0 and capture contract suites to its existing
test job, without adding a second Meteor invocation or duplicating Security's
source-security suite. The [lane contract](security-audit-phase0-contracts.md#23-supported-source-test-lane-and-evidence-binding)
and public deployment/capture guides now select existing Linux CI as the primary
full suite for committed releases. This supersedes the preceding proposal to
implement another routine full runner locally or on staging2. Dirty-source
qualification remains a separate opt-in future capability, not a requirement
for ordinary committed releases or a reason to borrow clean-commit evidence.

Remaining source qualification still requires capture/protection of actual
build/test inputs, complete test outcome/discovery evidence, and matching source
digests inside the final canonical Compose image. A passing commit SHA or CI's
separately built smoke image does not establish those missing bindings. Staging2
continues to own deployed image/configuration identity, readiness and affected
HTTPS/browser/security acceptance. Unchanged candidate/configuration acceptance
can be reused; full regression repetition is not a routine staging gate.

Local verification passes: workflow YAML and exactly one ordinary Meteor
invocation validated; Phase 0 **72/72**, capture **66 passed, 1 Linux-mode skip**,
and source-security **41/41**. Diff hygiene passes. No app source or dependency
changed, so full app typecheck/lint were not repeated for this workflow/document
revision. No new Meteor run, Docker command, workflow dispatch, server connection
or deployment ran. GitHub execution of the revised workflow remains pending
fresh authorization; the development alert remains deferred and open.

## Phase 0 source observation implementation — 2026-10-09

The separately authorized push of `a6135d0b` completed successfully.
[CI run 37974478896](https://github.com/memphis-iis/MoFaCTS/actions/runs/37974478896)
and [Security run 37974478765](https://github.com/memphis-iis/MoFaCTS/actions/runs/37974478765)
both passed for that exact revision. Linux Phase 0 tests passed 72/72 and capture
tests 67/67 with no skips; harness 16 passed, server 775 passed/15 pending,
browser 1,092 passed/7 pending, zero failures. Docker smoke and cleanup passed.
Those results establish the previous CI revision, not execution of the following
new capture integration or qualification of the staging2 image.

The next implementation slice integrates the existing capture helper with that
same CI job. `prepare-tests` atomically owns capture/collection cleanup; every
ordinary source/test command uses its writable test derivative. `verify-tests`
checks supplemental source/recipe/ignore bytes and uses Docker's real filter to
re-export tested build inputs. Their native digest must match the original build
identity after dependency synchronization and again after testing. Cache/output
exclusions remain Docker-owned; no second ignore interpreter or arbitrary
manifest normalization is introduced. CI retains only bounded digest metadata,
associated with the run/attempt, for 14 days. No raw source or private files are
uploaded; this does not choose protected release/host retention ownership.

Owned test cleanup removes installed dependency/cache links without following
their targets, while captured build-source cleanup retains its strict link
rejection. Synthetic regression coverage verifies mismatched supplemental
inputs, altered Docker-observed build bytes, changed ignore rules, failed
combined acquisition and preservation of external cleanup-link targets.

Local verification passes: full app typecheck; full lint with the existing
28 vendor warnings, zero errors and 310 syntactic surfaces; Phase 0 72/72;
source-security 41/41; capture **72 passed, zero failures, 1 Linux-mode skip**
(73 total). Workflow YAML, captured command working directories, single Meteor
invocation and shell syntax validate. PowerShell syntax and diff hygiene pass.
No new Meteor integration, actual Docker acquisition/build, push or deployment
has run for this implementation. No app behavior, dependencies or data changed.

The retained state is `test-inputs-verified-unqualified`, not a passing source
qualification or production proof bundle. Remaining gates include an authorized
Linux trial, stronger candidate sealing, complete discovery/outcome evidence,
matching final canonical Compose image source, and protected release/host and
historical compatibility work. Staging2 and production remain unchanged.

## Third authorized Meteor invocation — 2026-10-07

The third freshly authorized `npm run test:ci` finished with **exit 1**.
Harness: **16 passed, 0 failed**. Server: **721 passed, 15 pending, 4 failed**.
Browser: **1,086 passed, 7 pending, 5 failed**. All three rendered theme
confirmation tests now pass, including Cancel/Escape, selected-row deletion,
duplicate submission protection and focus retention. The upload ownership,
transport/cookie, download boundary and voice-preview tests also pass.

The remaining failures concern concurrent work outside this repair batch:
three analytics-method history selectors, one dashboard assessment-history count,
and five learner-history construction tests whose fixtures now lack required
feedback text. Full application typecheck also failed on a removed
`createAssessmentModelEvidenceRecord` export used by the resume integration test
and a duplicate `levelUnitType` property in `server/publications.ts`; lint failed
on that duplicate property. These are results from the checkout at check time,
which includes concurrently edited source. No unrelated code was changed to
obtain passing checks. Source-security tests passed **34/34**, and standalone
voice-preview tests passed **2/2**.

The runner removed test-driver resolutions, and the manifest artifact guard
passed. The orphan MongoDB process was matched to this invocation's temporary
database directory, test port and exited parent before stopping it; no database
files were removed. Neither test port remains listening. The canonical local
watcher was already running when restoration was requested; status verified app
health, executable browser bundle, HMR, active supervisor and 37 Change Streams.

Required verification failures still block commit, push and staging2 release.
No commit, push, image build or deployment occurred. This invocation consumed
its single-use authorization. Staging Chrome playback, visible theme deletion
and the remaining remote security/browser acceptance checks remain outstanding.
This result does not close Phase 0 or establish committed-image release confidence.

## Authorized Meteor rerun — 2026-10-07

The second freshly authorized invocation finished with **exit 1**: harness
**16 passed, 0 failed**; server **722 passed, 15 pending, 0 failed**; browser
**1,073 passed, 7 pending, 3 failed**. The corrected admin fixture reached the
real rendered confirmation. Two cancellation assertions incorrectly expected the
shared component's section to be removed: its intentional contract retains a
hidden section. Those tests now inspect only `aria-hidden="false"` confirmations.

The Confirm test exposed an actual focus issue: restoring focus to Delete was
followed by disabling the row during the command, leaving focus on the document
body. The existing Export Active Theme button now carries the controller's
already-defined return-focus marker. Confirm places focus there before starting
delete; Cancel/Escape retain their row-trigger focus behavior. No control was
added, no authorization changed, and the inline controller is preserved. The
regression now also removes only the selected synthetic row on command completion
and checks that focus remains on that stable control while the other row remains.

These source/test corrections have not had another Meteor run. Commit/push and
staging2 release remain blocked by the required failed integration check; the
single-use authorization was consumed by this invocation. Full application typecheck and lint passed after these corrections (55 upstream
lint warnings, no errors). The canonical watcher was restored and verified: app
health, executable browser bundle, HMR on 8082 and supervisor are ready, with four
active Change Streams. No listener remains on the test ports.

The test runner removed driver resolutions; the artifact guard passed and the
version manifest has no semantic diff. The owned orphan test MongoDB was matched
to this rerun's temporary directory, test port and exited parent before stopping
it. No database files were removed. Upstream package npm cache remains ignored.
Production, original staging, provider credentials and unrelated changes remain
untouched. Phase 0 and this candidate's browser/security acceptance remain open.

## Authorized Meteor integration result — 2026-10-07

One freshly authorized `npm run test:ci` invocation finished with **exit 1**.
Harness: **16 passed, 0 failed**. Server: **722 passed, 15 pending, 0 failed**.
Browser reporter: **3 failures**, all in the new theme-confirmation tests. The
browser passing/pending totals were not retained in the bounded output; no
combined passing count is claimed. The package-method, upload ownership and
server download-boundary tests completed without server failures. The full run
used the working checkout, including unrelated concurrent changes, and does not
qualify a future committed-source image.

All three failures occurred before opening a confirmation: the selected theme's
Delete button was absent. Source inspection identified a test-fixture error:
Blaze checks `__helpers.has(name)` before `__helpers.get(name)`, but the synthetic
admin fixture stubbed only `get`. The fixture now declares helper presence as well
as its value. Application authorization and the confirmation repair are unchanged.
This correction still requires another authorized Meteor run; the failed run does
not establish confirmation rendering, focus or deletion acceptance.

The watcher was already stopped before this invocation, with an earlier MongoDB
connection-pool failure recorded. It was explicitly kept stopped during testing.
The runner removed transient test-driver resolutions; the manifest artifact guard
passed. The remaining test MongoDB process was verified against this invocation's
temporary database directory, test port and exited parent, then stopped without
removing database files or affecting another process. The canonical watcher was restored: app health, executable browser client bundle,
Rspack HMR on port 8082 and supervisor are ready, with two active Change Streams.
Full application typecheck and lint passed after the fixture correction; lint
retains 55 upstream warnings and no errors. The corrected fixture is not yet
Meteor-verified.

No commit, push, image build or staging2 deployment occurred. Required integration
failure blocks release. The new package retains upstream `.gitignore` so generated
Meteor npm cache/shrinkwrap output stays untracked. Production, older staging,
provider credentials, learner histories and unrelated source edits are preserved.
Phase 0 and all candidate browser/remote acceptance checks remain open.

## Upload/browser repair implementation checkpoint — 2026-10-06

The approved repair batch is implemented in the working checkout, not yet
committed or deployed. Production and the older staging installation are unchanged.
Phase 0 remains open. See [the upload guide](../docs/uploads.md) and the maintained
package's [provenance and upgrade instructions](../mofacts/packages/ostrio-files/MAINTENANCE.md).

- Maintained upstream `ostrio:files` 3.0.1 source is pinned to
  `442a08912595c552c49fabebf8684bf896ee0fb5`, preserving its license and dependencies.
  DDP start establishes the caller as pending owner; write/finish/abort authorize
  from persisted ownership before stream/file access. No administrator bypass is
  present. Duplicate identifiers and client filename substitution are rejected;
  abort cannot remove completed assets. Missing owners require a new upload.
- HTTP upload code and file-cookie authentication are removed. Explicit HTTP
  transport fails, the app-owned retired endpoint returns 410 before lookup,
  and the client expires the former host-only `x_mtok` cookie without renewing it.
  Existing download visibility and URLs are preserved.
- Voice preview uses only the ten offered direct documentation URLs, owns one
  audio instance and reports failure in localized inline TTS status. Theme
  confirmation now reads its reactive view before checking nonreactive scope.
- Real Meteor tests were added for generated package handlers with Mongo and file
  streams, missing-owner rejection and persisted continuation, DDP-only/cookie
  behavior, download boundaries and Blaze confirmation rendering. They are
  automatically discovered by the existing test entries; they have not yet run.
- Full application typecheck: **passed**. Voice-preview lifecycle tests: **2 passed**.
  Source-security tests: **34 passed**. Full lint: **passed**, with 55 retained
  upstream-style warnings and no errors; the security contract covers **305**
  syntactic surfaces including the package's four generated methods and raw asset
  route. The disabled generated Remove method is classified explicitly. This is
  a narrow package binding, not completion of the runtime-registry redesign.

Fresh single-use authorization is still required for the Meteor suite. Commit,
push, committed-source Compose build, rollback retention and staging2 deployment
remain pending the required checks. Chrome playback and visible theme deletion,
wire-level owner/other-user probes, actual process-restart continuation and the
existing CSP/learner/Anki/fonts/YouTube regressions remain **NOT RUN** for this
candidate. Prior baseline checks below do not establish acceptance for this code.
No security item is marked closed by the local source checks. Unrelated concurrent
content, video and launch work is preserved and excluded from this batch.

## Current checkpoint — 2026-10-04

**Phase 0 remains open.** An authorized isolated non-production target, referred to here as `staging2`, is now provisioned and running. This resolves the missing test-host prerequisite; it does not complete the security qualification lanes. Production and the older frozen staging installation were not changed.

The signup form repair was committed and pushed as `e30294210c36a02350486efe68955b9666d50827`; its wiki FAQ update was committed and pushed separately as `7448876`. The application image was built on the workstation through the canonical base Compose workflow from a Git archive of the application commit, transferred directly to the test host, and loaded without a registry publication. The archive SHA-256, transferred image identity, running image identity, and source-revision label were checked. Docker-inspected image ID: `sha256:1c37cc58e98b645d254dc10c4a6f3c971e6dd4132f7511a423245ff472c4e614`, Linux/amd64. This is an observed deployment identity, not the planned authenticated source-test/image/release proof.

The separately authorized native Windows Meteor integration invocation completed with exit 0: harness **16 passing, 0 failing**; server **695 passing, 15 pending**; client **1,019 passing, 7 pending**; final server and client failure counts **0**. Full app typecheck and lint passed; lint covered **300 syntactic security-surface entries**. The runner removed transient test-driver resolutions, the artifact guard passed, the owned orphan test MongoDB process was stopped, and the canonical local watcher was restored with health, browser bundle, HMR, supervisor and Change Streams ready. The suite ran against the working checkout, including unrelated local changes; those changes were excluded from the committed deployment. This run therefore does not establish the unfinished exact-snapshot Linux qualification contract. No additional test invocation is authorized by recording this result.

| Recorded check on 2026-10-04 | Result | Limit |
| --- | --- | --- |
| Canonical application image build | PASS; Meteor compiled on attempt 1 | Ordinary cached build; not a new source-capture/default-path equivalence qualification |
| Configured runtime npm audit | PASS; zero reported vulnerabilities | Separate build-time dependency audit reported 31 vulnerabilities, including 16 high; GitHub dependency alerts also remain. No whole-image security claim |
| Image transfer and running identity | PASS; archive checksum and image/revision observations matched | Direct transfer only; published registry/platform mapping and final proof binding remain open |
| App, authenticated MongoDB replica set, Redis | Healthy; replica initialization exited 0; 10 active Change Streams observed | Runtime health does not establish authorization, report integrity or full application readiness |
| Public HTTPS | Valid certificate; landing, health, signup and SockJS info endpoints returned 200 | Browser interaction, WebSocket session behavior, headers/CSP, cookies and effective host exposure qualification remain pending |
| Host compatibility | Maintained Ubuntu AWS LTS kernel `6.8.0-1066-aws` installed and booted successfully | The initially provisioned `7.0.0` kernel was rejected by MongoDB; the supported kernel track was changed with explicit authorization |
| Pre-upgrade backup | Created; required database, asset and configuration archives present; previous image retained | Restore and rollback were not exercised; this operational safeguard is not an added scanner control |
| Administrator/learner browser flow and email delivery | NOT VERIFIED on this target | Chrome blocked the automated visit; an available administrator credential does not prove signup, verification, assigned role or successful login |
| Authenticated deployment readiness and security probes | NOT RUN on this target | Earlier local application smoke results do not substitute for these remote checks |

Evidence comes from the authorized execution results and the private deployment checkpoint, which is kept outside Git. No credentials, private runtime settings, learner records, host addresses or credential-file contents are included here. The initial records reconciliation performed no new host inspection, test, build, deployment, commit or push. The separately authorized baseline checks below supersede the corresponding pending observations above. The Phase 0, capture and source-security suite counts in the September checkpoints are historical results, not October 4 reruns.

The dated checkpoints below retain their original execution scope. Older `NOT RUN`, frozen-target and authorization statements describe those earlier checkpoints; they must not override this current checkpoint. Provisioning/deployment permission for `staging2` does not authorize every future security probe, host-audit installation or workflow dispatch. Every new `npm run test:ci` invocation still requires fresh, single-use authorization.

### Authorized staging baseline — 2026-10-04

**Partial; Step 2 remains open.** The following bounded checks used only the isolated target. No application repair, service restart, deployment, Meteor integration invocation, full security scanner, restricted audit-helper installation or production action occurred.

| Baseline check | Current result and evidence |
| --- | --- |
| Administrator access | PASS: the existing signed-in browser session reached admin pages and successfully invoked admin-only deployment readiness. This does not establish a fresh login or a learner denial test. |
| Email verification | The configured owner's email is verified: a minimized read-only database query returned existence/verification booleans only. Mailbox receipt, link handling and a fresh delivery test were not independently observed. |
| Deployment readiness | PASS: all 11 checks passed at `2026-10-04T14:46:09.666Z`, including authenticated MongoDB 8.0.32, strict Change Streams (12 observers, four collections, zero rejected starts), owner role, storage and Redis PING. Content validation covered zero TDFs; it is not learner-flow evidence. |
| Runtime health | App, MongoDB and Redis were healthy. The supported AWS LTS kernel remains `6.8.0-1066-aws`. |
| HTTPS and WebSocket proxy | HTTPS returned 200 with normal certificate validation; HTTP redirected with 308. The secure `/websocket` request returned 101; the insecure request returned 308. The secure curl probe timed out after receiving the upgrade because it intentionally left the connection open for only three seconds; no application message/session persistence test was performed. |
| Security headers | One-year HSTS, frame denial, MIME protection, referrer and permissions headers match the existing baseline policy. **FAIL: the main document supplies neither a CSP response header nor a CSP meta tag.** The existing `external.csp` control requires frame/object/base/form restrictions and would fail on this response. A coherent proxy policy repair and functional verification remain separate work. |
| Cookies | Cookie values were withheld. Observed `x_mtok`: Secure, SameSite=Lax, not HttpOnly. Three experiment-context cookies: Secure, SameSite=Strict, not HttpOnly, consistent with the client cookie helper. Authentication-token ownership and whether a changed cookie contract is appropriate remain unqualified; observation alone is not a complete session-security verdict. |
| Host listeners and exposure | App and Caddy management bind to loopback; MongoDB/Redis have no published host ports. From the permitted workstation, TCP 22/80/443 were reachable and 3000/27017/6379/2019 were not. UFW is inactive, so the cloud firewall remains the SSH exposure boundary. The AWS console session expired and the configured CLI identity was denied `lightsail:GetInstancePortStates`; saved cloud rules, access from another source and IPv6 restriction were not freshly established. |
| Synthetic learner flow | NOT RUN: the normal UI showed one administrator account and no lessons. A two-card package was prepared privately from the prior bounded synthetic fixture structure. The browser file-chooser event timed out before selecting/uploading it; no upload receipt or new learner account exists from this execution. Complete the normal upload/account setup before testing lesson entry, answer persistence and reload/resume. |

The upload page is retained for user handoff. Browser policy requires the user to enter and submit any new learner credential. The prepared package, screenshot and operational checkpoint stay outside Git. Only this status record was edited; unrelated application work was preserved. These results do not close Phase 0 or qualify the pending source-bound, report-contract, provider, restricted-host or runtime-authorization lanes.

### Staging baseline continuation — 2026-10-04

After the user restored AWS access and uploaded the prepared package, the saved Lightsail rules were inspected in the authenticated console: TCP 80 and 443 accept IPv4/IPv6; TCP 22 permits only the operator workstation's IPv4 `/32`; no IPv6 SSH rule or database/Redis opening was present. This supersedes the earlier unavailable cloud-policy observation. It verifies configured rules, not an independent connection from a second source or every IPv6 probe.

The normal Content page listed the uploaded **Staging2 Baseline Synthetic** package. Using the existing administrator session, the bounded lesson smoke passed: dashboard lesson discovery, Start, instruction rendering, instruction reload, Continue into practice, one correct typed response, next-item progression, save/return, and dashboard reload with **one practiced item and 100% accuracy** retained. Reopening the captured instruction URL resumed the practice unit with retained accuracy. Adaptive item selection changed on resume; exact next-card equivalence was not asserted. The synthetic trial remains attached to the administrator account; it is not evidence from a distinct learner role or a real learner history.

A fresh unauthenticated DDP connection invoked `deploymentReadiness` and `getDeploymentBrandProfileDraft`. Both denied access, with `not-authorized` and `unauthorized` respectively. Only those two anonymous method boundaries were checked; cross-user, learner, publication and download coverage remain pending.

Readiness passed **11/11** again at `2026-10-04T19:20:47.452Z`: MongoDB 8.0.32 authenticated; 17 strict Change Streams observers across seven collections; zero rejected starts; one probability expression in one TDF validated; remaining settings, owner, storage, backup configuration and Redis checks passed. No restart, integration-suite invocation, scanner dispatch or deployment occurred.

**Step 2 remains partial.** The existing authentication scanner consumes protected pre-created identities and does not provision accounts. Normal public signup and admin CSV import both require a new password and send verification mail when required. No database role/verification modification, invented account bypass or replacement account-provisioning path was introduced. A distinct verified learner identity is still required for learner-versus-admin tests and independent email-delivery evidence. The absent CSP remains a confirmed failure of the existing external policy; cookie-contract qualification remains open. Private screenshots and the deployment checkpoint retain operational evidence outside Git. Unrelated working-tree changes were preserved, including concurrent deployment-documentation and content-mapping work.

### Synthetic learner baseline completion — 2026-10-04

**The bounded Step 2 checks have now been executed; the security baseline is not clean.** The earlier learner-setup blocker was resolved through the application's existing `signUpUser` API over HTTPS/WSS, using a generated synthetic credential and an operator-controlled mailbox alias. This used normal password validation, account creation and verification mail; no database identity/role/verification edits, disabled authentication or new application provisioning code were used. Credential creation through the server API was separate from browser password entry; subsequent sign-in used the existing generated credential. The private durable credential uses Windows DPAPI encryption. Temporary plaintext login transport files were removed after use.

The targeted verification message arrived in the operator mailbox. Following its normal staging verification link produced a session explicitly labeled **Learner**. A separate password-login DDP probe succeeded and then tested `deploymentReadiness` and `getDeploymentBrandProfileDraft`; both denied the learner with `not-authorized` and `unauthorized`. The probe session logged out. A browser visit to `/admin/tests` redirected the learner to `/home`, where admin controls were absent. These are representative method/route checks, not full surface, cross-user, publication or download authorization coverage.

The distinct learner passed lesson discovery/start, instruction reload and Continue, a correct typed response and next-item progression, save/return, dashboard reload with **one practiced item and 100% accuracy**, and cold instruction-URL resume into the practice unit with retained accuracy. The synthetic lesson and its two synthetic account histories remain available for later qualification. No raw history export or production data was used. The learner browser session was logged out and the original administrator was restored through normal browser password login; the final dashboard showed the administrator role.

Remaining findings are the absent CSP and the unqualified cookie/token contract. Full TLS cipher/protocol enumeration, probes from another source, complete IPv6 reachability, session expiration/revocation, provider, cross-user and full report-contract lanes remain separate qualification work. All 11 readiness checks passed after upload; no additional readiness claim is made for every possible application feature. No integration-suite rerun, service restart, deployment, application repair, commit or push occurred. Documentation whitespace checks passed; unrelated work was preserved.

### Staging CSP repair and file-cookie investigation — 2026-10-04

**The approved CSP repair is deployed on the isolated target; Phase 0 remains open.** The canonical self-hosted Caddy example now supplies a deferred default `Content-Security-Policy`. Application endpoints that return their own stricter policy retain that policy. Script execution is limited to the application and reviewed YouTube player paths; WebAssembly compilation is permitted for Anki analysis. Inline script/style blocks and ordinary JavaScript evaluation remain prohibited. Dynamic style attributes have a separate, bounded exception. Frame, object, base and form restrictions are enforced, with reviewed external font, media and browser API destinations documented in the reverse-proxy guide. No dependency or application authentication contract changed.

The candidate was validated with the installed Caddy, and a loopback-only response probe confirmed exactly one default CSP on ordinary responses and preservation of a stricter downstream CSP. The existing host configuration was retained privately, then Caddy was reloaded successfully. The public document returns 200 with one enforcing policy and the existing security headers; HTTP redirects with 308 and health returns 200. The temporary probe listener was removed. The application image remains `sha256:1c37cc58e98b645d254dc10c4a6f3c971e6dd4132f7511a423245ff472c4e614`; no application rebuild, restart, production deployment or old-staging change occurred.

| Verification after CSP deployment | Result and limit |
| --- | --- |
| Source security regression suite | PASS: `npm run security:test:source`, 32 passing tests, exit 0; includes the proxy policy contract. This is source evidence, not complete browser coverage. |
| Configured lint | PASS: `npm run lint`, exit 0; server boundary, transient test-artifact guard and 300 security-surface entries checked. |
| Administrator login / readiness / WSS | PASS: fresh browser password login restored the administrator role; authenticated WSS probes completed; all 11 deployment-readiness checks passed after the proxy reload. |
| Independent learner flow | PASS: a second synthetic account used normal signup, verification mail/link and password login. Lesson start, instruction reload, typed correct response, next-item progression, save/return, dashboard reload and cold instruction-URL resume retained 100% accuracy and one practiced item. No exact adaptive next-card equivalence claim. |
| Themes and hosted fonts | PASS: theme activation/restoration and a temporary font theme loaded Google's stylesheet and font files with HTTP 200. Server/browser defaults were restored and the temporary custom theme removed. |
| Anki / WebAssembly | PASS: normal file selection and Analyze Deck parsed a one-note synthetic APKG with one image into the setup page. No CSP rejection observed. Full generated-package publication and modern compressed APKG formats were not tested. |
| Local media | PASS: normal Manage Media upload reported success, the synthetic PNG rendered through its served asset URL, and normal file deletion returned the lesson to zero attached media. |
| YouTube / Plyr | PASS: a synthetic lesson referencing an existing authored video loaded the iframe API, player script, privacy iframe, metadata and Plyr icons; playback advanced and reached the synthetic checkpoint. This is representative playback, not every video/resume/provider combination. |
| Public voice sample | NOT QUALIFIED: Test voice issued the expected public sample request, but Chrome reported `net::ERR_BLOCKED_BY_ORB`. No CSP rejection was observed; an independent HTTPS request returned audio with status 200. Audible playback and its browser failure cause remain unresolved. |
| Credentialed providers | NOT RUN: staging provider keys/model bindings are absent. Policy destinations were reviewed; no production credential or paid provider call was added. |

The `x_mtok` cookie is owned by `ostrio:files@3.0.0`, whose deployed client writes the current DDP session ID and whose server resolves it to a live session's user ID for HTTP file requests. It is a file-session bearer capability, separate from the persistent Accounts login token. Its client writer requires JavaScript access; adding HttpOnly blindly would not preserve this contract. The three experiment cookies remain client-owned routing/context fields, not independently demonstrated authentication tokens. No cookie flags, account storage, package implementation or file visibility rule was changed.

Two verified synthetic learners and disposable files established the following bounded outcomes:

- Anonymous DDP writes and owner DDP writes after logout were denied with 403.
- **Confirmed ownership gap:** learner B could write a chunk to learner A's in-progress upload through `_FilesCollectionWrite_Assets` when supplied A's upload identifier. The test used the same synthetic bytes, did not establish identifier discovery, and touched no other upload. The deployed package checks authentication while continuing an upload but does not enforce the initiating owner's identity in this path. A focused owner-bound upload repair and regression coverage are required; authentication redesign was outside this approved investigation.
- Private-marked downloads returned 404 for anonymous, other-learner and owner requests; the app-owned raw asset route deliberately serves only `meta.public === true`. A public-marked synthetic download returned 200 with exactly matching bytes. This does not qualify all export/download surfaces.
- HTTP upload requests with missing, invalid, live, logged-out and disconnected file cookies all returned 404. The app-owned raw `/cdn/storage/Assets` route intercepts the package upload URL, including its authenticated positive control. These responses **cannot establish cookie expiry or revocation**. The supported browser uploads exercised here use DDP; any retained HTTP upload contract needs explicit route ownership review before qualification. No alternate route or bypass was added.

Disposable upload probes, temporary media and the font theme were cleaned up; synthetic identities and lesson fixtures remain for later qualification. Durable credentials are DPAPI-encrypted in the approved private Desktop folder. Temporary plaintext credential transport files were removed. Private receipts and screenshots contain no cookie/login token values or raw learner history. The theme's Delete action did not expose a visible confirmation during cleanup; the owned temporary theme was removed through the existing admin-guarded `deleteTheme` method, with deletion and restored defaults verified. Its UI behavior was not redesigned or attributed to CSP without evidence.

The reverse-proxy guide and source regression test were updated. No app TypeScript changed, so this slice did not require another full typecheck. No Meteor integration invocation was run: each still requires fresh single-use authorization. No commit or push was performed. All unrelated working-tree edits, including concurrent content/import/routing and deployment-documentation work, were preserved. Cookie expiry, the HTTP route contract, upload ownership remediation, voice playback, credentialed providers and the broader Phase 0 qualification gates remain open.

## Phase 0 closeout checkpoint — 2026-09-09

The previously open local execution gates have now been run and passed. The authorized Meteor integration suite completed with exit 0 (harness 16 passing/0 failing; server 675 passing/15 pending; client 972 passing/7 pending). The canonical Docker qualification cycle also passed: fresh application build, all 11 readiness checks before and after restart, authenticated admin/learner flow, package upload, instruction reload/resume, response persistence, dashboard count, cold content resume and cleanup. The local candidate was not pushed to a registry or deployed remotely.

The Phase 0 contract and capture suites pass locally: `security:test:phase0` 72/72, `security:test:capture` 50/50, `security:test:source` 30/30, and `security:surfaces` reports 297 covered syntactic entries. Full typecheck and lint also pass. These results close the local characterization and bounded Docker/Meteor gates, but they do not close Phase 0 itself.

Remaining Phase 0 exit items are decisions and protected-lane work: supplemental test-input acquisition and source-bound Linux qualification, final in-image proof binding, external release-record/host-receipt ownership and retention, V1 historical-reader approval with previous-image storage qualification, and authorized non-production HTTPS/host/provider/composition qualification. No production restriction or new security denial was introduced by this closeout work.

## Meteor integration checkpoint — 2026-09-09

The user-authorized `CI=1 TEST_SETTINGS_FILE=<absolute settings.ci.json> npm run test:ci` run completed with exit 0. Harness preflight: **16 passing, 0 failing**. Meteor server suite: **675 passing, 15 pending**. Browser/client suite: **972 passing, 7 pending**. Final runner summary reported **SERVER FAILURES: 0** and **CLIENT FAILURES: 0**. The harness removed/verified no transient `meteortesting:*` entries in `.meteor/versions`; the artifact guard passes.

This was the supported native Meteor integration environment, not Docker or production evidence. No source fixes were required during the run. A post-run supported watcher restart briefly encountered a locked log during rotation; the lock was traced to two diagnostic shell readers, which were terminated, and the canonical watcher was restarted. Final status: port 3200 app health, Rspack HMR, browser bundle, supervisor and Mongo Change Streams all ready. No commit or push was made.

## Full application smoke checkpoint — 2026-09-09

### Authorized repair cycle — 2026-09-09

Shared launch preparation now owns first-instruction initialization through `initializeLessonLaunchEntry`; dashboard and route callers consume the resulting entry decision rather than writing duplicate instruction Session state. Cold instruction URLs with saved progress use the existing content-resume lifecycle and retain the lesson/course descriptor. Caller-specific audio warmup, learner overrides and loading feedback remain in place. Canonical history validation and existing completion restrictions are unchanged.

The item-count failure was `Number(null) === 0` in the client formatter, not evidence of lost stimulus data: the snapshot deliberately supplies an unknown total. `practiceMetrics.ts` now displays the practiced count alone for an unknown total; supplied totals and non-applicable states retain their meanings. No broad stimulus fetch, schema change, data migration, new permission or deployment workflow was introduced.

Regression checks: 18 checked-in decision/formatting tests passed through an isolated TypeScript harness with explicit Meteor/engine boundary doubles; three additional local checks of the actual router bootstrap function passed with mocked I/O, including redirect ordering and course descriptor preservation. These 21 checks are not Meteor integration. Full lint passed. An initial test-only optional-undefined type error was corrected; full typecheck passed afterward. The wiki developer guide documents initialization ownership and unknown-total semantics. Unrelated concurrent course-assignment and existing security/deployment edits were preserved.

### Fresh Docker smoke result — PASS, bounded application smoke

The authorized canonical base Compose build completed with exit 0, using the existing endpoint-bound local Docker builder and ordinary runtime target. Caching was allowed; this was not a new no-cache equivalence run. Meteor compilation succeeded on attempt 1; manifest/toolchain checks and the hardened runtime bundle's configured npm audit passed (zero reported vulnerabilities in that audited bundle). Build-time dependency/deprecation, CSS-order and asset-size warnings remain; this is not a claim that every dependency scope or image layer is vulnerability-free.

Local candidate: `mofacts-qualification-local/mofacts-smoke:qualification-20260909-launch-display`. Docker-inspected immutable image ID and running container image reference: `sha256:a3e88cdf43a104a047da11abb04057c6167ce764014ffe74238e856602774be7`, Linux/amd64. BuildKit separately emitted config digest `sha256:cccdb8cb945093db79223009637a131ba93cba7cb34d6d75d670e022b1a7b01e`. The first startup command incorrectly used that config digest as the addressable image ID and failed before app creation; inspection established the image-store ID above, and the corrected command started that exact candidate. This setup correction did not rebuild or substitute another candidate. Source was the dirty checkout based on `74f0e68dc1bb353747d4bf49f0bb27eb72a43f4d`, including unrelated in-progress edits; this is not a clean-commit release artifact.

Disposable project `mofacts-smoke-fix-20260909` used fresh synthetic accounts/settings and data, loopback port 3321, authenticated MongoDB replica set and Redis. Dynamic assets used the mounted `/root/dynamic-assets` path in this cycle. The independent native port-3200 watcher was left running.

| Live check | Result |
| --- | --- |
| Compose app/MongoDB/Redis health and exact image reference | PASS |
| All 11 application readiness checks before and after app restart | PASS |
| Admin and learner UI signup/login; connected Meteor client | PASS |
| Admin-only method allows admin, rejects learner with `unauthorized`, also after restart | PASS |
| Synthetic two-card ZIP upload through the normal admin UI | PASS |
| First instruction page reload restores unit 0; Continue reaches practice | PASS — previous failure resolved in this image |
| Correct typed response saves and shows 100% accuracy | PASS |
| Dashboard shows `1`, not `1 / 0`; retained through browser reload | PASS — previous failure resolved in this image |
| Cold instruction URL after practice resumes saved unit 1 through content | PASS |
| App restart followed by fresh logins, retained lesson/progress, corrected count and readiness | PASS |
| Uncaught browser errors in instrumented smoke runs | None observed |

Both browser runs exited 0. No Meteor `test:ci` rerun, registry push or remote/production deployment occurred. This validates the bounded two-card learning flow, not every unit type, real course-assignment scenario, OAuth provider, backup/restore, media durability, all security surfaces, or the unfinished source-bound release-proof design. Phase 0 and overall release qualification therefore remain open.

Cleanup completed with exit 0: four ownership-checked containers, five disposable volumes and the project network were removed; post-cleanup project-filtered inventories are empty. Synthetic database contents were discarded, while the image and ignored local fixture scripts remain. The independent watcher remained running with HTTP health and HMR ready; source/wiki diff whitespace checks passed. No commit or push was made.

### Historical failed image — retained evidence

**Overall: FAIL; not release-qualified.** The authorized isolated application smoke used exact image config ID `sha256:3877cc8a3ba671795d271e8045a477d94e1956532dd0c68971d33c1969cbef60` from the successful dependency-fetch repair build. No new build, push, production connection, or production deployment occurred.

The canonical base Compose services ran in disposable project `mofacts-smoke-20260909`, with a test-only override, fresh authenticated MongoDB replica set, Redis, synthetic accounts/settings and a two-card synthetic ZIP package. Only the app port was published, at loopback `127.0.0.1:3321`. The existing native watcher on port 3200 was not replaced or stopped. Browser observations used installed Playwright/Chromium; these exploratory scripts are not a maintained qualification suite.

| Check | Result | Evidence and limits |
| --- | --- | --- |
| Exact image and startup | PASS | Image ID matched; Compose readiness completed and app/MongoDB/Redis were healthy. |
| Application readiness | PASS | All 11 `deploymentReadiness` checks passed before and after restart, including authenticated MongoDB 8.0.29, strict Change Streams with 12 active observers and zero rejected starts, and Redis PING. Storage checks establish readability/writability, not backup/restore or media-volume durability. |
| Browser and accounts | PASS | Landing and account pages loaded; synthetic admin and learner signed up and signed in through UI. Meteor connections were live. No uncaught page errors were observed on instrumented checks. Signup intentionally redirects to login; the initial auto-login wait was a harness error, not an app defect. |
| Representative server authorization | PASS | `getDeploymentBrandProfileDraft` succeeded for admin; learner received the expected `unauthorized` error, including after restart. This is not complete security-surface coverage. |
| Content upload and normal lesson entry | PASS | Admin saved a synthetic creator display name and uploaded a two-card package through the real ZIP input. Learner saw the lesson; dashboard entry, instructions Continue, and practice rendered. |
| Response and dashboard persistence | PASS, bounded | A correct typed answer advanced to the next card and showed 100% accuracy. Save/return, dashboard reload, and post-restart login retained the in-progress lesson and its displayed statistics. Raw history equivalence, full lesson completion, and all unit types were not tested. |
| Cold instruction-page reopening | FAIL | Reopening `/instructions/:tdfId` in a fresh page rendered instructions, but Continue displayed the lesson-load error. Admin-enabled client verbosity exposed `History record has undefined canonical core fields: levelUnit`. Normal dashboard entry had current unit 0 and continued successfully. |
| Dashboard item total | FAIL / diagnosis pending | After the answer, the dashboard displayed `1 / 0 items practiced`; this persisted through reload and restart despite the two-card fixture. Cause is not established. The displayed total-trial count also includes more than the single answered card; its semantics were not audited. |
| Restart | PASS, bounded | Exact app container restarted; subsequent Compose readiness also recreated the disposable Redis container and reran replica initialization. Readiness, fresh login, permissions, lesson visibility and displayed progress passed. This is not whole-stack disaster recovery or media restoration. |

### Failure boundary and next repair cycle

The instruction failure is consistent with incomplete cold-route initialization: `router.ts` calls `selectTdf` with `isRefresh=true`, while `lessonLaunchRunner.ts` initializes the first instruction unit inside its `!isRefresh` branch. `instructions.ts` takes `levelUnit` directly from `Session.get('currentUnitNumber')`; canonical history validation rejects the undefined value before submission. This source trace supports the diagnosis but is not a tested repair.

Next: define and test the shared instruction/content cold-route resume contract, including fresh entry, instruction reload, persisted unit identity, and course/assignment launch context; repair the owning initialization boundary without inventing a default unit number or relaxing history validation. Investigate the zero item-total independently. Rebuild a new candidate and repeat the failed and previously passing smoke cases. Do not relabel this existing immutable image as passing based on later source edits.

No production application source or permission rule changed during this run. No new dependency, migration, `test:ci`, commit or push was performed. The synthetic admin's client verbosity was set to 1 solely inside the disposable database to expose the failure. Synthetic settings used the CI local dynamic-assets path; media persistence/recreation was not qualified. Existing unrelated working-tree changes were preserved. Typecheck/lint were not rerun because this cycle changed only ignored test scaffolding and this status report.

Cleanup completed: the four project-owned containers, five volumes and one network were removed; filtered resource inventories are empty. Disposable database contents are not retained or recoverable; synthetic fixture scripts/settings remain in ignored local `tmp/`, and the candidate image is retained. The independent watcher reported PID 303704, supervisor 330140 active, HTTP health/client bundle/HMR ready and nine active Change Streams. `git diff --check` passed.

This is the evidence/status companion to the [durable redesign plan](security-audit-durable-redesign-plan.md). The plan owns target contracts; this file records what has actually been inspected, implemented and verified. Do not infer deployment from source completion or documentation review.

## Current position

### Dependency transport repair — 2026-09-08

The separately authorized dependency-fetch repair is implemented in the canonical Dockerfile's `meteor_builder` stage. Git deterministically maps the SSH and SCP-style URLs for the existing public `unetworking/uWebSockets.js` repository to its HTTPS URL. It preserves the repository/ref and does not add SSH, credentials, a different dependency/version, an alternate repository or a new retry loop. The setting is confined to the intermediate builder's Git configuration: workstation Git, base Compose, production command sheet and runtime configuration are unchanged.

Diagnosis: the exact npm implementation bundled in the pinned Meteor base image tries HTTPS and then SSH for hosted Git resolution errors. No existing URL rewrite was present in that image. The historical first HTTPS error was not retained, so its underlying cause remains unknown. A direct HTTPS lookup and an SSH-form lookup under the new transport rule both resolved v20.66.0 to `a63031f40f76dc2422e8da736c04217053e9db2b` in the pinned Linux base image. This fixes the unsupported SSH transport, not all possible GitHub/network failures. [Git's documented URL mapping](https://git-scm.com/docs/git-config#Documentation/git-config.txt-urlltbasegtinsteadOf) preserves the suffix/ref; HTTPS failures still fail the build.

Verification: **31 source-security tests and 50 capture/builder tests passed**, full lint passed, and `git diff --check` passed. The new regression reads the actual Dockerfile settings, checks HTTPS/SSH/SCP forms and unchanged refs, confirms an unrelated repository is unaffected, and denies HTTPS before network access to prove failure is not converted into SSH success. Real source capture and Windows/Linux round trip passed with digest `8db404370c25d5fe66118a775e5c29309fa2ddeac2d6021fc9baf555b191038b` (2,166 entries). The source target still performs source copies only, without executing the new Git configuration or application compilation.

**Affected ordinary build: PASS.** The unchanged base-only Compose `build --no-cache mofacts` procedure, explicitly bound to the same local engine and using synthetic build-only settings and a unique local tag, exited 0 in **259.33 seconds**. Pinned Meteor/Node/npm checks, manifest checksums, dependency installation, Meteor compilation, server hardening and the existing high-severity npm audit all passed. No capture override or proof gate was added to this ordinary build. No dependency-install retry was added or manual build retry needed after the repair.

Image `mofacts-qualification-local/mofacts-capture:qualification-20260908-fetch-fix` has config ID `sha256:3877cc8a3ba671795d271e8045a477d94e1956532dd0c68971d33c1969cbef60`. Exact-ID structural smoke passed in a disposable read-only, network-disabled, capability-dropped container: Linux/amd64, expected revision/entrypoint/command, Node 24.15.0, bundle entry, seven executable CRLF-free shell scripts passing `bash -n`, npm removed, and no builder Git configuration in runtime. This did not start the app or connect to databases.

The dependency-fetch blocker is resolved, and ordinary compilation/runtime-profile compatibility now has a passing result. This does **not** establish bit-for-bit equivalence with yesterday's different-source image, full app readiness/auth/browser behavior, or release qualification. No push, deployment, commit, fresh Meteor integration run, dependency-version change or private command-sheet change occurred. Existing unrelated edits were preserved. Supplemental test-input closure, final in-image proof binding, full isolated application smoke and protected image/host proof remain open; the prior same-source comparison failure remains historical evidence rather than being relabeled PASS.

### Builder integration repair and captured-image checkpoint — 2026-09-07

The authorized repair is implemented in `qualification/localDockerBuilder.mjs` and wired into all capture CLI actions. It validates a running, single-node, local Linux context-backed `docker` builder; observes matching engine identity through its named context and explicit endpoint; and binds capture and Compose to that endpoint. The engine's built-in builder uses the explicit `default` alias on that bound endpoint. No builder/context is created or switched, no failure-triggered alternate route is attempted, and unsupported builder families fail explicitly. This resolves the context/host conflict documented in the capture guide without changing Docker installations, the Dockerfile, base Compose or the private production command sheet.

Verification: **50 capture/builder tests pass**, including six new endpoint/driver/identity/failure tests; full app lint exits 0 with server-boundary and test-artifact guards passing. The actual wrapper's endpoint-bound source round trip passed. A fresh capture containing the repair has 2,166 entries and 174,517,347 file bytes; source digest `0780154a1b8be35ea323741d9e67f8e4ce2b5c53c0cb852aee1741a63c93c20e`. A subsequent live-source capture reproduced this digest before default-path comparison.

The captured-context **no-cache Compose app build passed**, exit 0 in 387.09 seconds including pre-build source verification and post-build integrity checking. Meteor compilation, pinned toolchain/manifest checks, server dependency hardening and the existing high-severity npm audit passed. The ordinary runtime target was selected; the separate `source_capture` target was not in the app construction dependency chain.

Local-only image `mofacts-qualification-local/mofacts-capture:qualification-20260907-wz8jff` has config ID `sha256:776f9b0f328f4d2d8a3fd68b8a8370a42405b6f8513c9d10e3a46df0540b0253`. Observed profile: Linux/amd64, expected base-revision label, `/docker/entrypoint.sh`, `node main.js`. An exact-config-ID, read-only, network-disabled, capability-dropped disposable container passed **structural smoke**: Node 24.15.0, bundle entry present, all seven shell scripts executable/CRLF-free and valid under `bash -n`, runtime npm removed. It did not start Meteor, connect to databases, mount settings or publish ports; this is not full application-readiness/auth/browser smoke.

The helper correctly returned `built-unqualified`: supplemental source-test closure, embedded proof/final in-image source binding, full isolated application smoke and protected published/running identity remain open. No Meteor integration rerun, registry push, production deployment or application permission/startup change occurred. This checkpoint supersedes the builder-blocked state below; it does not close Phase 0 or activate production integration.

**Default-path comparison: FAILED, separate dependency-fetch blocker.** The explicitly authorized ordinary base-only Compose `build --no-cache mofacts` used the live checkout, the same explicitly bound local engine, and a distinct synthetic local-only tag ending `-default`. No capture override, proof check or builder-selection helper was on this build path. It failed with exit 1 after 119.63 seconds during `meteor update --npm`, before app compilation. Meteor's `ddp-server` requested pinned `uWebSockets.js` v20.66.0 via a Git HTTPS dependency; npm's failing Git invocation used an SSH URL and reported `ssh: not found` (npm error 128). The captured build had completed this same step successfully. The cause of that transport selection has not been established; do not infer a source mismatch, missing private credentials or a transient network problem from this error alone.

No default comparison image was produced. A fresh post-failure source capture reproduced the same digest as before the build. Default-build equivalence remains unproven and blocks overall Docker qualification, despite the successful captured build and structural smoke. No SSH package, credential, alternate source/version, retry policy or Dockerfile change was introduced. Repairing this separate dependency-fetch behavior requires a scoped follow-up decision. Three superseded/comparison temporary captures were removed through the helper's checked cleanup; original source and the repaired candidate remain intact. Local candidate image/workspace are retained for continuation, not published. Final watcher health, browser bundle, HMR and supervisor checks passed; the selected global context remained `desktop-linux` and unrelated working-tree edits were preserved. `git diff --check` passed. No TypeScript source changed in this repair, and no fresh Meteor integration invocation was authorized or performed.

### Authorized Docker qualification checkpoint — 2026-09-07

**Partial execution; not qualified.** The workstation's selected `desktop-linux` builder resolves to the local Docker Desktop Linux-engine named pipe. Installed versions: Docker client/engine 29.7.2, Docker Desktop 4.87.0, Buildx 0.36.1-desktop.1, BuildKit 0.32.2 and Compose 5.4.0; host Node 24.15.0. No builder was created or switched.

- Real PowerShell `prepare` passed in 14.61 seconds: 2,164 entries, 174,510,326 file bytes, dirty base `74f0e68dc1bb353747d4bf49f0bb27eb72a43f4d`. Source digest: `cdfb842535ccdb9e2630c234a77b4fe8ba3bed653fc73ed6470edd417eae787c`.
- Real `verify` passed in 27.50 seconds: Windows extraction and fresh Linux BuildKit re-export produced the identical source digest, including paths, modes, directories and exact bytes. Subsequent verification exports also passed. This establishes the current snapshot's round trip, not all synthetic/edge-case acceptance fixtures.
- Source export used only the source target; BuildKit recorded nine completed steps, without app compilation. The measured snapshot is within current entry/byte limits. Windows uses inherited temporary-directory ACLs; this does not establish strong immutable sealing.
- A synthetic build-only environment selected the previously absent local tag `mofacts-qualification-local/mofacts-capture:qualification-20260907-9xztxa`. Real resolved Compose comparison found only the intended build-context difference. Compose dry run accepted the arguments; it is not build evidence.
- The actual helper build action failed before app compilation. Direct diagnosis of the same Compose build returned exit 1 from Buildx builder validation: `use docker --context=desktop-linux buildx to switch to context desktop-linux`. Explicit process `DOCKER_CONTEXT` and an explicit Docker `--context` invocation did not resolve it. No ordinary-build retry, alternate builder, dependency update or recipe change was used to bypass this failure.

The owned temporary candidate is retained locally for continuation; no raw inventory or private configuration is retained in this document. The localhost watcher remained running with health, browser bundle, HMR and supervisor ready. No app image was built, container started, push/deploy performed or Meteor integration rerun. Existing working-tree changes and the private production command sheet are unchanged. Actual app-build/default-path equivalence and exact-image smoke remain **NOT RUN**, pending resolution of the Compose/Buildx builder-selection blocker. This checkpoint supersedes older blanket Docker NOT RUN statements below, but does not close Phase 0 or authorize production integration.

### Authorized Meteor integration checkpoint — 2026-09-07

One explicitly authorized `npm.cmd run test:ci` invocation completed with **exit 0** from the app directory, with `CI=1` and the absolute checked-in `settings.ci.json` path. Toolchain: Meteor 3.5, Node 24.15.0, npm 11.12.1; installed Playwright Chromium. Harness: **16 passing**. Final Meteor report: **SERVER FAILURES: 0; CLIENT FAILURES: 0**. Client reporter: **961 passing, 7 pending**. The separate server passing count was not retained in the bounded output; do not treat 961 as a combined server/client total.

The canonical watcher was stopped before the run and restored afterward. Verified readiness: app health, executable browser bundle, HMR and supervisor ready; four active Change Streams. The harness removed test-driver resolutions, and the manifest checker confirms none remain; the pre-existing `.meteor/versions` diff is unchanged. An orphaned native test MongoDB process was matched to this run's temporary test directory, test port and exited parent, then stopped; no database files or unrelated processes were removed. No isolated Docker test container was created. Watcher restoration used its existing local Compose dependency lifecycle only.

This is a one-off authorized native Meteor integration result, not Linux CI, Docker capture/default-image equivalence or production qualification. No rerun, image build, push, remote deployment or code fix was performed. All pre-existing working-tree edits were preserved. This checkpoint supersedes the earlier NOT RUN Meteor entries below; Docker/image/host and source-capture integration gates remain open.

Phase 0 is in progress: the workflow/compatibility revision, pure draft release-identity contracts, local characterization foundation and approved opt-in source-capture prototype are implemented. The root Dockerfile shares the same source-copy owner with the capture target; ordinary build arguments/context and runtime instructions remain unchanged. The pre-existing manifest omissions are corrected. V1 report production/receipt and the production command sheet remain unchanged. Docker builds, native Meteor tests and isolated remote deployment have now been executed as recorded in the dated checkpoints. Phase 0 is **not complete**: supplemental source-test acquisition, source-bound Linux qualification, final in-image proof binding, release/host evidence ownership and retention, report-history compatibility and the protected remote security lanes remain open. See [the contract notes](security-audit-phase0-contracts.md) and [capture helper guide](../deploy/security-audit/source-capture.md) for exact scope and limitations.

| Phase | Source/documentation | Local execution | CI | Non-production / staging | Production | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| 0: decisions and characterization | Draft contracts, characterization, manifest correction and opt-in capture prototype implemented; source-bound Linux runner/final proof unfinished | September checkpoint: 72 Phase 0, 50 capture, 30 source tests; October 4: full typecheck/lint and native Meteor run passed | Source-bound Linux qualification not run; native test result is separate | Isolated `staging2` deployed with matching image and healthy HTTPS/runtime; authenticated readiness and security lanes pending; older staging remains frozen | No production inspection or changes in this continuation | October 4 checkpoint, September checkpoints and contract notes |
| 1: P0 item 3, catalog/V2 | Not started; existing implementation remains V1 | Not run | Not run | Not run | Not deployed | `mofacts/common/securityAuditReport.ts`; V1 ingestion owner |
| 2: P0 item 2, authorization evidence | Not started | Not run | Not run | Not run | Not deployed | Plan Sections 7 and 12 |
| 3: P0 item 1, runtime registry | Not started | Not run | Not run | Not run | Not deployed | Plan Sections 8 and 12 |
| 4: closure | Not started | Not run | Not run | Not run | Not deployed | Plan Sections 16–21 |

## Verified workflow and compatibility decisions

- App source baseline: `main` at `74f0e68dc1bb353747d4bf49f0bb27eb72a43f4d`. Original audit baseline was `fa8dc09156500bb0458de3028a9e0ee11e4ae5c7`; the original plan was committed as `7070b8a7`.
- The operator identified config repo `deploy and build.txt`. Its production app section was read statically with private values omitted from retained evidence; no commands in it were executed. Last commit affecting that file: `ef2c3c6` (2026-08-23); no working-tree change to that file was present at review.
- It is a PowerShell command sheet, not `autobuild.sh` or the generic remote validator. It builds/pushes on the workstation and deploys via SSH/Compose. Local watcher, staging and sidecar sections are separate tasks.
- Existing behavior intentionally includes clean and uncommitted local builds, distinct tags, a base-commit OCI label, no-cache base-Compose build, production runtime overlay, post-push environment tag update, remote `--no-build --wait`, running tag/revision checks, Apache/CSP validation and a deployment-record write. The plan preserves them.
- The existing release record owns `deployedAtUtc`, `baseCommit`, `includedUncommittedLocalChanges`, `image`, `tag` and `digest`. Qualification will extend that owner; any host receipt is a bounded projection, not a competing release record.
- Current captured registry digest and running tag/revision checks do not establish the full published-platform/config-to-running-image mapping. A dirty build's base commit does not identify all its source. These are qualification gaps, not evidence that current deployments failed.
- The file does not itself establish explicit native-command exit propagation for every Docker/SSH/SCP call. Actual shell-session behavior was not inspected or assumed. No app-image rollback routine was found in its production section; existing Apache configuration rollback is distinct.
- CI builds a separate unpublished smoke image. Its source/test results cannot certify the exact workstation image.
- Existing staging remains frozen in the command sheet. The later explicit authorization provisioned and deployed a separate `staging2` target; it did not unfreeze the original target or authorize production changes.
- Missing audit identity/bundle/registry/test proof must produce truthful audit `ERROR`, not new startup, health, deploy, sign-in or learner restrictions. Existing security checks remain intact.
- Method/publication context and errors, synchronous collection rules, HTTP stacks/order/prefix/fallthrough and framework-owned authentication must remain equivalent. Final registry sealing follows all declared registration completion, not the end of `serverComposition.ts`.
- Active default-branch scanner code must remain compatible with the deployed receiver during development. The plan prefers keeping current active paths unchanged until atomic cutover; explicit scanner-release selection needs separate approval if that isolation is insufficient.

## Historical foundation evidence

This table preserves the earlier foundation checkpoint. Later dated checkpoints supersede its execution status; in particular, its combined Docker/staging/production `NOT RUN` row is not the current status of `staging2`.

| Check | Result | What it establishes |
| --- | --- | --- |
| `npm run security:test:phase0` | PASS, 72 tests, exit 0 under Node 24.15.0 | Draft proof shape/consistency, current V1 membership and defect witnesses, selected synthetic policy/callback behavior and reviewed manifest entries |
| `npm run security:test:capture` | PASS, 44 tests, exit 0 | Synthetic bounded archive/digest checks and injected prepare/verify/build failure sequences; no actual Docker invocation |
| PowerShell wrapper syntax | PASS, parser only | Wrapper parses; not execution or Docker compatibility |
| `npm run security:test:source` | PASS, 30 tests, exit 0 before and after foundation changes | Existing source-security suite remains unchanged and passing |
| `npm run typecheck` | PASS, exit 0 | Full app TypeScript verification, including new shared contracts and pending Meteor parity cases |
| `npm run lint` | PASS, exit 0; server boundary and test-artifact checks pass | Full configured lint workflow; unrelated pre-existing harness changes preserved |
| `npm run security:surfaces` | PASS, exit 0 after reviewed manifest correction | Exact discovered-name agreement for the current syntactic checker; not runtime coverage or proof of every classification |
| `git diff --check` and document path/link checks | PASS | Source/document hygiene only |
| Meteor integration | PASS, authorized native run on 2026-09-07; exit 0, zero server/client failures | Existing full test-module discovery, including common tests; not Docker/Linux release evidence |
| Docker, staging, production | NOT RUN | No image, deployed behavior, host or release-confidence claim |

At that foundation checkpoint, the syntactic checker discovered 225 method entries, 27 publication entries, 6 HTTP entries, 18 export entries and 21 management-route entries (297 category entries). October 4 lint reports 300 entries. Neither count establishes unique, runtime-proven security surfaces: categories overlap and the checker still misses registration families.

The formerly stale manifest now includes the eight reviewed category entries:

- Methods: `exportDeploymentBrandProfile`, `getDeploymentBrandProfileDraft`, `getProgressiveAssignmentLaunch`, `importDeploymentBrandProfileDraft`, `publishDeploymentBrandProfile`, `saveDeploymentBrandProfileDraft`.
- Publication: `deploymentBrandProfile`.
- Export facet: `method:exportDeploymentBrandProfile` (also counted as a method above).

The five Brand Profile methods and export facet are `admin-only`: each calls the shared admin guard before accessing drafts. Progressive launch is `authenticated-self`: it derives availability from the caller's assigned/public course snapshot and checks release/member constraints; this label does not imply ownership of the assignment. The Brand Profile publication is `public` and selects the published settings key, not the draft. The reviewed DDP limiter registers method rules, not publication rules, so the checker now accepts a plain `public` label without claiming throttling. Labels are audit metadata, not enforcement. No application permission or rate-limit rule changed.

Existing `public-rate-limited` entries elsewhere have not been recertified by this correction; the coarse V1 labels still need owning-phase policy/evidence review. The manifest check failure is resolved, but this does not repair the checker's known discovery defects or establish a clean production security report. No staging, commit or push was attempted.

V1 full membership is frozen as 52 test-fixture IDs; exposure retains 20 scheduled controls plus two existing NOT_APPLICABLE placeholders. Eight WITNESS tests establish current false-green/coverage defects, not their remediation. Eleven selected compatibility tests characterize existing behavior, and one test checks the reviewed manifest entries; they are not complete Meteor/HTTP/provider integration coverage. The remaining 52 tests cover fixture/proof contracts, digest/import checks and negative mutations.

## Next Phase 0 work

Use the [reconciled current checklist](#reconciled-phase-0-checklist-2026-11-05).
It replaces the old numbered list, which repeated completed capture, image
comparison, receipt/history installation, evidence joining and AWS setup.
Preserve dated execution records; propose further work only for the specific
unverified property and its owning phase.

## Source references

The initial capture-design continuation was documentation-only. Its subsequent approved implementation added the opt-in helper, shared Docker source stage and an initial 44 synthetic capture tests, then reran the existing source checks. Later dated checkpoints record the expanded 50-test suite and actual Docker capture/round-trip/build execution. An initial lint error in the new path-validation expression was corrected without relaxing validation; full lint was rerun. The October 4 deployment used the ordinary canonical build rather than claiming completion of the unfinished qualification helper.

These are source pointers, not executable deployment instructions. Private hosts, image repository values, settings, credentials and raw records are deliberately omitted.

| Source | Relevant reviewed area |
| --- | --- |
| Config repo `deploy and build.txt` | Lines 75–77: staging freeze; 188–195: clean/dirty identity; 240–258: build/push/digest/tag update; 260–300: runtime transfer/deploy/verification; 302–322: existing release record |
| `deploy/docker-compose.yml`, root `Dockerfile` | Base build/image/source-label contract and current startup/dependency checks |
| `.github/workflows/ci.yml` | Source verification and separate runner-local Docker smoke job |
| `.github/workflows/production-security-audit.yml` | Scheduled default-branch checkout and independent scanner execution |
| `deploy/security-audit/host-exposure-audit.sh` | Current Docker config image-ID observation |
| `mofacts/server/main.ts`, `serverComposition.ts`, `startup/serverStartup.ts` | Static and startup registration ownership/order |
| `mofacts/server/publications.ts`, `methods/backupMethods.ts`, `lib/authSupport.ts` | Publication readiness, invocation context and authorization/validation order |
| `mofacts/common/Collections.ts` | Synchronous collection access rules |
| `mofacts/server/runtime/dynamicAssetsRoute.ts`, `http/health.ts`, `http/pwa.ts`, `http/socialPreview.ts`, `lib/memphisSaml.ts` | HTTP stack, mounted-prefix, dispatch, fallthrough and protocol behavior |
| `mofacts/packages/mofacts-microsoft-oauth/server/microsoft.js` | Package-owned OAuth service registration |

## Verification and scope limits

The Phase 0 foundation added pure shared modules, local tests, the phase0 test script and developer guidance. The manifest correction added eight entries and `public` classification support. The approved capture slice adds the shared Docker input stage, two source-acquisition modules, an opt-in PowerShell entry point, a capture-test script and maintainer documentation. V1 parser/assembler, registration paths, existing deployment scripts and workflows are untouched. No production application path loads the draft proof data. No dependency was added, no migration ran and no user-visible behavior or locale string changed.

An initial TypeScript syntax error in the new contract was caught by both Node and full typecheck, corrected, and both were rerun successfully. Final results are recorded above. No Meteor CI, Docker command, workflow action, host connection, build, push or deployment was run. The baseline surface-check failure was resolved through source-policy review and an explicit manifest/checker correction.

Unrelated pre-existing app-repository CI/test-harness edits were preserved, including the existing package lint/test-artifact edits; the new phase0 and capture test script entries are scoped additions to that file. The config command sheet, production overlay, private settings and environment files were not edited. The public capture guide documents the new opt-in commands and their limitations. Existing production/wiki procedures remain unchanged until actual qualification and command-sheet integration.


## 2026-11-05 � approved storage-retention rehearsal, verification reservation

Phil approved one byte-identical candidate/current-pointer rehearsal in the
existing optional AWS recovery store. Conditional Meteor slot **1 of 10 is
reserved**, not yet invoked; nine remain unreserved. One protected retention
attempt is authorized only after committed-source verification passes. The
[execution contract](../deploy/security-audit/recovery-transfer/restore-rehearsal-review.md#approved-retention-execution-contract--2026-11-05)
requires exact two-version inventory, pin preservation, explicit-version byte
comparison, original-current restoration, marker retirement and temporary-access
cleanup. No application/deployment/schema or source credential change is planned.
Provider validity, accepted operational rollback and staging2 consumer recovery
remain separate. Phase 0 remains open.


## 2026-11-05 � retention reader verified; one-shot activation

Implementation `a983d97eacc5f0afadea3683441e8a47dc1768cb` passed full CI
[42034704576](https://github.com/memphis-iis/MoFaCTS/actions/runs/42034704576)
and Security [42034704430](https://github.com/memphis-iis/MoFaCTS/actions/runs/42034704430).
Meteor conditional slot **1/10 used/passed** (13:24:35Z�13:25:34Z, attempt 1,
exit 0): server 975 passed/15 pending, client 1,237 passed/7 pending, zero
failures/hook failures. Nine slots remain. Both full typechecks, lint, native
source/capture checks, Compose build, exact source-to-image comparison, ABI,
topology rejection, Change Streams startup and cleanup passed. The CI image is
`sha256:f349ae7b57ddea777fa3c4ec7cebfc5cfe8988189d5db3c18fc3cb6c6b48461a`
(linux/amd64), observed/unqualified; it is not a published/deployed candidate.
Local optional-tool tests: 23 passed; audit: zero advisories; explicit tool lint
passed. Local source tests: 73 passed/6 Linux-only skips; capture: 92 passed/6
Linux-only skips, all addressed by supported CI's native checks.

The AWS metadata preflight found exactly the original version and unchanged
current/baseline labels, no secret configuration changes and no temporary roles.
The temporary empty GitHub environment is verified main-only, zero saved
secrets/variables. The approved exact-secret role has a fixed trust/data expiry,
15-minute sessions, verified read/put/current/candidate permissions, denied
baseline/previous stage edits and denied destructive/other-secret operations.
The active workflow equals the reviewed YAML semantically; only comments differ.
One protected invocation is reserved; no protected retry is authorized. This
activation changes no tested helper source and uses `[skip ci]` to avoid another
Meteor invocation. Retire workflow/access/environment on either result.


## 2026-11-05 � approved read-only confirmation; second conditional slot reserved

Phil accepted publishing the failed observation and verified cleanup, and approved
one read-only confirmation of the two existing versions. Cleanup was published
as `fac7985a` with `[skip ci]`; failed protected run 42036927727 is preserved.
The new reader uses the existing read-only role/capability and exact final labels,
shared canonical V1 validation and encrypted digest receipt. It accepts no
GitHub deployment-secret inputs and cannot create versions or change labels.
The old one-version cold/bootstrap checks remain strict; shared input/inventory
logic was extracted with their existing rejection tests preserved. No dependency,
application manifest, deployment, TDF, credential or portable schema change.

Reserve **conditional Meteor slot 2 of 10** before publication of the implementation.
Slot 1 passed; eight remain unreserved. One new protected read-only confirmation
is reserved after verification passes, with no automatic retry. Reuse the
[inactive confirmation workflow](../deploy/security-audit/recovery-transfer/confirm-workflow.yml.review)
and existing read-only trust/data policies. Retire temporary access, active
workflow and empty environment on either result. The previous mutation verifier
remains unqualified for reuse; this confirmation makes no mutation.


## 2026-11-05 � confirmation reader verified; one-shot read-only activation

Reader `60dfd6f09057530d0b1049e76c37f8610675a7a2` passed full CI
[42048015246](https://github.com/memphis-iis/MoFaCTS/actions/runs/42048015246)
and Security [42048015262](https://github.com/memphis-iis/MoFaCTS/actions/runs/42048015262).
Conditional Meteor **2/10 used/passed; eight remain**. This invocation ran
14:49:52Z�14:50:54Z, attempt 1, exit 0: server 975 passed/15 pending, client
1,237 passed/7 pending, zero failures/hook failures. Full lint, both typechecks,
source/capture/native checks, canonical Compose build, image/source equality,
ABI, topology rejection, Change Streams startup, protection and cleanup passed.
CI image config `sha256:233765e16a68a81cdfe7f6bab4b3eeaec9c830e7df583ce4f146b96580257d08`
is an unqualified linux/amd64 CI observation, not a publication/deployment.
Local optional tests: 29 passed; tool lint passed; optional dependency audit
zero advisories. Local source tests: 74 passed/6 Linux-only skips; capture:
92 passed/6 Linux-only skips, with supported CI's native checks passing.

Before access setup, metadata preflight verified the two known final versions,
unchanged original current/pin and candidate previous label, secret configuration,
provider and temporary-role absence. CloudShell restarted before setup could be
submitted; a fresh role-absence check proved no partial grant before resubmission.
The empty GitHub environment is verified main-only, zero saved secrets/variables.
The new temporary exact-secret role permits only three data reads; five writes
and other-secret actions were simulated denied. Trust/data expiry is fixed,
session duration 15 minutes. The active workflow is semantically equal to its
reviewed draft; this metadata/activation-only commit uses `[skip ci]`, without
another Meteor invocation. One protected confirmation is reserved, with no retry.
No secret version, stage, source credential or application target has changed.
December 4 corrective release, revision 74af72b225ec8c3d581dfc1883c943967e4280e9. The first authorized invocation ended before integration evidence after a TLS connection reset at warehouse.meteor.com. All four operator security checks passed. The operator explicitly authorized one retry on the same revision, reserved in /var/tmp/mofacts-integration.retry74af72b2.
The first retry environment completed preparation, then exited 137 during isolated Mongo initialization with OOMKilled true and cleanup complete. No invocation marker or Meteor start time exists. The same unconsumed authorization carries to /var/tmp/mofacts-integration.retryB74af72b2.
The single authorized retry on 74af72b225ec8c3d581dfc1883c943967e4280e9 ran 15:05:41–15:08:58 UTC in /var/tmp/mofacts-integration.retryB74af72b2. Native receipt: 1182 server passed, 15 pending; 1273 Chromium passed, 7 pending; zero failures or hook failures, lane exit 0, cleanup complete.

The staging2 receiver accepted report `staging2-74af72b2-20261204160641450` with all 70 controls passing. Staging2, regular staging and production used image index `sha256:623832b21c6a73f8322622ca98759209d8db276e71797ae5f25e3e16e8912dde`. The application image scan reported zero findings. Separate database, cache and tooling image findings remain tracked outside this application release.

Production Deployment Readiness passed at 17:00:21 UTC on December 4. The saved GRU explanation rendered the elementwise product and all three subscripts. The production UI graded the response correctly and showed one saved turn after resuming. The current-account history download completed, and Wiki World Maps displayed its Malta stimulus. Both staging hosts retained the current application release and its immediate rollback.

The protected production V2 receipt returned `observed / MATCH` for `prod-74af72b225ec`, record SHA-256 `1061a7ff827515dc31c4688d42662ca6f2d84afdb50f1e0b7ddcc453f1a85d4c`. The previous production rollback unit is `prod-567bde11f657`.
