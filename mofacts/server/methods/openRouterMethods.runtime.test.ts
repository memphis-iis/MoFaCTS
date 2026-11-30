import { expect } from 'chai';
import { Meteor } from 'meteor/meteor';
import { OPENROUTER_CALL_VERIFICATIONS } from '../../common/securityAudit/verificationCatalog';
import { registeredMeteorMethodSurfaces } from '../securitySurfaces/registerMeteorMethods';

// Full Meteor startup owns actual handler registration and caller-boundary checks.
describe('openRouterMethods Admin Tests configuration', function() {
  it('registers creator and lesson OpenRouter calls with an authenticated caller boundary', async function() {
    const observed = registeredMeteorMethodSurfaces();
    if (observed.state !== 'observed') throw Error(observed.reason);
    for (const verification of OPENROUTER_CALL_VERIFICATIONS) {
      const row: typeof observed.surfaces[number] | undefined = observed.surfaces.find(entry => entry.name === verification.method);
      expect(row?.verification).to.equal(verification);
      const handler = (Meteor as any).server.method_handlers[verification.method];
      try {
        await handler.call({ userId: null });
        expect.fail('An anonymous caller cannot request a provider operation');
      } catch (error: any) {
        expect(error.error).to.equal(401);
      }
    }
  });
});
