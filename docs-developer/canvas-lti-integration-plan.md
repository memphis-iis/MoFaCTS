# MoFaCTS Canvas LTI 1.3 integration plan

Created: 2026-12-05. Updated: 2026-12-06 with the source review and modularity planning.

Status: Proposed implementation and testing plan. The user authorized documenting the investigation, not implementation, registration, deployment, or external communications. No Canvas account permissions or institutional test environment access have been verified.

Readiness: Not yet implementation-ready. The design decisions and shared-service contracts below must be settled before implementation. Recommendations are proposals, not approved changes to existing behavior.

## Objective and standards

Allow instructors to assign MoFaCTS activities in Canvas, learners to launch into the appropriate activity with authenticated course context, and MoFaCTS to return grades to the corresponding Canvas gradebook entry.

The recommended target is **LTI 1.3 with LTI Advantage**, including **Deep Linking** and **Assignment and Grade Services (AGS) 2.0**. Roster provisioning is a separate scope decision.

| Standard or service | Purpose | Proposed use |
| --- | --- | --- |
| LTI 1.3 | Secure launches carrying learner, course, role, and resource context | Required foundation |
| LTI Advantage | Services extending LTI 1.3 for content selection, membership, and grades | Integration package |
| Deep Linking | Instructor selection of tool content for inclusion in an LMS course | Select a MoFaCTS lesson or progressive assignment from Canvas |
| Assignment and Grade Services 2.0 | Manage tool-associated gradebook entries, submit scores, and retrieve results | Grade synchronization |
| Names and Roles Provisioning Services (NRPS) | Retrieve course membership and roles | Optional; useful for reporting on students who have not launched |
| LTI 2.0 | Older, separate generation of LTI | Do not target for new development |

AGS 2.0 works with LTI 1.3; it does not require LTI 2.0. The AGS specification's version number may explain the reference to an advanced “2.0” integration. 1EdTech recommends LTI 1.3 adoption rather than the older LTI 2.x series. See [AGS 2.0](https://www.imsglobal.org/spec/lti-ags/v2p0/), [LTI Advantage services](https://www.imsglobal.org/lti-advantage-faq), and [adoption roadmap](https://developers.imsglobal.org/lti-adoption-roadmap).

## Current MoFaCTS evidence

Read-only searches of the application server, client, common code, package manifest, and public documentation found no LTI launch or gradebook-service implementation on 2026-12-05. This is a source observation, not a runtime or deployment test.

- [Canvas IMSCC import wizard](../mofacts/client/views/experimentSetup/imsccWizard.ts): client-side extraction and conversion of exported Canvas course packages. This is content import, not Canvas authentication or grade synchronization.
- [Authoring documentation](../docs/authoring.md): documents local `.imscc` conversion and upload of the resulting MoFaCTS ZIP.
- [Course assignment contracts](../mofacts/common/courseAssignments.contracts.ts): existing course/assignment identity, lesson assignments, progressive assignments, availability, and due-date concepts. Reuse these where appropriate instead of building a separate assignment system.
- [Server composition](../mofacts/server/serverComposition.ts): existing application ownership for authentication, courses, persistence, and security registrations. Trace the full affected flows before choosing implementation entry points.

LTI integration therefore requires application development as well as Canvas configuration. The existing Microsoft OpenID Connect integration is not evidence of an LTI implementation.

## Proposed implementation

### 1. Secure launch and registration

Implement the OpenID Connect initiation endpoint, launch callback, and public signing-key endpoint. Exact paths are not yet selected. Supply Canvas registration JSON describing the implemented endpoints, keys, placements, and approved service permissions.

Validate signed launches at the server boundary, including issuer, audience/client identity, deployment, expiry, and replay protections. Establish the appropriate MoFaCTS session only after validation and open the authorized activity. Maintain signing keys and service credentials through approved private settings mechanisms.

Canvas distinguishes a registration's client ID from its deployment identities. Record and authorize the intended installations explicitly. See [Canvas LTI configuration](https://developerdocs.instructure.com/services/canvas/external-tools/lti/file.lti_dev_key_config).

### 2. Durable identity and assignment mapping

Map the authenticated Canvas learner identity to a MoFaCTS account and Canvas course/resource identity to the appropriate MoFaCTS assignment. Define identity scope using the verified platform/registration context; do not assume identifiers are globally unique across institutions or environments.

Settle an explicit existing-account linking policy that preserves learner histories and resume state. Do not silently match or merge accounts by name or email. Define behavior for course copies, repeated links to the same lesson, and separate deployments before implementing persistence.

### 3. Instructor Deep Linking

Allow an authorized instructor to select MoFaCTS in Canvas's external-tool assignment workflow, choose an available lesson or progressive assignment, and return the appropriate activity link. Validate instructor permissions and lesson access at the owning server boundaries.

Proposed initial granularity: one Canvas gradebook entry per assigned MoFaCTS activity. The mapping of a progressive assignment to its component lessons remains a design decision.

### 4. Assignment and Grade Services

Use server-side service tokens to submit scores to the linked Canvas gradebook entry. Select only the required permissions: score submission, line-item read or management as needed, and result reading if reconciliation requires it. These services concern tool-associated assignments, not unrestricted access to all course grades.

Persist delivery state and implement controlled, observable retries. Prevent duplicate assignment creation and stale score deliveries overwriting newer results. Define reconciliation and instructor-override behavior before enabling automatic updates.

Canvas supports line-item management, score submission, and result retrieval. It also offers extensions for submission text or links in submission details and SpeedGrader; those are possible later capabilities, not approved initial scope. See [Canvas grading integration](https://developerdocs.instructure.com/services/canvas/external-tools/lti/file.assignment_tools).

### 5. Optional roster provisioning

NRPS can retrieve course membership, including learners who have not launched MoFaCTS. Include it if instructor reporting on nonparticipation is required. Grade passback and roster provisioning are separate capabilities; settle the reporting requirement before requesting roster access.

## Decisions needed before implementation

- What earns a grade: completion, accuracy, practice time, mastery, an assessment score, or another explicitly defined measure?
- When is a score first sent, and how does additional practice or another attempt change it?
- How should Canvas instructor overrides interact with subsequent MoFaCTS updates?
- How are existing MoFaCTS accounts linked without losing history or creating ambiguous identities?
- Does a progressive assignment produce one aggregate grade or multiple separately assigned grades?
- Are rosters and reporting on students who have never launched required initially?
- Which Canvas environment and course will be approved, and who owns registration and test identities?

LTI transports scores; it does not determine the pedagogical grading policy. Do not choose that policy implicitly during implementation.

## Canvas administrator setup

Once the MoFaCTS endpoints and configuration are ready, a Canvas administrator would:

1. Create an LTI registration/key using the supplied configuration. Canvas documentation describes **Admin → Developer Keys → LTI Key**; current interfaces may also expose LTI management through Canvas Apps.
2. Configure the launch and redirect URLs, public key, instructor placements, and approved service permissions.
3. Enable the registration and install the external app in the intended account or course using its client ID.
4. Provide the deployment information and confirm the environment-specific platform configuration for MoFaCTS.

Registration requires account-level permissions that an instructor may not possess. A sandbox course does not itself grant those permissions. See [LTI key setup](https://community.instructure.com/zh/instructure/kb/articles/661475-how-do-i-configure-an-lti-key-for-an-account) and [developer-key management](https://community.instructure.com/en/instructure/kb/articles/661518-how-do-i-manage-developer-keys-for-an-account).

## Canvas testing options

| Option | Requirements and implications |
| --- | --- |
| UofM Canvas test environment | Institution must provide access, an appropriate test registration, and usable test learner identities. Environment refreshes can overwrite course changes and configuration. Preferred first request. |
| Development course in normal UofM Canvas | Requires an approved integration limited to the intended installation/course and designated test users. An empty course is not a separate Canvas environment. |
| Canvas beta environment | Potential option if test is unavailable, subject to administrator approval. Designed for upcoming Canvas features and refreshed frequently; less convenient for persistent development. |
| Independent open-source Canvas | Allows control of LTI registration but adds installation and maintenance work. It does not replace eventual testing against the institution's hosted Canvas configuration. |
| Instructure developer/partner environment | Community guidance identifies this as another route; availability, terms, and costs must be checked before considering it. |
| Canvas Free-for-Teacher | Not a suitable shortcut for registering a new LTI 1.3 tool because the required administrator access is unavailable. |

Canvas states that a separate test environment may not be available at every institution. Its documentation also describes learner-access restrictions that administrators may need to address. Confirm actual UofM availability and login behavior rather than assuming a university login guarantees access.

Published Canvas guidance describes weekly beta refreshes and monthly test refreshes; confirm the actual schedule with the administrator and retain reproducible registration/course setup instructions. A copied LTI link in test or beta may still call the external tool's production service. Explicitly connect this integration to **MoFaCTS staging2**, with environment-specific registration and mappings.

Sources: [test environment access](https://community.instructure.com/en/kb/articles/661149-unknown), [beta environment and LTI cautions](https://community.instructure.com/en/en/kb/articles/661148-how-do-i-access-the-canvas-beta-environment-as-an-instructor), [refresh schedules](https://community.instructure.com/en/instructure/kb/articles/664262-what-are-the-release-schedules-for-beta-production-and-test-environments). The independent-development and Free-for-Teacher guidance comes from [Instructure community responses](https://community.instructure.com/en/discussion/comment/571208), rather than a verified offer of a particular developer account.

## University of Memphis route

Start with CTL/umTech and request a small LTI development pilot. UofM's [Canvas integration page](https://www.memphis.edu/ctl/canvas/canvas_integrations.php) links Faculty and Vendor Integration forms, requires review of new tool providers, and says reviews can take up to three months. Listed review areas include academic, accessibility, legal, procurement, security, and ITS governance as applicable.

The public page does not establish whether isolated development testing must complete the entire review first. Ask that specifically. Neither the user's Canvas permissions nor UofM's separate test-environment availability has been verified.

Use the [Canvas service-request route](https://www.memphis.edu/umtech/service_catalog/software/canvas.php). The [CTL contact page](https://www.memphis.edu/ctl/about/staff.php) also directs routine Canvas questions to service requests.

Request:

- One empty course, such as **MoFaCTS LTI Development**.
- The instructor's account and one or two administrator-approved test learner accounts.
- An LTI 1.3 registration with Deep Linking and AGS, limited to the intended test installation/course.
- Connection to MoFaCTS staging2 using synthetic content and grades.
- Confirmation of environment refresh behavior and responsibility for restoring the test setup.

### Draft request (not sent)

> I'm developing an LTI 1.3 / LTI Advantage integration for MoFaCTS, including Deep Linking and Assignment and Grade Services 2.0 for Canvas grade passback.
>
> Could we arrange an isolated development course in UofM's Canvas test environment, with my account as instructor and designated test learner accounts? The external tool would connect to MoFaCTS staging2 and use synthetic content and grades.
>
> We would need administrator assistance creating the LTI registration and enabling its grade-service permissions. Is this possible as a development pilot, and what review is required before testing? If the separate test environment is unavailable, could an approved development course in normal Canvas support this work? Please also let me know how environment refreshes would affect the registration and course.

## Proposed sequence and acceptance

1. Confirm institutional testing access and complete the decision register below.
2. Define authoritative identities, record ownership, shared-service contracts, mappings, indexes, lifecycle, and migration/recovery behavior. Trace every affected reader and writer before reinterpreting stored fields.
3. Under implementation authorization, adapt existing services and their native consumers first. Establish equivalent native behavior before connecting LTI to those services.
4. Implement launch validation, mappings, Deep Linking, and AGS with the required security registration descriptors and verification catalog coverage. Keep protocol handling outside learning engines and domain calculations.
5. Complete source checks and explicitly authorized supported Meteor integration verification, including the native-regression and LTI acceptance matrix below.
6. Under deployment and Canvas-configuration authorization, qualify the implementation on MoFaCTS staging2 and configure the approved Canvas test course.
7. Verify instructor content selection; learner launch, identity, and resume; activity completion; correct gradebook destination and score; repeated attempts; delivery retry/order behavior; and course-copy mapping.
8. Record source-check, Meteor, staging2, and actual Canvas acceptance evidence separately. Production remains pending until its required qualification and explicit authorization. Follow the current release authorization rules; historical ledgers do not grant authority for a new release.

The initial end-to-end demonstration is: create an external-tool assignment in Canvas, select a MoFaCTS activity, launch as a test learner, complete it, and verify the agreed score appears in that course's gradebook.

## Modularity requirements from the implementation-readiness review

The user explicitly requires careful modularity and examination of existing systems before introducing anything new for LTI. Adapt existing systems so they continue serving their current roles and also satisfy the integration. Avoid parallel Canvas-specific accounts, courses, assignments, resume storage, scoring, or enrollment authority.

Use LTI as a protocol adapter around shared MoFaCTS services. Protocol-specific validation, identity/resource bindings, and grade transport are legitimate new responsibilities; duplicating an existing domain system behind an LTI-only branch is not. Do not create a generic framework merely to make dissimilar systems look shared. Every new abstraction must name its responsibility, consumers, and reason existing owners cannot fulfill it.

The review below was performed against source at `cd211cdc` on 2026-12-06. These are source observations, not production failures or runtime acceptance. The documentation update occurred after HEAD advanced to `4f9c9ed8`; it preserves the review baseline rather than asserting a fresh runtime review. Recheck affected source when implementation starts.

### Conflict 1: email-based account creation versus external identity

**Evidence:** [Account lifecycle](../mofacts/server/startup/serverStartup.ts) recognizes password, Google, Microsoft, and Memphis SAML accounts, requires email for ordinary account creation, and writes the normalized email as username. [Auth support](../mofacts/server/lib/authSupport.ts) also uses these identity conventions. LTI's platform-scoped subject must not be replaced by an email match; personal attributes may be absent. See [LTI core](https://www.imsglobal.org/spec/lti/v1p3/).

**Proposed resolution:** retain Meteor Accounts and the canonical MoFaCTS user ID. Adapt shared external-account provisioning and explicit account linking to support the required identities while preserving password and SSO behavior. Define uniqueness in the verified platform/registration scope, creation without email, linking proof, unlink/revocation behavior, and a conflicting existing browser session. Do not invent email addresses or silently merge accounts.

Do not route LTI through research-participant provisioning to evade email requirements. [Participant sessions](../mofacts/server/lib/participantSession.ts) and [participant progress scope](../mofacts/server/lib/participantProgressScope.ts) implement study-specific privacy and restricted access, which must remain intact.

### Conflict 2: global teacher role and single course owner

**Evidence:** [Course service](../mofacts/server/methods/courseMethods.ts), especially `requireTeacherOrAdmin` and course-management authorization, uses global roles and `teacherUserId`. [Course snapshots](../mofacts/server/lib/courseLearnerSnapshotCache.ts) also interpret ownership and roles. LTI distinguishes context roles, allowing someone to teach one course and learn in another.

**Proposed resolution:** establish shared course-permission operations used by native management and external launches. Preserve native ownership and explicitly add scoped course authority where required. Keep course ownership, course teaching permission, lesson/content access, and site administration distinct. A Canvas instructor claim must not create a site-wide teacher/admin grant or expose all content.

Settle co-instructor and teaching-assistant capabilities. Enumerate all authorization consumers, including management routes, server methods/publications, reporting, and content selection; changing one launch check is insufficient.

### Conflict 3: reusable enrollment data, but coupled join behavior

**Evidence:** `Courses`, `Sections`, and `SectionUserMap` already own enrollment. `addUserToTeachersClass` in [courseMethods.ts](../mofacts/server/methods/courseMethods.ts) combines teacher/section authorization, membership insertion, cache invalidation, and an assignment email.

**Proposed resolution:** extract shared membership mutation and invalidation, with distinct authorized inputs from manual joining, validated launches, and optional NRPS. Keep email behavior owned by the relevant workflow rather than sending it automatically on every external provisioning event.

Define membership provenance, updates, removal, and reconciliation. External roster synchronization must not silently delete manually established membership. NRPS is an enrollment source, not a second authoritative roster alongside native membership. Choose how a Canvas course context maps to local sections; do not assume a context is always a section.

### Conflict 4: hard-coded semester and competing availability/date owners

**Evidence:** [Definitions.ts](../mofacts/common/Definitions.ts) defines `curSemester = 'SU_2022'`. Enrollment/history authorization in [analyticsMethods.ts](../mofacts/server/methods/analyticsMethods.ts) and assigned-lesson lookup in [enrolledCourseLessons.ts](../mofacts/server/lib/enrolledCourseLessons.ts) filter against it. Native course dates, assignment release/due dates, and exceptions already exist.

**Proposed resolution:** define one shared course-availability policy supporting intended native behavior and externally managed courses. Do not label all Canvas courses with the artificial semester or bypass checks only for LTI. Existing native records may consistently use the constant; this finding does not demonstrate current course failure.

Select an explicit owner for terms, availability, release dates, deadlines, exceptions, and grade-related late rules. Do not create two independently editable copies with implicit synchronization. Verify what the chosen LTI services actually supply before promising date synchronization.

### Conflict 5: assignment reuse and resume identity

**Evidence:** `saveCourseAssignments` in [courseMethods.ts](../mofacts/server/methods/courseMethods.ts) rejects duplicate TDF membership in a course. [Performance indexes](../mofacts/server/migrations/add_performance_indexes.ts) enforce a unique course/TDF combination for ordinary lesson assignments. [Analytics state persistence](../mofacts/server/methods/analyticsMethods.ts) locates ordinary resume state by user plus TDF, and [lessonLaunchRunner.ts](../mofacts/client/lib/lessonLaunchRunner.ts) blocks reopening a completed lesson.

**Decision required:** does assigning the same lesson again mean another link to the same continuing activity, or an independent assignment/attempt with separate completion and grade? Course copies and a learner taking multiple courses require the same explicit answer.

**Proposed resolution:** if independent attempts are required, make them a general MoFaCTS capability. Update shared launch, persistence, history, indexes, reporting, and progressive-assignment behavior coherently. Preserve existing histories and resume identity through a defined migration if necessary. Do not duplicate TDF content or create Canvas-only resume records to simulate separate assignments.

### Conflict 6: learning evidence and dashboard progress are not assignment grades

**Evidence:** [Course launch context](../mofacts/client/lib/courseAssignmentLaunchContext.ts) already carries assignment identity into history. [Dashboard history projection](../mofacts/server/lib/dashboardHistoryMongo.ts) derives learner/lesson summaries without course-assignment fields in its projection. `buildCourseLearningHistoryScopeMatch` in [analyticsMethods.ts](../mofacts/server/methods/analyticsMethods.ts) can deliberately reuse lesson or related learning evidence rather than selecting only one assignment's rows.

**Proposed resolution:** define a shared assignment-result calculation with explicit evidence scope and grading policy. Reuse applicable history interpretation and scoring functions; extract reusable computation from dashboard method modules where needed. Native reporting and AGS must consume the same authoritative result where they represent the same measure. Distinct adaptive-learning and grading evidence scopes must be named and justified rather than silently collapsed.

Do not send dashboard percentages as grades without establishing equivalence, trigger grade delivery only on dashboard visits, accept an arbitrary client final grade, or execute learner engines/models on the server. Keep pure reusable calculations outside server method modules; server orchestration owns authoritative persistence and external calls. Settle whether history alone supplies every required completion fact or whether the existing persisted completion path must also participate.

### Conflict 7: reliable delivery is missing, but existing job systems are not interchangeable

**Evidence:** [History commit storage](../mofacts/server/lib/historyCommitStorage.ts) commits histories and source checkpoints transactionally and detects conflicting repeated writes. [Mongo binding](../mofacts/server/lib/historyCommitMongo.ts) already supplies transactional hooks. [Redis boundary](../mofacts/server/lib/redisBoundary.ts) offers ping and locking. [Backup service](../mofacts/server/lib/backup/backupService.ts) and [content mutation recovery](../mofacts/server/lib/tdfMutationRecovery.ts) have domain-specific job/recovery contracts. The bounded review did not identify a ready general-purpose durable grade-delivery service.

**Proposed resolution:** reuse canonical evidence and transaction facilities; add only the missing delivery responsibility. Select either transactional pending-delivery records or a durable checkpoint consumer with a defined recovery guarantee. Record result revision, destination, status, retry/reconciliation state, and ownership. Never perform Canvas network calls inside retryable history transactions.

Define crash recovery between evidence commit and delivery, duplicate delivery, concurrent senders, ordering, ambiguous timeouts, expired credentials, revoked installations, and recalculation after history repair. Reuse existing infrastructure where its contract fits; do not turn backup/content jobs into grade jobs or add a new queue dependency without justification and approval. Delivery state must not become a parallel learning-progress store.

### Conflict 8: embedding versus current response headers

**Evidence:** `registerSecurityHeaders` in [serverStartup.ts](../mofacts/server/startup/serverStartup.ts) sets `X-Frame-Options: DENY`. This conflicts with an embedded Canvas learner surface. The deployed proxy's effective policy was not inspected in this review.

**Decision required:** supported embedded or new-window presentation, including instructor Deep Linking. Specify authentication handoff, browser storage restrictions, microphone/camera permissions where relevant, focus/navigation, and accessibility acceptance.

**Proposed resolution:** if embedding is required, implement a restricted, coherent policy through the existing header owner and applicable proxy configuration. Do not globally remove framing protection. Keep presentation choice explicit; a failed embed must not silently switch to an ad hoc runtime path.

## Shared ownership and genuinely new responsibilities

| Responsibility | Existing owner to adapt/reuse | LTI-specific responsibility |
| --- | --- | --- |
| Account identity | Meteor Accounts and shared provisioning | Verified platform identity and registration binding |
| Course permissions | Course ownership, enrollment, shared authorization | Translation of trusted context roles |
| Enrollment | Sections and SectionUserMap | Launch/NRPS input and synchronization provenance |
| Assignments | Assignments and progressive revisions | Resource-link and line-item bindings |
| Launch/resume | Existing initializer, runner, and persisted state | Validated launch handoff |
| Results | Canonical evidence and shared result calculations | AGS serialization |
| Delivery | Existing transaction/persistence facilities where suitable | Service authentication and grade transport |
| Security | Registration descriptors and verification catalog | OIDC/JWT, nonce, deployment, and service-destination checks |

The `launchSource: 'courses'` contract in [courseAssignments.contracts.ts](../mofacts/common/courseAssignments.contracts.ts) and [courseAssignmentLaunchContext.ts](../mofacts/client/lib/courseAssignmentLaunchContext.ts) represents the course-assignment path. LTI should resolve to the shared authorized assignment context. If external entry provenance must be retained, define that distinction explicitly rather than adding `launchSource === 'lti'` branches throughout the learning runtime.

Keep browser/session handoff separate from durable account identity and course permission. Define one-use handoff consumption, expiry, replay protection, conflicting logged-in identity behavior, and recovery after reload. Reuse the normal Meteor session machinery without repurposing study-bound tokens.

External mapping records are justified when they bind different systems' identifiers. They must reference canonical local users/courses/assignments rather than duplicate their content and permissions. Document uniqueness, authorized writes, lifecycle, and handling of copied/deleted links, course copies, multiple installations, and revoked deployments. Exact collection names and schemas remain unselected.

## Decision register and implementation-ready deliverables

All entries below remain open; documenting a recommendation does not approve a behavior change.

| Decision | Required outcome before dependent implementation |
| --- | --- |
| Grading | Formula, evidence scope, points, completion trigger, repeated updates, and instructor-override treatment |
| Repeated assignment/attempt | Shared continuation versus independent result/resume; progressive behavior and course-copy semantics |
| Account identity | External identity scope, no-email provisioning, explicit linking, and session conflicts |
| Course authority | Owner, co-instructor/TA permissions, content-selection access, and role changes |
| Enrollment | Launch provisioning versus NRPS, local-section mapping, provenance, removal, and manual membership preservation |
| Dates/availability | Term and deadline owner, exceptions, release/conclusion behavior, supported synchronization |
| Presentation | Embedded/new-window contract and browser/media/accessibility requirements |
| Delivery recovery | Transactional pending records versus checkpoint consumption, result revisions, retries, and repair reconciliation |
| Institutional testing | Approved Canvas environment, administrator, course, identities, registration, and refresh ownership |

Before declaring this plan implementation-ready, produce these concrete specifications within the maintained project documentation:

1. An approved decision record covering the table above.
2. An identity/ownership contract with canonical records, external mappings, uniqueness indexes, lifecycle/deletion rules, and course-copy/multi-installation behavior.
3. A shared-service change map naming existing callers that move together to adapted provisioning, course permissions, membership, launch, and result operations. Explain each new system against the existing alternatives.
4. A protocol boundary specification: endpoint responsibilities, message validation, issuer/audience/deployment binding, state/nonce replay controls, browser handoff, key rotation, service-token custody, and approved remote destinations. Do not trust arbitrary supplied URLs for server-side requests.
5. A persistence/recovery specification: transformations, readers/writers, indexes, bounded migration if needed, rollback/recovery, result revisions, and retained learner data. Include existing records, not just clean installs.
6. A finite acceptance matrix with expected results and evidence-invalidation conditions, covering native operation and LTI together.

## Acceptance matrix additions from the modularity review

These are planned checks, not executed results. Use synthetic fixtures and the supported verification environments under the required authorization.

| Area | Required cases |
| --- | --- |
| Native account regression | Password, Google/Microsoft/Memphis SSO as applicable; account recovery and explicit linking; existing user/history continuity |
| External identity | Missing email, same email on different identities, conflicting active login, replay/expiry, unlink/revoked deployment |
| Role isolation | Same person instructor in one course and learner in another; co-instructor/TA policy; no global role escalation or unauthorized content selection |
| Enrollment | Manual joins retain behavior; launch provisioning is idempotent; NRPS updates/removals respect provenance; cache invalidation without unsolicited join email |
| Assignment identity | Two assignments using one lesson according to the selected contract; copied course; multiple installations; progressive revision/source preservation |
| Launch/resume | Existing native launch and completed-lesson behavior; LTI reload/resume; repeated launches and simultaneous tabs; no context leakage between assignments |
| Evidence/results | Correct assignment scope, approved prior-learning treatment, completion, repeated attempts, points, deadlines, and instructor overrides |
| Delivery/recovery | Crash after result commit, duplicate/out-of-order delivery, ambiguous timeout, expired service token, revoked installation, and history repair/recalculation |
| Browser/presentation | Chosen presentation mode, framing restrictions, storage limitations, keyboard/focus, assistive technology, reduced motion, and needed media permissions |
| Existing learning modes | Research participant privacy/session isolation, ordinary courses, progressive practice, and applicable assessment/SPARC/video behavior through shared services |
| Operational acceptance | Required source/Meteor/security checks; staging2 qualification; real Canvas grade readback; production acceptance separately pending |

Review collection lifecycle, backups/restoration, administrative deletion, publications, exports, and dependent config/wiki contracts for each actual schema or persistence change. Keep LTI registration secrets and raw identity/grade evidence private. No existing workflow is declared obsolete by this review.

## Project boundaries and documentation

Runtime integration belongs in MoFaCTS. Keep secrets and raw learner information out of tracked configuration, logs, and public evidence. Use synthetic test records; broader learner-data access is not part of this plan.

Follow the root [agent guide](../AGENTS.md) for full typecheck/lint, security checks, Meteor authorization, staging2 qualification, and production gates. Authentication and server-boundary changes require the applicable production security qualification. This document does not authorize package installation, tests with side effects, Canvas changes, communications, commits, pushes, or deployment.

Before implementation, verify dependent-repository compatibility for any proposed TDF/config/interface changes. Document instructor/admin setup and behavior in the canonical wiki when implemented, with concise public repository guidance. No TDF schema change or migration is assumed by this plan.

## Current completion boundary

Completed: source investigation, public-documentation research, implementation-readiness/modularity review at the recorded source baseline, and documentation of all review findings and proposed resolutions in this plan. No runtime verification was performed for the review.

Pending: institutional access confirmation, product decisions, implementation, registration, all runtime acceptance, and any deployment. No tool registration or request has been submitted to UofM or Instructure.
