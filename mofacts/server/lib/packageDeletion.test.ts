import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { MongoInternals } from 'meteor/mongo';
import type { Document } from 'mongodb';
import { archiveDashboardHistory } from './dashboardHistoryArchive';
import { createPackageDeletionService } from './packageDeletion';
import { lessonMediaIndex } from './lessonMediaIndex';
import { createAssignmentTransaction, serializeLessonReferences } from './lessonReferences';
import { createTdfRuntimeLifecycleHelpers } from './tdfRuntimeLifecycle';

const request = { selectedId: 'package', actorUserId: 'author', isAdmin: false, unpackaged: false };
const condition = { _id: 'child', ownerId: 'author', packageAssetId: 'package', tdfRevision: 7, stimuliSetId: 11 };
const root = {
  _id: 'root', ownerId: 'author', packageAssetId: 'package', packageFile: 'package.zip', tdfRevision: 3,
  content: { tdfs: { tutor: { setspec: { condition: ['lesson.json'], conditionTdfIds: ['child'] } } } },
};

async function fixture() {
  const { client, db } = MongoInternals.defaultRemoteCollectionDriver().mongo;
  const prefix = 'deleteTest_' + randomUUID() + '_';
  const table = (name: string) => db.collection<Document & { _id: string }>(prefix + name);
  const data = {
    lessons: table('lessons'), jobs: table('jobs'), assets: table('assets'), assignments: table('assignments'),
    histories: table('histories'), states: table('states'),
  };
  const { lessons, jobs, assets, assignments, histories, states } = data;
  const startSession = () => client.startSession();
  const invalidated: string[] = [];
  const retries: Array<() => Promise<void>> = [];
  const runtime = createTdfRuntimeLifecycleHelpers({
    archiveHistory: tdfId => archiveDashboardHistory(tdfId, {
      histories,
      mutate: (_user, work) => client.withSession(async session => ({
        result: await session.withTransaction(() => work(session)),
      })),
    }),
    GlobalExperimentStates: { updateAsync: (selector, update) => states.updateMany(selector, update) },
    invalidateCourseSnapshotsForAssignment: async id => { invalidated.push(id); },
    invalidateCourseSnapshotsForCourse: async id => { invalidated.push(id); },
  });
  const deps = {
    lessons, jobs, assets, assignments, startSession, ...runtime,
    storage: { backend: 'local' as const, deleteObject: async () => assert.fail('Unexpected object removal') },
    removeAsset: async (selector: Record<string, unknown>) => (await assets.deleteOne(selector)).deletedCount,
    serverConsole: () => {}, scheduleRetry: (retry: () => Promise<void>) => { retries.push(retry); },
  };
  const media = (id: string, name: string) => ({
    _id: id, name, userId: 'collaborator',
    meta: { uploadPurpose: 'content-media', tdfId: 'child', stimuliSetId: 11 },
  });
  await lessons.insertMany([root, condition]);
  await assets.insertMany([
    { _id: 'package', name: 'package.zip', ext: 'zip', userId: 'author', meta: { uploadPurpose: 'package' } },
    media('unused-media', 'unused.png'),
  ]);
  await assignments.insertMany([
    { _id: 'direct', courseId: 'course', TDFId: 'root' },
    { _id: 'group', courseId: 'course', memberTdfIds: ['other', 'child'] },
    { _id: 'unaffected', courseId: 'course', TDFId: 'other' },
  ]);
  await histories.insertMany([
    { _id: 'event', userId: 'learner', TDFId: 'root', outcome: 'correct' },
    { _id: 'unrelated', userId: 'learner', TDFId: 'other' },
  ]);
  await states.insertOne({ _id: 'state', userId: 'learner', TDFId: 'child', experimentState: { progress: 3 } });
  const service = createPackageDeletionService(deps);
  await service.initialize();
  return { ...data, deps, service, media, retries, invalidated,
    drop: async () => { for (const collection of Object.values(data)) await collection.drop(); } };
}

describe('package deletion transaction and recovery', function() {
  this.timeout(20_000);
  let f: Awaited<ReturnType<typeof fixture>>;
  beforeEach(async () => { f = await fixture(); });
  afterEach(async () => { await f.drop(); });

  it('rolls back the journal, assignments and every member if the second removal fails', async () => {
    const lessons = new Proxy(f.lessons, {
      get(target, property) {
        if (property === 'bulkWrite') return async (...args: Parameters<typeof target.bulkWrite>) => {
          const removed = await target.bulkWrite(args[0].slice(0, 1), args[1]);
          assert.equal(removed.deletedCount, 1);
          throw new Error('interrupted transaction');
        };
        return Reflect.get(target, property);
      },
    });
    const failing = createPackageDeletionService({ ...f.deps, lessons });
    await assert.rejects(failing.deletePackage(request), /interrupted transaction/);
    assert.equal(await f.jobs.countDocuments(), 0);
    assert.equal(await f.lessons.countDocuments(), 2);
    assert.equal(await f.assignments.countDocuments(), 3);
    assert.equal(await f.assets.countDocuments(), 2);
    assert.equal(await f.histories.countDocuments({ tdfDeletedAt: { $exists: true } }), 0);
    assert.deepEqual(f.invalidated, []);
  });

  it('does not adopt a newer revision when Mongo retries after a concurrent edit', async () => {
    let edited = false;
    const lessons = new Proxy(f.lessons, {
      get(target, property) {
        if (property === 'bulkWrite') return async (...args: Parameters<typeof target.bulkWrite>) => {
          if (!edited) {
            edited = true;
            await target.updateOne({ _id: 'child' }, { $inc: { tdfRevision: 1 } });
          }
          return target.bulkWrite(...args);
        };
        return Reflect.get(target, property);
      },
    });
    const service = createPackageDeletionService({ ...f.deps, lessons });
    await assert.rejects(service.deletePackage(request), { code: 409 });
    assert.equal((await f.lessons.findOne({ _id: 'child' }))?.tdfRevision, 8);
    assert.equal(await f.lessons.countDocuments(), 2);
    assert.equal(await f.assignments.countDocuments(), 3);
    assert.equal(await f.jobs.countDocuments(), 0);
  });

  it('rejects other owners, incomplete or externally referenced families and overlapping uploads', async () => {
    await f.lessons.updateOne({ _id: 'child' }, { $set: { ownerId: 'other' } });
    await assert.rejects(f.service.deletePackage(request), { code: 403 });
    await f.lessons.updateOne({ _id: 'child' }, { $set: { ownerId: 'author', packageAssetId: 'elsewhere' } });
    await assert.rejects(f.service.deletePackage(request), { code: 'partial-family-deletion-forbidden' });
    await f.lessons.updateOne({ _id: 'child' }, { $set: { packageAssetId: 'package' } });
    await f.lessons.insertOne({ ...root, _id: 'external', packageAssetId: 'elsewhere', packageFile: 'elsewhere.zip' });
    await assert.rejects(f.service.deletePackage(request), { code: 'partial-family-deletion-forbidden' });
    await f.lessons.deleteOne({ _id: 'external' });
    await f.jobs.insertOne({ _id: 'upload', kind: 'package-upload', status: 'committing', operations: [{ tdfId: 'child' }] });
    await assert.rejects(f.service.deletePackage(request), { code: 409 });
    assert.equal(await f.assignments.countDocuments(), 3);
    assert.equal(await f.assets.countDocuments(), 2);
  });

  it('rejects stale course saves and removes both new and existing links with the family', async () => {
    const transaction = createAssignmentTransaction({
      ...f.deps, changed: () => new Error('lesson removed'), newId: () => 'new-link',
    });
    const save = () => transaction(['child'], { ownerId: 'author' }, async writes => {
      const id = await writes.insertAsync({ courseId: 'other-course', TDFId: 'child' });
      return new Set([id]);
    });
    assert.deepEqual(await save(), new Set(['new-link']));
    await f.service.deletePackage(request);
    assert.ok(f.invalidated.includes('new-link'));
    assert.ok(f.invalidated.includes('other-course'));
    await assert.rejects(save(), /lesson removed/);
    assert.equal(await f.assignments.countDocuments(), 1);
  });

  it('prevents a copy that read the old family from publishing broken references after deletion', async () => {
    const session = f.deps.startSession();
    try {
      session.startTransaction({ readConcern: { level: 'snapshot' } });
      assert.ok(await f.lessons.findOne({ _id: 'child' }, { session }));
      await f.service.deletePackage(request);
      await assert.rejects(serializeLessonReferences(f.jobs, ['child'], session));
      assert.equal(await f.lessons.countDocuments(), 0);
    } finally {
      await session.endSession();
    }
  });

  it('recovers an interrupted history archive without replaying completed invalidations or losing learner data', async () => {
    await f.histories.insertMany(Array.from({ length: 1001 }, (_, index) => ({
      _id: 'answer' + index, userId: 'learner', TDFId: 'child',
    })));
    const failing = createPackageDeletionService({
      ...f.deps, archiveTdfRuntimeData: async id => {
        if (id === 'root') throw new Error('interrupted archive');
        await f.deps.archiveTdfRuntimeData(id);
      },
    });
    await assert.rejects(failing.deletePackage(request), { code: 'package-cleanup-pending' });
    assert.equal(await f.lessons.countDocuments(), 0);
    assert.equal(await f.assignments.countDocuments(), 1);
    assert.ok(await f.assignments.findOne({ _id: 'unaffected' }));
    assert.equal(f.retries.length, 1);
    const job = await f.jobs.findOne({ kind: 'package-delete' });
    assert.equal(job?.status, 'recovery-required');
    assert.equal(job?.cleanupAt, undefined);
    assert.equal(job?.nextStep, 2);
    assert.deepEqual(job?.plan.lessons.map((row: any) => [row._id, row.tdfRevision]), [['child', 7], ['root', 3]]);
    assert.equal(job?.plan.lessons[1].content, undefined);
    assert.equal(await f.histories.countDocuments({ tdfDeletedAt: { $exists: true } }), 1001);
    const original = await f.states.findOne({ _id: 'state' });
    assert.ok(original?.tdfDeletedAt instanceof Date);
    await assert.rejects(f.service.deletePackage({ ...request, actorUserId: 'other' }), { code: 403 });
    const restarted = createPackageDeletionService(f.deps);
    assert.deepEqual(await restarted.initialize(), { scanned: 1, recovered: 1 });
    assert.deepEqual(await restarted.recover(), { scanned: 0, recovered: 0 });
    assert.deepEqual(await restarted.deletePackage(request), { deletedCount: 2 });
    assert.deepEqual(f.invalidated, ['direct', 'group', 'course']);
    assert.deepEqual(await f.states.findOne({ _id: 'state' }), original);
    assert.equal(await f.histories.countDocuments(), 1003);
    assert.equal(await f.histories.countDocuments({ tdfDeletedAt: { $exists: true } }), 1002);
    assert.equal((await f.histories.findOne({ _id: 'event' }))?.outcome, 'correct');
    assert.equal((await f.histories.findOne({ _id: 'unrelated' }))?.tdfDeletedAt, undefined);
    const receipt = await f.jobs.findOne({ status: 'complete' });
    assert.ok(receipt?.cleanupAt instanceof Date);
    assert.equal(receipt.plan, undefined);
    assert.equal(await f.assets.countDocuments(), 0);
  });

  it('rechecks surviving references and accepts an already removed file after a lost acknowledgment', async () => {
    await f.assets.insertOne(f.media('waiting-media', 'waiting.png'));
    const failure = createPackageDeletionService({
      ...f.deps, removeAsset: async selector => {
        await f.deps.removeAsset(selector);
        throw new Error('lost file acknowledgment');
      },
    });
    await assert.rejects(failure.deletePackage(request), { code: 'package-cleanup-pending' });
    assert.equal(await f.assets.countDocuments(), 2);
    const survivor = { _id: 'new', content: { tutor: { help: '<img src="/dynamic-assets/waiting-media/other.png">' } } };
    await f.lessons.insertOne({ ...survivor, mediaReferenceKeys: lessonMediaIndex(survivor) });
    assert.deepEqual(await f.service.recover(), { scanned: 1, recovered: 1 });
    assert.equal(await f.assets.countDocuments(), 1);
    assert.ok(await f.assets.findOne({ _id: 'waiting-media' }));
  });

  it('indexes references on old lessons and preserves missing, ambiguous and updated references', async () => {
    await f.assets.insertMany([
      f.media('image-id', 'x.png'), f.media('sound-id', 'Same Name.wav'), f.media('video-id', 'MOVIE.mp4'),
    ]);
    await f.lessons.insertOne({
      _id: 'other', tdfRevision: 1, content: { text: '<img src="/cdn/storage/Assets/image-id/original/y.png">' },
      rawStimuliFile: { page: { sound: 'SAME%20NAME.WAV' } }, stimuli: [{ video: 'movie.mp4' }],
    });
    await f.service.initialize();
    const other = await f.lessons.findOne({ _id: 'other' });
    assert.ok(other);
    assert.deepEqual(other.mediaReferenceKeys, lessonMediaIndex({
      content: other.content, rawStimuliFile: other.rawStimuliFile, stimuli: other.stimuli,
    }));
    assert.deepEqual(await f.service.deletePackage(request), { deletedCount: 2 });
    assert.deepEqual(await f.assets.distinct('_id').then(ids => ids.sort()), ['image-id', 'sound-id', 'video-id']);
  });

  it('retains media whenever an unindexed survivor prevents a safe decision', async () => {
    await f.lessons.insertOne({ _id: 'other', stimuli: [{ image: 'unused.png' }] });
    assert.deepEqual(await f.service.deletePackage(request), { deletedCount: 2 });
    assert.ok(await f.assets.findOne({ _id: 'unused-media' }));
    assert.equal(await f.assets.countDocuments(), 1);
  });

  it('rejects conflicting storage identity before removing any family member', async () => {
    await f.assets.updateOne({ _id: 'package' }, {
      $set: { 'meta.storageBackend': 's3', 'meta.storageKey': 'dynamic-assets/other/package.zip' },
    });
    const service = createPackageDeletionService({
      ...f.deps, storage: { backend: 's3', deleteObject: async () => assert.fail('Wrong storage object') },
    });
    await assert.rejects(service.deletePackage(request), { code: 409 });
    assert.equal(await f.jobs.countDocuments(), 0);
    assert.equal(await f.lessons.countDocuments(), 2);
    assert.equal(await f.assignments.countDocuments(), 3);
  });

  it('retains the asset record until its exact storage object has been removed', async () => {
    const storageKey = 'dynamic-assets/package/package.zip';
    await f.assets.updateOne({ _id: 'package' }, { $set: { 'meta.storageBackend': 's3', 'meta.storageKey': storageKey } });
    const calls: string[] = [];
    const service = createPackageDeletionService({ ...f.deps, storage: {
      backend: 's3', deleteObject: async key => {
        calls.push(key);
        if (calls.length === 1) throw new Error('temporary storage outage');
      },
    } });
    await assert.rejects(service.deletePackage(request), { code: 'package-cleanup-pending' });
    assert.ok(await f.assets.findOne({ _id: 'package' }));
    await f.retries[0]!();
    assert.equal(await f.jobs.countDocuments({ kind: 'package-delete', status: 'complete' }), 1);
    assert.deepEqual(await service.deletePackage(request), { deletedCount: 2 });
    assert.deepEqual(calls, [storageKey, storageKey]);
    assert.equal(await f.assets.countDocuments(), 0);
  });

  it('protects a replacement file with a different upload identity during recovery', async () => {
    const service = createPackageDeletionService({
      ...f.deps, removeAsset: async () => { throw new Error('file busy'); },
    });
    await assert.rejects(service.deletePackage(request), { code: 'package-cleanup-pending' });
    await f.assets.updateOne({ _id: 'unused-media' }, { $set: { uploadedAt: new Date() } });
    assert.deepEqual(await f.service.recover(), { scanned: 1, recovered: 1 });
    assert.ok(await f.assets.findOne({ _id: 'unused-media' }));
  });

  it('honors unpackaged root selection, protects children from partial removal and permits an administrator', async () => {
    await f.lessons.updateMany({}, { $unset: { packageAssetId: '', packageFile: '' } });
    await f.lessons.updateOne({ _id: 'child' }, { $set: { 'content.tdfs.tutor.unit': [{}] } });
    const actor = { actorUserId: 'administrator', isAdmin: true, unpackaged: true };
    await assert.rejects(f.service.deletePackage({ ...actor, selectedId: 'child' }),
      { code: 'partial-family-deletion-forbidden' });
    assert.deepEqual(await f.service.deletePackage({ ...actor, selectedId: 'root' }), { deletedCount: 2 });
    assert.equal(await f.lessons.countDocuments(), 0);
    assert.ok(await f.assets.findOne({ _id: 'package' }));
  });

  it('converges concurrent requests on one receipt and never reopens it', async () => {
    const requests = await Promise.all([f.service.deletePackage(request), f.service.deletePackage(request)]);
    assert.deepEqual(requests, [{ deletedCount: 2 }, { deletedCount: 2 }]);
    assert.equal(await f.jobs.countDocuments({ kind: 'package-delete', status: 'complete' }), 1);
    assert.deepEqual(f.invalidated, ['direct', 'group', 'course']);
  });
});
