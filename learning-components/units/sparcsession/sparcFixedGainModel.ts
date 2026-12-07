import { SPARC_QUESTION_RESPONSE_FORMATS, type SparcQuestionResponseFormat } from '../../runtime/sparcTargetCategories';
import { boundedLogit, logistic, SPARC_COMPETITIVE_DEFAULTS, targetExpectancy } from './sparcCompetitiveSelection';
import { SPARC_CATEGORIZED_MOVE_DEFINITIONS } from './sparcMoveDefinitions';
import type { SparcWorkingMemoryFact } from './sparcSessionContracts';

export const SPARC_FIXED_GAINS = {
  text: { correct: 2.8, incorrect: 1.4 },
  cloze: { correct: 2.1, incorrect: 1.05 },
  'multiple-choice': { correct: 1.4, incorrect: 0.7 },
  'true-false': { correct: 0.7, incorrect: 0.35 },
} satisfies Record<SparcQuestionResponseFormat, Record<'correct' | 'incorrect', number>>;

export const SPARC_FIXED_GAIN_CRITERION = 0.8;

const OBSERVATION = 'instructional.modelObservation';

export function fixedGainKnowledge(facts: readonly SparcWorkingMemoryFact[], targetKey: string): number {
  return logistic(targetExpectancy(facts, targetKey));
}

export function fixedGainObservations(
  facts: readonly SparcWorkingMemoryFact[], eventId: string, format: unknown, correct: boolean,
): SparcWorkingMemoryFact[] {
  if (!SPARC_QUESTION_RESPONSE_FORMATS.includes(format as SparcQuestionResponseFormat)) {
    throw new Error('SPARC fixed-gain assessment requires a saved question format');
  }
  const cycle = facts.find(fact => fact.factType === 'instructional.activeCycle' && fact.slots?.status === 'active');
  const targetKey = cycle?.slots?.targetKey;
  if (!cycle || typeof targetKey !== 'string') throw new Error('SPARC fixed-gain assessment requires its active target');
  const slots = { targetKey, targetId: cycle.slots?.targetId, targetKind: cycle.slots?.targetKind };
  const history = facts.filter(fact => fact.factType === OBSERVATION && fact.slots?.targetKey === targetKey);
  const gain = SPARC_FIXED_GAINS[format as SparcQuestionResponseFormat][correct ? 'correct' : 'incorrect'];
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
  facts: readonly SparcWorkingMemoryFact[], target: { targetKind: string; targetId: string }, action: string,
) {
  const move = SPARC_CATEGORIZED_MOVE_DEFINITIONS.find(definition => definition.moveId === action);
  if (!move?.responseFormat || move.assistance === undefined) throw new Error('SPARC preview requires a categorized move');
  const theta = targetExpectancy(facts, `${target.targetKind}:${target.targetId}`);
  const gain = SPARC_FIXED_GAINS[move.responseFormat];
  const misconception = target.targetKind === 'misconception';
  const assessed = facts.find(fact => misconception
    ? fact.factType === 'diagnostic.misconceptionScore' && fact.slots?.id === target.targetId
    : fact.factType === 'learningTarget.score' && fact.slots?.clusterKC === target.targetId);
  const score = assessed?.slots?.[misconception ? 'supportStrength' : 'coverage'];
  const ability = typeof score === 'number' ? (misconception ? 1 - score : score) : SPARC_COMPETITIVE_DEFAULTS.initialExpectation;
  return {
    before: logistic(theta),
    best: logistic(theta + gain.correct),
    worst: logistic(theta + gain.incorrect),
    success: logistic(boundedLogit(Math.max(SPARC_COMPETITIVE_DEFAULTS.initialExpectation, ability)) + move.assistance),
  };
}
