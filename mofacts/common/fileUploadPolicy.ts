export const DAILY_LESSON_PACKAGE_LIMIT = 3;

/** Private deployment policy, keyed by canonical account ID, never by client input. */
export function configuredDailyLessonPackageLimits(settings: unknown): Record<string, number> {
  const uploads = (settings as { uploads?: unknown } | null)?.uploads;
  if (uploads === undefined) return {};
  if (!uploads || typeof uploads !== 'object' || Array.isArray(uploads)) {
    throw new Error('uploads must be an object');
  }
  const limits = (uploads as { dailyLessonPackageLimits?: unknown }).dailyLessonPackageLimits;
  if (limits === undefined) return {};
  if (!limits || typeof limits !== 'object' || Array.isArray(limits)) {
    throw new Error('uploads.dailyLessonPackageLimits must be an object keyed by account ID');
  }
  for (const [userId, limit] of Object.entries(limits)) {
    if (!userId || userId.trim() !== userId || /[.$\s]/.test(userId)
      || !Number.isSafeInteger(limit) || Number(limit) < 0) {
      throw new Error('uploads.dailyLessonPackageLimits requires account IDs and nonnegative safe integers');
    }
  }
  return limits as Record<string, number>;
}

export function dailyLessonPackageLimit(userId: string, settings: unknown): number {
  const limits = configuredDailyLessonPackageLimits(settings);
  return Object.prototype.hasOwnProperty.call(limits, userId)
    ? limits[userId]!
    : DAILY_LESSON_PACKAGE_LIMIT;
}

export type DynamicAssetUploadPurpose = 'package' | 'content-media';

export type DynamicAssetUploadMeta = {
  uploadPurpose?: DynamicAssetUploadPurpose;
  tdfId?: string;
  stimuliSetId?: string | number;
  public?: boolean;
  expectedSize?: number;
  sha256?: string;
};

export type DynamicAssetUploadFile = {
  name?: string;
  extension?: string;
  type?: string;
  meta?: DynamicAssetUploadMeta;
};

// The lesson owns this identity. Preserve its BSON type; DOM attributes do not.
export function contentMediaStimuliSetId(tdf: { stimuliSetId?: unknown } | null | undefined): string | number | null {
  const value = tdf?.stimuliSetId;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) return value;
  return null;
}

const ZIP_MIME_TYPES = new Set(['application/zip', 'application/x-zip-compressed', 'application/octet-stream']);
const CONTENT_MEDIA_MIME_BY_EXTENSION: Record<string, ReadonlySet<string>> = {
  jpg: new Set(['image/jpeg']),
  jpeg: new Set(['image/jpeg']),
  png: new Set(['image/png']),
  gif: new Set(['image/gif']),
  webp: new Set(['image/webp']),
  svg: new Set(['image/svg+xml']),
  bmp: new Set(['image/bmp']),
  avif: new Set(['image/avif']),
  mp3: new Set(['audio/mpeg', 'audio/mp3']),
  wav: new Set(['audio/wav', 'audio/x-wav']),
  ogg: new Set(['audio/ogg', 'video/ogg']),
  m4a: new Set(['audio/m4a', 'audio/x-m4a', 'audio/mp4']),
  aac: new Set(['audio/aac']),
  mp4: new Set(['video/mp4']),
  webm: new Set(['video/webm']),
  mov: new Set(['video/quicktime']),
};

function fileExtension(file: DynamicAssetUploadFile): string {
  const explicit = String(file.extension || '').trim().toLowerCase().replace(/^\./, '');
  if (explicit) return explicit;
  const match = String(file.name || '').trim().toLowerCase().match(/\.([a-z0-9]+)$/);
  return match?.[1] || '';
}

export function validateDynamicAssetUpload(file: DynamicAssetUploadFile): true | string {
  const filename = String(file.name || '');
  if (!filename || filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return 'Invalid filename - path traversal not allowed';
  }
  const purpose = file.meta?.uploadPurpose;
  if (!purpose) {
    return 'Upload purpose is required';
  }
  const extension = fileExtension(file);
  const mimeType = String(file.type || '').trim().toLowerCase();

  if (purpose === 'package') {
    if (extension !== 'zip' || !ZIP_MIME_TYPES.has(mimeType)) {
      return 'Package uploads must be ZIP files';
    }
    return true;
  }

  const allowedMimes = CONTENT_MEDIA_MIME_BY_EXTENSION[extension];
  if (!allowedMimes || !allowedMimes.has(mimeType)) {
    return 'File extension and media type do not match an approved media format';
  }

  if (purpose === 'content-media') {
    if (!String(file.meta?.tdfId || '').trim() || contentMediaStimuliSetId(file.meta) === null) {
      return 'Content media uploads require a TDF and stimuli set';
    }
    return true;
  }

  return 'Unsupported upload purpose';
}
