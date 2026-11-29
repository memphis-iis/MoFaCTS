import { strict as assert } from 'node:assert';
import { collectSparcProgressiveNodeOperations } from '../../trial-displays/sparc/sparcProgressiveNodes';
import { commitSparcTrialDisplayAutoTutorRules } from './sparcTrialDisplayRuntimeBridge';
import type { SparcTrialDisplay } from '../../trial-displays/sparc/SparcTrialDisplayAdapter';
import type { CanonicalHistoryRecord } from '../../runtime/historyEnvelope';
import type { SparcWorkingMemoryFact } from './sparcSessionContracts';

function fact(factType: string, slots: Record<string, unknown>): SparcWorkingMemoryFact {
  return { factType, slots };
}

function dialogueDisplay(): SparcTrialDisplay {
  return {
    pageKey: 'dialogue-doc',
    schema: 'tutorscript-sparc/2.0',
    unitType: 'sparc-autotutor-dialogue',
    instructionalController: {
      adapterId: 'sparc-autotutor-v1',
      policyId: 'progressive-scaffolding-v1',
      policyVersion: 1,
      parameters: { minimumProgress: 0.05 },
    },
    nodes: [{
      id: 'dialogue-thread',
      nodeType: 'group',
      groupType: 'dialogue-thread',
      children: [{
        id: 'opening-tutor-message',
        nodeType: 'atomic',
        atomType: 'dialogue-utterance',
        speaker: 'tutor',
        value: 'Tell me about the topic.',
      }],
    }, {
      id: 'learner-response-input',
      nodeType: 'atomic',
      atomType: 'text-input',
      value: '',
    }, {
      id: 'learner-response-submit',
      nodeType: 'atomic',
      atomType: 'button',
      label: 'Submit',
      value: 'submit',
    }],
    workingMemoryFacts: [
      fact('controller.targetSelectionPolicy', {
        policy: 'kc-graph-priority',
        coverageThreshold: 0.8,
      }),
      fact('kcGraph.node', { clusterKC: 'kc-a', centrality: 0.1 }),
      fact('kcGraph.node', { clusterKC: 'kc-b', centrality: 0.8 }),
      fact('kcGraph.relationship', { sourceClusterKC: 'kc-a', targetClusterKC: 'kc-b', strength: 0.9 }),
      fact('kcGraph.relationship', { sourceClusterKC: 'kc-b', targetClusterKC: 'kc-a', strength: 0.9 }),
    ],
    autoTutorTargets: {
      expectations: [{
        clusterKC: 'kc-a',
        text: 'Return to the first idea.',
      }, {
        clusterKC: 'kc-b',
        text: 'Use the second idea.',
      }],
      misconceptions: [],
    },
    clusterTargets: [{
      clusterIndex: 0,
      clusterKC: 'kc-a',
    }, {
      clusterIndex: 1,
      clusterKC: 'kc-b',
    }],
  };
}

describe('SPARC trial display controller dialogue bridge', function() {
  it('resumes a failed provider turn under its original submission identity even after a new login attempt', async () => {
    const accepted = new Map<string, CanonicalHistoryRecord>();
    const params = {
      core: { TDFId: 'tdf', userId: 'u', sessionID: 'original', levelUnit: 0 }, pageKey: 'dialogue-doc', display: dialogueDisplay(),
      result: { submittedNodes: { 'learner-response-input': 'My answer' }, triggeredBy: 'learner-response-submit', timestamp: 1000 },
      priorHistoryRecords: [] as CanonicalHistoryRecord[], scoreLearnerResponse: () => ({}),
      history: { writeCanonicalHistory: async (record: CanonicalHistoryRecord) => {
        const id = (record.sparc as { stateTransition: { transitionId: string } }).stateTransition.transitionId;
        const key = `${record.sessionID}:${id}`;
        if (accepted.has(key)) assert.deepEqual(record, accepted.get(key));
        accepted.set(key, record);
      } },
    };
    await assert.rejects(commitSparcTrialDisplayAutoTutorRules({ ...params, generateTutorUtterance: () => { throw new Error('Provider unavailable'); } }), /Provider unavailable/);
    assert.equal(accepted.size, 1);
    const result = await commitSparcTrialDisplayAutoTutorRules({ ...params,
      core: { ...params.core, sessionID: 'resumed' }, result: { ...params.result, timestamp: 9000 },
      priorHistoryRecords: [...accepted.values()], generateTutorUtterance: () => 'Continue.',
    });
    assert.equal(result.event.time, 1000);
    assert.equal(accepted.size, 2);
    assert.ok([...accepted.values()].every(record => record.sessionID === 'original'));
  });
  it('commits one scored dialogue submit through ordinary SPARC history', async function() {
    const historyRecords: CanonicalHistoryRecord[] = [];
    const display = dialogueDisplay();
    let scorerLearnerText = '';
    let scorerProblemStatement = '';
    let generatorTargetId = '';
    let generatorProblemStatement = '';

    const result = await commitSparcTrialDisplayAutoTutorRules({
      core: {
        TDFId: 'tdf-1',
        sessionID: 'session-1',
        levelUnit: 2,
        userId: 'user-1',
      },
      pageKey: 'dialogue-doc',
      display,
      result: {
        submittedNodes: {
          'learner-response-input': 'Here is my partial answer.',
          'learner-response-submit': 'submit',
        },
        triggeredBy: 'learner-response-submit',
        timestamp: 1234,
      },
      priorHistoryRecords: [],
      candidateOptions: {
        anchorClusterKC: 'kc-a',
      },
      scoreLearnerResponse: ({ learnerText, problemStatement }) => {
        scorerLearnerText = learnerText;
        scorerProblemStatement = problemStatement;
        return {
          learningTargetScores: [{
            clusterKC: 'kc-a',
            coverage: 0.2,
          }, {
            clusterKC: 'kc-b',
            coverage: 0.1,
          }],
        };
      },
      generateTutorUtterance: (request) => {
        generatorTargetId = request.targetId;
        generatorProblemStatement = request.problemStatement;
        return request.contentTexts[0]!;
      },
      history: {
        async writeCanonicalHistory(historyRecord) {
          historyRecords.push(historyRecord);
        },
      },
    });

    assert.equal(scorerLearnerText, 'Here is my partial answer.');
    assert.equal(scorerProblemStatement, 'Tell me about the topic.');
    assert.equal(generatorProblemStatement, scorerProblemStatement);
    assert.equal(result.learnerText, 'Here is my partial answer.');
    assert.equal(result.event.source.nodeId, 'learner-response-input');
    assert.equal(generatorTargetId, 'kc-b');
    assert.equal(result.dialogueTurn.utteranceRequest?.action, 'pump');
    assert.equal(historyRecords.length, 2);
    assert.equal(historyRecords[1]?.action, 'sparc-dialogue-turn');

    const operations = collectSparcProgressiveNodeOperations([
      result.dialogueTurn.transition,
    ]);
    assert.deepEqual(operations.map((operation) => operation.type), ['append-node', 'insert-node']);
    assert.deepEqual(
      operations.flatMap((operation) => ('node' in operation ? [operation.node.speaker] : [])),
      ['learner', 'tutor'],
    );
  });

  it('resumes from prior SPARC dialogue history without redoing completed-turn LLM work', async function() {
    const historyRecords: CanonicalHistoryRecord[] = [];
    const display = dialogueDisplay();

    await commitSparcTrialDisplayAutoTutorRules({
      core: {
        TDFId: 'tdf-1',
        sessionID: 'session-1',
        levelUnit: 2,
        userId: 'user-1',
      },
      pageKey: 'dialogue-doc',
      display,
      result: {
        submittedNodes: {
          'learner-response-input': 'Here is my partial answer.',
          'learner-response-submit': 'submit',
        },
        triggeredBy: 'learner-response-submit',
        timestamp: 1234,
      },
      priorHistoryRecords: [],
      candidateOptions: {
        anchorClusterKC: 'kc-a',
      },
      scoreLearnerResponse: () => ({
        learningTargetScores: [{
          clusterKC: 'kc-a',
          coverage: 0.2,
        }, {
          clusterKC: 'kc-b',
          coverage: 0.1,
        }],
      }),
      generateTutorUtterance: (request) => request.contentTexts[0]!,
      history: {
        async writeCanonicalHistory(historyRecord) {
          historyRecords.push(historyRecord);
        },
      },
    });

    let secondScorerCalls = 0;
    let secondGeneratorCalls = 0;
    const _secondTurn = await commitSparcTrialDisplayAutoTutorRules({
      core: {
        TDFId: 'tdf-1',
        sessionID: 'session-1',
        levelUnit: 2,
        userId: 'user-1',
      },
      pageKey: 'dialogue-doc',
      display,
      result: {
        submittedNodes: {
          'learner-response-input': 'Another answer for the next turn.',
          'learner-response-submit': 'submit',
        },
        triggeredBy: 'learner-response-submit',
        timestamp: 2234,
      },
      priorHistoryRecords: historyRecords,
      candidateOptions: {
        anchorClusterKC: 'kc-b',
      },
      scoreLearnerResponse: ({ replayState }) => {
        secondScorerCalls += 1;
        assert.equal(replayState.transitions.some((transition) => transition.transitionId.endsWith(':dialogue-turn')), true);
        assert.equal(replayState.traceSteps.length, 0);
        return {
          learningTargetScores: [{
            clusterKC: 'kc-b',
            coverage: 0.9,
          }],
        };
      },
      generateTutorUtterance: (request) => {
        secondGeneratorCalls += 1;
        return request.contentTexts[0]!;
      },
      history: {
        async writeCanonicalHistory(historyRecord) {
          historyRecords.push(historyRecord);
        },
      },
    });

    assert.equal(secondScorerCalls, 1);
    assert.equal(secondGeneratorCalls, 1);
    assert.equal(historyRecords.length, 4);
    assert.equal(historyRecords.filter((record) => record.action === 'sparc-dialogue-turn').length, 2);
    assert.equal(historyRecords.filter((record) => record.action === 'sparc-production-rule-trace').length, 0);
  });

  it('rejects ambiguous dialogue submits instead of guessing a learner response', async function() {
    await assert.rejects(
      () => commitSparcTrialDisplayAutoTutorRules({
        core: {
          TDFId: 'tdf-1',
          sessionID: 'session-1',
          levelUnit: 2,
          userId: 'user-1',
        },
        pageKey: 'dialogue-doc',
        display: dialogueDisplay(),
        result: {
          submittedNodes: {
            'learner-response-submit': 'submit',
          },
          triggeredBy: 'learner-response-submit',
          timestamp: 1234,
        },
        priorHistoryRecords: [],
        scoreLearnerResponse: () => ({}),
        generateTutorUtterance: () => 'Tutor message.',
        history: {
          async writeCanonicalHistory() {},
        },
      }),
      /SPARC dialogue submit requires exactly one answerable submitted node; found 0/,
    );
  });

  it('rejects a dialogue display without an authored problem statement before scoring', async function() {
    const display = dialogueDisplay();
    const opening = (display.nodes?.[0] as { children?: Array<{ value?: unknown }> }).children?.[0];
    if (opening) opening.value = '   ';
    let scorerCalls = 0;

    await assert.rejects(
      () => commitSparcTrialDisplayAutoTutorRules({
        core: {
          TDFId: 'tdf-1',
          sessionID: 'session-1',
          levelUnit: 2,
          userId: 'user-1',
        },
        pageKey: 'dialogue-doc',
        display,
        result: {
          submittedNodes: {
            'learner-response-input': 'A learner answer.',
            'learner-response-submit': 'submit',
          },
          triggeredBy: 'learner-response-submit',
          timestamp: 1234,
        },
        priorHistoryRecords: [],
        scoreLearnerResponse: () => {
          scorerCalls += 1;
          return {};
        },
        generateTutorUtterance: () => 'Tutor message.',
        history: {
          async writeCanonicalHistory() {},
        },
      }),
      /opening-tutor-message\.value problem statement/,
    );
    assert.equal(scorerCalls, 0);
  });
});
