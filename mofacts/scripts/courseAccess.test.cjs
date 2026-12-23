// Isolated course contracts. Installed Meteor handlers and Mongo transactions are tested in Meteor CI.
require('./registerHistoryTypescript.cjs');
const nodeTest = require('node:test');
const Module = require('node:module');
const { randomUUID } = require('node:crypto');
for (const name of ['describe', 'it', 'beforeEach', 'afterEach']) global[name] = nodeTest[name];
class MeteorError extends Error {
  constructor(error, reason) { super(reason); this.error = error; this.reason = reason; }
}
const session = new Map();
const settings = new Map();
const originalLoad = Module._load;
Module._load = function(request, parent, isMain) {
  if (request === 'meteor/meteor') return { Meteor: {
    Error: MeteorError, settings: { public: {} }, absoluteUrl: () => 'https://example.test/',
  } };
  if (request === 'meteor/accounts-base') return { Accounts: {} };
  if (request === 'meteor/random') return { Random: { id: randomUUID } };
  if (request === 'meteor/mongo') return { MongoInternals: {} };
  if (request === 'meteor/session') return { Session: session };
  if (request === '../../common/Collections') return { DynamicSettings: {
    findOneAsync: async ({ key }) => settings.get(key),
    upsertAsync: async ({ key }, modifier) => settings.set(key, { key, ...modifier.$set }),
  } };
  return originalLoad.call(this, request, parent, isMain);
};
try {
  require('../server/methods/courseMethods.test.ts');
  require('../server/methods/speechMethods.test.ts');
  require('../server/lib/apiKeyResolution.test.ts');
  require('../server/lib/courseLearnerSnapshotCache.test.ts');
  require('../server/lib/tdfPublicationAccess.test.ts');
  require('../client/views/home/courseTree.test.ts');
  require('../client/views/experimentSetup/classEditState.test.ts');
  require('../client/lib/courseAssignmentLaunchContext.test.ts');
  require('../client/lib/lessonRoute.test.ts');
} finally {
  Module._load = originalLoad;
}
