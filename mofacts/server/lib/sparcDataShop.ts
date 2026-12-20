import { historyResponseMetrics } from '../../common/practiceHistory';
import { probabilityLogit as boundedLogit, logistic } from '../../../learning-components/runtime/probabilityScale';
import type { SparcExportContext } from './sparcHistorySources';

type Row = Record<string, any>;

function isSparc(row: Row) {
  return row.levelUnitType === 'sparc' || row.eventType === 'sparc';
}

export function includeDownloadRow(row: Row) {
  const activity = row.sparc?.simulationActivity;
  // Authored simulation telemetry is a separate activity contract.
  if (activity) return activity.recordRole === 'activity';
  if (!isSparc(row)) return true;
  if (row.sparc?.worksheet) return row.sparc.worksheet.kind === 'answer';
  if (row.sparc?.practiceObservation) return true;
  if (row.sparc?.traceStep) return false;
  return historyResponseMetrics(row).response;
}

function increment(counts: Map<string, number>, key: string) {
  const count = (counts.get(key) ?? 0) + 1;
  counts.set(key, count);
  return count;
}

// Both cursors keep a learner's records together. Scope counters to one learner
// and carry them across output batches. A retry on the same display is one view.
export function createSparcDataShopProjection() {
  const encounters = new Map<string, number>();
  const displays = new Map<string, number>();
  const presentations = new Map<string, { view: number; order: number }>();
  const actual = new Map<string, number>();
  let student: string | undefined;
  function registerDisplay(row: Row, problem: unknown, questionId: unknown) {
    const problemKey = JSON.stringify([row.TDFId, row.levelUnit, problem]);
    const session = JSON.stringify([row.TDFId, row.levelUnit, row.sessionID]);
    const presentationKey = JSON.stringify([session, row.sparc?.pageKey, row.sparc?.worksheet?.attemptId, questionId]);
    let presentation = presentations.get(presentationKey);
    if (problem !== undefined && problem !== null && !presentation) {
      presentation = { view: increment(encounters, problemKey), order: increment(displays, session) };
      presentations.set(presentationKey, presentation);
    }
    return presentation;
  }
  return (row: Row, output?: Row, context: SparcExportContext = {}) => {
    if (!isSparc(row) || row.sparc?.simulationActivity) return;
    const learner = row.userId ?? row.anonStudentId;
    if (learner !== student) {
      student = learner;
      encounters.clear();
      displays.clear();
      presentations.clear();
      actual.clear();
    }
    const extension = row.sparc;
    const event = extension?.stateTransition?.event;
    if (!output) {
      const transition = extension?.stateTransition;
      if (event && transition.transitionId === event.eventId + ':primitive:question') {
        const node = transition.writes?.find((w: Row) => w.value?.node?.id === event.eventId + ':question')?.value.node;
        if (node) registerDisplay(row, node.primitiveReference?.entryId ?? node.id, node.id);
      }
      return;
    }
    const payload = event?.payload;
    const sheet = extension?.worksheet;
    const question = context.prompt;
    const choices: Row[] | undefined = question?.choices;
    const { binaryOutcome } = historyResponseMetrics(row);
    const scored = context.assessment?.answerCorrect ?? context.gain?.correct;
    const grade = binaryOutcome ?? (typeof scored === 'boolean' ? (scored ? 'correct' : 'incorrect') : undefined);
    const address = extension?.sourceAddress ?? event?.source;
    const nodeId = address?.nodeId;
    const questionId = sheet?.questionId ?? payload?.questionId;
    const problem = context.question?.entryId ?? row.problemName ?? questionId
      ?? row.itemId ?? row.stimulusKC ?? row.KCId ?? extension?.pageKey ?? nodeId;
    const presentation = registerDisplay(row, problem, questionId ?? event?.eventId ?? row.eventId);

    const choice = payload?.choiceId;
    const input = row.input ?? row.responseValue ?? payload?.input;
    const feedback = context.feedback ?? output['Feedback Text'];
    const assessment = context.assessment ?? extension?.assessment;
    const start = payload?.problemStartTime ?? sheet?.problemStartTime
      ?? (extension?.practiceObservation && row.problemStartTime < row.time ? row.problemStartTime : undefined);
    const observed = Number.isFinite(start) && start <= row.time;
    const target = context.clusterKC ?? row.KCCluster;
    const assistance = question?.assistance;
    const delta = context.gain?.delta;
    const prior = question?.competition?.expectancyLogit;
    const estimate = Number.isFinite(prior) ? prior
      : Number.isFinite(question?.selectionCurrentValue) && typeof context.gain?.correct === 'boolean'
        ? boundedLogit(question!.selectionCurrentValue) : undefined;
    const key = JSON.stringify([row.TDFId, row.levelUnit, row.sessionID, extension?.pageKey, target]);
    const before = row.isMockUser && target && context.initialStudentLogit !== undefined
      ? actual.get(key) ?? context.initialStudentLogit : undefined;
    const after = before !== undefined && context.studentGain !== undefined ? before + context.studentGain : undefined;
    if (after !== undefined) actual.set(key, after);
    const personas = context.personas;
    Object.assign(output, {
      'Level (Lesson)': context.lesson ?? row.TDFId,
      'Level (Unit)': row.levelUnitName || context.unit || row.levelUnit,
      'Level (Unitname)': '',
      'Level (Unittype)': '',
      'Problem Name': problem,
      'Problem View': presentation?.view,
      'CF (Turn Start Time)': context.turnStartTime ?? payload?.turnStartTime,
      'Problem Start Time': observed ? start : '',
      'CF (Feedback Start Time)': context.feedbackStartTime,
      'CF (Feedback Latency)': context.feedbackLatency ?? row.CFFeedbackLatency,
      'Time': row.time,
      'Step Name': row.stepName ?? 'Answer',
      'Student Response Type': 'ATTEMPT',
      'Student Response Subtype': sheet ? 'multiple-choice' : payload?.responseFormat,
      'Tutor Response Type': grade ? 'RESULT' : '',
      'Outcome': grade?.toUpperCase() ?? '',
      'Event Type': sheet || row.modelEvidenceSource === 'assessment' ? 'assess' : 'assess_instruct',
      'Selection': choice !== undefined ? 'answer:' + choice : nodeId ?? row.selection,
      'Action': sheet && input === '' ? '' : choice !== undefined || sheet ? 'Select' : 'Submit',
      'Input': input,
      'Feedback Text': feedback,
      'Feedback Classification': feedback ? row.feedbackType : '',
      'CF (Display Order)': sheet?.displayOrder ?? row.CFDisplayOrder ?? presentation?.order,
      'CF (End Latency)': observed ? row.time - start : row.CFEndLatency,
      'CF (Button Order)': choices?.map(c => c.label).join(' | ') ?? row.CFButtonOrder,
      'CF (Correct Answer)': context.answerKey,
      'CF (SPARC Attempt)': 1,
      'CF (SPARC Answer)': input,
      'CF (SPARC Assessment)': assessment ? JSON.stringify({ eventId: event?.eventId, ...assessment }) : '',
      'CF (SPARC Policy)': payload?.policyId,
      'CF (SPARC Student Persona)': personas?.student,
      'CF (SPARC Teacher Persona)': personas?.teacher,
      'CF (SPARC Move)': question?.action,
      'CF (SPARC Instruction Text)': context.explanation,
      'CF (SPARC Support Text)': context.support,
      'CF (SPARC Question Text)': question?.value ?? sheet?.questionText,
      'CF (SPARC Assistance Logits)': assistance,
      'CF (SPARC Move Probability)': question?.competition?.selectionProbability,
      'CF (SPARC Estimated KC Before)': estimate === undefined ? undefined : logistic(estimate),
      'CF (Probability Estimate)': estimate !== undefined && Number.isFinite(assistance) ? logistic(estimate + assistance) : row.probabilityEstimate,
      'CF (SPARC Gain Logits)': delta,
      'CF (SPARC Estimated KC After)': estimate !== undefined && Number.isFinite(delta) ? logistic(estimate + delta) : undefined,
      'CF (SPARC Mock KC Before)': before === undefined ? undefined : logistic(before),
      'CF (SPARC Mock Probability)': before !== undefined && Number.isFinite(assistance) ? logistic(before + assistance) : undefined,
      'CF (SPARC Mock KC After)': after === undefined ? undefined : logistic(after),
    });
  };
}
