import { isDeepStrictEqual } from 'node:util';

type IndexInfo = {
  name?: string;
  key?: Record<string, unknown>;
  unique?: boolean;
  sparse?: boolean;
  partialFilterExpression?: Record<string, unknown>;
  collation?: { locale?: string };
  expireAfterSeconds?: number;
};

type IndexCollection = {
  indexes: () => Promise<IndexInfo[]>;
  createIndex: (key: Record<string, 1>, options: Record<string, unknown>) => Promise<unknown>;
};

type Constraint = {
  key: Record<string, 1>;
  name: string;
  sparse?: true;
  partialFilterExpression?: Record<string, unknown>;
};

// The unique index itself is the atomic duplicate check. There is no pre-scan,
// index replacement or document repair in this readiness check.
const constraints = {
  Histories: { name: 'dashboard_committed_history_sequence', key: { userId: 1, historySequence: 1 },
    partialFilterExpression: { historySequence: { $type: 'number' } } },
  Assignments: { name: 'assignment_course_tdf_unique', key: { courseId: 1, TDFId: 1 },
    partialFilterExpression: { assignmentType: 'lesson' } },
  Tdfs: { name: 'unique_source_identity', key: { 'sourceIdentity.kind': 1, 'sourceIdentity.key': 1 }, sparse: true },
  UserDashboardCache: { name: 'perf_userId', key: { userId: 1 } },
  CourseLearnerSnapshotCache: { name: 'course_snapshot_user_version', key: { userId: 1, version: 1 } },
  GlobalExperimentStates: { name: 'unique_user_tdf', key: { userId: 1, TDFId: 1 } },
} as const satisfies Record<string, Constraint>;

export function isNamespaceMissing(error: unknown) {
  const maybeError = error as { code?: unknown; codeName?: unknown; message?: unknown };
  return maybeError?.code === 26
    || maybeError?.codeName === 'NamespaceNotFound'
    || String(maybeError?.message || '').includes('ns does not exist');
}

function matchesConstraint(index: IndexInfo, required: Constraint) {
  return index.unique === true && index.expireAfterSeconds === undefined
    && (!index.collation || index.collation.locale === 'simple')
    && Boolean(index.sparse) === Boolean(required.sparse)
    && isDeepStrictEqual(Object.entries(index.key ?? {}), Object.entries(required.key))
    && isDeepStrictEqual(index.partialFilterExpression, required.partialFilterExpression);
}

function hasVerifiedIndex(indexes: IndexInfo[], required: Constraint) {
  const named = indexes.find(index => index.name === required.name);
  if (named && !matchesConstraint(named, required)) {
    throw new Error(`Invalid integrity index specification: ${required.name}`);
  }
  return Boolean(named) || indexes.some(index => matchesConstraint(index, required));
}

async function ensureUniqueIndex(collection: IndexCollection, required: Constraint) {
  let indexes: IndexInfo[];
  try {
    indexes = await collection.indexes();
  } catch (error: unknown) {
    if (!isNamespaceMissing(error)) throw error;
    indexes = [];
  }
  if (hasVerifiedIndex(indexes, required)) return;
  const { key, ...options } = required;
  await collection.createIndex(key, { ...options, unique: true, background: true });
  if (!hasVerifiedIndex(await collection.indexes(), required)) {
    throw new Error('verification failed');
  }
}

export async function ensureRequiredIntegrityIndexes(
  collections: Record<keyof typeof constraints, IndexCollection>,
) {
  const failures: string[] = [];
  for (const name of Object.keys(constraints) as Array<keyof typeof constraints>) {
    const constraint = constraints[name];
    try {
      await ensureUniqueIndex(collections[name], constraint);
    } catch (error: unknown) {
      // A Mongo duplicate-key message can include learner or assignment data.
      const code = (error as { code?: unknown })?.code;
      if (name === 'GlobalExperimentStates' && code === 11000) {
        failures.push(`${constraint.name} (MongoDB 11000, duplicate experiment states require a separately authorized repair)`);
        continue;
      }
      failures.push(constraint.name + (typeof code === 'number' ? ` (MongoDB ${code})` : ' (unverified specification)'));
    }
  }
  if (failures.length) throw new Error(`Required integrity indexes failed: ${failures.join(', ')}`);
}
