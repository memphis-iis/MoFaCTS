import assert from 'node:assert/strict';
import { Meteor } from 'meteor/meteor';
import { Random } from 'meteor/random';
import { ProlificParticipations } from './prolificCollections';
import { loadParticipantExportKeys } from './participantExport';
import { writeHistoryExport } from './historyExport';

describe('history export account and participant identity', function() {
  it('resolves userId-only SPARC rows while preserving historical labels and study pseudonyms', async function() {
    const ordinary = Random.id(), study = Random.id(), prolific = Random.id();
    const participation = Random.id();
    const username = `synthetic-export-${ordinary}`;
    try {
      await Meteor.users.insertAsync({ _id: ordinary, username });
      await Meteor.users.insertAsync({ _id: study, username: 'private-study-label', profile: { experiment: true } });
      await Meteor.users.insertAsync({ _id: prolific, username: 'private-prolific-label' });
      await ProlificParticipations.insertAsync({ _id: participation, userId: prolific,
        participantId: prolific, studyId: study, submissionId: participation });
      const rows = [
        { userId: ordinary, TDFId: 'synthetic-ordinary', eventType: 'sparc', levelUnitType: 'sparc', time: 1 },
        { userId: ordinary, TDFId: 'synthetic-ordinary', anonStudentId: 'recorded-label', time: 2 },
        { userId: study, TDFId: 'synthetic-condition', currentRootTdfId: 'synthetic-root', anonStudentId: 'private-study-label', time: 3 },
        { userId: prolific, TDFId: 'synthetic-prolific', time: 4 },
        { userId: study, TDFId: 'synthetic-unbound', time: 5 },
        { userId: 'synthetic-deleted-account', TDFId: 'synthetic-ordinary', anonStudentId: 'retained-label', time: 6 },
      ];
      let output = '';
      await writeHistoryExport(rows, chunk => { output += chunk; }, error => { throw error; }, loadParticipantExportKeys);
      const [header, ...records] = output.trimEnd().split('\n').map(line => line.split('\t'));
      const index = header!.indexOf('Anon Student Id');
      const labels = records.map(row => row[index]);
      assert.match(labels[0]!, /^[a-f0-9]{55}$/);
      assert.ok(!output.includes(username));
      assert.equal(labels[1], 'recorded-label');
      assert.match(labels[2]!, /^[a-f0-9]{64}$/);
      assert.equal(labels[3], participation);
      assert.equal(labels[4], ''); // Never expose a study account's username without its study binding.
      assert.equal(labels[5], 'retained-label');
      assert.equal(output.includes('private-study-label'), false);
      assert.equal(output.includes('private-prolific-label'), false);
      assert.equal(rows[0]!.userId, ordinary); // Export does not rewrite durable history.
      assert.equal('anonStudentId' in rows[0]!, false);
    } finally {
      await ProlificParticipations.removeAsync({ _id: participation });
      await Meteor.users.removeAsync({ _id: { $in: [ordinary, study, prolific] } });
    }
  });
});
