import { expect } from 'chai';
import { Session } from 'meteor/session';
import type { UnitEngineLike } from '../../../../../common/types';
import { buildPreparedInteractionStepState } from '../../../../../../learning-components/units/shared/interactionStepAssembly';
import {
  firstNonEmptyString,
  getPreparedCardDataFromSelection,
  getStimIncorrectResponses,
  normalizeButtonOptions,
  normalizeDisplayAttribution,
  resolvePreparedMediaPath,
  resolveCardPayloadDeliverySettings,
  resolveStimMediaSource,
  shouldUseScheduleButtonTrial,
} from './cardPayloadBuilder';

describe('card payload builder helpers', function() {
  it('uses the first non-empty string candidate', function() {
    expect(firstNonEmptyString('', '  ', 'image.png', 'other.png')).to.equal('image.png');
    expect(firstNonEmptyString(null, undefined)).to.equal('');
  });

  it('resolves media source from display before legacy stimulus fields', function() {
    expect(resolveStimMediaSource({
      display: { imgSrc: 'display.png' },
      imageStimulus: 'legacy.png',
    }, 'image')).to.equal('display.png');
    expect(resolveStimMediaSource({
      audioStimulus: 'legacy.mp3',
    }, 'audio')).to.equal('legacy.mp3');
  });

  it('resolves prepared local media through the scoped asset boundary', function() {
    const calls: Array<{ source: unknown; stimuliSetId: unknown }> = [];
    const result = resolvePreparedMediaPath(
      '_cotw-map-gd-1.webp',
      'authored-map.webp',
      3,
      (source, stimuliSetId) => {
        calls.push({ source, stimuliSetId });
        return '/cdn/storage/Assets/map-asset/original/_cotw-map-gd-1.webp';
      },
    );

    expect(calls).to.deep.equal([{
      source: '_cotw-map-gd-1.webp',
      stimuliSetId: 3,
    }]);
    expect(result).to.equal('/cdn/storage/Assets/map-asset/original/_cotw-map-gd-1.webp');
  });

  it('normalizes button options and incorrect responses', function() {
    expect(normalizeButtonOptions('alpha, beta ,, gamma')).to.deep.equal(['alpha', 'beta', 'gamma']);
    expect(normalizeButtonOptions(['a', 'b'])).to.deep.equal(['a', 'b']);
    expect(getStimIncorrectResponses({
      response: { incorrectResponses: 'x, y' },
    })).to.deep.equal(['x', 'y']);
  });

  it('keeps only populated attribution fields', function() {
    expect(normalizeDisplayAttribution(
      { creatorName: ' ', sourceName: 'Source' },
      { licenseUrl: 'https://license.test' },
    )).to.deep.equal({
      sourceName: 'Source',
      licenseUrl: 'https://license.test',
    });
    expect(normalizeDisplayAttribution({ creatorName: ' ' })).to.equal(undefined);
  });

  it('uses the session surface adapter to preserve active video delivery settings', function() {
    expect(resolveCardPayloadDeliverySettings({
      baseDeliverySettings: { displayQuestionNumber: true },
      existingDeliverySettings: { videoUrl: '/video.mp4' },
      currentTdfUnit: { videosession: {} },
    })).to.deep.equal({
      displayQuestionNumber: true,
      isVideoSession: true,
      videoUrl: '/video.mp4',
    });
    expect(resolveCardPayloadDeliverySettings({
      baseDeliverySettings: { isVideoSession: true, videoUrl: '/tdf-video.mp4' },
      existingDeliverySettings: { videoUrl: '/store-video.mp4' },
      currentTdfUnit: { videosession: {} },
    })).to.deep.equal({
      isVideoSession: true,
      videoUrl: '/tdf-video.mp4',
    });
    expect(resolveCardPayloadDeliverySettings({
      baseDeliverySettings: { displayQuestionNumber: true },
      existingDeliverySettings: { videoUrl: '/video.mp4' },
      currentTdfUnit: { learningsession: {} },
    })).to.deep.equal({
      displayQuestionNumber: true,
    });
  });

  it('keeps schedule button-trial policy behind a named assessment boundary', function() {
    expect(shouldUseScheduleButtonTrial({
      currentUnit: { assessmentsession: {} },
      schedule: { isButtonTrial: true },
    })).to.equal(true);

    expect(shouldUseScheduleButtonTrial({
      currentUnit: {},
      schedule: { isButtonTrial: true },
    })).to.equal(false);

    expect(shouldUseScheduleButtonTrial({
      currentUnit: { assessmentsession: {} },
      schedule: { isButtonTrial: false },
    })).to.equal(false);
  });

  it('counts only blanks in the selected cloze prompt before rendering its underlines', async function() {
    const cluster = {
      clusterKC: 'cluster-1',
      stims: [{
        stimulusKC: 'stimulus-1',
        display: { clozeText: 'One long __________.' },
        alternateDisplays: [
          { clozeText: '___ is in France. I visited ___.' },
          { clozeText: 'Only one ___|Another ___' },
          { text: 'Ordinary ___ and ___' },
        ],
        response: { correctResponse: 'Paris' },
      }],
    };
    const settings = {
      currentTdfFile: { tdfs: { tutor: { setspec: {} } } },
      currentTdfDoc: { rawStimuliFile: { setspec: { clusters: [cluster] } } },
      currentStimuliSetId: 'set-1', clusterMapping: [0], testType: 'd',
    };
    const saved = Object.keys(settings).map(key => [key, Session.get(key)] as const);
    const engine = { findCurrentCardInfo: () => ({ whichStim: 0, clusterIndex: 0 }) } satisfies UnitEngineLike;
    try {
      for (const [key, value] of Object.entries(settings)) Session.set(key, value);
      for (const alternateDisplayIndex of [0, 1, 2, 3]) {
        const preparedState = await buildPreparedInteractionStepState(0, 0, null, { alternateDisplayIndex }, {
          stimClusters: [cluster], getCurrentTestType: () => 'd', getDeliverySettings: () => ({}),
          getStimAnswer: () => 'Paris', log: () => {},
        });
        const card = getPreparedCardDataFromSelection(engine, { clusterIndex: 0, stimIndex: 0, preparedState }, 1);
        expect(card.hasMultipleClozeBlanks).to.equal(alternateDisplayIndex === 0);
      }
    } finally {
      for (const [key, value] of saved) Session.set(key, value);
    }
  });

  it('preserves structured SPARC displays instead of flattening them to legacy prompt fields', function() {
    const originalGet = {
      currentTdfFile: Session.get('currentTdfFile'),
      currentTdfDoc: Session.get('currentTdfDoc'),
      currentStimuliSetId: Session.get('currentStimuliSetId'),
      clusterMapping: Session.get('clusterMapping'),
      testType: Session.get('testType'),
    };

    Session.set('currentTdfFile', { tdfs: { tutor: { setspec: {} } } });
    Session.set('currentStimuliSetId', 'set-1');
    Session.set('clusterMapping', [0]);
    Session.set('testType', 'd');

    const engine = {
      findCurrentCardInfo() {
        return { whichStim: 0, clusterIndex: 0 };
      },
    } satisfies UnitEngineLike;

    const sparcDisplay = {
      schema: 'tutorscript-sparc/2.0',
      nodes: [{ id: 'node-1', nodeType: 'atomic', atomType: 'text-input', value: '' }],
      response: { gradingMode: 'node-intent', scoredNodes: ['node-1'], intentByNode: [{ node: 'node-1', expected: '2' }] },
    };

    const selection = {
      clusterIndex: 0,
      stimIndex: 0,
      preparedState: {
        currentDisplay: sparcDisplay,
        currentAnswer: '',
        newExperimentState: {},
      },
    };

    const cluster = {
      clusterKC: 'cluster-1',
      stims: [{ stimulusKC: 'stimulus-1', display: sparcDisplay, correctResponse: '' }],
    };
    Session.set('currentTdfDoc', {
      rawStimuliFile: { setspec: { clusters: [cluster] } },
    });

    try {
      const result = getPreparedCardDataFromSelection(engine, selection, 1) as Record<string, unknown>;
      expect(result.currentDisplay).to.deep.equal(sparcDisplay);
    } finally {
      Session.set('currentTdfFile', originalGet.currentTdfFile);
      Session.set('currentTdfDoc', originalGet.currentTdfDoc);
      Session.set('currentStimuliSetId', originalGet.currentStimuliSetId);
      Session.set('clusterMapping', originalGet.clusterMapping);
      Session.set('testType', originalGet.testType);
    }
  });

  it('propagates an invalid mapping before a prepared card payload can be built', function() {
    const saved = {
      currentTdfFile: Session.get('currentTdfFile'),
      clusterMapping: Session.get('clusterMapping'),
    };
    Session.set('currentTdfFile', {
      stimuliSetId: 'synthetic-set',
      rawStimuliFile: { setspec: { clusters: [{ clusterKC: 'synthetic-cluster', stims: [
        { stimulusKC: 'synthetic-item', response: { correctResponse: 'answer' } },
      ] }] } },
    });
    Session.set('clusterMapping', [0, 0]);
    const engine = { findCurrentCardInfo: () => ({ whichStim: 0, clusterIndex: 0 }) } satisfies UnitEngineLike;
    try {
      expect(() => getPreparedCardDataFromSelection(engine, {
        clusterIndex: 0,
        stimIndex: 0,
        preparedState: { currentDisplay: {}, currentAnswer: 'answer', newExperimentState: {} },
      }, 1)).to.throw('Invalid cluster mapping');
    } finally {
      Session.set('currentTdfFile', saved.currentTdfFile);
      Session.set('clusterMapping', saved.clusterMapping);
    }
  });
});
