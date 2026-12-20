import { SPARC_QUESTION_RESPONSE_FORMATS, type SparcQuestionResponseFormat } from '../../runtime/sparcTargetCategories';
import { boundedLogit, logistic, SPARC_COMPETITIVE_DEFAULTS, targetExpectancy } from './sparcCompetitiveSelection';
import { fixedMoveParameters, SPARC_FIXED_GAINS, SPARC_TIME_COSTS_SECONDS } from './sparcMoveParameters';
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

export function fixedGainKnowledge(facts: readonly SparcWorkingMemoryFact[], targetKey: string): number {
  return logistic(targetExpectancy(facts, targetKey));
}

export function fixedGainObservations(
  facts: readonly SparcWorkingMemoryFact[], eventId: string, format: unknown, correct: boolean,
  instruction?: { action: unknown; assistanceDiscount: number },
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
  const gain = gains[correct ? 'correct' : 'incorrect'];
  return [
    ...(!history.length ? [{
      factType: OBSERVATION, factId: `${targetKey}:initial`,
      slots: { ...slots, kind: 'initial', delta: boundedLogit(SPARC_COMPETITIVE_DEFAULTS.initialExpectation) },
    }] : []),
    { factType: OBSERVATION, factId: `${eventId}:${targetKey}`,
      slots: { ...slots, kind: 'gain', snapshotId: eventId, delta: gain, correct } },
  ];
}

export function projectFixedGainChoice(
  facts: readonly SparcWorkingMemoryFact[], target: { targetKind: string; targetId: string }, action: string, assistanceDiscount = 0,
) {
  const move = fixedMoveParameters(action, assistanceDiscount);
  const misconception = target.targetKind === 'misconception';
  const assessed = facts.find(fact => misconception
    ? fact.factType === 'diagnostic.misconceptionScore' && fact.slots?.id === target.targetId
    : fact.factType === 'learningTarget.score' && fact.slots?.clusterKC === target.targetId);
  const score = assessed?.slots?.[misconception ? 'supportStrength' : 'coverage'];
  const ability = typeof score === 'number' ? (misconception ? 1 - score : score) : SPARC_COMPETITIVE_DEFAULTS.initialExpectation;
  const masteryLogit = boundedLogit(Math.max(SPARC_COMPETITIVE_DEFAULTS.initialExpectation, ability)) + move.assistance;
  return {
    tracer: forecastTracerTurn(facts, `${target.targetKind}:${target.targetId}`, move),
    before: logistic(masteryLogit),
    best: logistic(masteryLogit + move.correct),
    worst: logistic(masteryLogit + move.incorrect),
    bestGain: move.correct,
    worstGain: move.incorrect,
  };
}
