import { indexExistingLessonMedia, mediaReferenceSelector } from './lessonMediaIndex';
import { getStimuliSetIdCandidates } from './mediaReferences';
import {
  archiveSelector, detachPackage, PackageDeletionError, packageObjectKey,
  type DeleteSelection, type DeletionCollections, type DeletionJob, type FileIdentity,
} from './packageDeletionPlan';
import type { createTdfRuntimeLifecycleHelpers } from './tdfRuntimeLifecycle';
import { TERMINAL_JOB_RETENTION_MS } from './tdfMutationRecovery';

type DeletionDeps = DeletionCollections & ReturnType<typeof createTdfRuntimeLifecycleHelpers> & {
  removeAsset: (selector: Record<string, unknown>) => Promise<unknown>;
  serverConsole: (...args: unknown[]) => void;
  scheduleRetry: (retry: () => Promise<void>, delayMs: number) => void;
};

const pending = { kind: 'package-delete', status: { $in: ['committing', 'recovery-required'] } };
const idOnly = { projection: { _id: 1 } };

export function createPackageDeletionService(db: DeletionDeps) {
  const running = new Map<string, Promise<void>>();
  let scheduled = false;
  let retryDelay = 30_000;

  async function removeFile(asset: FileIdentity, archive: boolean) {
    const scope = asset.meta?.stimuliSetId;
    const references = archive
      ? archiveSelector(asset._id, asset.ext)
      : scope != null && mediaReferenceSelector(asset, getStimuliSetIdCandidates(scope));
    if (!references || await db.lessons.findOne(references, idOnly)) return;

    // Use the file store for the actual unlink. A missing file is expected
    // after a crash between unlink and checkpoint. Never remove a replacement.
    const selector = {
      _id: asset._id, userId: asset.userId ?? null, name: asset.name ?? null,
      fileName: asset.fileName ?? null, ext: asset.ext ?? null,
      uploadedAt: asset.uploadedAt ?? null,
      'meta.uploadPurpose': asset.meta?.uploadPurpose ?? null,
      'meta.tdfId': asset.meta?.tdfId ?? null, 'meta.stimuliSetId': scope ?? null,
      'meta.storageBackend': asset.meta?.storageBackend ?? null, 'meta.storageKey': asset.meta?.storageKey ?? null,
    };
    const objectKey = packageObjectKey(asset, db.storage.backend);
    if (objectKey) {
      if (!await db.assets.findOne(selector, idOnly)) return;
      await db.storage.deleteObject(objectKey);
    }
    const removed = await db.removeAsset(selector);
    if (removed === 1) return;
    if (removed !== 0 || await db.assets.findOne(selector, idOnly)) {
      throw new Error('Storage did not confirm removal');
    }
  }

  async function finish(job: DeletionJob) {
    if (job.status === 'complete') return;
    const plan = job.plan;
    if (!plan) throw new Error('Missing package deletion plan');
    const steps = [
      () => db.invalidateDeletedAssignments(plan.assignments),
      ...plan.lessons.map(lesson => () => db.archiveTdfRuntimeData(lesson._id)),
      ...plan.media.map(asset => () => removeFile(asset, false)),
    ];
    if (plan.archive) steps.push(() => removeFile(plan.archive!, true));
    for (let index = job.nextStep; index < steps.length; index++) {
      const checkpoint = { ...pending, _id: job._id, nextStep: index };
      try {
        await steps[index]!();
        const complete = index + 1 === steps.length;
        const result = await db.jobs.updateOne(checkpoint, {
          $set: {
            status: complete ? 'complete' : 'committing', updatedAt: new Date(), nextStep: index + 1,
            ...(complete ? { cleanupAt: new Date(Date.now() + TERMINAL_JOB_RETENTION_MS) } : {}),
          },
          ...(complete ? { $unset: { plan: '' } } : {}),
        }, { writeConcern: { w: 'majority' } });
        if (!result.matchedCount) {
          // Another worker advanced this idempotent step. Only resume from the
          // durable checkpoint, never rewind or reopen a completed receipt.
          const latest = await db.jobs.findOne<DeletionJob>({ _id: job._id });
          if (!latest || latest.nextStep <= index) throw new Error('Deletion checkpoint missing');
          index = latest.nextStep - 1;
        }
      } catch (error) {
        const stage = index === 0 ? 'course snapshots'
          : index <= plan.lessons.length ? 'learner archive'
            : index <= plan.lessons.length + plan.media.length ? 'media' : 'package archive';
        db.serverConsole('[Package deletion] Cleanup interrupted', { stage, completed: index, total: steps.length });
        await db.jobs.updateOne(checkpoint, { $set: { status: 'recovery-required', updatedAt: new Date() } });
        throw error;
      }
    }
  }

  function resume(job: DeletionJob) {
    const active = running.get(job._id);
    if (active) return active;
    const work = finish(job).finally(() => running.delete(job._id));
    running.set(job._id, work);
    return work;
  }

  function scheduleRecovery() {
    if (scheduled) return;
    scheduled = true;
    db.scheduleRetry(async () => {
      scheduled = false;
      try {
        await recover();
      } catch {
        db.serverConsole('[Package deletion] Unable to read pending jobs. Retrying.');
        scheduleRecovery();
      }
    }, retryDelay);
    retryDelay = Math.min(15 * 60_000, retryDelay * 2);
  }

  async function recover() {
    let scanned = 0;
    let recovered = 0;
    for await (const job of db.jobs.find<DeletionJob>(pending, { batchSize: 10, sort: { _id: 1 } })) {
      scanned++;
      try {
        await resume(job);
        recovered++;
      } catch {
        scheduleRecovery();
      }
      if (scanned % 10 === 0) db.serverConsole('[Package deletion] Recovery progress', { scanned, recovered });
    }
    if (scanned === recovered) retryDelay = 30_000;
    if (scanned) db.serverConsole('[Package deletion] Recovery pass', { scanned, recovered, pending: scanned - recovered });
    return { scanned, recovered };
  }

  async function initialize() {
    await db.jobs.createIndex({ kind: 1, status: 1, _id: 1 });
    await db.assets.createIndex({ 'meta.tdfId': 1, 'meta.uploadPurpose': 1 });
    await db.lessons.createIndex({ 'mediaReferenceKeys.content': 1 });
    await db.lessons.createIndex({ 'mediaReferenceKeys.stimuli': 1 });
    await indexExistingLessonMedia(db.lessons, count => db.serverConsole('[Lesson media] Indexed lessons', count));
    return recover();
  }

  async function deletePackage(selection: DeleteSelection) {
    let job: DeletionJob;
    try {
      job = await detachPackage(db, selection);
    } catch (error) {
      // A lost commit acknowledgment can leave a durable plan with no caller.
      if (!(error instanceof PackageDeletionError)) scheduleRecovery();
      throw error;
    }
    try {
      await resume(job);
    } catch {
      scheduleRecovery();
      db.serverConsole('[Package deletion] Family detached. Cleanup will resume automatically.');
      throw new PackageDeletionError('package-cleanup-pending',
        'The lesson family was removed. Cleanup is pending and will resume automatically.');
    }
    return { deletedCount: job.deletedCount };
  }

  return { deletePackage, initialize, recover };
}

export type DeletePackage = ReturnType<typeof createPackageDeletionService>['deletePackage'];
