import { Session } from 'meteor/session';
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
import { flashcardFormat, previewObservation } from '../../../../../../learning-components/runtime/practiceEvidence';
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
  condition?: unknown; order?: unknown; sequence?: Row[]; resetAt?: number;
  read?: boolean; practiceStart?: number; simulatedStart?: number;
  experiment?: Row; pending?: Row; after?: number;
};
type Run = {
  sessionID: string; TDFId: string; revision: number; state?: string; times: SimulationTimes;
  levelUnit: number; complete: boolean; elapsed: number; unitStart: number; started: number;
  records: Row[]; batch: { id: string; total: number; position: number; nextSessionID?: string };
};

export async function readLessonMock(TDFId: string, sessionID: string) {
  const records: Row[] = [];
  for (;;) {
    const page = await meteorCallAsync<Run>('readLessonMock', { TDFId, sessionID }, records.length);
    for (const row of page.records) {
      if (row.isMockUser !== true || row.userId !== 'mock-' + sessionID || row.historySequence !== records.length + 1) {
        throw new Error('Invalid simulation history');
      }
      records.push(row);
    }
    if (page.records.length < 50) return { ...page, records };
  }
}

export async function startLessonMock(TDFId: string, times: SimulationTimes, total: number, previous?: Run) {
  const sessionID = previous ? previous.batch.nextSessionID : crypto.randomUUID();
  if (!sessionID) throw new Error('The batch has finished');
  await meteorCallAsync('createLessonMock', { TDFId, sessionID }, simulationTimes(times), total,
    ...(previous ? [previous.sessionID] : []));
  return readLessonMock(TDFId, sessionID);
}

/** All writable engine dependencies belong to this mock learner. */
export async function simulateLesson(run: Run, paused: () => boolean, progress: (snapshot: Run) => void) {
  const { TDFId, sessionID, times } = run;
  const key = { TDFId, sessionID };
  const userId = 'mock-' + sessionID;
  const app = createAppUnitEngineRuntimeContext();
  if (Session.get('currentTdfId') !== TDFId) throw new Error('The active lesson changed');
  const file = structuredClone(Session.get('currentTdfDoc')?.content ?? Session.get('currentTdfFile'));
  const tutor = file.tdfs.tutor;
  const clusters = Array.from({ length: app.stimuli.getStimCount() }, (_, i) => structuredClone(app.stimuli.getStimCluster(i)));
  // Adaptive rules address individual stimuli within each cluster.
  const stimuli = clusters.flatMap(cluster => cluster.stims.map((stim: { stimulusKC: unknown; clusterKC?: unknown }) =>
    ({ ...stim, clusterKC: cluster.clusterKC ?? stim.clusterKC })));
  const clock = () => run.started + Math.round(run.elapsed * 1000);
  let state: Checkpoint = run.state ? JSON.parse(run.state) : {};
  checkSimulationUnits(tutor.unit, tutor.setspec?.unitTemplate);
  if (state.sequence) tutor.unit = state.sequence;
  const condition = state.condition ?? Session.get('experimentXCond');
  state.condition = condition;
  const order = clusters.map(cluster => [cluster.clusterKC, cluster.stims.map((stim: { stimulusKC: unknown }) => stim.stimulusKC)]);
  if (state.order && JSON.stringify(state.order) !== JSON.stringify(order)) throw new Error('Simulation stimuli changed');
  state.order = order;
  async function save(advance = false) {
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
    run.records.push(...rows);
  }
  const fail = (message: string): never => { throw new Error(message); };
  while (!run.complete && !paused()) {
    const levelUnit = run.levelUnit;
    const unit = tutor.unit[levelUnit];
    const kind = simulationUnitType(unit);
    if (!kind) throw new Error('Unsupported simulation unit ' + (levelUnit + 1));
    const settings = resolveCurrentDeliverySettings({ tdfFile: file, tutor, unit, unitIndex: levelUnit,
      experimentXCond: condition, unitType: kind }).settings;
    const active = () => run.records.filter(row => row.levelUnit === levelUnit);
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
      currentStimuliSetId: Session.get('currentStimuliSetId'), currentStimuliSet: stimuli, unitType: kind,
      overallOutcomeHistory: [], overallStudyHistory: [], curStudentPerformance: { totalTime: 0 } };
    const coordinator = new AdaptiveUnitCoordinator(unit, { loadOutcomeRows: async () => practiceRows(),
      getCurrentStimuliSet: () => stimuli, kcMultiple: KC_MULTIPLE, log: app.logging.log, reportUnitBuildFailure: fail });
    const deps: CreateUnitEngineDeps = {
      ...app, simulation: { nowMs: clock, random: Math.random },
      session: { ...app.session, getSessionValue: k => session[k], setSessionValue: (k, v) => { session[k] = v; } },
      stimuli: { ...app.stimuli, getStimCount: () => clusters.length, getStimCluster: i => clusters[i],
        getTestType: () => String(session.testType ?? "") },
      user: { getCurrentUserId: () => userId },
      deliverySettings: { getDeliverySettings: () => settings },
      serverMethods: { ...app.serverMethods, getLearningHistoryForUnit: async () => practiceRows() },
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
      const simulator = createSparcStudentSimulator(display, { ...scope, initial, timing: times, simulatedStart,
        personas: {}, model: SPARC_SIMULATION_DEFAULTS, records: active() }, {
        generateTutorUtterance: provider.generateTutorUtterance, generateOrientation: provider.generateOrientation,
        orientationMode: resolveSparcSessionOrientationMode(unit), hasTable: hasSparcInstructionTable,
      }, async next => {
        const rows = next.records.slice(simulator.snapshot().records.length);
        await append(rows, scope, String((rows.at(-1)?.sparc as { stateTransition?: { transitionId: string } })?.stateTransition?.transitionId).endsWith(':assessment'));
      });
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
        if (!active().some(row => row.trialId === pending.trialId)) await append([pending], scope);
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
      while (!paused()) {
        if (kind === 'schedule' ? await engine.isFinished() : practiceComplete(trials, run.elapsed - (state.practiceStart ?? run.unitStart),
          Number(config.maxTrials || 0), settings, times, exposures > 0 && !trials)) break;
        const selection = await engine.selectNextCard(undefined, experimentState);
        if (!selection && session.finished) break;
        if (!selection) throw new Error('Missing simulated trial');
        const cluster = clusters[selection.clusterIndex];
        const stim = cluster.stims[selection.stimIndex];
        const clusterKC = normalizeClusterKC(cluster.clusterKC ?? stim.clusterKC);
        const study = selection.testType === 's';
        const format = flashcardFormat(unit, stim, selection.forceButtonTrial, (session.schedule as { isButtonTrial?: boolean } | undefined)?.isButtonTrial);
        const button = format === 'multiple-choice';
        const history = rebuilt.clusterState[clusterKC]?.practiceHistory ?? [];
        const same = practiceRows().filter(row => row.stimulusKC === stim.stimulusKC && row.stimuliSetId === stim.stimuliSetId);
        const last = same.at(-1);
        const prepared = kind === 'model'
          ? engine.getCardProbabilitiesNoCalc().cards[selection.clusterIndex].stims[selection.stimIndex].probFunctionParameters
          : undefined;
        const context = { prepared, history, initialLogit: Math.log(.2 / .8), format, formatAssistance: button ? .5 : 0, nowMs: clock(),
          overallOutcomeHistory: rebuilt.overallOutcomeHistory, stimulus: {
            successes: same.filter(r => r.outcome === 'correct').length, failures: same.filter(r => r.outcome === 'incorrect').length,
            elapsed: last ? (clock() - Number(last.time)) / 1000 : 0 } };
        const estimate = study ? null : prepared ? prepared.probability : tutorPredict(context).probability;
        const probability = student && !study ? student(context).probability : estimate;
        const correct = probability !== null && sampleCorrectness(probability, Math.random);
        const outcome = study ? 'study' : correct ? 'correct' : 'incorrect';
        const answer = deps.stimuli.getDisplayAnswerText(stim.correctResponse);
        const choices = button && !study ? buildButtonList({ curUnit: unit, stim, originalAnswer: stim.correctResponse,
          correctAnswer: answer, deliverySettings: settings }).map(entry => entry.buttonName)
          .filter(value => value !== answer && value !== stim.correctResponse) : [];
        if (button && !study && !correct && !choices.length) throw new Error('A choice miss requires an incorrect answer');
        const input = correct ? answer : choices.length ? choices[Math.floor(Math.random() * choices.length)] : '';
        const seconds = practiceDuration(times, outcome);
        const trialId = crypto.randomUUID();
        const time = clock() + Math.round(seconds * 1000);
        const row = createCanonicalModelPracticeHistoryRecord({ ...key, userId, levelUnit, levelUnitName: unit.unitname ?? '' }, {
          observationId: trialId, target: { stimuliSetId: stim.stimuliSetId, stimulusKC: stim.stimulusKC,
            clusterKC, KCId: stim.stimulusKC, KCDefault: stim.stimulusKC, KCCluster: clusterKC },
          outcome, time, problemStartTime: clock(), practiceDurationMs: seconds * 1000, responseValue: input,
          selection: button ? 'multiple choice' : 'answer', action: study ? 'study' : 'answer',
          typeOfResponse: 'text', displayedStimulus: String(session.originalQuestion ?? stim.display) }, {
          trialId, levelUnitType: kind, modelEvidenceSource: kind === 'schedule' ? 'assessment' : 'learning',
          CFCorrectAnswer: answer, CFEndLatency: (study ? times.study : times.question) * 1000,
          CFFeedbackLatency: (seconds - (study ? times.study : times.question)) * 1000, probabilityEstimate: estimate, simulatedProbability: probability,
        });
        state.pending = row;
        state.after = run.elapsed + seconds;
        await save();
        await append([row], scope);
        run.elapsed = state.after;
        delete state.pending;
        await engine.advanceAfterAnswer([{ correct, timestamp: time, format }], seconds * 1000, selection.testType);
        exposures++;
        if (!study) trials++;
        Object.assign(rebuilt, reconstructLearningStateFromHistory(practiceRows()));
        await save();
      }
      if (paused()) return;
    }
    if (unit.adaptive) await coordinator.applyUnitTransitions(file, levelUnit);
    state = { resetAt, condition, order, ...(unit.adaptive || state.sequence ? { sequence: tutor.unit } : {}) };
    await save(true);
  }
}
