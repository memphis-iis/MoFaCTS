import type { RequireMockLibraryUser, Run } from './sparcMockMethods';
import { SparcContentAlreadyUsedError } from '../lib/sparcContentUse';
import { requireSparcLessonAccess } from '../lib/sparcLessonAccess';
import { Meteor } from 'meteor/meteor';
import { randomBytes } from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { SPARC_PROMPT_IMAGE_SETTINGS, SPARC_PROMPT_IMAGE_PURPOSE as PURPOSE, hasSparcFigureMarkup, parseSparcPromptFigure, parseSparcPromptDisplayWidth } from '../../common/lib/sparcPromptImage';
import { generateSparcPromptImage, type GeneratedSparcPromptImage } from '../lib/sparcPromptImageGeneration';
import { resolvePreferredApiKey, type ApiKeyResolutionDeps } from '../lib/apiKeyResolution';
import { requireUserWithRoles, type MethodAuthorizationDeps } from '../lib/methodAuthorization';
import { SPARC_FIGURE_LIBRARY_SETTINGS } from '../../common/lib/sparcFigureLibrary';
import { sparcInstructionalNeedText, type SparcInstructionalNeed } from '../../../learning-components/runtime/sparcInstructionalNeed';
import type { SparcRetrievalSelection } from '../../common/lib/sparcRetrieval';
import { getOrGenerateSparcLibraryVisual, sparcVisualDecisionId, type SparcFigureInspection, type SparcFigureLibraryStore } from '../lib/sparcFigureLibraryService';
import type { createStorageBoundary } from '../lib/storageBoundary';
import { parseSparcRaster } from '../lib/sparcRaster';
import { SPARC_ADMINISTRATIVE_REMOVAL_TEXT } from '../../../learning-components/runtime/sparcAdministrativeRemoval';

type Asset = { _id: string; path?: string; type?: string; meta: Record<string, any> };
type Deps = {
  reviseImageMetadata: (id: string, fields: Record<string, unknown>) => Promise<void>;
  requireMockLibraryUser: RequireMockLibraryUser;
  assertPublicDemoAiQuota?: (userId: string, clientAddress: string) => Promise<void>;
  getApiKeyResolutionDeps: () => ApiKeyResolutionDeps;
  getMethodAuthorizationDeps: () => MethodAuthorizationDeps;
  DynamicAssets: {
    collection: { findOneAsync: (selector: Record<string, unknown>) => Promise<Asset | undefined>;
      updateAsync: (selector: Record<string, unknown>, modifier: Record<string, unknown>) => Promise<unknown>;
      find: (selector: Record<string, unknown>, options: Record<string, unknown>) => { fetchAsync: () => Promise<Asset[]> } };
    writeAsync: (bytes: Buffer, options: Record<string, unknown>) => Promise<{ _id: string }>;
  };
  storageBoundary: ReturnType<typeof createStorageBoundary>;
  generateImage?: (apiKey: string, prompt: string) => Promise<GeneratedSparcPromptImage>;
  readFile?: (path: string) => Promise<Buffer>;
  writeFile?: (path: string, bytes: Buffer) => Promise<void>;
  removeFile?: (path: string) => Promise<void>;
  isRemoved: (id: string) => Promise<boolean>;
  figureLibrary?: SparcFigureLibraryStore;
};
type Context = { userId?: string | null; unblock?: () => void; connection?: { id?: string; clientAddress?: string | null } | null };
type ImageRequest = { mockRun?: Run; tdfId: string; sessionId: string; generationId: string; tutorMessage: string;
  imagePrompt: string; figureDescription: string; displayWidth: number; situation?: SparcInstructionalNeed; selection?: SparcRetrievalSelection; embedding?: number[]; language?: string };
function bounded(value: unknown, label: string, max: number): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new Meteor.Error(400, `${label} is required and must be bounded`);
  return value.trim();
}
function instructionalText(value: unknown, label: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new Meteor.Error(400, `${label} is required`);
  return value.trim();
}

/** Lesson-authorized runtime; administrative inspection and revisions stay admin-only. */
export function createSparcPromptImageMethods(deps: Deps) {
  const authorize = (context: Context) => requireUserWithRoles(deps.getMethodAuthorizationDeps(), { userId: context.userId, roles: ['admin'] });
  const findOwned = (assetId: string, userId: string) => deps.DynamicAssets.collection.findOneAsync({ _id: assetId, userId, 'meta.uploadPurpose': PURPOSE, 'meta.public': false });
  const findShared = (assetId: string, version: string = SPARC_FIGURE_LIBRARY_SETTINGS.version) => deps.DynamicAssets.collection.findOneAsync({ _id: assetId,
    'meta.uploadPurpose': PURPOSE, 'meta.public': false, 'meta.figureLibraryVersion': version });
  const imageMetadata = (entry: SparcFigureInspection, asset: Asset) => {
    if (asset.meta.figureLibraryVersion !== entry.version) throw new Meteor.Error(500, 'A library figure is missing its completed canonical asset');
    return { assetId: asset._id, description: instructionalText(asset.meta.description, 'Saved figure description'),
      model: asset.meta.humanReplacement === true ? 'Human replacement' : entry.imageModel,
      createdAt: (asset.meta.humanReplacement === true ? new Date(asset.meta.replacedAt) : entry.createdAt).toISOString(),
    };
  };
  const readBytes = async (asset: Asset) => {
    if (deps.storageBoundary.backend === 's3') {
      if (asset.meta.storageBackend !== 's3' || typeof asset.meta.storageKey !== 'string') throw new Meteor.Error(500, 'SPARC image has no completed S3 storage reference');
      return (await deps.storageBoundary.getObject(asset.meta.storageKey)).body;
    }
    if (!asset.path) throw new Meteor.Error(500, 'SPARC image has no local storage path');
    return (deps.readFile ?? fs.readFile)(asset.path);
  };
  const completeStorage = async (asset: Asset) => {
    if (asset.meta.ready === true) return;
    if (deps.storageBoundary.backend !== 's3' || !asset.path || typeof asset.type !== 'string') throw new Meteor.Error(500, 'SPARC image storage is incomplete');
    const bytes = await (deps.readFile ?? fs.readFile)(asset.path);
    const storageKey = `dynamic-assets/${asset._id}/${asset.meta.fileName}`;
    await deps.storageBoundary.putObject(storageKey, bytes, asset.type);
    await deps.DynamicAssets.collection.updateAsync({ _id: asset._id }, { $set: { 'meta.ready': true, 'meta.storageBackend': 's3', 'meta.storageKey': storageKey } });
  };
  const envelope = (asset: Asset, reused: boolean) => ({
    tutorMessage: instructionalText(asset.meta.tutorMessage, 'Saved tutor message'),
    figure: parseSparcPromptFigure({ assetId: asset._id, description: asset.meta.description,
      ...(Object.prototype.hasOwnProperty.call(asset.meta, 'displayWidth') ? { displayWidth: asset.meta.displayWidth } : {}) }),
    ...(!reused ? { usage: asset.meta.usage } : {}),
  });
  const generate = async (context: Context, params: ImageRequest, visual: boolean) => {
      const userId = await requireSparcLessonAccess(deps.getMethodAuthorizationDeps(), context.userId, params?.tdfId);
      if (!visual && params?.mockRun !== undefined) throw new Meteor.Error(400, 'Simulation requires shared visual support');
      // Credentials, quota and asset ownership stay with the actor. Reuse decisions follow the learner.
      const learnerId = params?.mockRun === undefined ? userId : await deps.requireMockLibraryUser(context, params.mockRun, params);
      await deps.assertPublicDemoAiQuota?.(userId, String(context.connection?.clientAddress || 'unknown'));
      context.unblock?.();
      if (visual && params?.situation === undefined) throw new Meteor.Error(400, 'Visual support requires the instructional need and visual brief');
      if (visual && !params.situation?.illustrationBrief) throw new Meteor.Error(400, 'Visual support requires a visual brief in its embedding input');
      if (!visual && params?.situation !== undefined) throw new Meteor.Error(400, 'Complete teaching visuals must use resolveSparcVisualSupport');
      const tdfId = bounded(params?.tdfId, 'TDF identity', 200);
      const sessionId = bounded(params?.sessionId, 'Session identity', 200);
      const generationId = bounded(params?.generationId, 'Generation identity', 500);
      const tutorMessage = instructionalText(params?.tutorMessage, 'Tutor message');
      const description = instructionalText(params?.figureDescription, 'Figure description');
      const displayWidth = parseSparcPromptDisplayWidth(params?.displayWidth);
      parseSparcPromptFigure({ assetId: 'validation', description });
      const prompt = instructionalText(params?.imagePrompt, 'Image brief');
      const situation = params.situation === undefined ? undefined : sparcInstructionalNeedText(params.situation);
      if (params.situation?.feedback !== undefined) throw new Meteor.Error(400, 'Feedback answers belong in private primitive requests, not shared image sources');
      const identity = sparcVisualDecisionId(learnerId, tdfId, sessionId, generationId);
      const assetId = randomBytes(10).toString('hex');
      const work = (async () => {
        if (situation !== undefined) {
          if (!deps.figureLibrary) throw new Meteor.Error(500, 'SPARC figure library is not configured');
          let apiKey: string | undefined;
          const key = async () => {
            if (!apiKey) {
              const resolved = await resolvePreferredApiKey(deps.getApiKeyResolutionDeps(), { userId, tdfId, kind: 'openrouter' });
              if (!resolved.apiKey) throw new Meteor.Error(403, 'SPARC image generation requires a configured OpenRouter API key');
              apiKey = resolved.apiKey;
            }
            return apiKey;
          };
          if (params.selection === undefined || !Array.isArray(params.embedding) || typeof params.language !== 'string') throw new Meteor.Error(400, 'Visual support requires the browser selection and query embedding');
          const decision = await getOrGenerateSparcLibraryVisual({ store: deps.figureLibrary, identity, assetId,
            userId: learnerId, tdfId, sessionId, situation, imagePrompt: prompt, tutorMessage, description, displayWidth,
            selection: params.selection, embedding: params.embedding, language: params.language,
            generate: async entry => {
              if (entry.ready || !entry.generation) throw new Meteor.Error(500, 'SPARC library figure is missing its canonical asset');
              let image: GeneratedSparcPromptImage;
              try { image = await (deps.generateImage ?? generateSparcPromptImage)(await key(), entry.generation.imagePrompt); }
              catch (error) { throw new Meteor.Error('sparc-image-generation-failed', error instanceof Error && /^SPARC image /.test(error.message) ? error.message : 'SPARC image generation failed'); }
              const fileName = `teaching-figure.${image.extension}`;
              const file = await deps.DynamicAssets.writeAsync(image.bytes, { fileId: entry._id, fileName, userId, type: image.mediaType,
                meta: { public: false, uploadPurpose: PURPOSE, generationIdentity: identity, tdfId, sessionId,
                  tutorMessage: entry.generation.tutorMessage, description: entry.generation.description, displayWidth: entry.generation.displayWidth,
                  figureLibraryVersion: entry.version, fileName, model: SPARC_PROMPT_IMAGE_SETTINGS.model,
                  quality: SPARC_PROMPT_IMAGE_SETTINGS.quality, usage: image.usage, ready: deps.storageBoundary.backend === 'local' } });
              if (file._id !== entry._id) throw new Meteor.Error(500, 'SPARC image storage changed the generation identity');
              const asset = await findOwned(entry._id, userId);
              if (!asset) throw new Meteor.Error(500, 'SPARC image storage did not persist its canonical asset');
              await completeStorage(asset);
              return { usage: image.usage };
            } });
          if (decision.video) {
            if (await deps.isRemoved(decision.video.segmentId)) throw new Meteor.Error('sparc-visual-removed', 'The selected video was administratively removed');
            return { video: decision.video,
              libraryMatch: { source: decision.source, similarity: decision.similarity } };
          }
          const asset = await findShared(decision.assetId);
          if (await deps.isRemoved(decision.assetId)) return { tutorMessage: SPARC_ADMINISTRATIVE_REMOVAL_TEXT,
            figure: { assetId: decision.assetId, description: SPARC_ADMINISTRATIVE_REMOVAL_TEXT } };
          if (!asset || asset.meta.ready !== true) throw new Meteor.Error(500, 'SPARC library figure is missing its completed asset');
          return { ...envelope(asset, true), ...(decision.usage ? { usage: decision.usage } : {}),

            libraryMatch: { source: decision.source, similarity: decision.similarity } };
        }
        let asset = await findOwned(assetId, userId);
        if (asset) {
          if (asset.meta.generationIdentity !== identity) throw new Meteor.Error(409, 'SPARC image identity collision');
          await completeStorage(asset);
          return envelope(asset, true);
        }
        const resolved = await resolvePreferredApiKey(deps.getApiKeyResolutionDeps(), { userId, tdfId, kind: 'openrouter' });
        if (!resolved.apiKey) throw new Meteor.Error(403, 'SPARC image generation requires a configured OpenRouter API key');
        let image: GeneratedSparcPromptImage;
        try { image = await (deps.generateImage ?? generateSparcPromptImage)(resolved.apiKey, prompt); }
        catch (error) {
          // Preserve safe helper diagnostics only, never fetch errors containing secrets or provider bodies.
          const reason = error instanceof Error && /^SPARC image /.test(error.message) ? error.message : 'SPARC image generation failed';
          throw new Meteor.Error('sparc-image-generation-failed', reason);
        }
        const fileName = `supported-prompt.${image.extension}`;
        const file = await deps.DynamicAssets.writeAsync(image.bytes, { fileId: assetId, fileName, userId, type: image.mediaType,
          meta: { public: false, uploadPurpose: PURPOSE, generationIdentity: identity, tdfId, sessionId,
            tutorMessage, description, displayWidth, fileName, model: SPARC_PROMPT_IMAGE_SETTINGS.model,
            quality: SPARC_PROMPT_IMAGE_SETTINGS.quality, usage: image.usage, ready: deps.storageBoundary.backend === 'local' } });
        if (file._id !== assetId) throw new Meteor.Error(500, 'SPARC image storage changed the generation identity');
        asset = await findOwned(assetId, userId);
        if (!asset) throw new Meteor.Error(500, 'SPARC image storage did not persist its owned asset');
        await completeStorage(asset);
        return envelope(asset, false);
      })();
      return work;
  };
  return {
    async generateSparcPromptImage(this: Context, params: Omit<ImageRequest, 'situation'>) {
      return generate(this, params, false);
    },
    async resolveSparcVisualSupport(this: Context, params: ImageRequest & { situation: SparcInstructionalNeed }) {
      try { return await generate(this, params, true); }
      catch (error) {
        if (error instanceof SparcContentAlreadyUsedError) throw new Meteor.Error('sparc-candidate-unusable', error.message);
        throw error;
      }
    },
    async getSparcPromptImage(this: Context, assetIdValue: string, tdfId?: string) {
      const userId = await requireSparcLessonAccess(deps.getMethodAuthorizationDeps(), this.userId, tdfId);
      const assetId = bounded(assetIdValue, 'Image asset identity', 20);
      if (!/^[a-zA-Z0-9]+$/.test(assetId)) throw new Meteor.Error(400, 'Invalid image asset identity');
      if (await deps.isRemoved(assetId)) return { administrativeRemoval: true as const };
      const entry = await deps.figureLibrary?.findEntry(assetId);
      const asset = await findOwned(assetId, userId) ?? (entry?.ready ? await findShared(assetId, entry.version) : undefined);
      if (!asset || asset.meta.ready !== true) {
        if (await deps.isRemoved(assetId)) return { administrativeRemoval: true as const };
        throw new Meteor.Error(404, 'SPARC image not found');
      }
      let bytes;
      try { bytes = await readBytes(asset); }
      catch (error) {
        if (await deps.isRemoved(assetId)) return { administrativeRemoval: true as const };
        throw error;
      }
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(asset.type ?? '') || bytes.length > SPARC_PROMPT_IMAGE_SETTINGS.maxBytes) throw new Meteor.Error(500, 'Invalid saved SPARC image');
      return { dataUrl: `data:${asset.type};base64,${bytes.toString('base64')}` };
    },
    async replaceSparcLibraryImage(this: Context, params: { assetId: string; description: string; mediaType: string; base64: string }) {
      await authorize(this); this.unblock?.();
      const assetId = bounded(params?.assetId, 'Image identity', 20);
      if (!/^[a-zA-Z0-9]+$/.test(assetId)) throw new Meteor.Error(400, 'Invalid image identity');
      if (!deps.figureLibrary) throw new Meteor.Error(500, 'Image revision is not configured');
      const description = bounded(params?.description, 'Figure description', 2048);
      if (hasSparcFigureMarkup(description)) throw new Meteor.Error(400, 'Figure description must be plain text without markup');
      let raster;
      try { raster = parseSparcRaster(params?.mediaType, params?.base64); }
      catch (error) { throw new Meteor.Error(400, (error as Error).message); }
      return deps.figureLibrary.withLock(async () => {
        const entry = await deps.figureLibrary!.findEntry(assetId);
        const asset = entry?.ready ? await findShared(assetId, entry.version) : undefined;
        if (!entry || !asset || asset.meta.ready !== true) throw new Meteor.Error(404, 'Completed library image not found');
        let imagePath = asset.path;
        if (deps.storageBoundary.backend === 's3') {
          if (asset.meta.storageBackend !== 's3' || typeof asset.meta.storageKey !== 'string') throw new Meteor.Error(500, 'SPARC image storage owner mismatch');
          await deps.storageBoundary.putObject(asset.meta.storageKey, raster.bytes, raster.mediaType);
        } else {
          if (!asset.path) throw new Meteor.Error(500, 'SPARC image has no local storage path');
          imagePath = path.join(path.dirname(asset.path), `${assetId}.${raster.extension}`);
          if (deps.writeFile) await deps.writeFile(imagePath, raster.bytes);
          else {
            const temporary = `${imagePath}.${randomBytes(8).toString('hex')}.tmp`;
            try { await fs.writeFile(temporary, raster.bytes, { flag: 'wx' }); await fs.rename(temporary, imagePath); }
            finally { await fs.rm(temporary, { force: true }); }
          }
        }
        await deps.reviseImageMetadata(assetId, {
          type: raster.mediaType, size: raster.bytes.length, extension: raster.extension, ext: raster.extension,
          extensionWithDot: `.${raster.extension}`, name: `teaching-figure.${raster.extension}`,
          'versions.original.type': raster.mediaType, 'versions.original.size': raster.bytes.length,
          'versions.original.extension': raster.extension, 'meta.description': description,
          'meta.humanReplacement': true, 'meta.replacedAt': new Date(),
          'meta.fileName': `teaching-figure.${raster.extension}`,
          ...(deps.storageBoundary.backend === 'local' ? { path: imagePath, 'versions.original.path': imagePath } : {}),
        });
        if (deps.storageBoundary.backend === 'local' && asset.path && imagePath !== asset.path) {
          if (deps.removeFile) await deps.removeFile(asset.path);
          else await fs.rm(asset.path, { force: true });
        }
        const updated = await findShared(assetId, entry.version);
        if (!updated) throw new Meteor.Error(404, 'This image was deleted');
        return imageMetadata(entry, updated);
      });
    },
  };
}
