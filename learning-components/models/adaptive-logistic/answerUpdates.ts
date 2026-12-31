export interface ApplyAnswerUpdateParams {
  readonly cardProbabilities: any;
  readonly cards: any[];
  readonly selectedClusterIndex: number;
  readonly currentStimIndex: number;
  readonly whichStim: number;
  readonly practiceTime: number;
  readonly timestamp: number;
  readonly wasCorrect: boolean;
  readonly timeout?: boolean;
  readonly testType: string;
  readonly format?: import('../../runtime/practiceEvidence').PracticeEvidence['format'];
  readonly answerText: string;
  readonly onMissingResponseMetrics: () => void;
  readonly updatePerformance?: () => void;
}

// Keep the existing card/stimulus objects and arrays shared by the live engine.
// A retry must start from the state before this observation, even when a later
// response metric or the application performance update fails. Retain only
// changed scalar values and array lengths for this synchronous update.
class AnswerChanges {
  private readonly undo: Array<() => void> = [];

  set(target: Record<string, any>, key: string, next: unknown): void {
    const previous = target[key];
    const existed = Object.hasOwn(target, key);
    target[key] = next;
    this.undo.push(() => {
      if (existed) target[key] = previous;
      else delete target[key];
    });
  }

  append<T>(values: T[], value: T): void {
    const length = values.length;
    values.push(value);
    this.undo.push(() => { values.length = length; });
  }

  rollback(): void {
    for (const revert of this.undo.reverse()) revert();
  }
}

export function applyAnswerUpdate(params: ApplyAnswerUpdateParams): void {
  const changes = new AnswerChanges();
  try {
    applyObservation(params, changes);
    params.updatePerformance?.();
  } catch (error) {
    changes.rollback();
    throw error;
  }
}

function applyObservation(params: ApplyAnswerUpdateParams, changes: AnswerChanges): void {
  if (!Number.isFinite(params.timestamp) || params.timestamp < 0) {
    throw new Error('Adaptive logistic answer update requires a valid event timestamp');
  }
  const card = params.cards[params.selectedClusterIndex];
  const stim = card.stims[params.whichStim];
  const response = params.answerText
    ? params.cardProbabilities.responses?.[params.answerText]
    : undefined;

  for (const target of [card, stim, response]) {
    if (!target) {
      continue;
    }
    changes.set(target, 'lastSeen', params.timestamp);
    if (!target.timeHistory?.length) {
      changes.set(target, 'firstSeen', params.timestamp);
    }
    if (!Array.isArray(target.timeHistory)) {
      throw new Error('Adaptive logistic answer update requires initialized timeHistory');
    }
    changes.append(target.timeHistory, params.timestamp);
  }
  changes.set(card, 'hasBeenIntroduced', true);
  changes.set(stim, 'hasBeenIntroduced', true);
  changes.set(card, 'trialsSinceLastSeen', 0);

  for (let i = 0; i < params.cards.length; i++) {
    const otherCard = params.cards[i];
    if (i !== params.selectedClusterIndex && otherCard.hasBeenIntroduced) {
      changes.set(otherCard, 'trialsSinceLastSeen', otherCard.trialsSinceLastSeen + 1);
    }
    if (otherCard.firstSeen > 0) {
      if (i != params.selectedClusterIndex) {
        changes.set(otherCard, 'otherPracticeTime', otherCard.otherPracticeTime + params.practiceTime);
        for (const otherStim of otherCard.stims) {
          changes.set(otherStim, 'otherPracticeTime', otherStim.otherPracticeTime + params.practiceTime);
        }
      } else {
        for (let j = 0; j < otherCard.stims.length; j++) {
          const otherStim = otherCard.stims[j];
          if (j != params.currentStimIndex) {
            changes.set(otherStim, 'otherPracticeTime', otherStim.otherPracticeTime + params.practiceTime);
          }
        }
      }
    }
  }

  changes.set(stim, 'totalPracticeDuration', stim.totalPracticeDuration + params.practiceTime);
  changes.set(stim, 'allTimeTotalPracticeDuration', stim.allTimeTotalPracticeDuration + params.practiceTime);
  changes.set(stim, 'timesSeen', stim.timesSeen + 1);

  if (!card.practiceHistory) changes.set(card, 'practiceHistory', []);
  changes.append(card.practiceHistory, { correct: params.testType === 's' ? null : params.wasCorrect, format: params.format,
    time: params.timestamp, instructionAssistance: 0, formatAssistance: (params.format === 'multiple-choice' || params.format === 'true-false') ? .5 : 0, unit: 'model' });
  if (params.testType === "s") {
    changes.set(card, 'priorStudy', card.priorStudy + 1);
    changes.set(stim, 'priorStudy', stim.priorStudy + 1);
    if (response) {
      changes.set(response, 'priorStudy', response.priorStudy + 1);
    }
    return;
  }

  changes.set(params.cardProbabilities, 'numQuestionsAnswered', params.cardProbabilities.numQuestionsAnswered + 1);
  changes.set(params.cardProbabilities, 'numQuestionsAnsweredCurrentSession', params.cardProbabilities.numQuestionsAnsweredCurrentSession + 1);
  if (params.wasCorrect) {
    changes.set(params.cardProbabilities, 'numCorrectAnswers', params.cardProbabilities.numCorrectAnswers + 1);
  }

  if (params.wasCorrect) {
    changes.set(card, 'priorCorrect', card.priorCorrect + 1);
    changes.set(card, 'allTimeCorrect', card.allTimeCorrect + 1);
    changes.set(stim, 'priorCorrect', stim.priorCorrect + 1);
    changes.set(stim, 'curSessionPriorCorrect', stim.curSessionPriorCorrect + 1);
    changes.set(stim, 'allTimeCorrect', stim.allTimeCorrect + 1);
  } else {
    changes.set(card, 'priorIncorrect', card.priorIncorrect + 1);
    changes.set(card, 'allTimeIncorrect', card.allTimeIncorrect + 1);
    changes.set(stim, 'priorIncorrect', stim.priorIncorrect + 1);
    changes.set(stim, 'curSessionPriorIncorrect', stim.curSessionPriorIncorrect + 1);
    changes.set(stim, 'allTimeIncorrect', stim.allTimeIncorrect + 1);
  }
  // Timeouts affect personal learning but are excluded from persisted item totals.
  if (!params.timeout) {
    const field = params.wasCorrect ? 'crowdStimSuccessCount' : 'crowdStimFailureCount';
    changes.set(stim, field, Number(stim[field] || 0) + 1);
    changes.set(stim, 'crowdStimTotalTests', Number(stim.crowdStimTotalTests || 0) + 1);
  }

  changes.append(card.outcomeStack, params.wasCorrect ? 1 : 0);
  changes.append(stim.outcomeStack, params.wasCorrect ? 1 : 0);

  if (!params.answerText) {
    return;
  }

  if (response) {
    if (params.wasCorrect) {
      changes.set(response, 'priorCorrect', response.priorCorrect + 1);
      changes.set(response, 'allTimeCorrect', response.allTimeCorrect + 1);
    } else {
      changes.set(response, 'priorIncorrect', response.priorIncorrect + 1);
      changes.set(response, 'allTimeIncorrect', response.allTimeIncorrect + 1);
    }

    changes.append(response.outcomeStack, params.wasCorrect ? 1 : 0);
  } else {
    params.onMissingResponseMetrics();
  }
}
