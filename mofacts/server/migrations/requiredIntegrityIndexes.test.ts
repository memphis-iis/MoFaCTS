import { strict as assert } from 'node:assert';
import { ensureRequiredIntegrityIndexes } from './requiredIntegrityIndexes';

function fixture() {
  function collection() {
    const indexes: Array<Record<string, any>> = [];
    return {
      indexes: async () => indexes,
      createIndex: async (key: Record<string, 1>, options: Record<string, unknown>) => {
        indexes.push({ key, ...options });
      },
    };
  }
  return {
    Histories: collection(), Assignments: collection(), Tdfs: collection(), UserDashboardCache: collection(),
    CourseLearnerSnapshotCache: collection(), GlobalExperimentStates: collection(),
  };
}

describe('startup integrity constraints', function() {
  it('creates on an empty database, verifies all six specifications, and is idempotent', async function() {
    const db = fixture();
    const list = db.Histories.indexes;
    db.Histories.indexes = async () => {
      if (!(await list()).length) throw Object.assign(new Error(), { code: 26 });
      return list();
    };
    await ensureRequiredIntegrityIndexes(db);
    await ensureRequiredIntegrityIndexes(db);
    for (const collection of Object.values(db)) {
      const indexes = await collection.indexes();
      assert.equal(indexes.length, 1);
      assert.equal(indexes[0]!.unique, true);
    }
    assert.deepEqual((await list())[0]!.partialFilterExpression, { historySequence: { $type: 'number' } });
    assert.deepEqual((await db.Assignments.indexes())[0]!.partialFilterExpression, { assignmentType: 'lesson' });
    assert.equal((await db.Tdfs.indexes())[0]!.sparse, true);
    assert.deepEqual((await db.GlobalExperimentStates.indexes())[0]!.key, { userId: 1, TDFId: 1 });
  });

  it('recognizes an equivalent state index and rejects misleading specifications in place', async function() {
    const db = fixture();
    const indexes = await db.GlobalExperimentStates.indexes();
    const valid = { name: 'another_name', key: { userId: 1, TDFId: 1 }, unique: true };
    indexes.push(valid);
    await ensureRequiredIntegrityIndexes(db);
    assert.deepEqual(indexes, [valid]);
    for (const mismatch of [{ unique: false }, { sparse: true }, { partialFilterExpression: { active: true } }]) {
      const invalid = { ...valid, name: 'unique_user_tdf', ...mismatch };
      indexes[0] = invalid;
      await assert.rejects(ensureRequiredIntegrityIndexes(db), /unique_user_tdf/);
      assert.deepEqual(indexes, [invalid]);
    }
  });

  it('blocks startup on duplicate learner states without revealing keys or replacing existing indexes', async function() {
    const db = fixture();
    const key = { userId: 1, TDFId: 1 } as const;
    const existing = { name: 'perf_user_tdf', key };
    const states = db.GlobalExperimentStates;
    (await states.indexes()).push(existing);
    let attempts = 0;
    states.createIndex = async (requestedKey, options) => {
      attempts++;
      assert.deepEqual(requestedKey, key);
      assert.equal(options.name, 'unique_user_tdf');
      assert.equal(options.unique, true);
      throw Object.assign(new Error('private learner and lesson keys'), { code: 11000 });
    };
    for (let attempt = 1; attempt <= 2; attempt++) {
      await assert.rejects(ensureRequiredIntegrityIndexes(db), (error: Error) => {
        assert.match(error.message, /unique_user_tdf.*11000.*duplicate experiment states.*separately authorized repair/);
        assert.doesNotMatch(error.message, /private learner|lesson keys/);
        return true;
      });
      assert.equal(attempts, attempt);
      assert.deepEqual(await states.indexes(), [existing]);
    }
  });

  it('reports all mismatches even with canonical names and never replaces the indexes', async function() {
    const db = fixture();
    await ensureRequiredIntegrityIndexes(db);
    (await db.Histories.indexes())[0]!.partialFilterExpression = { historySequence: { $exists: true } };
    delete (await db.Assignments.indexes())[0]!.partialFilterExpression;
    (await db.Tdfs.indexes())[0]!.sparse = false;
    (await db.UserDashboardCache.indexes())[0]!.unique = false;
    (await db.CourseLearnerSnapshotCache.indexes())[0]!.key = { version: 1, userId: 1 };
    (await db.GlobalExperimentStates.indexes())[0]!.key = { userId: 1 };
    await assert.rejects(ensureRequiredIntegrityIndexes(db), (error: Error) => {
      for (const name of ['dashboard_committed_history_sequence', 'assignment_course_tdf_unique', 'unique_source_identity',
        'perf_userId', 'course_snapshot_user_version', 'unique_user_tdf']) assert.ok(error.message.includes(name));
      return true;
    });
    for (const collection of Object.values(db)) assert.equal((await collection.indexes()).length, 1);
  });

  it('fails on failed creation or readback, redacts database details, and attempts later constraints', async function() {
    const db = fixture();
    db.Histories.createIndex = async () => { throw Object.assign(new Error('private duplicate value'), { code: 11000 }); };
    db.Assignments.createIndex = async () => {};
    await assert.rejects(ensureRequiredIntegrityIndexes(db), (error: Error) => {
      assert.match(error.message, /dashboard_committed_history_sequence.*11000.*assignment_course_tdf_unique/);
      assert.doesNotMatch(error.message, /private duplicate value/);
      return true;
    });
    assert.equal((await db.GlobalExperimentStates.indexes()).length, 1);
  });
});
