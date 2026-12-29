import { SPARC_QUESTION_RESPONSE_FORMATS, type SparcQuestionResponseFormat } from '../../runtime/sparcTargetCategories';
import { boundedLogit, logistic, SPARC_COMPETITIVE_DEFAULTS, targetExpectancy } from './sparcCompetitiveSelection';
import { fixedMoveParameters, SPARC_FIXED_GAINS, SPARC_TIME_COSTS_SECONDS } from './sparcMoveParameters';
import { sparcTargetPrediction, sparcTrialEvidence } from './sparcPracticePrediction';
import type { SparcWorkingMemoryFact } from './sparcSessionContracts';

export const SPARC_FIXED_GAIN_CRITERION = 0.8;

const OBSERVATION = 'instructional.modelObservation';

/** Before delivery the tracer knows only its own KC estimate and the planned move. */
export function forecastTracerTurn(
  facts: readonly SparcWorkingMemoryFact[], targetKey: string,
  move: Pick<ReturnType<typeof fixedMoveParameters>, 'assistance' | 'components' | 'supportKind'>,
) {
  const costs = SPARC_TIME_COSTS_SECONDS;
  const probabilityCorrect = logistic(targetExpectancy(facts, targetKey) + move.assistance);
  const expectedSeconds = costs.question
    + (move.components.includes('explanation') ? costs.instruction : 0)
    + (move.supportKind === 'visual' ? costs.visual : 0)
    + (1 - probabilityCorrect) * costs.review;
  return { probabilityCorrect, expectedSeconds };
}

export function fixedGainKnowledge(facts: readonly SparcWorkingMemoryFact[], targetKey: string, source?: string): number {
  if (source || facts.some(f => f.factType === 'practice.history' && f.slots?.targetKey === targetKey)) return sparcTargetPrediction(facts, targetKey, source).probability;
  return logistic(targetExpectancy(facts, targetKey));
}

export function fixedGainObservations(
  facts: readonly SparcWorkingMemoryFact[], eventId: string, format: unknown, correct: boolean,
  instruction?: { action: unknown; assistanceDiscount: number }, source?: string, time?: number,
): SparcWorkingMemoryFact[] {
  if (!SPARC_QUESTION_RESPONSE_FORMATS.includes(format as SparcQuestionResponseFormat)) {
    throw new Error('SPARC fixed-gain assessment requires a saved question format');
  }
  const cycle = facts.find(fact => fact.factType === 'instructional.activeCycle' && fact.slots?.status === 'active');
  const targetKey = cycle?.slots?.targetKey;
  if (!cycle || typeof targetKey !== 'string') throw new Error('SPARC fixed-gain assessment requires its active target');
  const slots = { targetKey, targetId: cycle.slots?.targetId, targetKind: cycle.slots?.targetKind };
  const history = facts.filter(fact => fact.factType === OBSERVATION && fact.slots?.targetKey === targetKey);
  const adjusted = instruction && fixedMoveParameters(instruction.action, instruction.assistanceDiscount);
  if (adjusted && adjusted.format !== format) throw new Error('SPARC move and response format disagree');
  const gains = adjusted ?? SPARC_FIXED_GAINS[format as SparcQuestionResponseFormat];
  const trial = instruction ? sparcTrialEvidence(instruction.action, correct, time)
    : { format: format as SparcQuestionResponseFormat, correct, time, unit: 'sparc' };
  const prediction = sparcTargetPrediction(facts, targetKey, source, time);
  const gain = !source
    ? gains[correct ? 'correct' : 'incorrect']
    : prediction.after(trial).logit - prediction.logit;
  return [
    ...(!history.length ? [{
      factType: OBSERVATION, factId: `${targetKey}:initial`,
      slots: { ...slots, kind: 'initial', delta: prediction.logit },
    }] : []),
    { factType: OBSERVATION, factId: `${eventId}:${targetKey}`,
      slots: { ...slots, kind: 'gain', snapshotId: eventId, delta: gain, correct, format,
        ...(adjusted ? { instructionAssistance: adjusted.moveAssistance, formatAssistance: adjusted.assistance - adjusted.moveAssistance } : {}),
        ...(instruction ? { action: instruction.action } : {}), ...(time !== undefined ? { time } : {}) } },
  ];
}

export function projectFixedGainChoice(
  facts: readonly SparcWorkingMemoryFact[], target: { targetKind: string; targetId: string }, action: string, assistanceDiscount = 0, source?: string, nowMs?: number,
) {
  const move = fixedMoveParameters(action, assistanceDiscount);
  const key = target.targetKind + ':' + target.targetId;
  const forecast = forecastTracerTurn(facts, key, move);
  if (source || facts.some(f => f.factType === 'practice.history' && f.slots?.targetKey === key)) {
    const prediction = sparcTargetPrediction(facts, key, source, nowMs);
    const assisted = prediction.assisted(action);
    forecast.expectedSeconds += (forecast.probabilityCorrect - assisted.probability) * SPARC_TIME_COSTS_SECONDS.review;
    forecast.probabilityCorrect = assisted.probability;
    move.correct = prediction.after(sparcTrialEvidence(action, true, nowMs)).logit - prediction.logit;
    move.incorrect = prediction.after(sparcTrialEvidence(action, false, nowMs)).logit - prediction.logit;
    move.assistance = assisted.logit - prediction.logit;
  }
  const misconception = target.targetKind === 'misconception';
  const assessed = facts.find(fact => misconception
    ? fact.factType === 'diagnostic.misconceptionScore' && fact.slots?.id === target.targetId
    : fact.factType === 'learningTarget.score' && fact.slots?.clusterKC === target.targetId);
  const score = assessed?.slots?.[misconception ? 'supportStrength' : 'coverage'];
  const ability = typeof score === 'number' ? (misconception ? 1 - score : score) : SPARC_COMPETITIVE_DEFAULTS.initialExpectation;
  const masteryLogit = boundedLogit(Math.max(SPARC_COMPETITIVE_DEFAULTS.initialExpectation, ability)) + move.assistance;
  return {
    tracer: forecast,
    before: logistic(masteryLogit),
    best: logistic(masteryLogit + move.correct),
    worst: logistic(masteryLogit + move.incorrect),
    bestGain: move.correct,
    worstGain: move.incorrect,
  };
}
