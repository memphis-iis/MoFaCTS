import { probabilityLogit } from './probabilityScale';

/** Frozen at mock-user creation. Never passed to the instructional controller. */
export type SparcSimulationModel = Readonly<{
  proficiencyOffset: number;
  learningRateMultiplier: number;
  assistanceDiscount: number;
}>;

export const SPARC_SIMULATION_DEFAULTS: SparcSimulationModel = Object.freeze({
  proficiencyOffset: 0, learningRateMultiplier: 1, assistanceDiscount: 0,
});

export function parseSparcSimulationModel(value: unknown): SparcSimulationModel {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== 3) {
    throw new Error('Provide all three student model parameters');
  }
  const { proficiencyOffset, learningRateMultiplier, assistanceDiscount } = value as SparcSimulationModel;
  if (!Number.isFinite(proficiencyOffset) || !Number.isFinite(learningRateMultiplier) || learningRateMultiplier < 0
    || !Number.isFinite(assistanceDiscount) || assistanceDiscount < 0) {
    throw new Error('Use finite model parameters and nonnegative learning and discount values');
  }
  return { proficiencyOffset, learningRateMultiplier, assistanceDiscount };
}

export type SparcMockOutcome = Readonly<{ gain: number; modeledSeconds: number }>;

/** Replay and the existing DataShop mock columns use the same starting point and saved evidence. */
export function initialStudentLogit(probability: number, model: SparcSimulationModel | null) {
  return probabilityLogit(probability) + (model === null ? 0 : model.proficiencyOffset);
}

export function savedStudentGain(model: SparcSimulationModel | null, outcome: SparcMockOutcome | undefined, tutorGain: number) {
  if (outcome !== undefined) {
    assertSparcMockOutcome(outcome);
    return outcome.gain;
  }
  // Original simulations used the recorded tutor delta and had no modeled clock.
  if (model === null) return tutorGain;
  throw new Error('Missing saved student outcome');
}

export function assertSparcMockOutcome(value: unknown): asserts value is SparcMockOutcome {
  const outcome = value as SparcMockOutcome;
  if (!outcome || typeof outcome !== 'object' || Object.keys(outcome).length !== 2
    || !Number.isFinite(outcome.gain) || outcome.gain < 0
    || !Number.isFinite(outcome.modeledSeconds) || outcome.modeledSeconds < 0) {
    throw new Error('Invalid simulated learning gain or time');
  }
}
