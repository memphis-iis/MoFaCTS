import { elapsedSeconds, PRACTICE_FORMATS, type PracticeEvidence } from '../../runtime/practiceEvidence';
import { crowdInputs, type CrowdCounts } from '../../runtime/stimulusCrowd';
import { probabilityLogit } from '../../runtime/probabilityScale';
import { createProbabilityFunctionHelpers } from './probabilityFunctions';
import { createTdfProbabilityFunction } from './tdfProbabilityFunction';

export type PracticeContext = Readonly<{
  history: readonly PracticeEvidence[];
  initialLogit: number;
  studentIntercept?: number;
  kcIntercept?: number;
  format?: PracticeEvidence['format'] | undefined;
  instructionAssistance?: number | undefined;
  formatAssistance?: number | undefined;
  nowMs?: number | undefined;
  crowd?: CrowdCounts | undefined;
  prepared?: Readonly<Record<string, unknown>>;
  stimulus?: { successes: number; failures: number; elapsed: number | undefined };
  overallOutcomeHistory?: readonly number[] | undefined;
}>;

/** Compile once per configured equation. Sampling is solely the simulator's responsibility. */
export function createPracticePredictor(source: string) {
  if (!source.trim()) throw new Error('Missing probability equation');
  const evaluate = createTdfProbabilityFunction(source);
  return (context: PracticeContext) => {
    const { history, initialLogit, format, instructionAssistance = 0, formatAssistance = 0 } = context;
    const outcomes = history.filter(item => item.correct !== null).map(item => Number(item.correct));
    const successes = outcomes.reduce((a, b) => a + b, 0);
    const times = history.map(item => item.time).filter((t): t is number => t !== undefined);
    const last = history.at(-1);
    const elapsed = last?.time !== undefined && context.nowMs !== undefined
      ? elapsedSeconds(context.nowMs, last.time) : undefined;
    const result = evaluate({
      initialLogit,
      questionSuccessCount: successes, questionFailureCount: outcomes.length - successes, questionTotalTests: outcomes.length,
      questionStudyTrialCount: history.length - outcomes.length,
      stimSuccessCount: context.stimulus?.successes, stimFailureCount: context.stimulus?.failures,
      stimSecsSinceLastShown: context.stimulus?.elapsed,
      clusterOutcomeHistory: outcomes, questionSecsSinceLastShown: elapsed,
      questionTimeHistory: times.length === history.length ? times : undefined,
      overallOutcomeHistory: context.overallOutcomeHistory ?? outcomes,
      ...crowdInputs(context.crowd),
      ...context.prepared,
      studentIntercept: context.studentIntercept, kcIntercept: context.kcIntercept,
      formatAssistance, instructionAssistance, responseFormat: format ? PRACTICE_FORMATS[format] : 0,
    }, createProbabilityFunctionHelpers(() => undefined, history, context.nowMs));
    const probability = Number(result.probability);
    // Recover the exact linear predictor when the equation returned its logistic transform.
    const logit = typeof result.y === 'number' && 1 / (1 + Math.exp(-result.y)) === probability
      ? result.y : probabilityLogit(probability);
    return { probability, logit };
  };
}

export function sampleCorrectness(probability: number, random: () => number) {
  if (!Number.isFinite(probability) || probability < 0 || probability > 1) throw new Error('Invalid response probability');
  return random() < probability;
}
