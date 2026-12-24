import type { ClientSession, Collection, Document } from 'mongodb';
import { isDeepStrictEqual } from 'node:util';
import { validateConditionFamilyTutor } from '../../common/lib/tdfIdentityContract';
import { contentMediaStimuliSetId } from '../../common/fileUploadPolicy';
import type { DeletedAssignment } from './tdfRuntimeLifecycle';
import { serializeLessonReferences } from './lessonReferences';

export type DeleteSelection = {
  selectedId: string;
  actorUserId: string;
  unpackaged: boolean;
  isAdmin: boolean;
};

export class PackageDeletionError extends Error {
  readonly code: number | string;
  constructor(code: number | string, reason: string) {
    super(reason);
    this.code = code;
  }
}

type LessonIdentity = {
  _id: string;
  ownerId?: string;
  tdfRevision?: number;
  stimuliSetId?: string | number;
  packageFile?: string;
  packageAssetId?: string;
};

export type FileIdentity = {
  _id: string;
  name?: string;
  fileName?: string;
  userId?: string;
  ext?: string;
  uploadedAt?: Date;
  meta?: {
    uploadPurpose?: string;
    tdfId?: string;
    stimuliSetId?: string | number;
    storageBackend?: string;
    storageKey?: string;
  };
};

export type DeletionPlan = {
  lessons: LessonIdentity[];
  assignments: DeletedAssignment[];
  media: FileIdentity[];
  archive: FileIdentity | null;
};

export type DeletionJob = {
  _id: string;
  kind: 'package-delete';
  actorUserId: string;
  status: 'committing' | 'recovery-required' | 'complete';
  createdAt: Date;
  updatedAt: Date;
  nextStep: number;
  deletedCount: number;
  plan?: DeletionPlan;
};

type RawCollection = Collection<Document & { _id: string }>;
export type DeletionCollections = {
  lessons: RawCollection;
  jobs: RawCollection;
  assets: RawCollection;
  assignments: RawCollection;
  startSession: () => ClientSession;
  storage: { backend: 'local' | 's3'; deleteObject: (key: string) => Promise<unknown> };
};

const lessonFields = {
  _id: 1, ownerId: 1, tdfRevision: 1, stimuliSetId: 1, packageAssetId: 1, packageFile: 1,
  'content.tdfs.tutor.setspec.condition': 1,
  'content.tdfs.tutor.setspec.conditionTdfIds': 1,
};

const assetFields = {
  _id: 1, name: 1, fileName: 1, ext: 1, userId: 1, uploadedAt: 1,
  'meta.uploadPurpose': 1, 'meta.tdfId': 1, 'meta.stimuliSetId': 1,
  'meta.storageBackend': 1, 'meta.storageKey': 1,
};

const noArchive = { packageAssetId: { $in: [null, ''] }, packageFile: { $in: [null, ''] } };
const byId = { _id: 1 } as const;
const idOnly = { _id: 1 };

function checkOwner(ownerId: unknown, selection: DeleteSelection) {
  if (!selection.isAdmin && ownerId !== selection.actorUserId) {
    throw new PackageDeletionError(403, 'Can only delete your own packages');
  }
}

function incompleteFamily(): never {
  throw new PackageDeletionError('partial-family-deletion-forbidden',
    'The selected package is not a complete, isolated lesson family.');
}

function changed(): never {
  throw new PackageDeletionError(409, 'The lesson family changed. Reload and review it before deleting.');
}

// Only keys allocated for this exact file by the upload/export owners can be
// removed. Validate before detaching and again when a worker resumes a plan.
export function packageObjectKey(asset: FileIdentity, backend: 'local' | 's3') {
  const { storageBackend, storageKey } = asset.meta ?? {};
  if (!storageKey && (!storageBackend || storageBackend === 'local')) return null;
  const name = (asset.name || asset.fileName || '').trim();
  if (backend !== 's3' || storageBackend !== 's3' || !/^[A-Za-z0-9_-]+$/.test(asset._id) ||
      !name || /[/\\]/.test(name) || name === '.' || name === '..' ||
      storageKey !== 'dynamic-assets/' + asset._id + '/' + name) {
    throw new PackageDeletionError(409, 'A package file needs storage identity repair before deletion.');
  }
  return storageKey;
}

export function archiveSelector(selectedId: string, extension?: string) {
  const ext = extension?.trim() || 'zip';
  return { $or: [
    { packageAssetId: selectedId },
    { packageFile: { $in: [selectedId + '.' + ext, selectedId + '.' + ext.toLowerCase()] } },
  ] };
}

function assignmentSelector(ids: string[]) {
  return { $or: [{ TDFId: { $in: ids } }, { memberTdfIds: { $in: ids } }] };
}

async function planDeletion(db: DeletionCollections, selection: DeleteSelection, session: ClientSession): Promise<DeletionPlan> {
  const { selectedId, unpackaged } = selection;
  const archive = unpackaged ? null : await db.assets.findOne<FileIdentity>(
    { _id: selectedId }, { projection: assetFields, session });
  if (archive) {
    checkOwner(archive.userId, selection);
    if (archive.meta?.uploadPurpose && archive.meta.uploadPurpose !== 'package') {
      throw new PackageDeletionError(400, 'Select a package archive');
    }
    packageObjectKey(archive, db.storage.backend);
  }

  let selector: Document;
  if (unpackaged) {
    const root = await db.lessons.findOne({ _id: selectedId, ...noArchive }, {
      projection: { ...lessonFields, 'content.tdfs.tutor.unit': { $slice: 1 } }, session,
    });
    if (!root) throw new PackageDeletionError(404, 'The selected lesson no longer has this package state');
    checkOwner(root.ownerId, selection);
    const family = validateConditionFamilyTutor(root.content?.tdfs?.tutor, { requireCanonicalIds: true });
    if (family.errors.length) incompleteFamily();
    selector = { _id: { $in: [selectedId, ...family.conditionTdfIds] }, ...noArchive };
  } else {
    selector = archiveSelector(selectedId, archive?.ext);
  }
  const rows = await db.lessons.find(selector, { projection: lessonFields, sort: byId, session }).toArray();
  if (!rows.length && !archive) throw new PackageDeletionError(404, 'The selected package no longer exists');
  const ids = rows.map(row => row._id);
  const members = new Set(ids);
  const lessons: LessonIdentity[] = [];
  for (const row of rows) {
    checkOwner(row.ownerId, selection);
    if (!unpackaged && row.packageAssetId && row.packageAssetId !== selectedId) changed();
    const { content, ...identity } = row;
    const tutor = content?.tdfs?.tutor;
    const settings = tutor?.setspec;
    if (settings?.conditionTdfIds?.length || settings?.condition?.length) {
      const family = validateConditionFamilyTutor(tutor, { requireCanonicalIds: true });
      if (family.errors.length || family.conditionTdfIds.some(id => !members.has(id))) incompleteFamily();
    }
    lessons.push(identity);
  }
  if (ids.length && await db.lessons.findOne({
    _id: { $nin: ids }, 'content.tdfs.tutor.setspec.conditionTdfIds': { $in: ids },
  }, { projection: idOnly, session })) incompleteFamily();

  const targets = [{ 'operations.tdfId': { $in: ids } }, ...(!unpackaged ? [{ packageAssetId: selectedId }] : [])];
  if (await db.jobs.findOne({
    kind: 'package-upload', status: { $in: ['committing', 'recovery-required'] }, $or: targets,
  }, { projection: idOnly, session })) changed();

  const assignments = await db.assignments.find<DeletedAssignment>(assignmentSelector(ids), {
    projection: { _id: 1, courseId: 1 }, sort: byId, session,
  }).toArray();
  const scopes = new Map(lessons.map(lesson => [lesson._id, contentMediaStimuliSetId(lesson)]));
  const assets = await db.assets.find<FileIdentity>({
    'meta.tdfId': { $in: ids }, 'meta.uploadPurpose': 'content-media',
  }, { projection: assetFields, sort: byId, session }).toArray();
  const media = assets.filter(asset => {
    const scope = asset.meta?.tdfId && scopes.get(asset.meta.tdfId);
    return scope != null && scope === asset.meta?.stimuliSetId;
  });
  for (const asset of media) packageObjectKey(asset, db.storage.backend);
  return { lessons, assignments, archive, media };
}

// The journal and the disappearance of the complete family are one commit.
// Do not re-plan a changed selection on a driver's transient transaction retry.
export async function detachPackage(db: DeletionCollections, selection: DeleteSelection): Promise<DeletionJob> {
  const _id = 'package-delete:' + (selection.unpackaged ? 'lesson:' : 'archive:') + selection.selectedId;
  const session = db.startSession();
  let firstPlan: DeletionPlan | undefined;
  try {
    return await session.withTransaction(async () => {
      const existing = await db.jobs.findOne<DeletionJob>({ _id, kind: 'package-delete' }, { session });
      if (existing) {
        checkOwner(existing.actorUserId, selection);
        // A receipt only acknowledges the original removal. A different lesson
        // or a new upload that reuses the selection needs a fresh review.
        if (existing.status === 'complete') {
          const filter = selection.unpackaged ? { _id: selection.selectedId } : archiveSelector(selection.selectedId);
          const options = { projection: idOnly, session };
          if (await db.lessons.findOne(filter, options) ||
              (!selection.unpackaged && await db.assets.findOne({ _id: selection.selectedId }, options))) changed();
        }
        return existing;
      }

      const plan = await planDeletion(db, selection, session);
      if (firstPlan && !isDeepStrictEqual(plan, firstPlan)) changed();
      firstPlan = plan;
      const now = new Date();
      const job: DeletionJob = {
        _id, kind: 'package-delete', actorUserId: selection.actorUserId, status: 'committing',
        createdAt: now, updatedAt: now, plan, nextStep: 0, deletedCount: plan.lessons.length,
      };
      await db.jobs.insertOne(job, { session });
      const ids = plan.lessons.map(row => row._id);
      await serializeLessonReferences(db.jobs, ids, session);
      const assignments = await db.assignments.deleteMany(assignmentSelector(ids), { session });
      if (assignments.deletedCount !== plan.assignments.length) changed();
      if (plan.lessons.length) {
        const removed = await db.lessons.bulkWrite(plan.lessons.map(lesson => ({
          deleteOne: { filter: {
            _id: lesson._id, ownerId: lesson.ownerId ?? null, tdfRevision: lesson.tdfRevision ?? { $exists: false },
            packageAssetId: lesson.packageAssetId ?? null, packageFile: lesson.packageFile ?? null,
          } },
        })), { session });
        if (removed.deletedCount !== plan.lessons.length) changed();
      }
      return job;
    }, { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } });
  } finally {
    await session.endSession();
  }
}
