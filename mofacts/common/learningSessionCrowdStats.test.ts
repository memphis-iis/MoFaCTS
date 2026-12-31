import { expect } from 'chai';
import {
  applyStimulusCrowdStatsToCards,
  collectStimulusIdentitiesForCrowdStats,
} from '../../learning-components/models/adaptive-logistic/stimulusCrowdStatsModel';
import { calculateSingleProbability } from '../../learning-components/models/adaptive-logistic/probabilityCalculation';
import { applyAnswerUpdate } from '../../learning-components/models/adaptive-logistic/answerUpdates';

describe('learning-session crowd stats integration', function() {
  it('collects each stimulus KC once for the startup batch read', function() {
    const stimulusKCs = collectStimulusIdentitiesForCrowdStats([
      { stims: [{ stimuliSetId: 1, stimulusKC: 1001 }, { stimuliSetId: 1, stimulusKC: 1002 }] },
      { stims: [{ stimuliSetId: 1, stimulusKC: 1001 }, { stimuliSetId: 2, stimulusKC: '1003' }] },
    ]);

    expect(stimulusKCs).to.deep.equal([
      { stimuliSetId: 1, stimulusKC: 1001 },
      { stimuliSetId: 1, stimulusKC: 1002 },
      { stimuliSetId: 2, stimulusKC: '1003' },
    ]);
  });

  it('attaches returned crowd counts and uses zeros for missing aggregate rows', function() {
    const cards = [{
      stims: [
        { stimuliSetId: 1, stimulusKC: 1001 },
        { stimuliSetId: 1, stimulusKC: 1002 },
      ],
    }];

    applyStimulusCrowdStatsToCards({
      cards,
      crowdStats: [{
        stimuliSetId: 1,
        stimulusKC: 1001,
        correctCount: 3,
        incorrectCount: 2,
        totalCount: 5,
      }],
    });

    expect(cards[0]!.stims[0]).to.deep.include({
      crowdStimSuccessCount: 3,
      crowdStimFailureCount: 2,
      crowdStimTotalTests: 5,
    });
    expect(cards[0]!.stims[1]).to.deep.include({
      crowdStimSuccessCount: 0,
      crowdStimFailureCount: 0,
      crowdStimTotalTests: 0,
    });
  });

  it('rejects malformed aggregate totals instead of using them in probability calculations', function() {
    expect(() => applyStimulusCrowdStatsToCards({
      cards: [{ stims: [{ stimuliSetId: 1, stimulusKC: 1001 }] }],
      crowdStats: [{
        stimuliSetId: 1,
        stimulusKC: 1001,
        correctCount: 3,
        incorrectCount: 2,
        totalCount: 6,
      }],
    })).to.throw('totalCount must equal correctCount + incorrectCount');
  });

  it('exposes local stimulus crowd counts to custom probability functions', function() {
    let observedP: any = null;

    const result = calculateSingleProbability({
      cardProbabilities: {
        numQuestionsAnswered: 0,
        numCorrectAnswers: 0,
        responses: {
          answer: {
            priorCorrect: 0,
            priorIncorrect: 0,
            outcomeStack: [],
            lastSeen: 0,
            priorStudy: 0,
            timeHistory: [],
          },
        },
        cards: [{
          priorCorrect: 0,
          priorIncorrect: 0,
          priorStudy: 0,
          lastSeen: 0,
          firstSeen: 0,
          otherPracticeTime: 0,
          timeHistory: [],
          previousCalculatedProbabilities: [],
          outcomeStack: [],
          stims: [{
            priorCorrect: 1,
            priorIncorrect: 2,
            priorStudy: 0,
            lastSeen: 0,
            firstSeen: 0,
            otherPracticeTime: 0,
            timeHistory: [],
            previousCalculatedProbabilities: [],
            outcomeStack: [],
            crowdStimSuccessCount: 7,
            crowdStimFailureCount: 5,
            crowdStimTotalTests: 12,
          }],
        }],
      },
      cardIndex: 0,
      stimIndex: 0,
      sequenceIndex: 0,
      stimCluster: {
        stims: [{
          correctResponse: 'Answer',
          params: '0,.7',
        }],
      },
      probabilityFunction: (p) => {
        observedP = p;
        p.probability = 0.5;
        return p;
      },
      deliverySettings: {},
      overallOutcomeHistory: [],
      overallStudyHistory: [],
      getDisplayAnswerText: (answer) => String(answer),
      normalizeResponseText: (answer) => answer.toLowerCase(),
      legacyFloat: (value) => Number(value),
      log() {},
      nowMs: 2_000,
    });

    expect(result.probability).to.equal(0.5);
    expect(observedP).to.deep.include({
      crowdStimSuccessCount: 7,
      crowdStimFailureCount: 5,
      crowdStimTotalTests: 12,
      crowdStimLogit: Math.log(8/6),
    });
  });

  it('adds the current learner answer to crowd counts only in local session state', function() {
    const cardProbabilities = {
      numQuestionsAnswered: 0,
      numQuestionsAnsweredCurrentSession: 0,
      numCorrectAnswers: 0,
      responses: {
        answer: {
          priorCorrect: 0,
          allTimeCorrect: 0,
          allTimeIncorrect: 0,
          priorIncorrect: 0,
          outcomeStack: [],
          timeHistory: [],
        },
      },
      cards: [{
        firstSeen: 0,
        lastSeen: 0,
        timeHistory: [],
        priorCorrect: 0,
        allTimeCorrect: 0,
        allTimeIncorrect: 0,
        priorIncorrect: 0,
        outcomeStack: [],
        stims: [{
          firstSeen: 0,
          lastSeen: 0,
          timeHistory: [],
          priorCorrect: 0,
          priorIncorrect: 0,
          curSessionPriorCorrect: 0,
          curSessionPriorIncorrect: 0,
          allTimeCorrect: 0,
          allTimeIncorrect: 0,
          totalPracticeDuration: 0,
          allTimeTotalPracticeDuration: 0,
          timesSeen: 0,
          crowdStimSuccessCount: 3,
          crowdStimFailureCount: 2,
          crowdStimTotalTests: 5,
          outcomeStack: [],
        }],
      }],
    };

    const observation = {
      cardProbabilities,
      cards: cardProbabilities.cards,
      selectedClusterIndex: 0,
      currentStimIndex: 0,
      whichStim: 0,
      practiceTime: 1000,
      timestamp: 2000,
      wasCorrect: true,
      testType: 'd',
      answerText: 'answer',
      onMissingResponseMetrics() {},
    };
    const before = structuredClone(cardProbabilities);
    expect(() => applyAnswerUpdate({
      ...observation, updatePerformance: () => { throw new Error('synthetic performance failure'); },
    })).to.throw('synthetic performance failure');
    expect(cardProbabilities).to.deep.equal(before);
    applyAnswerUpdate(observation);
    expect(cardProbabilities.cards[0]!.timeHistory).to.deep.equal([2000]);
    expect(cardProbabilities.responses.answer.outcomeStack).to.deep.equal([1]);
    expect(cardProbabilities.cards[0]!.stims[0]).to.deep.include({
      crowdStimSuccessCount: 4,
      crowdStimFailureCount: 2,
      crowdStimTotalTests: 6,
      curSessionPriorCorrect: 1,
    });
    expect(cardProbabilities.numQuestionsAnsweredCurrentSession).to.equal(1);
    expect(cardProbabilities.cards[0]!.lastSeen).to.equal(2000);
    expect(cardProbabilities.cards[0]!.stims[0]!.lastSeen).to.equal(2000);
    applyAnswerUpdate({ ...observation, wasCorrect: false, timeout: true });
    expect(cardProbabilities.cards[0]!.stims[0]).to.deep.include({
      curSessionPriorIncorrect: 1, crowdStimSuccessCount: 4, crowdStimFailureCount: 2, crowdStimTotalTests: 6,
    });
    expect(cardProbabilities.responses.answer.outcomeStack).to.deep.equal([1, 0]);
  });

  it('does not add study trials to transient crowd counts', function() {
    const cardProbabilities = {
      numQuestionsAnswered: 0,
      numQuestionsAnsweredCurrentSession: 0,
      numCorrectAnswers: 0,
      responses: {},
      cards: [{
        firstSeen: 0,
        lastSeen: 0,
        timeHistory: [],
        stims: [{
          firstSeen: 0,
          lastSeen: 0,
          timeHistory: [],
          totalPracticeDuration: 0,
          allTimeTotalPracticeDuration: 0,
          timesSeen: 0,
          crowdStimSuccessCount: 3,
          crowdStimFailureCount: 2,
          crowdStimTotalTests: 5,
        }],
      }],
    };

    applyAnswerUpdate({
      cardProbabilities,
      cards: cardProbabilities.cards,
      selectedClusterIndex: 0,
      currentStimIndex: 0,
      whichStim: 0,
      practiceTime: 1000,
      timestamp: 2000,
      wasCorrect: true,
      testType: 's',
      answerText: 'answer',
      onMissingResponseMetrics() {},
    });

    expect(cardProbabilities.cards[0]!.stims[0]).to.deep.include({
      crowdStimSuccessCount: 3,
      crowdStimFailureCount: 2,
      crowdStimTotalTests: 5,
      timesSeen: 1,
    });
    expect(cardProbabilities.numQuestionsAnsweredCurrentSession).to.equal(0);
  });
});
