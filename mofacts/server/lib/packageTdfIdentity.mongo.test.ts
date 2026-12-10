import { strict as assert } from 'node:assert';
import { Random } from 'meteor/random';
import { Tdfs } from '../../common/Collections';

// Requires real MongoDB index enforcement. Discovered by server-test-entry.js;
// deliberately separate from the dependency-injected standalone contracts.
describe('packageTdfIdentity MongoDB ownership constraint', function() {
  it('characterizes single-parent database enforcement and its existing-data requirement', async function() {
    // Index creation and the competing writes use the isolated Mongo replica set.
    this.timeout(15_000);
    const collection = Tdfs.rawDatabase().collection<{ _id: string }>(`testConditionOwnership_${Random.id()}`);
    const field = 'content.tdfs.tutor.setspec.conditionTdfIds';
    const root = (_id: string, conditionTdfIds: string[]) => ({ _id, content: { tdfs: { tutor: { setspec: { conditionTdfIds } } } } });
    const requireUniqueChild = () => collection.createIndex({ [field]: 1 }, {
      unique: true, partialFilterExpression: { [`${field}.0`]: { $exists: true } },
    });
    const duplicateKey = (error: any) => error?.code === 11000;
    try {
      await collection.insertMany([root('legacy-a', ['legacy']), root('legacy-b', ['legacy'])]);
      await assert.rejects(requireUniqueChild, duplicateKey);
      assert.equal(await collection.countDocuments({ [field]: 'legacy' }), 2);
      await collection.deleteMany({ _id: { $in: ['legacy-a', 'legacy-b'] } });

      await requireUniqueChild();
      await collection.insertMany([root('standalone-a', []), root('standalone-b', []), root('root-a', ['a']), root('root-b', ['b'])]);
      const results = await Promise.allSettled([
        collection.updateOne({ _id: 'root-a' }, { $set: { [field]: ['a', 'competing-child'] } }),
        collection.updateOne({ _id: 'root-b' }, { $set: { [field]: ['b', 'competing-child'] } }),
      ]);
      assert.equal(results.filter(result => result.status === 'fulfilled' && result.value.modifiedCount === 1).length, 1);
      assert.equal(results.filter(result => result.status === 'rejected' && duplicateKey(result.reason)).length, 1);
      assert.equal(await collection.countDocuments({ [field]: 'competing-child' }), 1);
      assert.equal(await collection.countDocuments({ [field]: { $in: ['a', 'b'] } }), 2);
    } finally {
      await collection.drop();
    }
  });
});
