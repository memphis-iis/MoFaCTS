import { Mongo, MongoInternals } from 'meteor/mongo';
import { Random } from 'meteor/random';
import { Histories, StimulusCrowdStats } from '../../common/Collections';
import { recordStimulusCrowdOutcome } from './stimulusCrowdStats';
import { collectionMongoName } from '../../common/collectionOwnership';
import { createHistoryCommitStorage } from './historyCommitStorage';
import { getSparcContentUseStorage } from './sparcContentUseMongo';

// Source metadata is independent of the disposable dashboard cache.
export const HistoryCommitState = new Mongo.Collection(collectionMongoName('HistoryCommitState'));

export const historyCommitStorage = createHistoryCommitStorage({
  histories: Histories.rawCollection() as any,
  states: HistoryCommitState.rawCollection() as any,
  startSession: () => MongoInternals.defaultRemoteCollectionDriver().mongo.client.startSession(),
  prepareInsert: (userId, rows) => getSparcContentUseStorage().preparePresentations(userId, rows),
  async acceptInsert(userId, rows, session) {
    await getSparcContentUseStorage().acceptPresentations(userId, rows, session);
    // Only previously unseen rows reach this hook. Bind every eligible increment
    // to the same Mongo transaction as its history row and sequence allocation.
    for (const row of rows) {
      await recordStimulusCrowdOutcome({
        upsertAsync: (selector, modifier) => StimulusCrowdStats.rawCollection().updateOne(selector, {
          ...modifier,
          $setOnInsert: { _id: Random.id(), ...(modifier.$setOnInsert as Record<string, unknown>) },
        }, { upsert: true, session }),
      }, row);
    }
  },
});
