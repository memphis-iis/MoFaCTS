import type { SparcPrimitiveReference } from '../../../learning-components/runtime/sparcMoveLibraryContract';
import type { SparcHistorySources } from '../../../learning-components/runtime/sparcHistoryFields';
import { initialStudentLogit, parseSparcSimulationModel, savedStudentGain, type SparcSimulationModel } from '../../../learning-components/runtime/sparcSimulationModel';
import { historyWriteDigest } from './historyWriteIdentity';
import { sparcHistoryFields } from '../../../learning-components/runtime/sparcHistoryFields';
import { sparcTransitionHistoryId } from './sparcHistoryWrite';
import { sparcVisualDecisionId } from './sparcFigureLibraryService';

type Row = Record<string, any>;
type Reader = (ids: string[], fields: Record<string, 1>) => Promise<Row[]>;
export type SparcExportContext = SparcHistorySources & {
  prompt?: Row;
  answerKey?: string;
  explanation?: string;
  support?: string;
  assessment?: Row;
  feedback?: string;
  turnStartTime?: number;
  feedbackStartTime?: number;
  feedbackLatency?: number;
  gain?: Row;
  lesson?: string;
  unit?: string;
  initialStudentLogit?: number;
  studentGain?: number;
  personas?: { student: string; teacher: string };
};
export type SparcSourceLoader = (rows: Row[]) => Promise<Map<Row, SparcExportContext>>;
type ExportOptions = {
  answerKeys: boolean;
  readLessons: Reader;
  readMocks: Reader;
  readWorksheetEvents: (scopes: Row[]) => Promise<Row[]>;
};

// The worksheet_scoped_history index bounds each of these scopes. Review
// applies to the entire sheet, including unanswered items scored at close.
function worksheetKey(row: Row) {
  return JSON.stringify([row.userId, row.TDFId, row.levelUnit, row.sessionID, row.sparc.pageKey,
    row.sparc.worksheet.checkpointIndex, row.sparc.worksheet.attemptId, row.isMockUser === true]);
}

async function readWorksheetTiming(rows: Row[], report: ExportOptions) {
  const scopes = new Map<string, Row>();
  for (const row of rows) {
    const sheet = row.sparc?.worksheet;
    if (sheet?.kind !== 'answer' || !row.userId || !row.sessionID || !row.TDFId || !row.sparc.pageKey || !sheet.attemptId) continue;
    scopes.set(worksheetKey(row), {
      userId: row.userId, TDFId: row.TDFId, levelUnit: row.levelUnit, sessionID: row.sessionID,
      'sparc.pageKey': row.sparc.pageKey, 'sparc.worksheet.checkpointIndex': sheet.checkpointIndex,
      'sparc.worksheet.attemptId': sheet.attemptId,
    });
  }
  const times = new Map<string, Map<string, number>>();
  if (!scopes.size) return times;
  for (const row of await report.readWorksheetEvents([...scopes.values()])) {
    const key = worksheetKey(row);
    if (!scopes.has(key) || !Number.isFinite(row.time)) continue;
    const events = times.get(key) ?? new Map<string, number>();
    const kind = row.sparc.worksheet.kind;
    // A reload can produce another exposure. Count wall time from first reveal.
    events.set(kind, Math.min(events.get(kind) ?? row.time, row.time));
    times.set(key, events);
  }
  return times;
}

function reference(value: unknown): SparcHistorySources['question'] {
  if (!value || typeof value !== 'object') return;
  const { entryId, source, similarity } = value as SparcPrimitiveReference;
  if (typeof entryId !== 'string' || !entryId || !['generated', 'retrieved', 'authored'].includes(source)) return;
  return { entryId, source, similarity: source === 'retrieved' && Number.isFinite(similarity) ? similarity : null };
}

// A response event can also produce the next question. Follow the answered
// question's identity, never the row order or the response's own event ID.
export function createSparcSourceLoader(readHistory: Reader, readFigures: Reader, report?: ExportOptions): SparcSourceLoader {
  return async rows => {
    const result = new Map<Row, SparcExportContext>();
    const initialByRow = new Map<Row, { base: Map<string, number>; model: SparcSimulationModel | null }>();
    if (report) {
      const answers = rows.filter(row => row.levelUnitType === 'sparc' || row.eventType === 'sparc');
      const lessonIds = [...new Set(answers.map(r => r.TDFId).filter(Boolean))];
      const mockIds = [...new Set(answers.filter(r => r.isMockUser === true).map(r => r.userId).filter(Boolean))];
      const [lessons, mocks, worksheetTimes] = await Promise.all([
        lessonIds.length ? report.readLessons(lessonIds, { 'content.tdfs.tutor.setspec.lessonname': 1, 'content.tdfs.tutor.unit.unitname': 1 }) : [],
        mockIds.length ? report.readMocks(mockIds, { 'sparcMock.TDFId': 1, 'sparcMock.levelUnit': 1,
          'sparcMock.pageKey': 1, 'sparcMock.sessionID': 1, 'sparcMock.initial': 1, 'sparcMock.model': 1, 'sparcMock.personas': 1 }) : [],
        readWorksheetTiming(answers, report),
      ]);
      const tutors = new Map(lessons.map(l => [l._id, l.content?.tdfs?.tutor]));
      const runs = new Map(mocks.map(m => [m._id, m.sparcMock]));
      for (const row of answers) {
        const tutor = tutors.get(row.TDFId);
        const run = runs.get(row.userId);
        const context: SparcExportContext = { lesson: tutor?.setspec?.lessonname, unit: tutor?.unit?.[row.levelUnit]?.unitname };
        if (row.sparc?.worksheet) {
          const events = worksheetTimes.get(worksheetKey(row));
          const start = events?.get('start'), exposure = events?.get('exposure'), end = events?.get('complete');
          if (start !== undefined && start <= row.time) context.turnStartTime = start;
          if (exposure !== undefined && exposure >= row.time) {
            context.feedbackStartTime = exposure;
            if (end !== undefined && end >= exposure) context.feedbackLatency = end - exposure;
          }
        }
        if (report.answerKeys) context.answerKey = row.CFCorrectAnswer;
        if (row.isMockUser === true && run && run.sessionID === row.sessionID && run.TDFId === row.TDFId
          && run.levelUnit === row.levelUnit && run.pageKey === row.sparc?.pageKey) {
          if (run.personas) context.personas = {
            student: run.personas.student ? historyWriteDigest(run.personas.student) : 'none',
            teacher: run.personas.teacher ? historyWriteDigest(run.personas.teacher) : 'none',
          };
          // Resolve the target after the question lookup below.
          if (Array.isArray(run.initial)) initialByRow.set(row, { base: new Map(run.initial),
            model: run.model === undefined ? null : parseSparcSimulationModel(run.model) });
        }
        result.set(row, context);
      }
    }
    const attempts = rows.flatMap(row => {
      const transition = row.sparc?.stateTransition;
      const questionId = transition?.event?.payload?.questionId;
      const page = row.sparc?.pageKey;
      if (row.levelUnitType !== 'sparc' || transition?.event?.type !== 'response-submitted'
        || transition.transitionId !== transition.event.eventId + ':submission'
        || typeof questionId !== 'string' || !questionId.endsWith(':question')
        || ![row.userId, row.TDFId, row.sessionID, page].every(id => typeof id === 'string' && id)
        || !Number.isSafeInteger(row.levelUnit)) return [];
      const eventId = transition.event.eventId;
      const turn = questionId.slice(0, -':question'.length);
      return [{ row, turn, questionId, eventId,
        assessmentKey: sparcTransitionHistoryId(row, page, eventId + ':assessment'),
        feedbackStartKey: sparcTransitionHistoryId(row, page, eventId + ':feedback-start'),
        reviewEndKey: sparcTransitionHistoryId(row, page, eventId + ':review-end'),
        feedbackKey: sparcTransitionHistoryId(row, page, eventId + ':feedback'),
        questionKey: sparcTransitionHistoryId(row, page, turn + ':primitive:question'),
        instructionKey: sparcTransitionHistoryId(row, page, turn + ':instruction:accepted') }];
    });
    if (!attempts.length) return result;

    // The simulator's source inspector only needs provenance. Downloads also
    // need the assessment and feedback owned by this submission.
    const ids = [...new Set(attempts.flatMap(a => [a.questionKey, a.instructionKey,
      ...(report ? [a.assessmentKey, a.feedbackKey, a.feedbackStartKey, a.reviewEndKey] : [])]))];
    const extra: Record<string, 1> = {};
    if (report) {
      for (const key of ['value', 'action', 'assistance', 'competition', 'selectionCurrentValue', 'selectionTargetKind',
        'speaker', 'choices.id', 'choices.label', ...(report.answerKeys ? ['choices.correct', 'referenceAnswer'] : [])]) {
        extra['sparc.stateTransition.writes.value.node.' + key] = 1;
      }
      extra.time = 1;
      extra['sparc.assessment'] = 1;
      extra['sparc.mockOutcome'] = 1;
      extra['sparc.personaCodes'] = 1;
      extra['sparc.stateTransition.transitionId'] = 1;
      extra['sparc.stateTransition.writes.value.factType'] = 1;
      extra['sparc.stateTransition.writes.value.slots'] = 1;
    }
    const records = await readHistory(ids, {
      ...extra, _id: 1, userId: 1, TDFId: 1, sessionID: 1, levelUnit: 1, isMockUser: 1, 'sparc.pageKey': 1,
      'sparc.stateTransition.writes.value.node.id': 1,
      'sparc.stateTransition.writes.value.node.targetType': 1,
      'sparc.stateTransition.writes.value.node.targetId': 1,
      'sparc.stateTransition.writes.value.node.primitiveReference': 1,
      'sparc.stateTransition.writes.value.node.figure.assetId': 1,
    });
    const byId = new Map(records.map(record => [record._id, record]));
    const visuals = new Map<string, { row: Row; figure: NonNullable<SparcHistorySources['figure']> }>();
    for (const { row, turn, questionId, questionKey, instructionKey, assessmentKey, feedbackKey, feedbackStartKey, reviewEndKey, eventId } of attempts) {
      const checkpoint = (id: string) => {
        const saved = byId.get(id);
        if (!saved || saved.userId !== row.userId || saved.TDFId !== row.TDFId || saved.sessionID !== row.sessionID
          || saved.levelUnit !== row.levelUnit || saved.sparc?.pageKey !== row.sparc.pageKey
          || (saved.isMockUser === true) !== (row.isMockUser === true)) return;
        return saved;
      };
      const node = (id: string, nodeId: string) => {
        const writes = checkpoint(id)?.sparc.stateTransition?.writes;
        if (Array.isArray(writes)) return writes.find(write => write?.value?.node?.id === nodeId)?.value.node;
      };
      const question = node(questionKey, questionId);
      const context = result.get(row) ?? {};
      if (report) {
        const assessment = checkpoint(assessmentKey)?.sparc;
        const start = checkpoint(feedbackStartKey)?.time;
        const end = checkpoint(reviewEndKey)?.time;
        if (Number.isFinite(start) && start >= row.time) {
          context.feedbackStartTime = start;
          if (Number.isFinite(end) && end >= start) context.feedbackLatency = end - start;
        }
        context.assessment = assessment?.assessment;
        const feedback = sparcHistoryFields(checkpoint(feedbackKey)?.sparc.stateTransition).feedbackText;
        if (feedback !== undefined) context.feedback = feedback;
        context.prompt = question;
        if (report.answerKeys && question) {
          context.answerKey = question.referenceAnswer ?? question.choices?.find((choice: Row) => choice.correct)?.label;
        }
        context.personas ??= checkpoint(questionKey)?.sparc.personaCodes;
        context.explanation = node(instructionKey, turn + ':explanation')?.value;
        context.support = node(instructionKey, turn + ':richContent')?.value;
        context.gain = assessment?.stateTransition?.writes?.find((w: Row) =>
          w.value?.factType === 'instructional.modelObservation' && w.value.slots?.kind === 'gain'
          && w.value.slots.snapshotId === eventId && w.value.slots.targetId === question?.targetId)?.value.slots;
        const student = initialByRow.get(row);
        const initial = student?.base.get(question?.targetId);
        if (student && initial !== undefined) {
          context.initialStudentLogit = initialStudentLogit(initial, student.model);
          if (context.gain) context.studentGain = savedStudentGain(student.model, assessment.mockOutcome, context.gain.delta);
        }
      }
      if (!question) continue;
      const instruction = reference(node(instructionKey, turn + ':explanation')?.primitiveReference);
      const questionSource = reference(question.primitiveReference);
      const sources: SparcExportContext = {
        ...context,
        ...(question.targetType === 'learningTarget' && typeof question.targetId === 'string' ? { clusterKC: question.targetId } : {}),
        ...(instruction ? { instruction } : {}),
        ...(questionSource ? { question: questionSource } : {}),
      };
      result.set(row, sources);
      const assetId = node(instructionKey, turn + ':richContent')?.figure?.assetId;
      if (typeof assetId !== 'string' || !assetId) continue;
      // A reused composition brings its figure with it. Its instruction
      // similarity is not a separate visual similarity measurement.
      if (instruction?.source === 'retrieved') {
        sources.figure = { entryId: assetId, source: 'retrieved', similarity: null };
      } else {
        sources.figure = { entryId: assetId, similarity: null };
        visuals.set(sparcVisualDecisionId(row.userId, row.TDFId, row.sessionID, turn), { row, figure: sources.figure });
      }
    }
    if (visuals.size) {
      const decisions = await readFigures([...visuals.keys()], {
        _id: 1, userId: 1, tdfId: 1, sessionId: 1, assetId: 1, source: 1, similarity: 1,
      });
      for (const d of decisions) {
        const request = visuals.get(d._id);
        if (!request || request.row.userId !== d.userId || request.row.TDFId !== d.tdfId
          || request.row.sessionID !== d.sessionId || request.figure.entryId !== d.assetId) continue;
        Object.assign(request.figure, reference({ entryId: d.assetId,
          source: d.source === 'semantic' ? 'retrieved' : d.source, similarity: d.similarity }));
      }
    }
    return result;
  };
}
