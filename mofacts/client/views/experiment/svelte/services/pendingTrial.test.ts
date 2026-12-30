import { strict as assert } from 'node:assert';
import { PendingTrial } from './pendingTrial';

describe('accepted practice trial recovery', () => {
  it('resends the original record after a lost acknowledgement and shares overlapping retries', async () => {
    const pending = new PendingTrial();
    const course = { assignmentId: 'original' };
    const times = [11, 13];
    let builds = 0, outcomes = 0, afterWrites = 0;
    const writes: string[] = [];
    const save = () => pending.save(
      trialId => {
        builds++;
        return {
          record: { trialId, course, times, input: 'original answer' },
          applyOutcome: () => { outcomes++; },
        };
      },
      async record => {
        writes.push(JSON.stringify(record));
        if (writes.length === 1) throw new Error('lost acknowledgement');
      },
      async () => { afterWrites++; },
    );
    const first = save();
    assert.equal(first, save());
    await assert.rejects(first, /lost acknowledgement/);
    assert.equal(outcomes, 0);
    course.assignmentId = 'changed';
    times.push(17);
    const accepted = await Promise.all([save(), save()]);
    assert.equal(accepted[0], accepted[1]);
    assert.deepEqual(accepted[0], {
      trialId: pending.trialId, course: { assignmentId: 'original' }, times: [11, 13], input: 'original answer',
    });
    assert.equal(builds, 1);
    assert.equal(writes.length, 2);
    assert.equal(writes[0], writes[1]);
    assert.equal(afterWrites, 1);
    assert.equal(outcomes, 1);
    assert.notEqual(new PendingTrial().trialId, pending.trialId);
    assert.ok(!JSON.stringify(pending).includes('original answer'));
  });

  it('retries an interrupted local publication without repeating either saved write', async () => {
    const pending = new PendingTrial();
    let writes = 0, followups = 0, publications = 0;
    const save = () => pending.save(
      trialId => ({
        record: { trialId },
        applyOutcome: () => {
          if (++publications === 1) throw new Error('local publication interrupted');
        },
      }),
      async () => { writes++; },
      async () => { followups++; },
    );
    await assert.rejects(save(), /publication interrupted/);
    await Promise.all([save(), save()]);
    assert.deepEqual([writes, followups, publications], [1, 1, 2]);
  });

  it('keeps the observation time across a failed engine attempt', async () => {
    const pending = new PendingTrial();
    await pending.save(trialId => ({ record: { trialId, learningTime: 8000 }, applyOutcome() {} }),
      async () => {}, async () => {});
    const observations: number[] = [];
    const advance = () => pending.advance(async timestamp => {
      observations.push(timestamp);
      if (observations.length === 1) throw new Error('model change cancelled');
    });
    await assert.rejects(advance(), /model change cancelled/);
    await new Promise(resolve => setTimeout(resolve, 10));
    await Promise.all([advance(), advance()]);
    assert.equal(observations[0], 8000);
    assert.deepEqual(observations, [observations[0], observations[0]]);
  });

  it('retries a failed follow-up without repeating a confirmed write or advancement', async () => {
    const pending = new PendingTrial();
    let writes = 0, followups = 0, outcomes = 0, advances = 0;
    const save = () => pending.save(
      trialId => ({ record: { trialId, learningTime: 1000 }, applyOutcome: () => { outcomes++; } }),
      async () => { writes++; },
      async () => {
        if (++followups === 1) throw new Error('follow-up failed');
      },
    );
    await assert.rejects(save(), /follow-up failed/);
    assert.equal(outcomes, 0);
    await save();
    await save();
    assert.deepEqual([writes, followups, outcomes], [1, 2, 1]);
    const advance = () => pending.advance(async () => { advances++; });
    await Promise.all([advance(), advance()]);
    await advance();
    assert.equal(advances, 1);
  });
});
