import { Meteor } from 'meteor/meteor';
import { Histories, Tdfs } from '../../common/Collections';
import { SparcFigureRequests } from './sparcFigureLibraryStorage';
import { createSparcSourceLoader } from './sparcHistorySources';

function loader(answerKeys?: boolean) {
  return createSparcSourceLoader(
    (ids, fields) => Histories.find({ _id: { $in: ids }, tdfDeletedAt: { $exists: false } }, { fields }).fetchAsync(),
    (ids, fields) => SparcFigureRequests.find({ _id: { $in: ids }, kind: 'decision' }, { fields }).fetchAsync(),
    answerKeys === undefined ? undefined : {
      answerKeys,
      readWorksheetEvents: scopes => Histories.find({
        $or: scopes, tdfDeletedAt: { $exists: false }, 'sparc.worksheet.kind': { $in: ['start', 'exposure', 'complete'] },
      }, { fields: { userId: 1, TDFId: 1, sessionID: 1, levelUnit: 1, isMockUser: 1, time: 1,
        'sparc.pageKey': 1, 'sparc.worksheet.kind': 1, 'sparc.worksheet.attemptId': 1, 'sparc.worksheet.checkpointIndex': 1 } }).fetchAsync(),
      readLessons: (ids, fields) => Tdfs.find({ _id: { $in: ids } }, { fields }).fetchAsync(),
      readMocks: (ids, fields) => Meteor.users.find({ _id: { $in: ids }, isMockUser: true }, { fields }).fetchAsync(),
    },
  );
}

export const loadSparcHistorySources = loader();
export const loadOwnSparcAnswers = loader(false);
export const loadOwnedSparcAnswers = loader(true);
