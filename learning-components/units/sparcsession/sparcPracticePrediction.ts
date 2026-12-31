import { addCrowdAnswer, type CrowdCounts } from '../../runtime/stimulusCrowd';
import { createPracticePredictor } from '../../models/adaptive-logistic/practicePrediction';
import { PRACTICE_FORMATS, type PracticeEvidence } from '../../runtime/practiceEvidence';
import { SPARC_FIXED_GAINS, fixedMoveParameters } from './sparcMoveParameters';
import { boundedLogit, SPARC_COMPETITIVE_DEFAULTS } from './sparcCompetitiveSelection';
import type { SparcWorkingMemoryFact } from './sparcSessionContracts';

export const SPARC_STOCK_EQUATION = 'p.y = p.initialLogit' +
  Object.entries(SPARC_FIXED_GAINS).map(([format, gains]) => {
    const code = PRACTICE_FORMATS[format as keyof typeof PRACTICE_FORMATS];
    return ' + ' + gains.correct + ' * pFunc.practiceCount(1,' + code + ') + ' +
      gains.incorrect + ' * pFunc.practiceCount(0,' + code + ')';
  }).join('') + ' + p.instructionAssistance + p.formatAssistance; p.probability = 1 / (1 + Math.exp(-p.y)); return p;';

export function sparcTrialEvidence(action: unknown, correct: boolean, time?: number): PracticeEvidence {
  const move = fixedMoveParameters(action, 0);
  return { correct, time, move: String(action), unit: 'sparc', format: move.format,
    instructionAssistance: move.moveAssistance, formatAssistance: move.assistance - move.moveAssistance };
}

export function createSparcPredictor(source = SPARC_STOCK_EQUATION) {
  const predict = createPracticePredictor(source);
  return (history: readonly PracticeEvidence[], initialLogit: number, action?: unknown, nowMs?: number,
    traits?: { studentIntercept: number; kcIntercept: number }, crowd?: CrowdCounts) => {
    const current = action === undefined ? undefined : sparcTrialEvidence(action, false);
    return predict({ ...traits, crowd, history, initialLogit, format: current?.format, nowMs,
      instructionAssistance: current?.instructionAssistance, formatAssistance: current?.formatAssistance });
  };
}

/** Earlier observations without a format remain in general history. */
export function sparcTargetPrediction(facts: readonly SparcWorkingMemoryFact[], targetKey: string,
  source?: string, nowMs?: number) {
  const observations = facts.filter(f => f.factType === 'instructional.modelObservation' &&
    f.slots?.targetKey === targetKey && f.slots?.kind === 'gain');
  const prior = facts.find(f => f.factType === 'practice.history' && f.slots?.targetKey === targetKey)?.slots?.history;
  let crowd = facts.find(f => f.factType === 'practice.crowd' && f.slots?.targetKey === targetKey)?.slots?.counts as CrowdCounts | undefined;
  const replayed = new Set(observations.map(f => f.slots?.snapshotId));
  const history: PracticeEvidence[] = Array.isArray(prior) ? prior.filter(item => !item.eventId || !replayed.has(item.eventId)) : [];
  for (const { slots } of observations) {
    if (typeof slots?.correct !== 'boolean') continue;
    crowd = addCrowdAnswer(crowd, slots.correct);
    const time = typeof slots.time === 'number' ? slots.time : undefined;
    history.push(slots.action ? sparcTrialEvidence(slots.action, slots.correct, time) :
      { correct: slots.correct, format: slots.format as PracticeEvidence['format'], time, unit: 'sparc' });
  }
  const predict = createSparcPredictor(source);
  const initial = boundedLogit(SPARC_COMPETITIVE_DEFAULTS.initialExpectation);
  // At replay boundaries the latest accepted event supplies the model clock.
  nowMs ??= history.at(-1)?.time;
  const baseline = predict(history, initial, undefined, nowMs, undefined, crowd);
  return { ...baseline, history,
    assisted: (action: unknown) => predict(history, initial, action, nowMs, undefined, crowd),
    after: (item: PracticeEvidence) => predict([...history, item], initial, undefined, nowMs, undefined,
      item.correct === null ? crowd : addCrowdAnswer(crowd, item.correct)),
  };
}
