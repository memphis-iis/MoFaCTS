import { strict as assert } from 'node:assert';
import { Meteor } from 'meteor/meteor';
import { HISTORY_DOWNLOAD_METHOD_VERIFICATIONS } from '../../common/securityAudit/verificationCatalog';
import { registeredMeteorMethodSurfaces } from '../securitySurfaces/registerMeteorMethods';

// Requires the method registry composed by the real Meteor server.
describe('history export runtime bindings', () => {
  const handlers = () => (Meteor as any).server.method_handlers;
  it('binds the four history export methods and preserves missing-session denials', async () => {
    const observation = registeredMeteorMethodSurfaces();
    if (observation.state !== 'observed') throw new Error(observation.reason);
    const operations = {
      downloadDataByTeacher: 'owned-lessons', downloadOwnHistoryAcrossTdfs: 'own-history',
      downloadDataByClass: 'disabled-class', downloadDataById: 'owned-lesson',
    } as const;
    for (const verification of Object.values(HISTORY_DOWNLOAD_METHOD_VERIFICATIONS)) {
      const name: keyof typeof operations = verification.method;
      const entries: typeof observation.surfaces = observation.surfaces.filter(value => value.name === name);
      assert.equal(entries.length, 1);
      assert.equal(entries[0]?.verification, verification);
      assert.deepEqual(entries[0]?.policy, { kind: 'history-download', operation: operations[verification.method] });
      assert.equal(entries[0]?.dataEgress, verification.method === 'downloadDataByClass' ? 'none' : 'history-download-capability');
      await assert.rejects(() => handlers()[verification.method].call({}, 'synthetic-id'),
        (error: unknown) => error instanceof Meteor.Error && error.error === 401);
    }
  });
  it('keeps class-based export disabled for signed-in callers', async () => {
    await assert.rejects(() => handlers().downloadDataByClass.call({ userId: 'synthetic-user' }, 'synthetic-class'),
      (error: unknown) => error instanceof Meteor.Error && error.error === 403
        && error.reason === 'Class-based data download is not allowed in this flow');
  });
});
