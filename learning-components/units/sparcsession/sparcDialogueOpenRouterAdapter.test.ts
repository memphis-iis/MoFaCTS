import { strict as assert } from 'node:assert';
import { createSparcDialogueOpenRouterAdapter, type SparcDialogueAdapterRuntime } from './sparcDialogueOpenRouterAdapter';
import { requireActiveSparcMoveDefinition } from './sparcMoveDefinitions';
import type { SparcUtteranceRequest } from './sparcUtteranceRequest';
import type { SparcWorkingMemoryFact } from './sparcSessionContracts';
import type { SparcTrialDisplayDialogueTurnScorer } from './sparcTrialDisplayRuntimeBridge';
import { createEmptySparcReplayState } from './sparcStateReplay';
import { normalizeEmbeddingVector } from '../../runtime/vectorSimilarity';
import type { SparcOrientationRequest } from './sparcTurnOrientation';
import { primitiveContext } from './sparcMoveLibrary';
import { instructionalNeed } from './sparcMoveLibrary';
import { parseSparcPersonas } from '../../runtime/sparcPersonas';

function injectedRuntime(overrides: Partial<SparcDialogueAdapterRuntime> = {}): SparcDialogueAdapterRuntime {
  const unavailable = async () => { throw new Error('Unexpected external operation in SPARC domain test'); };
  return {
    callResolvedJson: unavailable,
    callGeneratedJson: unavailable,
    loadNormalizedAssessmentVectors: unavailable,
    generateImage: unavailable,
    resolveVisual: unavailable,
    realizePrimitive: unavailable,
    summarizeCitation: citation => ({ quoteCharacters: typeof citation.quote === 'string' ? citation.quote.length : 0 }),
    log: () => undefined,
    reportCitationMismatch: () => undefined,
    imageDisplayWidth: { minDisplayWidth: 240, maxDisplayWidth: 640 },
    ...overrides,
  };
}

function instructionRequest(): SparcUtteranceRequest {
  const definition = requireActiveSparcMoveDefinition('instruction.dynamic.explanation-question.text');
  return { problemStatement: 'A fixed annual interest rate applies to the accumulated balance.',
    targetType: 'learningTarget', targetId: 'kc-0', action: definition.moveId,
    contentTexts: ['Interest applies to principal and accumulated interest.'],
    targetContent: { clusterKC: 'kc-0', text: 'Interest applies to principal and accumulated interest.' },
    selectedAction: { snapshotId: 'synthetic-event', targetType: 'learningTarget', clusterKC: 'kc-0', action: definition.moveId },
    moveDefinition: definition, responseModifiers: [] };
}

function scoreContext(): Parameters<SparcTrialDisplayDialogueTurnScorer>[0] {
  const expectations = Array.from({ length: 5 }, (_, index) => ({ clusterKC: `kc-${index}`, text: `Expectation ${index}` }));
  const misconceptions = Array.from({ length: 6 }, (_, index) => ({ id: `mis-${index}`, text: `Misconception ${index}` }));
  const facts: SparcWorkingMemoryFact[] = [
    { factType: 'instructional.activeCycle', slots: { targetKind: 'expectation', targetId: 'kc-0', status: 'active' } },
    ...expectations.slice(1).map((target, index) => ({ factType: 'kcGraph.relationship', slots: {
      sourceClusterKC: 'kc-0', targetClusterKC: target.clusterKC, strength: .9 - index * .1,
    } })),
  ];
  return { document: { id: 'synthetic-page', schemaVersion: 2, autoTutorTargets: { expectations, misconceptions }, workingMemoryFacts: facts,
      root: { id: 'root', kind: 'document' } },
    display: { nodes: [], instructionalController: { policyId: 'dynamic-instruction-agent-v2' }, autoTutorTargets: { expectations, misconceptions } },
    result: { submittedNodes: {}, timestamp: 1 },
    event: { eventId: 'synthetic-response', type: 'response-submitted', source: { pageKey: 'synthetic-page', nodeId: 'response' }, time: 1 },
    problemStatement: 'Synthetic assessment context', learnerText: 'Private learner contribution.', replayState: createEmptySparcReplayState() };
}

describe('SPARC dialogue domain adapter with explicit runtime dependencies', () => {
  for (const format of ['text', 'cloze']) it('saves the ' + format + ' reference answer in the one question call', async () => {
    const moveDefinition = requireActiveSparcMoveDefinition('instruction.dynamic.question.' + format);
    const question = format === 'cloze' ? 'Interest applies to the _____ balance.' : 'Which balance earns interest?';
    const referenceAnswer = format === 'cloze' ? 'accumulated' : 'The entire accumulated balance.';
    const outputs: unknown[] = [];
    let calls = 0;
    const adapter = createSparcDialogueOpenRouterAdapter({}, injectedRuntime({
      async callGeneratedJson(request, operation) {
        calls++;
        assert.equal(operation, 'question');
        assert.deepEqual(request.intent.schema?.required, ['tutorMessage', 'referenceAnswer']);
        return { parsedContent: { tutorMessage: question, referenceAnswer } };
      },
    }));
    const result = await adapter.generateTutorUtterance({ ...instructionRequest(), moveDefinition, action: moveDefinition.moveId,
      onInstructionComponent: async (kind, text, _figure, details) => { outputs.push({ kind, text, details }); } });
    assert.equal(calls, 1);
    assert.deepEqual(outputs, [{ kind: 'question', text: question, details: { referenceAnswer } }]);
    assert.ok(typeof result === 'object' && 'referenceAnswer' in result && result.referenceAnswer === referenceAnswer);
  });
  it('generates feedback and evaluates each new answer without using the configured library', async () => {
    const forbidden = async () => { throw new Error('Answer-specific output entered the library'); };
    const feedbackInputs: string[] = [];
    let evaluations = 0;
    const adapter = createSparcDialogueOpenRouterAdapter({ tdfId: 'lesson', sessionId: 'provider',
      moveLibrary: { lookup: forbidden, publish: forbidden } }, injectedRuntime({
      realizePrimitive: forbidden,
      async callGeneratedJson(request) {
        feedbackInputs.push(JSON.stringify(request.messages));
        return { parsedContent: { tutorMessage: `Fresh feedback ${feedbackInputs.length}` } };
      },
      async loadNormalizedAssessmentVectors(texts) { return texts.map(() => [1, 0]); },
      async callResolvedJson() {
        evaluations++;
        return { parsedContent: { learningTargetEvaluations: [], diagnosticMisconceptionEvaluations: [], learnerContribution: { type: 'other' } } };
      },
    }));
    const definition = requireActiveSparcMoveDefinition('instruction.feedback');
    for (const [index, answer] of ['[-5, 5]', '[-11, -1]'].entries()) {
      await adapter.scoreLearnerResponse({ ...scoreContext(), learnerText: answer });
      const result = await adapter.generateTutorUtterance({ ...instructionRequest(), targetType: 'feedback',
        action: definition.moveId, moveDefinition: definition, learnerText: answer,
        plannerState: { answerOutcome: index ? 'correct' : 'incorrect' } });
      assert.equal(result, `Fresh feedback ${index + 1}`);
      assert.ok(feedbackInputs[index]!.includes(answer));
      assert.ok(feedbackInputs[index]!.includes(index ? 'correct' : 'incorrect'));
    }
    assert.equal(evaluations, 2);
    assert.equal(feedbackInputs.length, 2);
  });
  it('carries personas into visual briefs, visual embedding needs, and feedback', async () => {
    const personas = parseSparcPersonas({ student: { personalInterests: ['Soccer'] }, teacher: { teachingStyle: ['Explain relationships'] } });
    const schemas: string[] = [];
    let visualCalls = 0;
    const adapter = createSparcDialogueOpenRouterAdapter({ personas, tdfId: 'lesson', sessionId: 'provider' }, injectedRuntime({
      async callGeneratedJson(request) {
        assert.match(JSON.stringify(request.messages), /Soccer/);
        assert.match(JSON.stringify(request.messages), /Explain relationships/);
        schemas.push(request.intent.schemaName!);
        return { parsedContent: request.intent.schemaName === 'mofacts_sparc_instruction_primitive'
          ? { tutorMessage: 'Interest applies to the accumulated balance.', kind: 'figure', workedExample: null, heading: null,
            imagePrompt: 'Show an accumulated balance growing with each interest payment.', figureDescription: 'Balances grow with interest.', displayWidth: 360 }
          : request.intent.schemaName === 'mofacts_sparc_question_primitive'
            ? { tutorMessage: 'Which balance earns interest next year?', referenceAnswer: 'The full accumulated balance.' }
            : { tutorMessage: 'Interest applies to the full accumulated balance.' } };
      },
      async resolveVisual(request) {
        visualCalls++;
        assert.deepEqual(request.situation.personas, personas);
        assert.match(request.imagePrompt, /accumulated balance/);
        return { video: { segmentId: 'a'.repeat(64), videoId: 'abcdefghijk', language: 'en', title: 'Compound interest',
          channel: 'Teaching', startSeconds: 0, endSeconds: 10, transcript: 'Balances grow with interest.' } };
      },
    }));
    const visualMove = requireActiveSparcMoveDefinition('instruction.dynamic.explanation-visual-question.text');
    await adapter.generateTutorUtterance({ ...instructionRequest(), action: visualMove.moveId, moveDefinition: visualMove });
    const feedbackMove = requireActiveSparcMoveDefinition('instruction.feedback');
    await adapter.generateTutorUtterance({ ...instructionRequest(), targetType: 'feedback', action: feedbackMove.moveId, moveDefinition: feedbackMove,
      learnerText: 'Interest applies only to the starting balance.' });
    assert.equal(visualCalls, 1);
    assert.deepEqual(schemas, ['mofacts_sparc_instruction_primitive', 'mofacts_sparc_question_primitive', 'mofacts_sparc_dialogue_utterance']);
  });
  it('supplies personas to generation and retrieval needs without altering assessment or the selected move', async () => {
    const personas = parseSparcPersonas({ student: { personalInterests: ['Soccer'], abilities: ['Basic algebra'] },
      teacher: { traits: ['Patient'], teachingStyle: ['Explain conceptual relationships'] } });
    const source = instructionRequest();
    const before = structuredClone(source);
    const calls: string[] = [];
    let retrieved = 0;
    const adapter = createSparcDialogueOpenRouterAdapter({ personas, tdfId: 'lesson', sessionId: 'provider',
      moveLibrary: {
        async lookup(query) {
          retrieved++;
          assert.deepEqual(query.context.personas, personas);
          assert.deepEqual(JSON.parse(query.queryText).personas, personas);
          return { status: 'generate', ticket: { query, embedding: [1, 0] }, previousQuestions: [] };
        },
        async publish(ticket, content) {
          assert.deepEqual(ticket.query.context.personas, personas);
          return { accepted: true, content, reference: { entryId: 'synthetic', version: 'v1', source: 'generated', similarity: null } };
        },
      },
    }, injectedRuntime({
      async callGeneratedJson(request) {
        const prompt = JSON.stringify(request.messages);
        assert.match(prompt, /Soccer/); assert.match(prompt, /Explain conceptual relationships/);
        calls.push(request.intent.schemaName!);
        return { parsedContent: request.intent.schemaName === 'mofacts_sparc_instruction_primitive'
          ? { tutorMessage: 'Interest applies to the accumulated balance.' }
          : { tutorMessage: 'Which balance earns interest next year?', referenceAnswer: 'The accumulated balance.' } };
      },
      async realizePrimitive(params) {
        assert.deepEqual(params.request.personas, personas);
        assert.deepEqual(instructionalNeed(params.request, params.dependencies).personas, personas);
        assert.equal(params.request.action, source.action);
        return params.generate();
      },
      async loadNormalizedAssessmentVectors(texts) {
        assert.ok(texts.every(text => !text.includes('Soccer') && !text.includes('Patient')));
        return texts.map(() => [1, 0]);
      },
      async callResolvedJson(request) {
        const prompt = JSON.stringify(request.messages);
        assert.doesNotMatch(prompt, /Soccer|Patient|\bpersonas?\b|Basic algebra/);
        return { parsedContent: { learningTargetEvaluations: [], diagnosticMisconceptionEvaluations: [], learnerContribution: { type: 'other' } } };
      },
    }));
    await adapter.generateTutorUtterance({ ...source, historySessionId: 'history',
      onInstructionCheckpoint: async () => undefined, onInstructionComponent: async () => undefined });
    assert.deepEqual(source, before);
    assert.equal(retrieved, 1);
    assert.deepEqual(calls, ['mofacts_sparc_instruction_primitive', 'mofacts_sparc_question_primitive']);
    await adapter.scoreLearnerResponse(scoreContext());
  });
  const orientationRequest = (reason: SparcOrientationRequest['reason'] = 'advance'): SparcOrientationRequest => ({
    reason,
    current: { kind: 'expectation', id: 'kc-b', text: 'Intervals become narrower as sample size increases.' },
    previous: { kind: 'expectation', id: 'kc-a', text: 'Confidence describes long-run coverage.' },
    progress: { total: 3, met: 1, remaining: 2 },
    achieved: [{ id: 'kc-a', text: 'Confidence describes long-run coverage.' }],
    mentionRemaining: true, lessonContext: { topic: 'Understanding confidence intervals' },
    recentBridges: ['You have met our goal for long-run coverage. Two learning goals remain.'],
    adjacentFeedback: ['The confidence level describes repeated sampling.'], selectionReason: 'required-coverage',
  });

  it('realizes orientation in its own prompt without retrieving or publishing reusable content', async () => {
    const input = orientationRequest();
    let calls = 0;
    const adapter = createSparcDialogueOpenRouterAdapter({ tdfId: 'lesson', policyId: 'dynamic-instruction-agent-v2', sessionId: 'provider' }, injectedRuntime({
      async callGeneratedJson(request, operation, onResult) {
        calls++;
        assert.equal(operation, 'utterance');
        assert.equal(request.intent.schemaName, 'mofacts_sparc_turn_orientation');
        assert.equal(request.intent.strictSchema, true);
        assert.equal(request.tdfId, 'lesson');
        assert.deepEqual(JSON.parse(request.messages[1]!.content as string), input);
        const prompt = request.messages[0]!.content as string;
        assert.match(prompt, /one or two sentences/);
        assert.match(prompt, /target switch alone is not an achievement/i);
        assert.match(prompt, /avoid their openings, sentence patterns/i);
        assert.match(prompt, /including the active unmet goal/);
        assert.match(prompt, /Do not teach the next concept, ask a question/);
        const result = { parsedContent: { tutorMessage: 'With long-run coverage established, let us examine how sample size changes interval width. Two learning goals remain.' } };
        onResult(result);
        return result;
      },
    }));
    const output = await adapter.generateOrientation(input);
    assert.match(output, /sample size changes interval width/);
    assert.equal(calls, 1);
    assert.equal(await adapter.generateOrientation({ ...orientationRequest('continue'), achieved: [] }), '');
    assert.equal(calls, 1, 'A continuation displays heading and progress without a generation call');
  });

  it('generates a milestone bridge for incidental gains while the selected target continues', async () => {
    const input = orientationRequest('continue');
    let calls = 0;
    const adapter = createSparcDialogueOpenRouterAdapter({}, injectedRuntime({
      async callGeneratedJson(request) {
        calls++;
        assert.deepEqual(JSON.parse(request.messages[1]!.content as string), input);
        assert.match(request.messages[0]!.content as string, /acknowledge only those earned milestones while remaining on the current target/);
        return { parsedContent: { tutorMessage: 'Long-run coverage is now established; we will keep working on interval width.' } };
      },
    }));
    assert.match(await adapter.generateOrientation(input), /keep working on interval width/);
    assert.equal(calls, 1);
  });

  it('rejects repeated or missing orientation text without substituting a canned transition', async () => {
    const input = orientationRequest('switch');
    for (const tutorMessage of [input.recentBridges[0]!, input.adjacentFeedback[0]!, '']) {
      const adapter = createSparcDialogueOpenRouterAdapter({}, injectedRuntime({
        async callGeneratedJson() { return { parsedContent: { tutorMessage } }; },
      }));
      await assert.rejects(adapter.generateOrientation({ ...input, achieved: [] }), /repeats accepted tutor content|requires tutorMessage/);
    }
  });

  it('scopes orientation ownership to requests that opt into new turn orientation', async () => {
    const prompts: string[] = [];
    const adapter = createSparcDialogueOpenRouterAdapter({}, injectedRuntime({
      async callGeneratedJson(request) {
        prompts.push(request.messages[0]!.content as string);
        return { parsedContent: request.intent.schemaName === 'mofacts_sparc_instruction_primitive'
          ? { tutorMessage: 'Interest applies to the accumulated balance.' }
          : { tutorMessage: 'What changes after interest remains in the account?', referenceAnswer: 'The balance grows.' } };
      },
    }));
    await adapter.generateTutorUtterance({ ...instructionRequest(), orientationOwned: true });
    assert.ok(prompts.every(prompt => /separate orientation component owns/i.test(prompt)));
    assert.ok(prompts.every(prompt => !prompt.includes('Starting an expectation:')));
    assert.equal(primitiveContext({ ...instructionRequest(), orientationOwned: true }, 'instruction', null).orientationOwned, true);
    assert.equal(primitiveContext(instructionRequest(), 'instruction', null).orientationOwned, undefined);
    prompts.length = 0;
    await adapter.generateTutorUtterance(instructionRequest());
    assert.ok(prompts.every(prompt => !/separate orientation component owns/i.test(prompt)));
    assert.ok(prompts.every(prompt => prompt.includes('This is the first instructional move.')));
  });

  it('assesses the complete AutoTutor rubric without a current KC or assessment embeddings', async () => {
    const base = scoreContext();
    const { instructionalController: _controller, ...display } = base.display;
    const context = { ...base, document: { ...base.document, workingMemoryFacts: [] }, display };
    let calls = 0;
    const adapter = createSparcDialogueOpenRouterAdapter({}, injectedRuntime({
      async callResolvedJson(request) {
        calls++;
        const input = JSON.parse(request.messages[1]!.content as string);
        assert.deepEqual(input.learningTargets.map((target: { clusterKC: string }) => target.clusterKC),
          ['kc-0', 'kc-1', 'kc-2', 'kc-3', 'kc-4']);
        assert.equal(input.misconceptions.length, 6);
        const schema = JSON.parse(JSON.stringify(request.intent.schema));
        assert.equal(schema.properties.learningTargetEvaluations.maxItems, 5);
        assert.equal(schema.properties.diagnosticMisconceptionEvaluations.maxItems, 6);
        const evidence = { evidenceDirection: 'supports', evidenceStrength: .5, summary: null,
          learnerEvidence: [{ source: 'learnerText', dialogueHistoryIndex: null, quote: context.learnerText }] };
        return { parsedContent: {
          learningTargetEvaluations: input.learningTargets.map((target: { clusterKC: string }) => ({ clusterKC: target.clusterKC, ...evidence })),
          diagnosticMisconceptionEvaluations: [{ id: 'mis-5', ...evidence }],
          learnerContribution: { type: 'answer' },
        } };
      },
    }));
    // The default embedding dependency throws: broad AutoTutor must not call it.
    await adapter.prepareAssessment(context.display);
    const result = await adapter.scoreLearnerResponse(context);
    assert.equal(result.learningTargetScores?.length, 5);
    assert.equal(result.diagnosticMisconceptionScores?.length, 1);
    assert.equal(calls, 1, 'Preserve the existing single assessment call');
  });

  it('selects graph-neighbor KCs and closest misconceptions using only injected authored target vectors', async () => {
    const context = scoreContext();
    const embedded: string[][] = [];
    const adapter = createSparcDialogueOpenRouterAdapter({}, injectedRuntime({
      async loadNormalizedAssessmentVectors(texts) {
        embedded.push(texts);
        return texts.map(text => normalizeEmbeddingVector(text.startsWith('Expectation') ? [1, 0] : [Number(text.at(-1)) + 1, 1]));
      },
      async callResolvedJson(request) {
        const schema = JSON.parse(JSON.stringify(request.intent.schema));
        for (const group of ['learningTargetEvaluations', 'diagnosticMisconceptionEvaluations']) {
          const summaryFields = schema.properties[group].items.properties.summary.properties;
          for (const field of Object.values(summaryFields) as { maxItems: number; items: { maxLength: number } }[]) {
            assert.equal(field.maxItems, 6, 'Provider must respect retained evidence requirement count');
            assert.equal(field.items.maxLength, 240, 'Provider must respect retained evidence text limit');
          }
        }
        const input = JSON.parse(request.messages[1]!.content as string);
        assert.deepEqual(input.learningTargets.map((target: { clusterKC: string }) => target.clusterKC), ['kc-0', 'kc-1', 'kc-2', 'kc-3']);
        assert.deepEqual(input.misconceptions.map((target: { id: string }) => target.id), ['mis-5', 'mis-4', 'mis-3', 'mis-2']);
        return { parsedContent: { learningTargetEvaluations: [], diagnosticMisconceptionEvaluations: [], learnerContribution: { type: 'other' } } };
      },
    }));
    await adapter.prepareAssessment(context.display);
    const score = await adapter.scoreLearnerResponse(context);
    assert.deepEqual(score.learningTargetScores, []);
    assert.equal(embedded.length, 2);
    assert.ok(embedded.every(texts => texts.length === 11 && !texts.includes(context.learnerText)));
  });

  it('awaits a composed checkpoint and acceptance before requesting the question', async () => {
    const order: string[] = [];
    let releaseCheckpoint!: () => void;
    const checkpointGate = new Promise<void>(resolve => { releaseCheckpoint = resolve; });
    let checkpointReached!: () => void;
    const reached = new Promise<void>(resolve => { checkpointReached = resolve; });
    const adapter = createSparcDialogueOpenRouterAdapter({}, injectedRuntime({
      async callGeneratedJson(_request, operation, onResult) {
        order.push(`generate:${operation}`);
        const result = { parsedContent: operation === 'instruction' ? { tutorMessage: 'Interest also applies to accumulated interest.' }
          : { tutorMessage: 'What balance receives interest next year?', referenceAnswer: 'The accumulated balance.' } };
        onResult(result);
        return result;
      },
    }));
    const pending = adapter.generateTutorUtterance({ ...instructionRequest(),
      onInstructionCheckpoint: async checkpoint => {
        order.push(`persist:${checkpoint.stage}`);
        if (checkpoint.stage === 'composed') { checkpointReached(); await checkpointGate; }
      },
      onInstructionComponent: async kind => { order.push(`persist:${kind}`); },
    });
    await reached;
    assert.deepEqual(order, ['generate:instruction', 'persist:composed']);
    releaseCheckpoint();
    const result = await pending;
    assert.equal(typeof result, 'object');
    assert.deepEqual(order, ['generate:instruction', 'persist:composed', 'persist:accepted', 'generate:question', 'persist:question']);
  });

  it('propagates a failed composition save without starting the question or substituting another move', async () => {
    const calls: string[] = [];
    const failure = new Error('Synthetic checkpoint persistence failure');
    const adapter = createSparcDialogueOpenRouterAdapter({}, injectedRuntime({
      async callGeneratedJson(_request, operation, onResult) {
        calls.push(operation);
        const result = { parsedContent: { tutorMessage: 'Interest applies to accumulated interest.' } };
        onResult(result);
        return result;
      },
    }));
    await assert.rejects(async () => adapter.generateTutorUtterance({ ...instructionRequest(),
      onInstructionCheckpoint: async () => { throw failure; },
    }), error => error === failure);
    assert.deepEqual(calls, ['instruction']);
  });

  it('reports citation mismatch metadata through injected diagnostics without exposing dialogue text', async () => {
    const context = scoreContext();
    context.display.autoTutorTargets = { expectations: [{ clusterKC: 'kc-0', text: 'Expectation 0' }], misconceptions: [] };
    const logs: unknown[][] = [];
    const warnings: unknown[] = [];
    const adapter = createSparcDialogueOpenRouterAdapter({ tdfId: 'synthetic-lesson' }, injectedRuntime({
      async callResolvedJson() {
        return { parsedContent: { learningTargetEvaluations: [{ clusterKC: 'kc-0', evidenceDirection: 'supports', evidenceStrength: .5,
          summary: null, learnerEvidence: [{ source: 'learnerText', dialogueHistoryIndex: null, quote: 'Private mismatched quote.' }] }],
        diagnosticMisconceptionEvaluations: [], learnerContribution: { type: 'answer' } } };
      },
      log: (_level, ...args) => { logs.push(args); },
      reportCitationMismatch: warning => { warnings.push(warning); },
    }));
    const score = await adapter.scoreLearnerResponse(context);
    await Promise.resolve();
    assert.equal(score.learningTargetScores?.length, 1);
    assert.deepEqual(warnings, [{ code: 'autotutor.citationMismatch', tdfId: 'synthetic-lesson', mismatchCount: 1 }]);
    assert.equal(logs.length, 1);
    assert.ok(!JSON.stringify(logs).includes('Private'));
  });
});
