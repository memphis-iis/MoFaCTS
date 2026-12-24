import type { ClientSession, Collection, Document } from 'mongodb';
import { TERMINAL_JOB_RETENTION_MS } from './tdfMutationRecovery';

type CollectionWithStringIds = Collection<Document & { _id: string }>;

// A read in a snapshot transaction does not conflict with a concurrent delete.
// A short-lived, per-lesson write makes creation of a new link and removal of
// its source serialize without changing the source document or its revision.
// Only the most recent marker per lesson is needed. It has no recovery work.
export async function serializeLessonReferences(
  jobs: CollectionWithStringIds, ids: string[], session: ClientSession,
) {
  if (!ids.length) return;
  const cleanupAt = new Date(Date.now() + TERMINAL_JOB_RETENTION_MS);
  await jobs.bulkWrite([...new Set(ids)].sort().map(id => ({
    updateOne: {
      filter: { _id: 'lesson-reference:' + id },
      update: { $inc: { generation: 1 }, $set: { kind: 'lesson-reference', cleanupAt } },
      upsert: true,
    },
  })), { session });
}

type Fields = Record<string, unknown>;
type AssignmentWrites = {
  updateAsync: (selector: Fields, modifier: Fields) => Promise<number>;
  insertAsync: (fields: Fields) => Promise<string>;
  removeAsync: (selector: Fields) => Promise<number>;
};

type AssignmentDeps = {
  jobs: CollectionWithStringIds;
  lessons: CollectionWithStringIds;
  assignments: CollectionWithStringIds;
  startSession: () => ClientSession;
  newId: () => string;
  changed: () => Error;
};

export function createAssignmentTransaction(db: AssignmentDeps) {
  return async function withAssignmentTransaction(
    ids: string[], scope: Fields, work: (writes: AssignmentWrites) => Promise<Set<string>>,
  ) {
    const session = db.startSession();
    try {
      return await session.withTransaction(async () => {
        await serializeLessonReferences(db.jobs, ids, session);
        if (ids.length) {
          const current = await db.lessons.find({ _id: { $in: ids }, ...scope }, { projection: { _id: 1 }, session }).toArray();
          if (current.length !== ids.length) throw db.changed();
        }
        return work({
          updateAsync: async (selector, modifier) =>
            (await db.assignments.updateOne(selector, modifier, { session })).matchedCount,
          insertAsync: async fields =>
            (await db.assignments.insertOne({ ...fields, _id: db.newId() }, { session })).insertedId,
          removeAsync: async selector => (await db.assignments.deleteOne(selector, { session })).deletedCount,
        });
      }, { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } });
    } finally {
      await session.endSession();
    }
  };
}
