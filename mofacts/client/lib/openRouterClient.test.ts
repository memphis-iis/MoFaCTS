import { expect } from 'chai';
import sinon from 'sinon';
import { fetchOpenRouter } from '../../common/lib/openRouterFetch';
import {
  callOpenRouterEmbeddings,
  callOpenRouterJson,
} from './openRouterClient';
import {
  clearAiFlowEvents,
  getRecentAiFlowEvents,
} from './aiFlowLogger';

describe('openRouterClient', function() {
  const env = process.env;

  beforeEach(function() {
    clearAiFlowEvents();
    process.env = { ...env };
    delete process.env.MOFACTS_OPENROUTER_API_BASE_URL;
  });

  afterEach(function() {
    sinon.restore();
    clearAiFlowEvents();
    process.env = env;
  });

  const chat = () => callOpenRouterJson({
    model: 'test/model', apiKey: 'synthetic-key', messages: [{ role: 'user', content: 'Synthetic prompt' }],
    intent: { title: 'Connection test', parse: value => value },
  });
  const embed = () => callOpenRouterEmbeddings({ model: 'test/model', apiKey: 'synthetic-key', input: ['text'] });
  const failure = (code: string) => new TypeError('fetch failed', { cause: Object.assign(new Error(), { code }) });

  it('sends chat and embedding requests to the gateway named by the server', async function() {
    const send = sinon.stub(globalThis, 'fetch').callsFake(async () =>
      Response.json({ choices: [{ message: { content: '{"ok":true}' } }], data: [{ embedding: [1] }] }));
    const requestedUrls = async (gateway: string) => {
      send.resetHistory();
      process.env.MOFACTS_OPENROUTER_API_BASE_URL = gateway;
      await chat();
      await embed();
      expect(send.args.map(([, init]) => init?.redirect)).to.deep.equal(['error', 'error']);
      return send.args.map(([url]) => url);
    };
    expect(await requestedUrls('https://gateway.operator.test/v1/')).to.deep.equal([
      'https://gateway.operator.test/v1/chat/completions',
      'https://gateway.operator.test/v1/embeddings',
    ]);
    expect(await requestedUrls(' ')).to.deep.equal([
      'https://openrouter.ai/api/v1/chat/completions',
      'https://openrouter.ai/api/v1/embeddings',
    ]);
  });

  it('removes the request key from errors, whatever its format', async function() {
    const send = sinon.stub(globalThis, 'fetch');
    const plainBody = 'Bad key synthetic-key';
    const escapedBody = '{"error":{"message":"Bad key synthetic\\u002dkey"}}';
    const detailedBody = JSON.stringify({ error: {
      message: plainBody,
      type: 'synthetic-key',
      metadata: { provider_name: 'synthetic-key', raw: 'synthetic-key' },
    } });
    for (const call of [chat, embed]) {
      for (const body of [plainBody, escapedBody, detailedBody]) {
        send.resolves(new Response(body, { status: 401 }));
        const error = await call().catch(e => e);
        expect(error.message).to.include('Bad key [redacted OpenRouter key]');
        expect(JSON.stringify([error, error.message])).not.to.include('synthetic-key');
      }
    }
    // A provider can also report an error with status 200.
    send.callsFake(async () => new Response(escapedBody));
    expect((await embed().catch(e => e)).message).to.equal('Bad key [redacted OpenRouter key]');
    expect(JSON.stringify(getRecentAiFlowEvents())).not.to.include('synthetic-key');
  });

  it('retries a connection timeout with the identical generation and records one successful request', async function() {
    const clock = sinon.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const send = sinon.stub(globalThis, 'fetch');
    send.onFirstCall().rejects(failure('UND_ERR_CONNECT_TIMEOUT'));
    send.onSecondCall().resolves(Response.json({ choices: [{ message: { content: '{"ok":true}' } }] }));
    const result = chat();
    await clock.tickAsync(999);
    expect(send.callCount).to.equal(1);
    await clock.tickAsync(1);
    expect((await result).value).to.deep.equal({ ok: true });
    expect(send.secondCall.args).to.deep.equal(send.firstCall.args);
    const events = getRecentAiFlowEvents().reverse();
    expect(events.map(e => e.status)).to.deep.equal(['started', 'retrying', 'succeeded']);
    expect(new Set(events.map(e => e.id)).size).to.equal(1);
    expect(events[1]).to.include({ providerErrorCode: 'UND_ERR_CONNECT_TIMEOUT', retryAfterMs: 1000 });
    expect(JSON.stringify(events)).not.to.match(/synthetic-key|Synthetic prompt/);
  });

  it('bounds embedding connection retries and propagates the final network error', async function() {
    const clock = sinon.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const last = failure('ECONNREFUSED');
    const send = sinon.stub(globalThis, 'fetch').rejects(failure('EAI_AGAIN'));
    send.onCall(3).rejects(last);
    const result = callOpenRouterEmbeddings({ model: 'test/model', apiKey: 'synthetic-key', input: ['text'] })
      .catch(error => error);
    for (const [index, delay] of [1000, 2000, 4000].entries()) {
      await clock.tickAsync(delay - 1);
      expect(send.callCount).to.equal(index + 1);
      await clock.tickAsync(1);
    }
    expect(send.callCount).to.equal(4);
    expect(await result).to.equal(last);
    expect(clock.countTimers()).to.equal(0);
  });

  it('does not replay an ambiguous delivery, an HTTP error, or invalid model output', async function() {
    const send = sinon.stub(globalThis, 'fetch');
    for (const code of ['ECONNRESET', 'UND_ERR_HEADERS_TIMEOUT', 'ETIMEDOUT', 'ENOTFOUND']) {
      const error = failure(code);
      send.rejects(error);
      expect(await chat().catch(e => e)).to.equal(error);
    }
    send.resolves(Response.json({ error: { message: 'Unavailable' } }, { status: 503 }));
    expect(await chat().catch(e => e)).to.be.instanceOf(Error);
    send.resolves(Response.json({ choices: [{ message: { content: 'invalid' } }] }));
    expect(await chat().catch(e => e)).to.be.instanceOf(Error);
    expect(send.callCount).to.equal(6);
  });

  it('cancels a pending retry when the original request deadline expires', async function() {
    const clock = sinon.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const controller = new AbortController();
    const send = sinon.stub(globalThis, 'fetch').rejects(failure('UND_ERR_CONNECT_TIMEOUT'));
    const result = fetchOpenRouter('https://openrouter.ai/api/v1/chat/completions', { signal: controller.signal }).catch(e => e);
    await clock.tickAsync(500);
    controller.abort();
    expect(await result).to.equal(controller.signal.reason);
    expect(clock.countTimers()).to.equal(0);
    expect(send.callCount).to.equal(1);
  });

  it('posts structured JSON Schema requests with the provided key', async function() {
    const fetchStub = sinon.stub(globalThis, 'fetch');
    fetchStub.resolves(new Response(JSON.stringify({
      choices: [{ message: { content: '{"ok":true}' } }],
      usage: { cost: 0.001 },
    }), { status: 200 }));

    const result = await callOpenRouterJson({
      apiKey: 'sk-or-v1-test',
      model: 'openai/test-model',
      temperature: 0.2,
      requireUsageCost: true,
      messages: [{ role: 'user', content: 'Return ok.' }],
      intent: {
        title: 'MoFaCTS Test Intent',
        schemaName: 'mofacts_test_intent',
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: { ok: { type: 'boolean' } },
          required: ['ok'],
        },
        parse(value) {
          return value as { ok: boolean };
        },
      },
    });

    expect(result.value).to.deep.equal({ ok: true });
    expect(result.costUsd).to.equal(0.001);
    const events = getRecentAiFlowEvents();
    expect(events.map((event) => event.status)).to.deep.equal(['succeeded', 'started']);
    expect(events[0]).to.deep.include({
      provider: 'openrouter',
      status: 'succeeded',
      title: 'MoFaCTS Test Intent',
      model: 'openai/test-model',
      schemaName: 'mofacts_test_intent',
      messageCount: 1,
      httpStatus: 200,
      costUsd: 0.001,
    });
    const [url, request] = fetchStub.firstCall.args as [string, RequestInit];
    expect(url).to.equal('https://openrouter.ai/api/v1/chat/completions');
    expect((request.headers as Record<string, string>).Authorization).to.equal('Bearer sk-or-v1-test');
    const body = JSON.parse(String(request.body));
    expect(result.requestBody).to.deep.equal(body);
    expect(body).not.to.have.property('reasoning');
    expect(body.response_format).to.deep.equal({
      type: 'json_schema',
      json_schema: {
        name: 'mofacts_test_intent',
        strict: false,
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: { ok: { type: 'boolean' } },
          required: ['ok'],
        },
      },
    });
  });

  it('serializes enabled-default and explicit reasoning efforts', async function() {
    const fetchStub = sinon.stub(globalThis, 'fetch');
    const responseBody = JSON.stringify({
      choices: [{ message: { content: '{"ok":true}' } }],
    });
    fetchStub.onFirstCall().resolves(new Response(responseBody, { status: 200 }));
    fetchStub.onSecondCall().resolves(new Response(responseBody, { status: 200 }));

    const baseOptions = {
      apiKey: 'sk-or-v1-test',
      model: 'openai/test-model',
      messages: [{ role: 'user' as const, content: 'Return ok.' }],
      intent: {
        title: 'MoFaCTS Reasoning Test',
        parse(value: unknown) {
          return value;
        },
      },
    };

    await callOpenRouterJson({ ...baseOptions, reasoningLevel: 'default' });
    await callOpenRouterJson({ ...baseOptions, reasoningLevel: 'high' });

    const defaultBody = JSON.parse(String((fetchStub.firstCall.args[1] as RequestInit).body));
    const highBody = JSON.parse(String((fetchStub.secondCall.args[1] as RequestInit).body));
    expect(defaultBody).not.to.have.property('temperature');
    expect(highBody).not.to.have.property('temperature');
    expect(defaultBody.reasoning).to.deep.equal({ enabled: true });
    expect(highBody.reasoning).to.deep.equal({ effort: 'high' });
  });

  it('requires strict-schema support while allowing compatible providers for the same model', async function() {
    const fetchStub = sinon.stub(globalThis, 'fetch');
    fetchStub.resolves(new Response(JSON.stringify({
      choices: [{ message: { content: '{"ok":true}' } }],
    }), { status: 200 }));

    await callOpenRouterJson({
      apiKey: 'sk-or-v1-test',
      model: 'openai/test-model',
      messages: [{ role: 'user', content: 'Return ok.' }],
      intent: {
        title: 'MoFaCTS Strict Test',
        schemaName: 'mofacts_strict_test',
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: { ok: { type: 'boolean' } },
          required: ['ok'],
        },
        strictSchema: true,
        parse(value) {
          return value;
        },
      },
    });

    const body = JSON.parse(String((fetchStub.firstCall.args[1] as RequestInit).body));
    expect(body).not.to.have.property('reasoning');
    expect(body.response_format.json_schema.strict).to.equal(true);
    expect(body.provider).to.deep.equal({ require_parameters: true, allow_fallbacks: true });
  });

  it('adds only a session id and records sanitized prompt-cache usage', async function() {
    const fetchStub = sinon.stub(globalThis, 'fetch');
    const responseBody = JSON.stringify({
      choices: [{ message: { content: '{"ok":true}' } }],
      cache_discount: 0.0004,
      usage: {
        prompt_tokens: 100,
        completion_tokens: 5,
        total_tokens: 105,
        cost: 0.001,
        prompt_tokens_details: {
          cached_tokens: 75,
          cache_write_tokens: 20,
        },
      },
    });
    fetchStub.onFirstCall().resolves(new Response(responseBody, { status: 200 }));
    fetchStub.onSecondCall().resolves(new Response(responseBody, { status: 200 }));
    const baseOptions = {
      apiKey: 'test-key',
      model: 'openai/test-model',
      messages: [{ role: 'user' as const, content: 'Return ok.' }],
      intent: { title: 'Cache test', parse: (value: unknown) => value },
    };

    const withoutSession = await callOpenRouterJson(baseOptions);
    const withSession = await callOpenRouterJson({ ...baseOptions, sessionId: 'opaque-session' });
    const withoutBody = JSON.parse(String((fetchStub.firstCall.args[1] as RequestInit).body));
    const withBody = JSON.parse(String((fetchStub.secondCall.args[1] as RequestInit).body));
    expect(withoutBody).not.to.have.property('session_id');
    expect(withBody.session_id).to.equal('opaque-session');
    delete withBody.session_id;
    expect(withBody).to.deep.equal(withoutBody);
    expect(withoutSession.usage).to.deep.equal(withSession.usage);
    expect(withSession.usage).to.deep.equal({
      promptTokens: 100,
      cachedPromptTokens: 75,
      cacheWritePromptTokens: 20,
      cacheReadRatio: 0.75,
      completionTokens: 5,
      totalTokens: 105,
      costUsd: 0.001,
      cacheDiscountUsd: 0.0004,
    });
    expect(getRecentAiFlowEvents()[0]).to.deep.include({
      cachedPromptTokens: 75,
      cacheWritePromptTokens: 20,
      cacheReadRatio: 0.75,
      cacheDiscountUsd: 0.0004,
      sessionIdApplied: true,
    });
    expect(JSON.stringify(getRecentAiFlowEvents()[0])).not.to.contain('opaque-session');
    expect(JSON.stringify(getRecentAiFlowEvents()[0])).not.to.contain('Return ok.');
  });

  it('ignores missing and malformed cache usage without affecting response parsing', async function() {
    const fetchStub = sinon.stub(globalThis, 'fetch');
    fetchStub.onFirstCall().resolves(new Response(JSON.stringify({
      choices: [{ message: { content: '{"ok":true}' } }],
      cache_discount: 'not-a-number',
      usage: {
        prompt_tokens: 0,
        prompt_tokens_details: {
          cached_tokens: -1,
          cache_write_tokens: 'unknown',
        },
      },
    }), { status: 200 }));
    fetchStub.onSecondCall().resolves(new Response(JSON.stringify({
      choices: [{ message: { content: '{"ok":true}' } }],
    }), { status: 200 }));
    const options = {
      apiKey: 'test-key',
      model: 'openai/test-model',
      messages: [{ role: 'user' as const, content: 'Return ok.' }],
      intent: { title: 'Malformed cache usage test', parse: (value: unknown) => value },
    };

    const malformed = await callOpenRouterJson(options);
    const missing = await callOpenRouterJson(options);

    expect(malformed.value).to.deep.equal({ ok: true });
    expect(malformed.usage).to.deep.equal({ promptTokens: 0 });
    expect(missing.value).to.deep.equal({ ok: true });
    expect(missing.usage).to.deep.equal({});
  });

  it('omits unsupported optional parameters from strict requests with known model metadata', async function() {
    const fetchStub = sinon.stub(globalThis, 'fetch');
    fetchStub.resolves(new Response(JSON.stringify({
      choices: [{ message: { content: '{"ok":true}' } }],
    }), { status: 200 }));

    await callOpenRouterJson({
      apiKey: 'sk-or-v1-test',
      model: 'openai/test-model',
      temperature: 0.2,
      maxTokens: 64,
      supportedParameters: ['response_format', 'max_tokens'],
      messages: [{ role: 'user', content: 'Return ok.' }],
      intent: {
        title: 'MoFaCTS Strict Test',
        schemaName: 'mofacts_strict_test',
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: { ok: { type: 'boolean' } },
          required: ['ok'],
        },
        strictSchema: true,
        parse(value) {
          return value;
        },
      },
    });

    const body = JSON.parse(String((fetchStub.firstCall.args[1] as RequestInit).body));
    expect(body).not.to.have.property('temperature');
    expect(body).to.have.property('max_tokens', 64);
    expect(body.response_format.json_schema.strict).to.equal(true);
    expect(body.provider).to.deep.equal({ require_parameters: true, allow_fallbacks: true });
  });

  it('fails locally when a strict request needs structured output unsupported by known model metadata', async function() {
    const fetchStub = sinon.stub(globalThis, 'fetch');

    try {
      await callOpenRouterJson({
        apiKey: 'sk-or-v1-test',
        model: 'openai/test-model',
        supportedParameters: ['max_tokens'],
        messages: [{ role: 'user', content: 'Return ok.' }],
        intent: {
          title: 'MoFaCTS Strict Test',
          schemaName: 'mofacts_strict_test',
          schema: {
            type: 'object',
            additionalProperties: false,
            properties: { ok: { type: 'boolean' } },
            required: ['ok'],
          },
          strictSchema: true,
          parse(value) {
            return value;
          },
        },
      });
      throw new Error('Expected unsupported structured output to fail');
    } catch (error) {
      expect((error as Error).message).to.contain('does not support response_format');
    }
    expect(fetchStub.callCount).to.equal(0);
  });

  it('redacts OpenRouter keys from provider failures', async function() {
    const fetchStub = sinon.stub(globalThis, 'fetch');
    fetchStub.resolves(new Response(JSON.stringify({
      error: { message: 'bad key sk-or-v1-secretvalue' },
    }), { status: 401 }));

    try {
      await callOpenRouterJson({
        apiKey: 'sk-or-v1-secretvalue',
        model: 'openai/test-model',
        messages: [{ role: 'user', content: 'Return ok.' }],
        intent: {
          title: 'MoFaCTS Test Intent',
          parse(value) {
            return value;
          },
        },
      });
      throw new Error('Expected request failure');
    } catch (error) {
      expect((error as Error).message).to.equal(
        'OpenRouter request failed with HTTP 401: bad key [redacted OpenRouter key]',
      );
    }
    const failure = getRecentAiFlowEvents()[0];
    expect(failure).to.deep.include({
      provider: 'openrouter',
      status: 'failed',
      title: 'MoFaCTS Test Intent',
      model: 'openai/test-model',
      httpStatus: 401,
      error: 'OpenRouter request failed with HTTP 401: bad key [redacted OpenRouter key]',
    });
  });

  it('reports local parser validation failures', async function() {
    const fetchStub = sinon.stub(globalThis, 'fetch');
    fetchStub.resolves(new Response(JSON.stringify({
      choices: [{ message: { content: '{"ok":false}' } }],
    }), { status: 200 }));

    try {
      await callOpenRouterJson({
        apiKey: 'test-key',
        model: 'openai/test-model',
        messages: [{ role: 'user', content: 'Return ok.' }],
        intent: {
          title: 'MoFaCTS Test Intent',
          parse() {
            throw new Error('schema validation failed');
          },
        },
      });
      throw new Error('Expected parser failure');
    } catch (error) {
      expect((error as Error).message).to.equal('schema validation failed');
    }
  });

  it('attaches provider completion diagnostics to malformed JSON responses without exposing content', async function() {
    const fetchStub = sinon.stub(globalThis, 'fetch');
    fetchStub.resolves(new Response(JSON.stringify({
      model: 'deepseek/deepseek-v4-flash',
      provider: 'Example Provider',
      choices: [{
        finish_reason: 'length',
        native_finish_reason: 'max_tokens',
        message: { content: 'not json', reasoning: 'internal reasoning' },
      }],
      usage: { prompt_tokens: 40, completion_tokens: 20, total_tokens: 60 },
    }), { status: 200 }));

    try {
      await callOpenRouterJson({
        apiKey: 'test-key',
        model: 'deepseek/deepseek-v4-flash',
        messages: [{ role: 'user', content: 'Return ok.' }],
        intent: {
          title: 'MoFaCTS malformed response test',
          parse(value) {
            return value;
          },
        },
      });
      throw new Error('Expected malformed JSON to fail');
    } catch (error) {
      expect((error as Error).message).to.equal('AI response did not include a valid JSON value.');
      expect((error as { diagnostics?: unknown }).diagnostics).to.deep.include({
        providerName: 'Example Provider',
        responseModel: 'deepseek/deepseek-v4-flash',
        finishReason: 'length',
        nativeFinishReason: 'max_tokens',
        messageContentCharacters: 8,
        reasoningCharacters: 18,
        promptTokens: 40,
        completionTokens: 20,
        totalTokens: 60,
      });
      expect(JSON.stringify((error as { diagnostics?: unknown }).diagnostics)).not.to.contain('not json');
      expect(JSON.stringify((error as { diagnostics?: unknown }).diagnostics)).not.to.contain('internal reasoning');
    }
  });

  it('uses float encoding for embeddings', async function() {
    const fetchStub = sinon.stub(globalThis, 'fetch');
    fetchStub.resolves(new Response(JSON.stringify({
      data: [
        { embedding: [1, 0] },
        { embedding: [0, 1] },
      ],
      usage: { cost: 0.0003 },
    }), { status: 200 }));

    const result = await callOpenRouterEmbeddings({
      apiKey: 'sk-or-v1-test',
      model: 'google/gemini-embedding-001',
      input: ['first idea', 'second idea'],
    });

    expect(result.embeddings).to.deep.equal([[1, 0], [0, 1]]);
    expect(result.costUsd).to.be.closeTo(0.0003, 0.0000000001);
    expect(fetchStub.callCount).to.equal(1);
    const [url, request] = fetchStub.firstCall.args as [string, RequestInit];
    expect(url).to.equal('https://openrouter.ai/api/v1/embeddings');
    expect(JSON.parse(String(request.body))).to.deep.equal({
      model: 'google/gemini-embedding-001',
      input: ['first idea', 'second idea'],
      encoding_format: 'float',
    });
  });

  it('retries malformed successful embedding responses once', async function() {
    const fetchStub = sinon.stub(globalThis, 'fetch');
    fetchStub.onFirstCall().resolves(new Response(JSON.stringify({
      error: { message: 'No successful provider responses' },
    }), { status: 200 }));
    fetchStub.onSecondCall().resolves(new Response(JSON.stringify({
      data: [{ embedding: [1, 0] }],
    }), { status: 200 }));

    const result = await callOpenRouterEmbeddings({
      apiKey: 'sk-or-v1-test',
      model: 'google/gemini-embedding-001',
      input: ['first idea'],
    });

    expect(result.embeddings).to.deep.equal([[1, 0]]);
    expect(fetchStub.callCount).to.equal(2);
  });
});
