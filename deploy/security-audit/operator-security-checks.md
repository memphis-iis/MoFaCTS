# Standard operator Linux security checks

GitHub billing is unavailable for this project. The standard executor for the
four repository Security jobs is the approved operator Linux worker. No GitHub
Actions session, paid plan, AWS service or always-on server is required.
The optional GitHub Security workflow is manual-only; it is not the standard
gate and should not be dispatched while the organization is locked.

Use Linux with the Node/npm versions in `mofacts/package.json`, Python 3, Git, `jq` 1.7
and the existing Docker engine. The same gitleaks image as the workflow,
`ghcr.io/gitleaks/gitleaks:v8.30.1`, must already be available. The runner never
pulls or installs a missing scanner. A missing tool is a failed check, not a
passing scan. Acquire missing tools only under the project's dependency rules.

From the committed repository, using the pinned Node on PATH:

```sh
node deploy/security-audit/run-security-checks.mjs \
  "$(git rev-parse HEAD)" /absolute/operator/evidence/new-security-run
```

The evidence directory must be new, outside the checkout, and have an existing
operator-owned parent. The runner makes a private full-history clone in Linux
temporary storage and checks out only the named commit. Its own source must
match that commit. It does not run uncommitted changes, install into the operator
checkout, copy private settings, or use staging/production application volumes.
The scratch clone and its temporary dependencies are removed after execution.
The clone's private parent is 0700; checkout/test files use the normal Linux
022 creation mask. Evidence files explicitly use 0600. Do not impose a global
077 mask on tests that verify intentionally readable scanner-file permissions.

The four jobs run sequentially and keep independent outcomes:

- Full-history gitleaks, with redaction and a read-only source mount.
- Source contracts run a single application install with scripts disabled,
  SPARC Tools asset preparation, full lint and typecheck, release-controller
  lint and Python recovery tests, the classified surface check and the complete
  source-security suite. This job also checks lockfile coverage and audits the
  optional AWS recovery tool without installing it or contacting AWS.
- Application checks audit both the Meteor application and the separate
  replacement packages installed into its Docker bundle.
- Mongo sidecar checks audit the lock shared by the analytics and audit
  connection services.

## Dependency coverage

The Linux runner and the optional manual workflow share the
[lockfile inventory](../../mofacts/scripts/security-audit/dependency-lockfiles.mjs).
From the repository root, check coverage without contacting the registry with
`node mofacts/scripts/security-audit/dependency-lockfiles.mjs`. The pre-commit
hook checks staged paths. CI checks the checkout before source capture.
A missing or unowned lockfile fails coverage. Register a new lockfile with
its owning job, install layout and audit tests before committing it. A new
package manager requires a corresponding scanner.

| Audit name | Lockfile directory | Job |
| --- | --- | --- |
| `application` | `mofacts/` | Application |
| `docker-npm` | `deploy/docker/runtime-npm/` | Application, nested install strategy |
| `sidecar-mongo` | `mofacts-mcp-sidecar/services/mongo-mcp/` | Mongo sidecar |
| `recovery-aws` | `deploy/security-audit/recovery-transfer/aws/` | Source contracts |

For a diagnostic on a Linux working tree, run the following commands from
the repository root with the pinned application Node and npm. These read
lockfiles only. They do not issue an operator summary or release evidence.

```sh
node deploy/security-audit/run-security-checks.mjs --audit-job source-contracts
node deploy/security-audit/run-security-checks.mjs --audit-job application
node deploy/security-audit/run-security-checks.mjs --audit-job sidecar-mongo
```

Each lockfile receives both a full and a runtime-only npm audit. The operator
prints the sanitized findings and retains them in `<name>-policy.log`.
The report gives affected package counts, individual advisory IDs
and severities, including informational and low findings. A package can have
several advisories. npm also lists dependent packages that have no separate
advisory. The release verifier requires the inventory check, all eight JSON
reports and a passing policy check for every lockfile.

High or critical runtime findings and explicitly reviewed development build
exposures block these jobs. The recovery tool retains its separate
[execution checks](recovery-transfer/README.md) and stricter low threshold.
The deployed-system audit measures the application and Docker replacement
graphs together and the sidecar separately. Recovery tooling remains outside
the deployed application.

Audit exit 1 supplies advisory data to the policy checker. Other execution
failures, malformed reports and policy failures remain failures. Every job must
pass; a failed job does not prevent the remaining independent jobs from running.
No dependency update or security exception is applied by this runner.

`summary.json` records commit, tool versions, job/command outcomes, timestamps and
SHA-256 hashes of the retained private logs/audit reports. The shell exit is zero
only when all four jobs pass. Keep the summary with the corresponding worklist
checkpoint and inspect failed logs privately. Do not publish raw output.

This is operator evidence, not a GitHub check or a release qualification receipt.
The GitHub evidence-acquisition adapter continues to reject missing hosted proof;
do not relabel this result as a hosted push run. Image/source qualification and
staging2 deployment acceptance retain their existing owners and requirements.
No Meteor invocation occurs, and this command consumes no Meteor allowance.
The source job invokes the V2 aggregate once; it already imports the complete
original suite. Do not pass both entry points to Node, which duplicates the
original tests and runs their expensive host fixtures concurrently.
The operator run retains native source TAP in `source-tests.tap` and diagnostics
in `source-tests.log`. Reuse the hashed TAP for repository audit evidence when
the committed revision and test environment match the qualification inputs.
Run it for changed security inputs and before the relevant release milestone;
reuse exact unchanged evidence instead of repeating it for documentation edits.
