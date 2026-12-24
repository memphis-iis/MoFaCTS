import assert from 'node:assert/strict';
import { applyPreparedInteractionStepState, buildPreparedInteractionStepState, hasMultipleClozeBlanks } from './interactionStepAssembly';

describe('practice cloze blanks', function() {
  it('counts the same separate underscore runs as the rendered question', async function() {
    for (const [prompt, count] of [
      ['No blanks.', 0], ['One __________.', 1], ['_ and __.', 2], ['___ and ______.', 2], ['___, ___, ___.', 3],
    ] as const) {
      const state = await buildPreparedInteractionStepState(0, 0, null, {}, {
        stimClusters: [{ stims: [{ display: { clozeText: prompt } }] }],
        getCurrentTestType: () => 'd', getDeliverySettings: () => ({}), getStimAnswer: () => 'Paris', log: () => {},
      });
      const { clozeText } = state.currentDisplay as { clozeText: string };
      assert.equal(clozeText.match(/<u>/g)?.length ?? 0, count);
      assert.equal(hasMultipleClozeBlanks(prompt), count > 1);
    }
  });
});

describe('applyPreparedInteractionStepState', function() {
  it('writes the prepared current answer through the named runtime capability', function() {
    const sessionWrites: Record<string, unknown> = {};
    let runtimeCurrentAnswer: string | undefined;

    const newExperimentState = applyPreparedInteractionStepState({
      cardIndex: 0,
      whichStim: 0,
      probFunctionParameters: undefined,
      currentAnswer: 'alpha',
      originalDisplay: { text: 'Alpha?' },
      currentDisplay: { text: 'Alpha?' },
      newExperimentState: {
        originalQuestion: 'Alpha?',
        currentAnswer: 'alpha',
      },
    }, {
      setSessionValue(key, value) {
        sessionWrites[key] = value;
      },
      setCurrentAnswer(value) {
        runtimeCurrentAnswer = value;
      },
      setAlternateDisplayIndex() {},
      setOriginalQuestion() {},
    });

    assert.equal(sessionWrites.currentAnswer, 'alpha');
    assert.equal(runtimeCurrentAnswer, 'alpha');
    assert.deepEqual(newExperimentState, {
      originalQuestion: 'Alpha?',
      currentAnswer: 'alpha',
    });
  });
  it('reports the specific missing saved question group or question', async function() {
    const deps = { stimClusters: [{ stims: [{}] }], getCurrentTestType: () => 'd', getDeliverySettings: () => ({}), getStimAnswer: () => '', log: () => {} };
    await assert.rejects(() => buildPreparedInteractionStepState(1, 0, null, {}, deps), /saved question group 1 does not exist/);
    await assert.rejects(() => buildPreparedInteractionStepState(0, 1, null, {}, deps), /saved question 1 does not exist/);
  });

});
