import { createHash } from 'node:crypto';
import type { AnyBulkWriteOperation, Collection } from 'mongodb';

type MediaSource = { content?: unknown; rawStimuliFile?: unknown; stimuli?: unknown };
type IndexedLesson = MediaSource & { _id: string; tdfRevision?: number };
type AssetNames = { _id: string; name?: string | null; fileName?: string | null };

const UNKNOWN = 'incomplete';
const MAX_KEYS = 8192;
const INDEX_BATCH_SIZE = 32;
const MISSING_INDEX = { $or: [{ 'mediaReferenceKeys.content': null }, { 'mediaReferenceKeys.stimuli': null }] };

// Keep filenames and fragments of authored material out of the reference index.
// A collision only retains an extra file. Never use these keys to grant access.
function key(value: string) {
  return createHash('sha256').update(value).digest('base64url').slice(0, 16);
}

// A name can be embedded in HTML, prose, a path, or an encoded URL. Index
// suffixes ending at the extension so spaces and punctuation need no splitting.
const STEM_LENGTHS = [1, 3, 6, 12];
function addReferences(value: string, keys: Set<string>) {
  const text = value.toLowerCase();
  for (const match of text.matchAll(/\.[a-z0-9]{1,10}\b/g)) {
    for (const length of STEM_LENGTHS) {
      if (length <= match.index) keys.add(text.slice(match.index - length, match.index) + match[0]);
    }
    if (keys.size > MAX_KEYS) return;
  }
  // Meteor file IDs can occur by themselves or in either asset URL format.
  for (const match of text.matchAll(/[a-z0-9_-]+/g)) {
    const token = match[0];
    if (token.length >= 17 || /[-_]/.test(token) || token.length === text.length ||
        text[match.index - 1] === '/' || text[match.index - 1] === '=') keys.add(token);
    if (keys.size > MAX_KEYS) return;
  }
}

export function mediaReferenceKeys(...values: unknown[]): string[] {
  const keys = new Set<string>();
  function visit(value: unknown) {
    if (keys.size > MAX_KEYS) return;
    if (typeof value === 'string') {
      addReferences(value, keys);
      if (value.includes('%')) {
        const decoded = value.replace(/(?:%[0-9a-f]{2})+/gi, encoded => {
          try { return decodeURIComponent(encoded); } catch { return encoded; }
        });
        if (decoded !== value) addReferences(decoded, keys);
      }
    } else if (value && typeof value === 'object') {
      for (const child of Object.values(value)) visit(child);
    }
  }
  visit(values);
  return keys.size > MAX_KEYS ? [UNKNOWN] : [...keys].map(key);
}

export function lessonMediaIndex(lesson: MediaSource) {
  return {
    content: mediaReferenceKeys(lesson.content),
    stimuli: mediaReferenceKeys(lesson.rawStimuliFile, lesson.stimuli),
  };
}

export function mediaReferenceSelector(asset: AssetNames, scopes: Array<string | number>) {
  if (!/^[a-z0-9_-]+$/i.test(asset._id)) return null;
  const keys: Array<string | null> = [null, UNKNOWN, key(asset._id.toLowerCase())];
  for (const name of [asset.name, asset.fileName]) {
    if (!name) continue;
    const normalized = name.toLowerCase();
    const dot = normalized.lastIndexOf('.');
    const length = STEM_LENGTHS.filter(size => size <= dot).pop();
    // An unrecognizable name cannot be ruled out by the index.
    if (!length || !/^\.[a-z0-9]{1,10}$/i.test(name.slice(dot))) return null;
    keys.push(key(normalized.slice(dot - length)));
  }
  return { $or: [
    { stimuliSetId: { $in: scopes } },
    { 'mediaReferenceKeys.content': { $in: keys } },
    { 'mediaReferenceKeys.stimuli': { $in: keys } },
  ] };
}

// Older lessons acquire keys once. Every normal write maintains its own keys
// in the same document update. Missing keys always protect media during repair.
export async function indexExistingLessonMedia(
  lessons: Collection<IndexedLesson>, report: (count: number) => void,
) {
  let count = 0;
  const updates: AnyBulkWriteOperation<IndexedLesson>[] = [];
  async function flush() {
    if (!updates.length) return;
    const result = await lessons.bulkWrite(updates, { ordered: false });
    updates.length = 0;
    count += result.modifiedCount;
    report(count);
  }
  const pending = lessons.find(MISSING_INDEX, {
    projection: { _id: 1, tdfRevision: 1, content: 1, rawStimuliFile: 1, stimuli: 1 },
    batchSize: INDEX_BATCH_SIZE,
  });
  for await (const lesson of pending) {
    updates.push({ updateOne: {
      filter: { _id: lesson._id, tdfRevision: lesson.tdfRevision ?? { $exists: false }, ...MISSING_INDEX },
      update: { $set: { mediaReferenceKeys: lessonMediaIndex(lesson) } },
    } });
    if (updates.length === INDEX_BATCH_SIZE) await flush();
  }
  await flush();
  return count;
}
