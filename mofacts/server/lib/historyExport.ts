import { outputFields } from '../../common/Definitions';
import { getHistory } from '../orm';
import { legacyTrim } from '../../common/underscoreCompat';
import { isDownloadableHistoryRecord } from '../../common/historyEnvelope';
import { createSparcDataShopProjection, includeDownloadRow } from './sparcDataShop';
import type { SparcSourceLoader } from './sparcHistorySources';

const FIELDSDS = outputFields;

/** Source contract shared by cursor exports and the formatter/order adapter. */
export const HISTORY_EXPORT_SOURCE_PROJECTION: Record<string, 0 | 1> = {
  _id: 0, isMockUser: 1,
  TDFId: 1, currentRootTdfId: 1, userId: 1, anonStudentId: 1, userIdTDFId: 1, eventId: 1, recordedServerTime: 1,
  time: 1, problemStartTime: 1, CFStartLatency: 1, outcome: 1,
  selection: 1, action: 1, levelUnitType: 1, CFVideoAction: 1, CFButtonOrder: 1,
  CFNote: 1, stimulusKC: 1, itemId: 1, KCId: 1, responseDuration: 1, probabilityEstimate: 1,
  typeOfResponse: 1, responseValue: 1, displayedStimulus: 1, sessionID: 1,
  conditionNameA: 1, conditionTypeA: 1, conditionNameB: 1, conditionTypeB: 1,
  conditionNameC: 1, conditionTypeC: 1, conditionNameD: 1, conditionTypeD: 1,
  conditionNameE: 1, conditionTypeE: 1,
  levelUnit: 1, levelUnitName: 1, problemName: 1, stepName: 1, input: 1,
  studentResponseType: 1, studentResponseSubtype: 1, tutorResponseType: 1,
  KCDefault: 1, KCCluster: 1, CFAudioInputEnabled: 1, CFAudioOutputEnabled: 1,
  CFDisplayOrder: 1, CFStimFileIndex: 1, CFSetShuffledIndex: 1,
  CFAlternateDisplayIndex: 1, CFStimulusVersion: 1, CFCorrectAnswer: 1,
  CFEndLatency: 1, CFFeedbackLatency: 1, CFReviewEntry: 1, CFItemRemoved: 1,
  entryPoint: 1, CFVideoTimeStamp: 1, CFVideoSeekStart: 1, CFVideoSeekEnd: 1,
  CFVideoCurrentSpeed: 1, CFVideoCurrentVolume: 1, CFVideoPreviousSpeed: 1,
  CFVideoPreviousVolume: 1, CFVideoIsPlaying: 1, historySchemaVersion: 1,
  feedbackText: 1, feedbackType: 1, eventType: 1, dynamicTagFields: 1,
  tdfDeletedAt: 1, modelEvidenceSource: 1,
  CFOverlearning: 1, 'sparc.sourceAddress': 1, 'sparc.worksheet': 1,
  'sparc.practiceObservation.observationId': 1, 'sparc.traceStep.traceId': 1,
  'sparc.stateTransition.event.source': 1, 'sparc.stateTransition.event.payload.responseFormat': 1,
  'sparc.stateTransition.event.payload.policyId': 1,
  'sparc.stateTransition.event.payload.problemStartTime': 1,
  'sparc.stateTransition.event.payload.turnStartTime': 1,
  'sparc.simulationActivity': 1, 'sparc.pageKey': 1,
  'sparc.reportingVersion': 1, 'sparc.assessment': 1, 'sparc.activeLearning': 1,
  'sparc.stateTransition.event.eventId': 1, 'sparc.stateTransition.event.type': 1,
  'sparc.stateTransition.event.payload.correct': 1, 'sparc.stateTransition.event.payload.choiceId': 1,
  'sparc.stateTransition.event.payload.questionId': 1,
  'sparc.stateTransition.transitionId': 1,
  'sparc.stateTransition.writes.value': 1,
};

// Helper to transform our output record into a delimited record
// Need to adhere to these data limittions: https://datashop.memphis.edu/help?page=importFormatTd
async function delimitedRecord(rec: any, listOfDynamicStimTags: any[], isHeader = false) {
  let vals: any = new Array(FIELDSDS.length);
  for (let i = 0; i < FIELDSDS.length; ++i) {
    const field = FIELDSDS[i]!;
    if (field === 'CF (Simulation Activity)') {
      // Bounded JSON already escapes TSV control characters. Preserve its values exactly.
      vals[i] = rec[field] ?? '';
      continue;
    }
    let charLimit = 255;
    if (field === 'Feedback Text' || field.startsWith('KC (')) {
      charLimit = 65535;
    }
    else if(field.slice(0,2) == "CF"){
      charLimit = 65000;
    }
    if (!isHeader && rec['CF (SPARC Attempt)'] === 1) {
      if (field === 'Anon Student Id') charLimit = 55;
      if (field.startsWith('Level (')) charLimit = 100;
      if (field.startsWith('Condition Name')) charLimit = 80;
      if (field.startsWith('KC Category (')) charLimit = 50;
      if (field.endsWith('Response Type') || field.endsWith('Response Subtype') || field === 'Outcome' || field === 'Event Type') charLimit = 30;
    }
    vals[i] = legacyTrim(rec[field])
        .replace(/\s+/gm, ' ') // Norm ws and remove non-space ws
        .slice(0, charLimit) // Respect len limits for data shop
        .replace(/\s+$/gm, ''); // Might have revealed embedded space at end
  }
  for(let i = 0; i < listOfDynamicStimTags.length; i++){
    let record = isHeader ? `CF (${listOfDynamicStimTags[i]})` : rec[`CF (${listOfDynamicStimTags[i]})`];
    vals.push(legacyTrim(record)
      .replace(/\s+/gm, ' ') // Norm ws and remove non-space ws
      .slice(0, 65000) // CF fields are limited too 65000 characters
      .replace(/\s+$/gm, '')); // Might have revealed embedded space at end
  }
  vals = vals.join('\t') + "\n"
  return vals;
}


export async function writeHistoryExport(
  histories: Iterable<any> | AsyncIterable<any>,
  writeRecord: (chunk: string) => void | Promise<void>,
  onRecordError: (error: unknown) => void,
  loadParticipantKeys?: (rows: any[]) => Promise<(row: any) => string | undefined>,
  loadSources?: SparcSourceLoader,
) {
  const header: Record<string, string> = {};
  const listOfDynamicStimTags: any[] = [];

  FIELDSDS.forEach(function(f: string) {
    const prefix = f.substr(0, 14);

    let t;
    if (prefix === 'Condition Name') {
      t = 'Condition Name';
    } else if (prefix === 'Condition Type') {
      t = 'Condition Type';
    } else {
      t = f;
    }

    header[f] = t;
  });

  await writeRecord(await delimitedRecord(header, listOfDynamicStimTags, true));

  const projectAnswer = createSparcDataShopProjection();
  let batch: any[] = [];
  async function flush() {
    const eligible = batch.filter(isDownloadableHistoryRecord);
    const rows = eligible.filter(includeDownloadRow);
    const selected = new Set(rows);
    const [participantKey, sources] = await Promise.all([loadParticipantKeys?.(rows), loadSources?.(rows)]);
    for (const raw of eligible) {
      if (!selected.has(raw)) {
        projectAnswer(raw);
        continue;
      }
      const key = participantKey?.(raw);
      let record: string;
      try {
        const context = sources?.get(raw);
        const history = getHistory(raw, context);
        projectAnswer(raw, history, context);
        if (key) history['Anon Student Id'] = key;
        record = await delimitedRecord(history, listOfDynamicStimTags, false);
      } catch (error) { onRecordError(error); continue; }
      // Transport failures must terminate the stream, not be treated as malformed rows.
      await writeRecord(record);
    }
    batch = [];
  }
  for await (const history of histories) {
    batch.push(history);
    if (batch.length === 100) await flush();
  }
  if (batch.length) await flush();
}
