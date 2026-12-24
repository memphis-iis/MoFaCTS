import {
  normalizeLearnerResponseText,
  type LearnerResponseNormalizationOptions,
} from '../response-normalization/learnerResponseNormalization';

export type ResponseMatchKind = 'exact' | 'close' | 'phonetic' | 'incorrect' | 'branch';

export interface ResponseAssessmentPolicy {
  readonly branchingEnabled: boolean;
  readonly allowRepeatedClozeAnswer?: boolean;
  readonly allowPhoneticMatching: boolean;
  readonly checkOtherAnswers: boolean;
  readonly editDistanceThreshold: number;
  readonly normalization?: LearnerResponseNormalizationOptions;
  readonly otherAnswers?: readonly string[];
  readonly phoneticMatch?: (left: string, right: string) => boolean;
}

export interface ResponseAssessmentInput {
  readonly userInput: string;
  readonly answer: string;
  readonly originalAnswer: string;
  readonly displayedAnswer: string;
  readonly policy: ResponseAssessmentPolicy;
}

export interface ResponseAssessmentResult {
  readonly isCorrect: boolean;
  readonly matchKind: ResponseMatchKind;
  readonly displayAnswer: string;
  readonly repeatedClozeAnswer?: true;
  readonly authoredFeedback?: string;
  readonly branchWasClose?: boolean;
}

function editDistance(left: string, right: string): number {
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    const current = [leftIndex];
    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      current[rightIndex] = left[leftIndex - 1] === right[rightIndex - 1]
        ? previous[rightIndex - 1]!
        : Math.min(previous[rightIndex - 1]!, previous[rightIndex]!, current[rightIndex - 1]!) + 1;
    }
    previous.splice(0, previous.length, ...current);
  }
  return previous[right.length]!;
}

function isBranched(answer: string, policy: ResponseAssessmentPolicy): boolean {
  return answer.trim().includes(';') && policy.branchingEnabled;
}

export function branchingCorrectText(answer: string): string {
  const firstBranch = answer.trim().split(';')[0] ?? '';
  const matchExpression = firstBranch.split('~').length === 2 ? firstBranch.split('~')[0] ?? '' : '';
  return matchExpression.split('|')[0] ?? '';
}

export function displayResponseAnswer(answer: string, branchingEnabled: boolean): string {
  if (isBranched(answer, {
    branchingEnabled,
    allowPhoneticMatching: false,
    checkOtherAnswers: false,
    editDistanceThreshold: 0,
  })) return branchingCorrectText(answer);
  return (answer.trim().split('|')[0] ?? '').trim();
}

export function buildClozeStudy(question: string, answer: string, branchingEnabled: boolean): string {
  return question.replace(/___+/g, displayResponseAnswer(answer, branchingEnabled));
}

function matchesOtherAnswer(normalizedUser: string, correctAnswer: string, policy: ResponseAssessmentPolicy): boolean {
  return (policy.otherAnswers ?? [])
    .some((answer) => answer !== correctAnswer && (answer.trim().split(';')[0] ?? '').trim().split('|')
      .filter(Boolean)
      .some((alternative) => normalizeLearnerResponseText(alternative, policy.normalization) === normalizedUser));
}

function matchLiteral(userAnswer: string, candidate: string, fullAnswer: string, policy: ResponseAssessmentPolicy): ResponseMatchKind {
  const normalizedUser = normalizeLearnerResponseText(userAnswer, policy.normalization);
  const normalizedCandidate = normalizeLearnerResponseText(candidate, policy.normalization);
  if (normalizedUser === normalizedCandidate) return 'exact';
  if (!(policy.editDistanceThreshold > 0)) return 'incorrect';
  const denominator = Math.max(normalizedUser.length, normalizedCandidate.length);
  const score = denominator === 0 ? 1 : 1 - editDistance(normalizedUser, normalizedCandidate) / denominator;
  const close = score >= policy.editDistanceThreshold;
  if (!close && !(policy.allowPhoneticMatching && policy.phoneticMatch?.(normalizedUser, normalizedCandidate))) return 'incorrect';
  if (policy.checkOtherAnswers && matchesOtherAnswer(normalizedUser, fullAnswer, policy)) return 'incorrect';
  return close ? 'close' : 'phonetic';
}

function matchExpression(expression: string, userAnswer: string, fullAnswer: string, policy: ResponseAssessmentPolicy): ResponseMatchKind {
  if (policy.editDistanceThreshold > 0 && /^[|A-Za-z0-9 -]+$/i.test(expression)) {
    for (const candidate of expression.trim().split('|').filter(Boolean)) {
      const result = matchLiteral(userAnswer, candidate, fullAnswer, policy);
      if (result !== 'incorrect') return result;
    }
    return 'incorrect';
  }
  return new RegExp(expression).test(userAnswer) ? 'exact' : 'incorrect';
}

function assessSingle(userAnswer: string, answer: string, originalAnswer: string, policy: ResponseAssessmentPolicy): ResponseAssessmentResult {
  const displayAnswer = displayResponseAnswer(originalAnswer, policy.branchingEnabled);
  if (isBranched(answer, policy)) {
    const normalizedUser = normalizeLearnerResponseText(userAnswer, policy.normalization);
    for (const [index, branch] of answer.trim().split(';').entries()) {
      const fields = branch.trim().split('~');
      if (fields.length !== 2) continue;
      const expression = normalizeLearnerResponseText(fields[0] ?? '', policy.normalization);
      const result = matchExpression(expression, normalizedUser, answer, policy);
      if (result !== 'incorrect') {
        return {
          isCorrect: index === 0,
          matchKind: 'branch',
          displayAnswer,
          authoredFeedback: (fields[1] ?? '').trim(),
          branchWasClose: result === 'close',
        };
      }
    }
    return { isCorrect: false, matchKind: 'branch', displayAnswer };
  }

  if (!userAnswer) return { isCorrect: false, matchKind: 'incorrect', displayAnswer };
  for (const candidate of originalAnswer.trim().split('|').filter(Boolean)) {
    const result = matchLiteral(userAnswer, candidate, originalAnswer, policy);
    if (result !== 'incorrect') return { isCorrect: true, matchKind: result, displayAnswer };
  }
  return { isCorrect: false, matchKind: 'incorrect', displayAnswer };
}

function assessRepeatedClozeAnswer(input: ResponseAssessmentInput): ResponseAssessmentResult | undefined {
  const { originalAnswer, policy } = input;
  const words = normalizeLearnerResponseText(input.userInput, policy.normalization).split(/\s+/);
  // Each blank represents the same complete answer, which can itself be a phrase.
  for (const candidate of originalAnswer.split('|')) {
    if (!candidate.trim()) continue;
    const size = candidate.trim().split(/\s+/).length;
    if (words.length < 2 * size || words.length % size !== 0) continue;
    if (!words.every((word, index) => word === words[index % size])) continue;
    const matchKind = matchLiteral(words.slice(0, size).join(' '), candidate, originalAnswer, policy);
    if (matchKind !== 'incorrect') {
      return {
        isCorrect: true,
        matchKind,
        displayAnswer: displayResponseAnswer(originalAnswer, policy.branchingEnabled),
        repeatedClozeAnswer: true,
      };
    }
  }
  return undefined;
}

export function assessLearnerResponse(input: ResponseAssessmentInput): ResponseAssessmentResult {
  const primary = assessSingle(input.userInput.trim(), input.answer, input.originalAnswer, input.policy);
  if (input.policy.allowRepeatedClozeAnswer && primary.matchKind !== 'exact' && primary.matchKind !== 'branch') {
    const repeated = assessRepeatedClozeAnswer(input);
    if (repeated) return repeated;
  }
  if (primary.isCorrect || !input.originalAnswer) return primary;

  const concatenated = assessSingle(
    input.displayedAnswer + input.userInput,
    input.originalAnswer,
    input.originalAnswer,
    input.policy,
  );
  if (concatenated.isCorrect && concatenated.matchKind !== 'close') return concatenated;
  return assessSingle(
    `${input.displayedAnswer} ${input.userInput}`,
    input.originalAnswer,
    input.originalAnswer,
    input.policy,
  );
}
