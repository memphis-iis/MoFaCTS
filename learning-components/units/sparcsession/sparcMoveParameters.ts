import type { SparcQuestionResponseFormat } from '../../runtime/sparcTargetCategories';
import { SPARC_CATEGORIZED_MOVE_DEFINITIONS } from './sparcMoveDefinitions';

/** Shared move assumptions. Neither learner state nor tracer estimates belong here. */
export const SPARC_TIME_COSTS_SECONDS = Object.freeze({ question: 10, instruction: 10, visual: 10, review: 10 });

export const SPARC_FIXED_GAINS = {
  text: { correct: 2.8, incorrect: 1.4 },
  cloze: { correct: 2.1, incorrect: 1.05 },
  'multiple-choice': { correct: 1.4, incorrect: 0.7 },
  'true-false': { correct: 0.7, incorrect: 0.35 },
} as const satisfies Record<SparcQuestionResponseFormat, Record<'correct' | 'incorrect', number>>;

/** Instruction discounts learning for both models. Format already sets the base gains. */
export function fixedMoveParameters(action: unknown, assistanceDiscount: number) {
  const move = SPARC_CATEGORIZED_MOVE_DEFINITIONS.find(definition => definition.moveId === action);
  if (!move?.responseFormat || !move.components || move.assistance === undefined) {
    throw new Error('SPARC preview requires a categorized move');
  }
  const base = SPARC_FIXED_GAINS[move.responseFormat];
  const divisor = 1 + assistanceDiscount * move.moveAssistance;
  return {
    format: move.responseFormat, moveAssistance: move.moveAssistance, assistance: move.assistance, components: move.components, supportKind: move.supportKind,
    correct: base.correct / divisor, incorrect: base.incorrect / divisor,
  };
}
