import assert from 'node:assert/strict';
import { collectCurrentStimulusAnswers } from '../tdf/runtimeStimulusInterpretation';
import {
  assessLearnerResponse,
  buildClozeStudy,
  displayResponseAnswer,
  type ResponseAssessmentPolicy,
} from './responseAssessment';

const basePolicy: ResponseAssessmentPolicy = {
  branchingEnabled: true,
  allowPhoneticMatching: false,
  checkOtherAnswers: false,
  editDistanceThreshold: 0,
};

function assess(overrides: Partial<Parameters<typeof assessLearnerResponse>[0]> = {}) {
  return assessLearnerResponse({
    userInput: 'Paris',
    answer: 'Paris',
    originalAnswer: 'Paris',
    displayedAnswer: '',
    policy: basePolicy,
    ...overrides,
  });
}

describe('response assessment contract', function() {
  const clozePolicy = { ...basePolicy, allowRepeatedClozeAnswer: true };

  it('rejects repetitions by default and mixed answers even for a multi-blank cloze', function() {
    for (const userInput of ['Paris Paris', 'Paris Paris Paris', 'Paris London', 'not Paris']) {
      assert.equal(assess({ userInput }).isCorrect, false);
    }
    for (const userInput of ['Paris London', 'not Paris', 'not Paris Paris', 'Paris no Paris', 'London London', 'ParisParis']) {
      assert.equal(assess({ userInput, policy: clozePolicy }).isCorrect, false);
    }
  });

  it('accepts two or more complete copies of one cloze answer and flags only those for a reminder', function() {
    for (const userInput of ['Paris paris', 'Paris   Paris Paris', 'Paris Paris Paris Paris Paris']) {
      const result = assess({ userInput, policy: clozePolicy });
      assert.equal(result.isCorrect, true);
      assert.equal(result.repeatedClozeAnswer, true);
    }
    const answer = 'NYC|New York';
    const check = (userInput: string) => assess({ userInput, answer, originalAnswer: answer, policy: clozePolicy });
    for (const userInput of ['New York New York', 'New York New York New York', 'NYC NYC']) {
      assert.equal(check(userInput).repeatedClozeAnswer, true);
    }
    assert.equal(check('NYC New York').isCorrect, false);
    assert.equal(check('New York New').isCorrect, false);
    assert.equal(check('New York').repeatedClozeAnswer, undefined);
    const literal = assess({ userInput: 'had had', answer: 'had had', originalAnswer: 'had had', policy: clozePolicy });
    assert.equal(literal.isCorrect, true);
    assert.equal(literal.repeatedClozeAnswer, undefined);
  });

  it('keeps normalization, authored alternatives, and branch feedback intact on multi-blank cloze trials', function() {
    assert.equal(assess({ userInput: 'Paris paris', policy: { ...clozePolicy, normalization: { caseSensitive: true } } }).isCorrect, false);
    const cafe = { userInput: 'café cafe', answer: 'café', originalAnswer: 'café' };
    assert.equal(assess({ ...cafe, policy: clozePolicy }).isCorrect, true);
    assert.equal(assess({ ...cafe, policy: { ...clozePolicy, normalization: { accentSensitive: true } } }).isCorrect, false);
    const fuzzy = { ...clozePolicy, editDistanceThreshold: 0.75 };
    assert.equal(assess({ userInput: 'Pari Pari', policy: fuzzy }).matchKind, 'close');
    assert.equal(assess({
      userInput: 'Pari Pari',
      policy: { ...fuzzy, checkOtherAnswers: true, otherAnswers: ['Pari'] },
    }).isCorrect, false);
    const branch = '^Paris$~Yes;.*~Try again';
    const result = assess({ userInput: 'Paris Paris', answer: branch, originalAnswer: branch, policy: clozePolicy });
    assert.equal(result.authoredFeedback, 'Try again');
    assert.equal(result.repeatedClozeAnswer, undefined);
  });

  it('protects case-sensitive authored answers from a fuzzy match to another item', function() {
    const otherAnswers = collectCurrentStimulusAnswers([{ correctResponse: 'Mars' }, { correctResponse: 'Mare|Horse' }]);
    const policy = { ...basePolicy, checkOtherAnswers: true, editDistanceThreshold: 0.7, normalization: { caseSensitive: true }, otherAnswers };
    assert.equal(assess({ userInput: 'Mare', answer: 'Mars', originalAnswer: 'Mars', policy }).isCorrect, false);
    assert.equal(assess({ userInput: 'Mars', answer: 'Mars', originalAnswer: 'Mars', policy }).isCorrect, true);
  });

  it('assesses literal alternatives without treating them as regex syntax', function() {
    assert.deepEqual({ ...assess({ userInput: 'City of Light', answer: 'Paris|City of Light', originalAnswer: 'Paris|City of Light' }), displayAnswer: undefined }, {
      isCorrect: true,
      matchKind: 'exact',
      displayAnswer: undefined,
    });
    assert.equal(displayResponseAnswer('Paris|City of Light', true), 'Paris');
  });

  it('keeps authored branch feedback and correctness separate', function() {
    const correct = assess({
      userInput: 'four',
      answer: 'four|4~Correct branch;five~That is one too many',
      originalAnswer: 'four|4~Correct branch;five~That is one too many',
    });
    assert.equal(correct.isCorrect, true);
    assert.equal(correct.matchKind, 'branch');
    assert.equal(correct.authoredFeedback, 'Correct branch');
    const incorrect = assess({
      userInput: 'five',
      answer: 'four|4~Correct branch;five~That is one too many',
      originalAnswer: 'four|4~Correct branch;five~That is one too many',
    });
    assert.equal(incorrect.isCorrect, false);
    assert.equal(incorrect.matchKind, 'branch');
    assert.equal(incorrect.authoredFeedback, 'That is one too many');
  });

  it('supports edit-distance and phonetic policies explicitly', function() {
    assert.equal(assess({
      userInput: 'Pari',
      policy: { ...basePolicy, editDistanceThreshold: 0.75 },
    }).matchKind, 'close');
    assert.equal(assess({
      userInput: 'Smith',
      answer: 'Smyth',
      originalAnswer: 'Smyth',
      policy: {
        ...basePolicy,
        editDistanceThreshold: 0.99,
        allowPhoneticMatching: true,
        phoneticMatch: () => true,
      },
    }).matchKind, 'phonetic');
  });

  it('rejects a close match that exactly names another authored answer', function() {
    const result = assess({
      userInput: 'Part',
      policy: {
        ...basePolicy,
        editDistanceThreshold: 0.7,
        checkOtherAnswers: true,
        otherAnswers: ['Paris', 'Part'],
      },
    });
    assert.equal(result.isCorrect, false);
    assert.equal(result.matchKind, 'incorrect');
  });

  it('preserves case and accent policy and cloze rendering', function() {
    assert.equal(assess({ userInput: 'cafe', answer: 'Café', originalAnswer: 'Café' }).isCorrect, true);
    assert.equal(assess({
      userInput: 'cafe',
      answer: 'Café',
      originalAnswer: 'Café',
      policy: { ...basePolicy, normalization: { accentSensitive: true } },
    }).isCorrect, false);
    assert.equal(buildClozeStudy('The answer is ___.', 'Paris|City of Light', true), 'The answer is Paris.');
  });
});
