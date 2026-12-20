import { createHmac } from 'node:crypto';
import { Meteor } from 'meteor/meteor';
import { GlobalExperimentStates, Tdfs } from '../../common/Collections';
import { ProlificParticipations } from './prolificCollections';
import { studyOnlyAccount } from '../../common/participantPrivacy';

export async function loadParticipantExportKeys(rows: any[]) {
  const userIds = [...new Set(rows.map(row => row.userId))];
  const lessonIds = [...new Set(rows.map(row => row.TDFId))];
  // The history envelope permits userId without anonStudentId (including SPARC).
  // Resolve those ordinary rows in the same bounded batch as study pseudonyms.
  const missingLabelUserIds = [...new Set(rows.filter(row => !row.anonStudentId && typeof row.userId === 'string').map(row => row.userId))];
  const [participants, roots, states, users] = await Promise.all([
    ProlificParticipations.find({ userId: { $in: userIds } }, { fields: { userId: 1 } }).fetchAsync(),
    Tdfs.find({ 'content.tdfs.tutor.setspec.experimentTarget': { $type: 'string', $ne: '' },
      $or: [{ _id: { $in: lessonIds } }, { 'content.tdfs.tutor.setspec.conditionTdfIds': { $in: lessonIds } }] },
    { fields: { 'content.tdfs.tutor.setspec.conditionTdfIds': 1 } }).fetchAsync(),
    GlobalExperimentStates.find({ userId: { $in: userIds }, 'experimentState.experimentTarget': { $type: 'string', $ne: '' },
      $or: [{ TDFId: { $in: lessonIds } }, { 'experimentState.conditionTdfId': { $in: lessonIds } },
        { 'experimentState.currentTdfId': { $in: lessonIds } }] },
    { fields: { userId: 1, TDFId: 1, 'experimentState.conditionTdfId': 1, 'experimentState.currentTdfId': 1 } }).fetchAsync(),
    missingLabelUserIds.length ? Meteor.users.find({ _id: { $in: missingLabelUserIds } },
      { fields: { username: 1, 'profile.experiment': 1, 'profile.createdBy': 1 } }).fetchAsync() : [],
  ]);
  const ordinaryLabels = new Map(users.filter(user => !studyOnlyAccount(user)).map(user => [user._id, user.username]));
  const byUser = new Map(participants.map(p => [p.userId, p._id]));
  const savedRoots = new Map<string, string>();
  for (const state of states as any[]) {
    for (const id of [state.TDFId, state.experimentState?.conditionTdfId, state.experimentState?.currentTdfId].filter(Boolean)) {
      const pair = JSON.stringify([state.userId, id]);
      savedRoots.set(pair, savedRoots.has(pair) && savedRoots.get(pair) !== state.TDFId ? '' : state.TDFId);
    }
  }
  const lessonRoots = new Map<string, string>();
  for (const root of roots as any[]) {
    for (const id of [root._id, ...(root.content?.tdfs?.tutor?.setspec?.conditionTdfIds ?? [])]) {
      lessonRoots.set(id, lessonRoots.has(id) && lessonRoots.get(id) !== root._id ? '' : root._id);
    }
  }
  const key = createHmac('sha256', Meteor.settings.encryptionKey).update('MoFaCTS participant history v1').digest();
  return (row: any): string | undefined => {
    if (byUser.has(row.userId)) return byUser.get(row.userId);
    const rootId = row.currentRootTdfId ?? savedRoots.get(JSON.stringify([row.userId, row.TDFId])) ?? lessonRoots.get(row.TDFId);
    if (rootId === '') throw new Error('Ambiguous experiment root for historical row');
    if (rootId) {
      const label = createHmac('sha256', key).update(JSON.stringify([rootId, row.userId])).digest('hex');
      return row.levelUnitType === 'sparc' || row.eventType === 'sparc' ? label.slice(0, 55) : label;
    }
    if (row.isMockUser === true) return row.userId;
    if ((row.levelUnitType === 'sparc' || row.eventType === 'sparc') && row.userId) {
      return createHmac('sha256', key).update(JSON.stringify(['sparc', row.userId])).digest('hex').slice(0, 55);
    }
    if (!row.anonStudentId) return ordinaryLabels.get(row.userId);
  };
}
