import { elapsedSeconds, flashcardFormat, PRACTICE_FORMATS } from '../../runtime/practiceEvidence';
import { createProbabilityFunctionHelpers } from './probabilityFunctions';
import { readExpectationLogitHistory, type ExpectationHistoryScope } from '../../runtime/expectationLogitHistory';
import type { CanonicalHistoryRecord } from '../../runtime/historyEnvelope';

import { crowdInputs } from '../../runtime/stimulusCrowd';
import { probabilityLogit } from '../../runtime/probabilityScale';
export { probabilityLogit } from '../../runtime/probabilityScale';

export function expectationLogitChange(previous: number, current: number): number {
  return probabilityLogit(current) - probabilityLogit(previous);
}

export function expectationProbability(deltas: readonly number[]): number {
  if (deltas.some((delta) => !Number.isFinite(delta))) throw new Error('Expectation deltas must be finite');
  const sum = deltas.reduce((total, delta) => total + delta, 0);
  return 1 / (1 + Math.exp(-sum));
}

/** Derived diagnostic result only; never writes the active scheduling estimates. */
export function calculateExpectationProbabilities(
  records: Iterable<CanonicalHistoryRecord>, scope: ExpectationHistoryScope, targets: readonly string[],
): Readonly<Record<string, number>> {
  const history = readExpectationLogitHistory(records, scope);
  return Object.fromEntries(targets.map((target) => [target, expectationProbability(history.get(target) ?? [])]));
}

export interface CalculateSingleProbabilityParams {
  readonly cardProbabilities: any;
  readonly cardIndex: any;
  readonly stimIndex: any;
  readonly sequenceIndex: any;
  readonly stimCluster: any;
  readonly probabilityFunction: (p: any, pFunc: any) => any;
  readonly deliverySettings: any;
  readonly overallOutcomeHistory: any;
  readonly overallStudyHistory: any;
  readonly getDisplayAnswerText: (answer: any) => string;
  readonly normalizeResponseText: (answer: string) => string;
  readonly legacyFloat: (value: any) => number;
  readonly log: (...args: unknown[]) => void;
  readonly unit?: Record<string, unknown>;
  readonly nowMs: number;
}

function secs(t: any) {
  return t / 1000.0;
}

function elapsed(t: number, nowMs: number, history: number[]) {
  return t === 0 && !history?.length ? undefined : elapsedSeconds(nowMs, t);
}

// Given a single item from cardProbabilities, calculate the current probability.
// The caller owns storage and any model mutations.
export function calculateSingleProbability(params: CalculateSingleProbabilityParams): any {
  const card = params.cardProbabilities.cards[params.cardIndex];
  const stim = card.stims[params.stimIndex];

  // Store parameters in an object for easy logging/debugging.
  const p: any = {};

  const pFunc = createProbabilityFunctionHelpers(params.log, card.practiceHistory ?? [], params.nowMs);
  p.instructionAssistance = 0;
  p.formatAssistance = 0;
  p.initialLogit = Math.log(.2 / .8);

  p.i = params.sequenceIndex;

  // Current Indices
  p.clusterIndex = params.cardIndex;
  p.stimIndex = params.stimIndex;
  p.pFunc = pFunc;

  // Top-level metrics
  p.userTotalResponses = params.cardProbabilities.numQuestionsAnswered;
  p.userCorrectResponses = params.cardProbabilities.numCorrectAnswers;

  // Card/cluster metrics
  p.questionSuccessCount = card.priorCorrect;
  p.questionFailureCount = card.priorIncorrect;
  p.questionTotalTests = p.questionSuccessCount + p.questionFailureCount;
  p.questionStudyTrialCount = card.priorStudy;
  p.questionSecsSinceLastShown = elapsed(card.lastSeen, params.nowMs, card.timeHistory);
  p.questionSecsSinceFirstShown = elapsed(card.firstSeen, params.nowMs, card.timeHistory);
  p.questionSecsPracticingOthers = secs(card.otherPracticeTime);
  p.questionTimeHistory = JSON.parse(JSON.stringify(card.timeHistory || []));
  p.questionSpacingLagged = pFunc.spacingLagged(p.questionTimeHistory);

  // Stimulus/cluster-version metrics
  p.stimSecsSinceLastShown = elapsed(stim.lastSeen, params.nowMs, stim.timeHistory);
  p.stimSecsSinceFirstShown = elapsed(stim.firstSeen, params.nowMs, stim.timeHistory);
  p.stimSecsPracticingOthers = secs(stim.otherPracticeTime);
  const sourceStim = stim.modelPracticeOnly === true
    ? stim
    : params.stimCluster.stims[params.stimIndex];
  if (!sourceStim) {
    throw new Error(`Probability source stim not found for card ${params.cardIndex}, stim ${params.stimIndex}`);
  }
  p.stim = sourceStim;
  const format = flashcardFormat(params.unit, sourceStim);
  p.responseFormat = PRACTICE_FORMATS[format];
  p.formatAssistance = (format === 'multiple-choice' || format === 'true-false') ? .5 : 0;

  p.stimSuccessCount = stim.priorCorrect;
  p.stimFailureCount = stim.priorIncorrect;
  p.stimTotalTests = p.stimSuccessCount + p.stimFailureCount;
  Object.assign(p, crowdInputs({ correctCount: stim.crowdStimSuccessCount, incorrectCount: stim.crowdStimFailureCount }));
  p.stimStudyTrialCount = stim.priorStudy;
  p.stimTimeHistory = JSON.parse(JSON.stringify(stim.timeHistory || []));
  p.stimSpacingLagged = pFunc.spacingLagged(p.stimTimeHistory);
  const stimAnswer = sourceStim.correctResponse;
  let answerText = params.getDisplayAnswerText(stimAnswer).toLowerCase();
  p.stimResponseText = params.normalizeResponseText(answerText);
  answerText = answerText.replace(/\./g, '_');
  p.answerText = answerText;

  p.resp = params.cardProbabilities.responses[p.stimResponseText];
  p.responseSuccessCount = p.resp.priorCorrect;
  p.responseFailureCount = p.resp.priorIncorrect;
  p.responseOutcomeHistory = JSON.parse(JSON.stringify(p.resp.outcomeStack));
  p.responseSecsSinceLastShown = elapsed(p.resp.lastSeen, params.nowMs, p.resp.timeHistory);
  p.responseStudyTrialCount = p.resp.priorStudy;
  p.responseTotalTests = p.responseSuccessCount + p.responseFailureCount;
  p.responseTimeHistory = JSON.parse(JSON.stringify(p.resp.timeHistory || []));
  p.responseSpacingLagged = pFunc.spacingLagged(p.responseTimeHistory);

  p.stimParameters = String(sourceStim.params || '').split(',').map((x: any) => params.legacyFloat(x));
  if (params.deliverySettings.optimalThreshold) {
    p.stimParameters[1] = params.deliverySettings.optimalThreshold;
  }

  p.clusterPreviousCalculatedProbabilities = JSON.parse(JSON.stringify(card.previousCalculatedProbabilities));
  p.clusterOutcomeHistory = JSON.parse(JSON.stringify(card.outcomeStack));

  p.stimPreviousCalculatedProbabilities = JSON.parse(JSON.stringify(stim.previousCalculatedProbabilities));
  p.stimOutcomeHistory = JSON.parse(JSON.stringify(stim.outcomeStack));
  if (typeof p.stimOutcomeHistory === 'string') {
    p.stimOutcomeHistory = p.stimOutcomeHistory.split(',');
  }

  p.overallOutcomeHistory = params.overallOutcomeHistory;
  p.overallStudyHistory = params.overallStudyHistory;

  return params.probabilityFunction(p, pFunc);
}

export interface CalculateCardProbabilitiesParams {
  readonly cardProbabilities: any;
  readonly stimClusters: any[];
  readonly unitClusterList: any[];
  readonly probabilityFunction: (p: any, pFunc: any) => any;
  readonly deliverySettings: any;
  readonly overallOutcomeHistory: any;
  readonly overallStudyHistory: any;
  readonly getDisplayAnswerText: (answer: any) => string;
  readonly normalizeResponseText: (answer: string) => string;
  readonly legacyFloat: (value: any) => number;
  readonly log: (...args: unknown[]) => void;
  readonly unit?: Record<string, unknown>;
  readonly nowMs: number;
}

// Mutates the existing card/stim probability model in place, matching the legacy engine contract.
export function calculateCardProbabilities(params: CalculateCardProbabilitiesParams): void {
  let count = 0;
  let parms;
  const tdfDebugLog: any = [];

  for (const clusterIndex of params.unitClusterList) {
    const card = params.cardProbabilities.cards[clusterIndex];
    const stimCluster = params.stimClusters[clusterIndex];
    for (let stimIndex = 0; stimIndex < card.stims.length; stimIndex++) {
      const stim = card.stims[stimIndex];
      parms = calculateSingleProbability({
        cardProbabilities: params.cardProbabilities,
        ...(params.unit ? { unit: params.unit } : {}),
        cardIndex: clusterIndex,
        stimIndex,
        sequenceIndex: count,
        stimCluster,
        probabilityFunction: params.probabilityFunction,
        deliverySettings: params.deliverySettings,
        overallOutcomeHistory: params.overallOutcomeHistory,
        overallStudyHistory: params.overallStudyHistory,
        getDisplayAnswerText: params.getDisplayAnswerText,
        normalizeResponseText: params.normalizeResponseText,
        legacyFloat: params.legacyFloat,
        log: params.log,
        nowMs: params.nowMs,
      });
      tdfDebugLog.push(parms.debugLog);

      stim.available = parms.available;
      if (typeof stim.available == "string" && (stim.available == "true" || stim.available == "false")) {
        stim.available = stim.available == "true";
      }
      stim.canUse = stim.available || stim.available === undefined;
      stim.probabilityEstimate = parms.probability;
      stim.probFunctionParameters = parms;
      if (typeof stim.probabilityEstimate !== "number") {
        throw 'Error: Probability Estimate is undefined or NaN.';
      }
      count++;
    }
  }
  params.log('calculateCardProbabilities:complete', { stimulusCount: count });
}
