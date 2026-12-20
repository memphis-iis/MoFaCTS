import type { SparcSimulationModel } from '../../runtime/sparcSimulationModel';
import { fixedMoveParameters, SPARC_TIME_COSTS_SECONDS } from './sparcMoveParameters';

export function studentLearningGain(action: unknown, correct: boolean, model: SparcSimulationModel) {
  const gains = fixedMoveParameters(action, model.assistanceDiscount);
  return model.learningRateMultiplier * gains[correct ? 'correct' : 'incorrect'];
}

/** Simulated learner time for a completed turn, independent of playback and tracer updates. */
export function modeledTurnSeconds(instruction: readonly Record<string, unknown>[], hasTable: (text: string) => boolean, correct: boolean) {
  const costs = SPARC_TIME_COSTS_SECONDS;
  const visual = instruction.some(node => node.figure || node.video || (typeof node.value === 'string' && hasTable(node.value)));
  return costs.question + (instruction.length ? costs.instruction : 0) + (visual ? costs.visual : 0)
    + (correct ? 0 : costs.review);
}
