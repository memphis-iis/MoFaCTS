import { validateConditionFamilyTutor, assertConditionFilenameIdAlignment } from '../../common/lib/tdfIdentityContract';
import { buildPopulation, matchedPair, generatorVersion, type Population, type PopulationInput } from '../../../learning-components/runtime/simulationPopulation';
import { Meteor } from 'meteor/meteor';
import { simulationSequence, checkSimulationUnits, simulationTimes, simulationUnitType } from '../../common/lessonSimulation';
import { createHash, randomUUID } from 'node:crypto';
import { interpretRuntimeStimulusClusters } from '../../../learning-components/content/tdf/runtimeStimulusInterpretation';
import { observeMockTrial, previewStimulusKeys, type CrowdSnapshot } from '../../../learning-components/runtime/stimulusCrowd';
import type { SparcMockBatch } from '../../../learning-components/units/sparcsession/sparcStudentSimulator';
import { parseSparcPreviewPersonas } from '../../../learning-components/runtime/sparcPersonas';
import { parseSparcSimulationModel, SPARC_SIMULATION_DEFAULTS } from '../../../learning-components/runtime/sparcSimulationModel';
import { parseSparcMenuStrategy } from '../../../learning-components/runtime/sparcSimulationStrategy';
import { isSparcCategorizedPolicy } from '../../../learning-components/runtime/sparcInstructionalPolicies';
import { requireAccountProgressSession } from '../lib/participantProgressScope';
import { requireAuthenticatedUser } from '../lib/methodAuthorization';
import type { SparcSourceLoader } from '../lib/sparcHistorySources';

type Row = Record<string, unknown>;
type Context = { userId?: string | null; connection?: { id?: string } | null };
type Lesson = { TDFId: string; levelUnit: number; pageKey: string; policyId: string };
export type Run = Lesson & { sessionID: string };
export type MockWrite = Run & { practice?: "model" | "schedule"; userId: string; expectedSequence: number };

type Collection = {
  find(selector: Row, options: Row): { fetchAsync(): Promise<any[]> };
  findOneAsync(selector: Row, options: Row): Promise<any>;
};

function idFor(sessionID: string) {
  if (typeof sessionID !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(sessionID)) {
    throw new Meteor.Error(400, 'Invalid mock run identity');
  }
  return 'mock-' + sessionID;
}

export type RequireMockLibraryUser = (context: Context, run: Run, request: { tdfId: string; sessionId: string }) => Promise<string>;

export function createSparcMockRegistration(deps: {
  requireAdminUser(userId: string): Promise<unknown>;
  users: Collection & { updateAsync?(selector: Row, changes: Row): Promise<number>; insertAsync(user: Row): Promise<unknown> };
  lessons: Pick<Collection, 'findOneAsync'>;
  histories: Pick<Collection, 'find'>;
  loadSources: SparcSourceLoader;
  append(context: Context, rows: Row | Row[], scope: MockWrite): Promise<void>;
}) {
  // Only an authorized, completed predecessor can contribute. Carry the compact
  // prefix forward with the successor so retries never mutate earlier snapshots.
  async function completedCrowd(previous: { sessionID: string; TDFId: string; crowdPrior: CrowdSnapshot | undefined },
    targetKey: (id: string) => string, preview?: Run & { userId: string }): Promise<CrowdSnapshot> {
    if (!previous.crowdPrior) throw new Meteor.Error(409, 'Missing simulation crowd checkpoint');
    const counts = new Map(previous.crowdPrior);
    const { sessionID, TDFId } = previous;
    const scope = preview ? historyScope(preview) : { userId: idFor(sessionID), isMockUser: true, TDFId, sessionID,
      tdfDeletedAt: { $exists: false } };
    let after = 0;
    for (;;) {
      const rows = await deps.histories.find({ ...scope, historySequence: { $gt: after } },
      { sort: { historySequence: 1 }, limit: 100, fields: {
        historySequence: 1, isMockUser: 1, levelUnitType: 1, eventType: 1, modelEvidenceSource: 1,
        stimuliSetId: 1, stimulusKC: 1, outcome: 1, conditionTypeD: 1, source: 1, action: 1,
        'sparc.stateTransition.transitionId': 1, 'sparc.stateTransition.event.eventId': 1,
        'sparc.stateTransition.writes.value.factType': 1, 'sparc.stateTransition.writes.value.slots.kind': 1,
        'sparc.stateTransition.writes.value.slots.targetKind': 1, 'sparc.stateTransition.writes.value.slots.targetId': 1,
        'sparc.stateTransition.writes.value.slots.correct': 1,
      } }).fetchAsync();
      for (const row of rows) {
        if (row.historySequence !== ++after) throw new Meteor.Error(409, 'Incomplete simulation history');
        observeMockTrial(counts, row, targetKey);
      }
      if (rows.length < 100) return [...counts];
    }
  }

  async function authorize(context: Context, input: Lesson) {
    const ownerId = requireAuthenticatedUser(context.userId);
    await deps.requireAdminUser(ownerId);
    requireAccountProgressSession(context);
    if (!input || typeof input.TDFId !== 'string' || !input.TDFId.trim() || input.TDFId.length > 200
      || !Number.isSafeInteger(input.levelUnit) || input.levelUnit < 0 || typeof input.pageKey !== 'string'
      || !input.pageKey || !isSparcCategorizedPolicy(input.policyId)) throw new Meteor.Error(400, 'Invalid mock lesson');
    const { TDFId, levelUnit, pageKey, policyId } = input;
    const tdf = await deps.lessons.findOneAsync({ _id: TDFId }, { fields: {
      stimuliSetId: 1, 'content.tdfs.tutor.unit.sparcsession': 1, 'rawStimuliFile.setspec.sparcPages.pageId': 1,
      'rawStimuliFile.setspec.sparcPages.display.unitType': 1,
      'rawStimuliFile.setspec.sparcPages.display.instructionalController.policyId': 1,
      'rawStimuliFile.setspec.sparcPages.display.autoTutorTargets.expectations.clusterKC': 1,
    } });
    const config = tdf?.content?.tdfs?.tutor?.unit?.[levelUnit]?.sparcsession;
    const pages = tdf?.rawStimuliFile?.setspec?.sparcPages;
    const selected = config?.pageId ?? (pages?.length === 1 ? pages[0].pageId : undefined);
    const display = pages?.find((page: Row) => page.pageId === pageKey)?.display;
    if (config?.learningPreview !== true || selected !== pageKey || display?.unitType !== 'sparc-autotutor-dialogue'
      || display.instructionalController?.policyId !== policyId) throw new Meteor.Error(403, 'This unit does not offer the requested learning preview');
    const scope = { TDFId, levelUnit, pageKey, policyId };
    const selector = { isMockUser: true, 'sparcMock.ownerId': ownerId, 'sparcMock.TDFId': TDFId,
      'sparcMock.levelUnit': levelUnit, 'sparcMock.pageKey': pageKey, 'sparcMock.policyId': policyId };
    const version = createHash('sha256').update(JSON.stringify([tdf.stimuliSetId, config, display])).digest('hex');
    return { scope, selector, ownerId, display, version };
  }

  async function ownedRun(context: Context, input: Run) {
    const { scope, selector, version } = await authorize(context, input);
    const sessionID = input.sessionID;
    const userId = idFor(sessionID);
    const user = await deps.users.findOneAsync({ _id: userId, ...selector }, { fields: {
      'sparcMock.version': 1, 'sparcMock.crowdPrior': 1, 'sparcMock.population': 1, 'sparcMock.initial': 1, 'sparcMock.personas': 1, 'sparcMock.batch': 1, 'sparcMock.model': 1, 'sparcMock.menuStrategy': 1,
    } });
    if (!user) throw new Meteor.Error(404, 'Mock user unavailable for this administrator and lesson');
    if (user.sparcMock.version !== undefined && user.sparcMock.version !== version) {
      throw new Meteor.Error(409, 'Learning Preview changed since simulation creation');
    }
    const personas = user.sparcMock.personas === undefined ? null : parseSparcPreviewPersonas(user.sparcMock.personas);
    const batch: SparcMockBatch | undefined = user.sparcMock.batch;
    const model = user.sparcMock.model === undefined ? null : parseSparcSimulationModel(user.sparcMock.model);
    const menuStrategy = parseSparcMenuStrategy(scope.policyId, user.sparcMock.menuStrategy);
    let population = user.sparcMock.population;
    if (batch && batch.position > 1) {
      const origin = await deps.users.findOneAsync({ _id: idFor(batch.id), ...selector }, { fields: { 'sparcMock.population': 1 } });
      if (!origin) throw new Meteor.Error(409, 'Missing SPARC batch');
      population = origin.sparcMock.population;
    }
    return { ...scope, sessionID, userId, crowdPrior: user.sparcMock.crowdPrior as CrowdSnapshot | undefined, ...(population ? { population } : {}), initial: Object.fromEntries(user.sparcMock.initial), model, personas,
      ...(menuStrategy ? { menuStrategy } : {}), ...(batch ? { batch } : {}) };
  }

  function historyScope(run: Run & { userId: string }) {
    return { userId: run.userId, isMockUser: true, TDFId: run.TDFId, sessionID: run.sessionID,
      levelUnit: run.levelUnit, eventType: 'sparc', 'sparc.pageKey': run.pageKey, tdfDeletedAt: { $exists: false } };
  }

  async function requireCompletedRun(run: Run & { userId: string }) {
    // An assessment can reach mastery before the closing tutor message is saved.
    const [last, assessment] = await deps.histories.find({
      ...historyScope(run), 'sparc.stateTransition.transitionId': /:(assessment|cycle)$/,
    }, { sort: { historySequence: -1 }, limit: 2, fields: {
      'sparc.stateTransition.transitionId': 1, 'sparc.stateTransition.event.eventId': 1,
      'sparc.stateTransition.writes.value.factType': 1, 'sparc.stateTransition.writes.value.slots.completed': 1,
    } }).fetchAsync();
    const eventId = last?.sparc?.stateTransition?.event?.eventId;
    const saved = assessment?.sparc?.stateTransition;
    if (!eventId || last.sparc.stateTransition.transitionId !== eventId + ':cycle'
      || saved?.transitionId !== eventId + ':assessment'
      || !saved.writes.some((w: { value?: { factType?: string; slots?: { completed?: boolean } } }) =>
        w.value?.factType === 'controller.completionState' && w.value.slots?.completed === true)) {
      throw new Meteor.Error(409, 'Finish the current simulation before advancing the batch');
    }
  }

  type LessonKey = { TDFId: string; sessionID: string };
  async function lessonAccess(context: Context, TDFId: string, allowRoot = false) {
    const ownerId = requireAuthenticatedUser(context.userId);
    await deps.requireAdminUser(ownerId);
    requireAccountProgressSession(context);
    if (typeof TDFId !== 'string' || !TDFId.trim()) throw new Meteor.Error(400, 'Invalid simulation lesson');
    const lesson = await deps.lessons.findOneAsync({ _id: TDFId }, { fields: {
      'content.tdfs.tutor': 1, 'content.fileName': 1, tdfFileName: 1, stimuliSetId: 1, 'rawStimuliFile.setspec.sparcPages': 1, 'rawStimuliFile.setspec.clusters': 1,
    } });
    if (!lesson?.content?.tdfs?.tutor) throw new Meteor.Error(404, 'Lesson unavailable');
    const units = lesson.content.tdfs.tutor.unit;
    const templates = lesson.content.tdfs.tutor.setspec?.unitTemplate ?? [];
    const family = validateConditionFamilyTutor(lesson.content.tdfs.tutor, { requireCanonicalIds: true });
    if (family.errors.length || (family.isConditionRoot && !allowRoot)) throw new Meteor.Error(400, 'Invalid simulation lesson family');
    if (!family.isConditionRoot) checkSimulationUnits(units, templates);
    const version = createHash('sha256').update(JSON.stringify(lesson)).digest('hex');
    return { ownerId, units, templates, version, lesson, family, pages: lesson.rawStimuliFile?.setspec?.sparcPages,
      selector: { isMockUser: true, 'lessonMock.ownerId': ownerId, 'lessonMock.TDFId': TDFId } };
  }
  async function lessonFamily(context: Context, root: string) {
    const access = await lessonAccess(context, root, true);
    const { family } = access;
    const conditions = family.isConditionRoot ? family.conditionTdfIds : [root];
    const versions: string[] = [access.version];
    const names = new Map<string, string>();
    const keys: unknown[] = [];
    for (const id of conditions) {
      const child = id === root ? access : await lessonAccess(context, id);
      if (child.family.isConditionRoot) throw new Meteor.Error(400, 'Nested experiment');
      names.set(id, child.lesson.content.fileName ?? child.lesson.tdfFileName);
      versions.push(child.version);
      for (const cluster of child.lesson.rawStimuliFile?.setspec?.clusters ?? []) keys.push(cluster.clusterKC);
      for (const page of child.pages ?? []) {
        for (const target of page.display?.autoTutorTargets?.expectations ?? []) keys.push(target.clusterKC);
      }
    }
    if (assertConditionFilenameIdAlignment(family.conditionFileNames, conditions, names).length) {
      throw new Meteor.Error(409, 'Experiment conditions have changed');
    }
    return { ownerId: access.ownerId, conditions, versions, keys };
  }

  async function batchOrigin(ownerId: string, root: string, sessionID: string) {
    const user = await deps.users.findOneAsync({ _id: idFor(sessionID), isMockUser: true,
      'lessonMock.ownerId': ownerId, 'lessonMock.batch.root': root }, { fields: { lessonMock: 1 } });
    if (!user?.lessonMock) throw new Meteor.Error(409, 'Simulation unavailable');
    return user.lessonMock;
  }

  async function lessonRun(context: Context, input: LessonKey) {
    const access = await lessonAccess(context, input?.TDFId);
    const userId = idFor(input.sessionID);
    const selector = { _id: userId, ...access.selector };
    const user = await deps.users.findOneAsync(selector, { fields: { lessonMock: 1 } });
    const run = user?.lessonMock;
    if (!run || run.version !== access.version) throw new Meteor.Error(409, 'Lesson or simulation unavailable or changed');
    return { ...access, selector, userId, run,
      units: simulationSequence(access.units, access.templates, run.levelUnit) };
  }
  async function activeScope(context: Context, input: Run) {
    const { run, units, pages, userId } = await lessonRun(context, input);
    if (input.levelUnit !== run.levelUnit || run.complete) throw new Meteor.Error(409, 'Inactive simulation unit');
    const unit = units[run.levelUnit];
    if (!unit) throw new Meteor.Error(409, 'Invalid simulation cursor');
    const kind = simulationUnitType(unit);
    if (kind === 'sparc') {
      const key = unit.sparcsession.pageId ?? (pages?.length === 1 ? pages[0].pageId : undefined);
      const page = pages?.find((p: Row) => p.pageId === key);
      if (!key || key !== input.pageKey || !isSparcCategorizedPolicy(input.policyId)
        || input.policyId !== page?.display?.instructionalController?.policyId) throw new Meteor.Error(403, 'Invalid preview scope');
    } else if (kind !== 'model' && kind !== 'schedule') throw new Meteor.Error(403, 'This unit has no scored trials');
    return { userId, kind } as const;
  }

  // Private dependency of the library methods, never an RPC or a user ID supplied by the browser.
  const requireMockLibraryUser: RequireMockLibraryUser = async (context, run, request) => {
    if (!run || !request || run.TDFId !== request.tdfId || run.sessionID !== request.sessionId) {
      throw new Meteor.Error(403, 'Library request does not match the simulation run');
    }
    if ('wholeLesson' in run && run.wholeLesson === true) {
      const active = await activeScope(context, run);
      if (active.kind !== 'sparc') throw new Meteor.Error(403, 'The active unit is not a preview');
      return active.userId;
    }
    return (await ownedRun(context, run)).userId;
  };

  const methods = {
    async createLessonMock(this: Context, input: LessonKey, timing: unknown, count: number, previous?: string | null, options?: PopulationInput | null) {
      const { sessionID, TDFId: root } = input;
      const { ownerId, conditions, versions, keys } = await lessonFamily(this, root);
      const _id = idFor(sessionID);
      const times = simulationTimes(timing);
      const total = count * conditions.length;
      if (!Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(total)) throw new Meteor.Error(400, 'Invalid batch size');
      let position = 1;
      let id = sessionID;
      let population: Population;
      let crowdPrior: CrowdSnapshot = [];
      if (previous != null) {
        const run = await batchOrigin(ownerId, root, previous);
        if (!run.complete || run.batch.nextSessionID !== sessionID || run.batch.studentsPerCondition !== count
          || JSON.stringify(run.batch.versions) !== JSON.stringify(versions) || JSON.stringify(run.times) !== JSON.stringify(times)) {
          throw new Meteor.Error(409, 'Invalid batch successor');
        }
        position = run.batch.position + 1;
        id = run.batch.id;
        population = (await batchOrigin(ownerId, root, id)).population;
        if (matchedPair(position, population, conditions).TDFId === run.TDFId) {
          const { lesson } = await lessonAccess(this, run.TDFId);
          const clusters = lesson.rawStimuliFile?.setspec?.clusters ? interpretRuntimeStimulusClusters({
            currentTdfDoc: lesson, tdfFile: lesson.content, currentStimuliSet: [], currentStimuliSetId: lesson.stimuliSetId,
          }) : [];
          crowdPrior = await completedCrowd(run, previewStimulusKeys(clusters));
        }
      } else {
        if (!options) throw new Meteor.Error(400, 'Missing population');
        population = buildPopulation(options, count, keys);
      }
      if (population.version !== generatorVersion) throw new Meteor.Error(409, 'Simulation generator changed');
      const { TDFId, student } = matchedPair(position, population, conditions);
      const version = versions[1 + conditions.indexOf(TDFId)];
      const batch = { id, root, conditions, versions, studentsPerCondition: count, total, position,
        ...(position < total ? { nextSessionID: randomUUID() } : {}) };
      try {
        await deps.users.insertAsync({ _id, username: _id, isMockUser: true, createdAt: new Date(),
          lessonMock: { ownerId, version, TDFId, sessionID, times, batch, student, crowdPrior, ...(position === 1 ? { population } : {}), levelUnit: 0, revision: 0,
            started: Date.now(), complete: false, elapsed: 0, unitStart: 0 } });
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error;
        const { run } = await lessonRun(this, { TDFId, sessionID });
        if (run.batch.id !== id || run.batch.position !== position || run.batch.total !== total || run.batch.root !== root
          || (position === 1 && JSON.stringify(run.population) !== JSON.stringify(population)) ||
            JSON.stringify(run.times) !== JSON.stringify(times)) throw new Meteor.Error(409, 'Conflicting run');
      }
      return _id;
    },
    async listLessonMocks(this: Context, TDFId: string) {
      const { ownerId } = await lessonAccess(this, TDFId, true);
      const selector = { isMockUser: true, 'lessonMock.ownerId': ownerId, 'lessonMock.batch.root': TDFId };
      const users = await deps.users.find(selector, { sort: { createdAt: -1 }, limit: 100,
        fields: { 'lessonMock.sessionID': 1, 'lessonMock.batch': 1, 'lessonMock.complete': 1 } }).fetchAsync();
      return users.map(user => user.lessonMock);
    },
    async readLessonMock(this: Context, input: LessonKey, after = 0) {
      const { ownerId } = await lessonAccess(this, input.TDFId, true);
      const saved = await batchOrigin(ownerId, input.TDFId, input.sessionID);
      if (after === 0 && saved.batch.conditions.length > 1) {
        const family = await lessonFamily(this, input.TDFId);
        if (JSON.stringify(family.versions) !== JSON.stringify(saved.batch.versions)) {
          throw new Meteor.Error(409, 'Experiment changed since batch creation');
        }
      }
      const { userId, run, lesson } = await lessonRun(this, { TDFId: saved.TDFId, sessionID: input.sessionID });
      if (!Number.isSafeInteger(after) || after < 0) throw new Meteor.Error(400, 'Invalid history position');
      const records = await deps.histories.find({ userId, isMockUser: true, TDFId: run.TDFId,
        sessionID: input.sessionID, tdfDeletedAt: { $exists: false }, historySequence: { $gt: after } },
      { sort: { historySequence: 1 }, limit: 50 }).fetchAsync();
      if (after) return { records };
      const { population } = await batchOrigin(ownerId, input.TDFId, run.batch.id);
      if (population?.version !== generatorVersion) throw new Meteor.Error(409, 'Incompatible simulation checkpoint');
      return { ...run, records, population, lesson };
    },
    async checkpointLessonMock(this: Context, input: LessonKey, revision: number, elapsed: number, advance: boolean, state: string) {
      const { run, selector, units, pages, userId } = await lessonRun(this, input);
      if (!deps.users.updateAsync || !Number.isSafeInteger(revision) || revision !== run.revision || run.complete
        || typeof advance !== 'boolean' || !Number.isFinite(elapsed) || elapsed < run.elapsed
        || typeof state !== 'string' || state.length > 1000000) throw new Meteor.Error(409, 'Invalid lesson checkpoint');
      const checkpoint = JSON.parse(state);
      if (!checkpoint || typeof checkpoint !== 'object' || Array.isArray(checkpoint) || (advance && checkpoint.pending)) {
        throw new Meteor.Error(409, 'Invalid simulation state');
      }
      const levelUnit = run.levelUnit + Number(advance);
      const current = units[run.levelUnit];
      if (!current) throw new Meteor.Error(409, 'Invalid simulation cursor');
      const kind = simulationUnitType(current);
      if (advance && kind === 'sparc') {
        const pageKey = current.sparcsession.pageId ?? (pages?.length === 1 ? pages[0].pageId : undefined);
        await requireCompletedRun({ ...input, userId, levelUnit: run.levelUnit, pageKey,
          policyId: pages?.find((page: Row) => page.pageId === pageKey)?.display?.instructionalController?.policyId });
      }
      if (advance && (kind === 'schedule' || kind === 'model')) {
        const [savedTrial] = await deps.histories.find({ TDFId: input.TDFId, sessionID: input.sessionID, userId, isMockUser: true,
          levelUnit: run.levelUnit, levelUnitType: kind, tdfDeletedAt: { $exists: false } }, { limit: 1, fields: { _id: 1 } }).fetchAsync();
        if (!savedTrial && !(kind === 'model' && checkpoint.stops?.[run.levelUnit] === 'mastery') && !(kind === 'schedule' && current.assessmentsession.clusterlist === '')) {
          throw new Meteor.Error(409, 'No accepted practice for this unit');
        }
      }
      const length = units.length + (advance && current.adaptiveLogic ? Object.keys(current.adaptive ?? {}).length : 0);
      const saved = await deps.users.updateAsync({ ...selector, 'lessonMock.revision': revision }, { $set: {
        'lessonMock.elapsed': elapsed, 'lessonMock.levelUnit': levelUnit, 'lessonMock.state': state,
        'lessonMock.complete': levelUnit === length, 'lessonMock.unitStart': advance ? elapsed : run.unitStart,
        'lessonMock.revision': revision + 1,
      } });
      if (saved !== 1) throw new Meteor.Error(409, 'Reload the latest simulation checkpoint');
      return revision + 1;
    },
    async appendLessonMock(this: Context, input: Run, expectedSequence: number, rows: Row | Row[]) {
      const { userId, kind } = await activeScope(this, input);
      if (!Number.isSafeInteger(expectedSequence) || expectedSequence < 0 ||
          (kind !== 'sparc' && Array.isArray(rows))) throw new Meteor.Error(400, 'Invalid simulation write');
      await deps.append(this, rows, { TDFId: input.TDFId, sessionID: input.sessionID, userId,
        levelUnit: input.levelUnit, policyId: input.policyId, pageKey: input.pageKey, expectedSequence,
        ...(kind === 'sparc' ? {} : { practice: kind }) });
    },
    async createSparcMockUser(this: Context, input: Run & { model: unknown; menuStrategy?: unknown; population?: Population }, initial: Record<string, number>, descriptions: unknown,
      total = 1, previousSessionID?: string) {
      const { scope, ownerId, display, version } = await authorize(this, input);
      const _id = idFor(input.sessionID);
      const ids = new Set<string>(display.autoTutorTargets.expectations.map((target: { clusterKC: string }) => target.clusterKC.trim()));
      if (!ids.size || !initial || typeof initial !== 'object' || Array.isArray(initial) || Object.keys(initial).length !== ids.size
        || [...ids].some(id => !Object.hasOwn(initial, id) || !Number.isFinite(initial[id]) || initial[id]! < 0 || initial[id]! > 1)) {
        throw new Meteor.Error(400, 'Provide one initial probability per lesson KC');
      }
      let personas;
      let model;
      let menuStrategy;
      try { menuStrategy = parseSparcMenuStrategy(scope.policyId, input.menuStrategy); }
      catch (error) { throw new Meteor.Error(400, error instanceof Error ? error.message : 'Invalid menu strategy'); }
      try { model = parseSparcSimulationModel(input.model); }
      catch (error) { throw new Meteor.Error(400, error instanceof Error ? error.message : 'Invalid student model'); }
      try { personas = parseSparcPreviewPersonas(descriptions); }
      catch (error) { throw new Meteor.Error(400, error instanceof Error ? error.message : 'Invalid simulation personas'); }
      if (!Number.isSafeInteger(total) || total < 1) throw new Meteor.Error(400, 'Invalid simulation count');
      const proposed = input.population;
      const population = proposed && buildPopulation({ ...proposed.settings, seed: proposed.seed,
        ...(proposed.fixed ? { students: proposed.students, items: proposed.items } : {}) }, total, [...ids]);
      let position = 1, batchId = input.sessionID;
      let crowdPrior: CrowdSnapshot = [];
      if (previousSessionID !== undefined) {
        const previous = await ownedRun(this, { ...scope, sessionID: previousSessionID });
        if (previous.batch?.nextSessionID !== input.sessionID || previous.batch.total !== total
          || JSON.stringify(previous.population) !== JSON.stringify(population)
          || previous.menuStrategy !== menuStrategy
          || JSON.stringify(previous.model ?? SPARC_SIMULATION_DEFAULTS) !== JSON.stringify(model)
          || JSON.stringify(previous.personas) !== JSON.stringify(personas)
          || [...ids].some(id => previous.initial[id] !== initial[id])) {
          throw new Meteor.Error(409, 'Simulation does not match the saved batch');
        }
        await requireCompletedRun(previous);
        crowdPrior = await completedCrowd(previous, id => {
          if (!ids.has(id)) throw new Meteor.Error(409, 'Unknown preview expectation');
          return id;
        }, previous);
        position = previous.batch.position + 1;
        batchId = previous.batch.id;
      }
      // Store a single successor identity with its predecessor. Retried advances
      // and concurrent resumes must converge on the same unique mock user.
      const batch = total > 1 ? { id: batchId, position, total, ...(position < total ? { nextSessionID: randomUUID() } : {}) } : undefined;
      // Preserve dotted KC names as values. This account has no credentials, email or roles.
      const entries = [...ids].map(id => [id, initial[id]]);
      try {
        await deps.users.insertAsync({ _id, username: _id, createdAt: new Date(), isMockUser: true,
          sparcMock: { ...scope, ownerId, version, sessionID: input.sessionID, crowdPrior, initial: entries, model, personas, ...(population && position === 1 ? { population } : {}),
            ...(menuStrategy ? { menuStrategy } : {}), ...(batch ? { batch } : {}) } });
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error;
        const prior = await ownedRun(this, input);
        if (JSON.stringify(prior.population) !== JSON.stringify(population) || prior.menuStrategy !== menuStrategy || prior.batch?.id !== batch?.id || prior.batch?.total !== batch?.total || prior.batch?.position !== batch?.position) {
          throw new Meteor.Error(409, 'Conflicting simulation batch');
        }
        if (JSON.stringify(prior.personas) !== JSON.stringify(personas)) throw new Meteor.Error(409, 'Conflicting simulation personas');
        if (JSON.stringify(prior.model) !== JSON.stringify(model)) throw new Meteor.Error(409, 'Conflicting student model');
        if ([...ids].some(id => prior.initial[id] !== initial[id])) throw new Meteor.Error(409, 'Conflicting initial probabilities');
      }
      return _id;
    },
    async listSparcMockUsers(this: Context, input: Lesson, after = '') {
      const { selector } = await authorize(this, input);
      const rows = deps.users.find({ ...selector, ...(after === '' ? {} : { _id: { $gt: idFor(after) } }) },
        { fields: { 'sparcMock.sessionID': 1, 'sparcMock.batch': 1 }, sort: { _id: 1 }, limit: 100 });
      return (await rows.fetchAsync()).map(({ sparcMock: { sessionID, batch } }) =>
        ({ sessionID, ...(batch ? { batch } : {}) }));
    },
    async readSparcMockHistory(this: Context, input: Run, after = 0, includeSources = false) {
      const run = await ownedRun(this, input);
      if (!Number.isSafeInteger(after) || after < 0) throw new Meteor.Error(400, 'Invalid mock history position');
      if (typeof includeSources !== 'boolean') throw new Meteor.Error(400, 'Invalid mock history export option');
      const records = await deps.histories.find({ ...historyScope(run), historySequence: { $gt: after } },
      { sort: { historySequence: 1 }, limit: 50 }).fetchAsync();
      if (!includeSources) return { ...run, records };
      const sources = await deps.loadSources(records);
      const sourcesByQuestion = Array.from(sources, ([row, values]) =>
        [row.sparc.stateTransition.event.payload.questionId, values] as const);
      return { ...run, records, sourcesByQuestion };
    },
    async appendSparcMockHistory(this: Context, input: Run, expectedSequence: number, rows: Row | Row[]) {
      const { userId, sessionID, TDFId, levelUnit, pageKey, policyId } = await ownedRun(this, input);
      if (!Number.isSafeInteger(expectedSequence) || expectedSequence < 0) throw new Meteor.Error(400, 'Invalid mock history position');
      await deps.append(this, rows, { userId, sessionID, TDFId, levelUnit, pageKey, policyId, expectedSequence });
    },
  };
  return { methods, requireMockLibraryUser };
}
