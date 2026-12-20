import { strict as assert } from 'node:assert';
import { DDPRateLimiter } from 'meteor/ddp-rate-limiter';
import { registerDdpRateLimits } from './ddpRateLimits';

describe('DDP rate limits', function() {
  it('leaves authenticated SPARC and OpenRouter usage uncapped while retaining account controls', async function() {
    registerDdpRateLimits({ serverConsole: () => {} });
    const limiter = DDPRateLimiter as typeof DDPRateLimiter & {
      findAllMatchingRulesAsync(input: { type: string; name: string; connectionId: string; userId: string }): Promise<unknown[]>;
    };
    const matching = (name: string) => limiter.findAllMatchingRulesAsync({
      type: 'method', name, connectionId: 'test-connection', userId: 'test-account',
    });
    assert.ok((await matching('login')).length > 0);
    assert.ok((await matching('updateOwnOpenRouterSettings')).length > 0);

    for (const name of [
      'callAdminTestResolvedOpenRouterJson', 'callAdminTestOpenRouterRequest',
      'callAiContentOpenRouterRequest', 'callResolvedOpenRouterJson', 'callResolvedOpenRouterEmbeddings',
      'lookupSparcPrimitive', 'publishSparcPrimitive', 'reviseSparcPrimitive', 'resolveSparcVisualSupport',
      'prepareSparcVideoCatalogTarget', 'saveSparcVideoCatalogPassages',
    ]) assert.equal((await matching(name)).length, 0, name);
  });
});
