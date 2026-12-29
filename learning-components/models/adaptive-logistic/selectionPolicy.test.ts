import { strict as assert } from 'assert';
import { selectCardClosestToOptimalProbability } from './selectionPolicy';

describe('selectionPolicy', function() {
  it('selects exact endpoints when necessary and honors a midpoint threshold', function() {
    const select = (values: number[]) => selectCardClosestToOptimalProbability([{
      canUse: true, trialsSinceLastSeen: 1,
      stims: values.map((probabilityEstimate, stimulusKC) => ({ canUse: true, stimulusKC, probabilityEstimate })),
    }], [], { optimalThreshold: 0.5 });
    for (const endpoint of [0, 1]) {
      assert.deepEqual(select([endpoint]), { clusterIndex: 0, stimIndex: 0 });
      assert.deepEqual(select([endpoint, .5]), { clusterIndex: 0, stimIndex: 1 });
    }
  });

  it('falls back to stim parameters when optimalThreshold is zero', function() {
    const result = selectCardClosestToOptimalProbability(
      [
        {
          canUse: true,
          trialsSinceLastSeen: 3,
          stims: [
            {
              canUse: true,
              stimulusKC: 1,
              parameter: [0, 0.7],
              probabilityEstimate: 0.7,
            },
          ],
        },
      ],
      [],
      { optimalThreshold: 0, forceSpacing: false },
    );

    assert.deepEqual(result, { clusterIndex: 0, stimIndex: 0 });
  });

  it('skips SPARC model-practice-only targets during trial selection', function() {
    const result = selectCardClosestToOptimalProbability(
      [
        {
          canUse: true,
          trialsSinceLastSeen: 3,
          stims: [
            {
              canUse: true,
              stimulusKC: 'fractions.lcd',
              modelPracticeOnly: true,
              parameter: [0, 0.8],
              probabilityEstimate: 0.8,
            },
            {
              canUse: true,
              stimulusKC: 1,
              parameter: [0, 0.7],
              probabilityEstimate: 0.7,
            },
          ],
        },
      ],
      [],
      { optimalThreshold: 0, forceSpacing: false },
    );

    assert.deepEqual(result, { clusterIndex: 0, stimIndex: 1 });
  });
});
