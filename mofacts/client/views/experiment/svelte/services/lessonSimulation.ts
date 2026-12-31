import { createStimulusKey } from '../../../../../../learning-components/runtime/historyStimulusIdentity';
import { crowdForDeck, observeMockTrial, previewStimulusKeys, type CrowdSnapshot } from '../../../../../../learning-components/runtime/stimulusCrowd';
import { derivedSeed, simulationRandom, type Population, type PopulationInput } from '../../../../../../learning-components/runtime/simulationPopulation';
import { interpretRuntimeStimulusClusters, type RuntimeStimulusSource } from '../../../../../../learning-components/content/tdf/runtimeStimulusInterpretation';
import { createStimClusterMapping } from '../../../../../../learning-components/content/tdf/clusterMapping';
import { reachedMastery } from '../../../../../../learning-components/models/adaptive-logistic/selectionPolicy';
import { meteorCallAsync } from '../../../../lib/meteorAsync';
import { resolveCurrentDeliverySettings } from '../../../../lib/deliverySettingsResolver';
import { createAppUnitEngineRuntimeContext } from '../../unitEngineRuntimeContext';
import { KC_MULTIPLE } from '../../../../../common/Definitions';
import { compressHistoryRecord } from '../../../../../common/historyCompression';
import { reconstructLearningStateFromHistory } from '../../../../../common/lib/historyReconstruction';
import { checkSimulationUnits, simulationUnitType, practiceComplete, practiceDuration, simulationTimes,
  type SimulationTimes } from '../../../../../common/lessonSimulation';
import { createUnitEngineByType, type CreateUnitEngineDeps } from '../../../../../../learning-components/units/createUnitEngine';
import { AdaptiveUnitCoordinator } from '../../../../../../learning-components/units/shared/AdaptiveUnitCoordinator';
import { createCanonicalModelPracticeHistoryRecord } from '../../../../../../learning-components/runtime/modelPracticeUpdates';
import { buildButtonList } from './cardPayloadBuilder';
import { prepareTrialHistoryUpdate } from './trialOutcomeHistories';
import { flashcardFormat, previewObservation, learningTime, elapsedSeconds, simulatedTrialTiming } from '../../../../../../learning-components/runtime/practiceEvidence';
import { normalizeClusterKC } from '../../../../../../learning-components/runtime/sharedModelPracticeIdentity';
import { createPracticePredictor, sampleCorrectness } from '../../../../../../learning-components/models/adaptive-logistic/practicePrediction';
import { DEFAULT_PROBABILITY_EXPRESSION } from '../../../../../../learning-components/models/adaptive-logistic/probabilityFunctions';
import { attachPriorPractice, resolveSparcPageDisplay } from '../../../../../../learning-components/units/sparcsession/SparcSessionUnitEngine';
import { createSparcStudentSimulator } from '../../../../../../learning-components/units/sparcsession/sparcStudentSimulator';
import { SPARC_STOCK_EQUATION } from '../../../../../../learning-components/units/sparcsession/sparcPracticePrediction';
import { SPARC_SIMULATION_DEFAULTS } from '../../../../../../learning-components/runtime/sparcSimulationModel';
import { resolveSparcSessionOrientationMode } from '../../../../../../learning-components/units/sparcsession/sparcSessionRuntimeConfig';
import { resolveSparcReadingLevel } from '../../../../../../learning-components/runtime/sparcReadingLevel';
import { createSparcDialogueOpenRouterProvider } from './sparcControllerDialogueOpenRouter';
import { hasSparcInstructionTable } from './sparcInstructionMarkdown';

type Row = Record<string, unknown>;
type Checkpoint = {
  randomState?: number; entered?: boolean; stops?: string[];
  condition?: unknown; order?: unknown; sequence?: Row[]; resetAt?: number;
  read?: boolean; practiceStart?: number; simulatedStart?: number;
  experiment?: Row; pending?: Row; after?: number;
};
type Run = {
  lesson: {
    content: RuntimeStimulusSource['tdfFile'];
    stimuliSetId: string | number;
    rawStimuliFile?: { setspec?: { clusters?: unknown[] } };
  };
  crowdPrior: CrowdSnapshot;
  population: Population;
  student: Population['students'][number];
  sessionID: string; TDFId: string; revision: number; state?: string; times: SimulationTimes;
  levelUnit: number; complete: boolean; elapsed: number; unitStart: number; started: number;
  records: Row[]; batch: { root: string; studentsPerCondition: number; id: string; total: number; position: number; nextSessionID?: string };
};

export async function readLessonMock(TDFId: string, sessionID: string) {
  const records: Row[] = [];
  let snapshot: Run | undefined;
  for (;;) {
    const page = await meteorCallAsync<Run>('readLessonMock', { TDFId, sessionID }, records.length);
    snapshot ??= page;
    for (const row of page.records) {
      if (row.isMockUser !== true || row.userId !== 'mock-' + sessionID || row.TDFId !== snapshot.TDFId ||
          row.sessionID !== sessionID || row.historySequence !== records.length + 1) {
        throw new Error('Invalid simulation history');
      }
      records.push(row);
    }
    if (page.records.length < 50) return { ...snapshot, records };
  }
}

export async function startLessonMock(TDFId: string, times: SimulationTimes, total: number, previous?: Run, population?: PopulationInput) {
  const sessionID = previous ? previous.batch.nextSessionID : crypto.randomUUID();
  if (!sessionID) throw new Error('The batch has finished');
  await meteorCallAsync('createLessonMock', { TDFId, sessionID }, simulationTimes(times), total,
    previous?.sessionID ?? null, population ?? null);
  return readLessonMock(TDFId, sessionID);
}

/** All writable engine dependencies belong to this mock learner. */
export async function simulateLesson(run: Run, paused: () => boolean, progress: (snapshot: Run) => void) {
  const { TDFId, sessionID, times } = run;
  if (!Array.isArray(run.crowdPrior)) throw new Error('Missing simulation crowd checkpoint');
  const key = { TDFId, sessionID };
  const userId = 'mock-' + sessionID;
  const app = createAppUnitEngineRuntimeContext();
  const file = structuredClone(run.lesson.content);
  const tutor = file.tdfs.tutor;
  const spec = tutor.setspec;
  const seed = derivedSeed(run.population.seed, 'behavior', run.student.id);
  const items = new Map(run.population.items.map(item => [item.id, item.kc_intercept]));
  const traits = (id: string) => {
    const kcIntercept = items.get(normalizeClusterKC(id));
    if (kcIntercept === undefined) throw new Error('Unknown simulated KC ' + id);
    return { kcIntercept, studentIntercept: run.student.random_intercept };
  };
  const raw = run.lesson.rawStimuliFile?.setspec?.clusters;
  const original = raw ? interpretRuntimeStimulusClusters({ currentTdfDoc: run.lesson, tdfFile: file,
    currentStimuliSet: [], currentStimuliSetId: run.lesson.stimuliSetId }) : [];
  const previewKey = previewStimulusKeys(original);
  const mapping = createStimClusterMapping(original.length, spec.shuffleclusters?.trim().split(' ') ?? [],
    spec.swapclusters?.trim().split(' ') ?? [], null, simulationRandom(derivedSeed(seed, 'mapping')).next);
  const clusters = mapping.map((index, shufIndex) => ({ ...original[index]!, shufIndex }));
  // Adaptive rules address individual stimuli within each cluster.
  const stimuli = clusters.flatMap(cluster => cluster.stims.map(stim =>
    ({ ...stim, clusterKC: cluster.clusterKC ?? stim.clusterKC })));
  const clock = () => run.started + Math.round(run.elapsed * 1000);
  let state: Checkpoint = run.state ? JSON.parse(run.state) : {};
  checkSimulationUnits(tutor.unit, tutor.setspec?.unitTemplate);
  if (state.sequence) tutor.unit = state.sequence;
  const random = simulationRandom(state.randomState ?? seed);
  const condition = state.condition ?? 0;
  state.condition = condition;
  const order = clusters.map(cluster => [cluster.clusterKC, cluster.stims.map(stim => stim.stimulusKC)]);
  if (state.order && JSON.stringify(state.order) !== JSON.stringify(order)) throw new Error('Simulation stimuli changed');
  state.order = order;
  async function save(advance = false) {
    state.randomState = random.state();
    const revision = await meteorCallAsync<number>('checkpointLessonMock', key, run.revision, run.elapsed, advance, JSON.stringify(state));
    run.state = JSON.stringify(state);
    run.revision = revision;
    if (advance) {
      run.levelUnit++;
      run.unitStart = run.elapsed;
      run.complete = run.levelUnit === tutor.unit.length;
    }
    progress(run);
  }
  async function append(rows: Row[], scope: Row, batch = false) {
    const wire = rows.map(row => compressHistoryRecord(row));
    await meteorCallAsync('appendLessonMock', scope, run.records.length, batch ? wire : wire[0]);
    // Only mark the local copy after the server acknowledges the write. The
    // server rejects any client-supplied marker on the original wire record.
    run.records.push(...rows.map(row => ({ ...row, isMockUser: true })));
  }
  const fail = (message: string): never => { throw new Error(message); };
  while (!run.complete && !paused()) {
    const levelUnit = run.levelUnit;
    const unit = tutor.unit[levelUnit];
    const kind = simulationUnitType(unit);
    if (!kind) throw new Error('Unsupported simulation unit ' + (levelUnit + 1));
    const settings = resolveCurrentDeliverySettings({ tdfFile: file, tutor, unit, unitIndex: levelUnit,
      experimentXCond: condition, unitType: kind }).settings;
    if (!state.entered) {
      const minutes = Number(settings.lockoutminutes ?? 0);
      if (!Number.isSafeInteger(minutes) || minutes < 0) throw new Error('Invalid lockout interval');
      run.elapsed += minutes * 60;
      state.entered = true;
      state.practiceStart = run.elapsed;
      await save();
    }
    const active = () => run.records.filter(row => row.levelUnit === levelUnit);
    const crowd = new Map(run.crowdPrior);
    for (const row of run.records) {
      // SPARC replays the current unit's gains inside the controller.
      if (kind !== 'sparc' || Number(row.levelUnit) < levelUnit) observeMockTrial(crowd, row, previewKey);
    }
    const resetAt = settings.resetStudentPerformance ? levelUnit : state.resetAt ?? 0;
    const practiceRows = () => run.records.filter(row => Number(row.levelUnit) >= resetAt).flatMap(row => {
      if (row.levelUnitType === 'sparc') {
        const observation = previewObservation(row);
        if (!observation) return [];
        const { isMockUser: _marker, ...practice } = observation;
        return [practice];
      }
      // Only the owner-checked mock stream enters this isolated reconstruction.
      const { isMockUser: _marker, ...practice } = row;
      return [practice];
    });
    const session: Row & { curStudentPerformance: { totalTime: number } } = { currentTdfId: TDFId, currentTdfFile: file, currentTdfUnit: unit, currentUnitNumber: levelUnit,
      currentStimuliSetId: run.lesson.stimuliSetId, currentStimuliSet: stimuli, unitType: kind,
      overallOutcomeHistory: [], overallStudyHistory: [], curStudentPerformance: { totalTime: 0 } };
    const coordinator = new AdaptiveUnitCoordinator(unit, { loadOutcomeRows: async () => practiceRows(),
      getCurrentStimuliSet: () => stimuli, kcMultiple: KC_MULTIPLE, log: app.logging.log, reportUnitBuildFailure: fail });
    const deps: CreateUnitEngineDeps = {
      ...app, simulation: { nowMs: clock, random: random.next },
      session: { ...app.session, getSessionValue: k => session[k], setSessionValue: (k, v) => { session[k] = v; } },
      stimuli: { ...app.stimuli, getStimCount: () => clusters.length, getStimCluster: i => clusters[i]!,
        findTdfById: id => id === TDFId ? run.lesson : undefined,
        getTestType: () => String(session.testType ?? "") },
      user: { getCurrentUserId: () => userId },
      deliverySettings: { getDeliverySettings: () => settings },
      serverMethods: { ...app.serverMethods, getLearningHistoryForUnit: async () => practiceRows(),
        getStimulusCrowdStatsForDeck: async (_tdf, items) => crowdForDeck(crowd, items) },
      adaptiveModel: { createAdaptiveCoordinator: () => coordinator, getHiddenItems: () => [],
        setNumVisibleCards: n => { session.numVisibleCards = n; },
        updateCurStudentPerformance: (_correct, ms) => { session.curStudentPerformance.totalTime += ms; } },
      cardState: { setQuestionIndex: n => { session.questionIndex = n; },
        setCurrentAnswer: v => { session.answer = v; }, setAlternateDisplayIndex: v => { session.alternate = v; },
        setOriginalQuestion: v => { session.originalQuestion = v; } },
      progression: { unitIsFinished: () => { session.finished = true; } },
      assessmentState: { ...app.assessmentState, getExperimentState: () => state.experiment,
        createExperimentState: async data => { state.experiment = data; return data; } },
      uiAlerts: { alertUser: fail },
    };
    if (unit.unitinstructions && !state.read) {
      run.elapsed += Math.min(Number(unit.instructionmaxseconds) || Infinity, Math.max(times.instruction, Number(unit.instructionminseconds) || 0));
      state.read = true;
      state.practiceStart = run.elapsed;
      await save();
    }
    if (kind === 'sparc') {
      const display = resolveSparcPageDisplay({ ...deps.stimuli, ...deps.session }, unit);
      const controller = display.instructionalController;
      if (!display.pageKey || !controller?.learningPreview || !controller.policyId) throw new Error('Invalid Learning Preview unit');
      controller.calculateProbability ??= SPARC_STOCK_EQUATION;
      const prior = reconstructLearningStateFromHistory(practiceRows().filter(row => Number(row.levelUnit) < levelUnit));
      attachPriorPractice(display, Object.entries(prior.clusterState).map(([clusterKC, card]) => ({ clusterKC, ...card })));
      const scope = { ...key, levelUnit, pageKey: display.pageKey, policyId: controller.policyId, wholeLesson: true };
      const initial = Object.fromEntries((display.autoTutorTargets!.expectations as { clusterKC: string }[]).map(t => [t.clusterKC, .2]));
      const provider = createSparcDialogueOpenRouterProvider({ personas: {}, contentLanguage: tutor.setspec?.contentLanguage,
        readingLevel: resolveSparcReadingLevel(unit.sparcsession.readingLevel), policyId: scope.policyId, tdfId: TDFId,
        sessionId: sessionID, mockRun: scope });
      const simulatedStart = state.simulatedStart ?? clock();
      state.simulatedStart = simulatedStart;
      await save();
      const simulator = createSparcStudentSimulator(display, { ...scope, initial, timing: times, simulatedStart, population: run.population, student: run.student,
        crowdPrior: Object.keys(initial).flatMap(id => {
          const counts = crowd.get(previewKey(id));
          return counts ? [[id, counts] as const] : [];
        }),
        personas: {}, model: SPARC_SIMULATION_DEFAULTS, records: active() }, {
        generateTutorUtterance: provider.generateTutorUtterance, generateOrientation: provider.generateOrientation,
        orientationMode: resolveSparcSessionOrientationMode(unit), hasTable: hasSparcInstructionTable,
      }, async next => {
        const rows = next.records.slice(simulator.snapshot().records.length);
        await append(rows, scope, String((rows.at(-1)?.sparc as { stateTransition?: { transitionId: string } })?.stateTransition?.transitionId).endsWith(':assessment'));
      }, random.next);
      while (!simulator.inspect().complete && !paused()) {
        await simulator.step();
        run.elapsed = (simulatedStart - run.started) / 1000 + simulator.inspect().totalSeconds!;
        await save();
      }
      const end = simulator.inspect();
      if (!end.complete) return;
      // A completed turn may have committed just before a checkpoint was interrupted.
      run.elapsed = (simulatedStart - run.started) / 1000 + end.totalSeconds!;
    } else if (kind !== 'instruction-only') {
      const scope = { ...key, levelUnit, pageKey: '', policyId: '' };
      if (state.pending) {
        const pending = state.pending;
        if (state.after === undefined) throw new Error('Pending answer has no saved time');
        if (!active().some(row => row.trialId === pending.trialId)) {
          await append([pending], scope);
          observeMockTrial(crowd, run.records.at(-1)!, previewKey);
        }
        run.elapsed = state.after;
        delete state.pending;
        await save();
      }
      const experimentState = state.experiment ?? {};
      const engine = await createUnitEngineByType(deps, { experimentState }, kind);
      await engine.loadResumeState();
      if (kind === 'schedule') {
        engine.setScheduleCursor(active().length);
        await save();
      }
      const config = unit.learningsession ?? unit.assessmentsession;
      const tutorPredict = createPracticePredictor(config.calculateProbability ?? DEFAULT_PROBABILITY_EXPRESSION);
      const student = config.simulateProbability ? createPracticePredictor(config.simulateProbability) : undefined;
      const rebuilt = reconstructLearningStateFromHistory(practiceRows());
      let trials = active().filter(row => row.outcome !== 'study').length;
      let exposures = active().length;
      let reason = 'complete';
      while (!paused()) {
        const elapsed = run.elapsed - (state.practiceStart ?? run.unitStart);
        if (kind === 'schedule' ? await engine.isFinished() : practiceComplete(trials, elapsed,
          Number(config.maxTrials || 0), settings, times, exposures > 0 && !trials)) {
          if (kind === 'model') reason = Number(config.maxTrials) > 0 && trials >= Number(config.maxTrials) ? 'trial limit' : 'time';
          break;
        }
        if (kind === 'model' && settings.masteryThreshold !== undefined && elapsed >= Number(settings.displayMinSeconds || 0)) {
          engine.calculateCardProbabilities();
          const model = engine.getCardProbabilitiesNoCalc();
          if (reachedMastery(model.cards, [], Number(settings.masteryThreshold))) {
            reason = 'mastery';
            break;
          }
        }
        const selection = await engine.selectNextCard(undefined, experimentState);
        if (!selection && session.finished) break;
        if (!selection) throw new Error('Missing simulated trial');
        const cluster = clusters[selection.clusterIndex]!;
        const stim = cluster.stims[selection.stimIndex]!;
        if (typeof stim.stimulusKC !== 'string' && typeof stim.stimulusKC !== 'number') throw new Error('Invalid simulated stimulus identity');
        const clusterKC = normalizeClusterKC(cluster.clusterKC ?? stim.clusterKC);
        const study = selection.testType === 's';
        const format = flashcardFormat(unit, stim, selection.forceButtonTrial, (session.schedule as { isButtonTrial?: boolean } | undefined)?.isButtonTrial);
        const button = (format === 'multiple-choice' || format === 'true-false');
        const history = rebuilt.clusterState[clusterKC]?.practiceHistory ?? [];
        const same = practiceRows().filter(row => row.stimulusKC === stim.stimulusKC && row.stimuliSetId === stim.stimuliSetId);
        const last = same.at(-1);
        const prepared = kind === 'model'
          ? engine.getCardProbabilitiesNoCalc().cards[selection.clusterIndex].stims[selection.stimIndex].probFunctionParameters
          : undefined;
        const context = { prepared, history, crowd: crowd.get(createStimulusKey({ stimuliSetId: stim.stimuliSetId, stimulusKC: stim.stimulusKC })),
          initialLogit: Math.log(.2 / .8), format, formatAssistance: button ? .5 : 0, nowMs: clock(),
          overallOutcomeHistory: rebuilt.overallOutcomeHistory, stimulus: {
            successes: same.filter(r => r.outcome === 'correct').length, failures: same.filter(r => r.outcome === 'incorrect').length,
            elapsed: last ? elapsedSeconds(clock(), Number(last.learningTime ?? last.time)) : undefined } };
        const estimate = study ? null : prepared ? prepared.probability : tutorPredict(context).probability;
        const probability = student && !study ? student({ ...context, ...traits(clusterKC) }).probability : estimate;
        const correct = probability !== null && sampleCorrectness(probability, random.next);
        const outcome = study ? 'study' : correct ? 'correct' : 'incorrect';
        const answer = deps.stimuli.getDisplayAnswerText(stim.correctResponse);
        const choices = button && !study ? buildButtonList({ random: random.next, curUnit: unit, stim, originalAnswer: stim.correctResponse,
          correctAnswer: answer, deliverySettings: settings }).map(entry => entry.buttonName)
          .filter(value => value !== answer && value !== stim.correctResponse) : [];
        if (button && !study && !correct && !choices.length) throw new Error('A choice miss requires an incorrect answer');
        const input = correct ? answer : choices.length ? choices[Math.floor(random.next() * choices.length)] : '';
        const testOnly = ['h', 't'].includes(selection.testType);
        const review = !testOnly && Number(settings.reviewstudy) !== 0;
        const seconds = practiceDuration(review ? times : { ...times, feedback: 0, review: 0 }, outcome);
        const { submission, action } = simulatedTrialTiming(clock(), times.question, button);
        const learned = learningTime(outcome, clock(), submission, action, review ? submission : undefined);
        const trialId = crypto.randomUUID();
        const time = clock() + Math.round(seconds * 1000);
        const row = createCanonicalModelPracticeHistoryRecord({ ...key, userId, levelUnit, levelUnitName: unit.unitname ?? '' }, {
          observationId: trialId, target: { stimuliSetId: stim.stimuliSetId, stimulusKC: stim.stimulusKC,
            clusterKC, KCId: stim.stimulusKC, KCDefault: stim.stimulusKC, KCCluster: clusterKC },
          outcome, time, problemStartTime: clock(), practiceDurationMs: seconds * 1000, responseValue: input,
          selection: button ? 'multiple choice' : 'answer', action: study ? 'study' : 'answer',
          typeOfResponse: 'text', displayedStimulus: String(session.originalQuestion ?? stim.display) }, {
          trialId, learningTime: learned, practiceFormat: format, levelUnitType: kind, modelEvidenceSource: kind === 'schedule' ? 'assessment' : 'learning',
          CFCorrectAnswer: answer, CFEndLatency: (study ? times.study : times.question) * 1000,
          // Replay uses the same no-feedback marker as human test trials.
          CFFeedbackLatency: testOnly ? -1 : (seconds - (study ? times.study : times.question)) * 1000,
          probabilityEstimate: estimate, simulatedProbability: probability,
        });
        const applyOutcome = prepareTrialHistoryUpdate(deps.session, selection.testType, [correct]);
        state.pending = row;
        state.after = run.elapsed + seconds;
        await save();
        await append([row], scope);
        if (kind === 'schedule') observeMockTrial(crowd, run.records.at(-1)!, previewKey);
        applyOutcome();
        run.elapsed = state.after;
        delete state.pending;
        await engine.advanceAfterAnswer([{ correct, timestamp: learned, format }], seconds * 1000, selection.testType);
        exposures++;
        if (!study) trials++;
        Object.assign(rebuilt, reconstructLearningStateFromHistory(practiceRows()));
        await save();
      }
      if (paused()) return;
      (state.stops ??= [])[levelUnit] = reason;
    }
    if (unit.adaptive) await coordinator.applyUnitTransitions(file, levelUnit);
    state = { resetAt, condition, order, ...(state.stops ? { stops: state.stops } : {}), ...(unit.adaptive || state.sequence ? { sequence: tutor.unit } : {}) };
    await save(true);
  }
}
