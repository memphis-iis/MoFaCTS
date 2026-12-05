# Scanner selection and receiver compatibility

The application accepts the V2 receiver contract. Select the exact scanner,
catalog, runtime, host cohort and receiver together; a historical scanner does
not become compatible because the application was upgraded. The
[execution ledger](../../docs-developer/security-audit-durable-redesign-status.md)
owns accepted release identities and dated results.

## Active execution owner

Use the [operator Linux executor](operator-security-checks.md), the
[staging2 operating procedure](staging2-v2-operations.md) and the
[complete-system release procedure](../../docs/deployment/complete-system-release.md).
GitHub billing is unavailable. The incompatible V1
`.github/workflows/production-security-audit.yml` was removed as part of the
accepted automation plan. No recurring production audit service is established
by that deletion. Do not dispatch a historical workflow or resurrect its schedule.

Current source contains only V2 producer/assembly/ingestion entry points. The
application has no V1 ingestion route or report reader. Retained V1 records are
not migrated or deleted. Historical defect tests read immutable Git source in
private synthetic test directories; they cannot launch a V1 network producer.

## Selection and verification

The maintained release operation supplies the frozen scanner revision separately
from the deployed application revision. The verifier independently checks both,
the current catalog, exact image, protected deployment time, all 70 controls,
complete image scan and receiver readback. Service-only work may retain an
unchanged app image and its original CI while testing current deployment/scanner
source. A caller cannot derive the expected scanner identity from the report
that is being checked.

Run the source-owned regression from `mofacts/`:

```sh
node --test scripts/security-audit/tests/productionScannerIsolation.test.mjs
```

It checks retirement of active V1 execution and preserves current V2 acquisition
and historical evidence ownership. Passing source tests does not establish a
live accepted audit. Publication, staging2 qualification and production
acceptance remain distinct in the
[automation completion reports](../../docs-developer/release-automation-status.md).

## Any future hosted execution

Enabling a recurring hosted service is a separate explicit task. Qualify its
immutable scanner/runtime/catalog/receiver pairing, least-privilege credentials,
network reachability, accepted ingestion/readback and missed-run detection before
claiming recurring coverage. Do not update a SHA alone, translate V1 results to
V2, introduce dual ingestion, or repeatedly dispatch billing-blocked jobs.
Earlier activation and temporary V1 pairing details remain in Git history and
the dated execution ledger, not as current deployment steps.
