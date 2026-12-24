import { expect } from 'chai';
import { createDashboardLearnerConfigMethods } from './dashboardLearnerConfigMethods';

describe('learner settings access', function() {
  function fixture() {
    const content = { tdfs: { tutor: { setspec: {}, unit: [
      { unitname: 'Instructions', unitinstructions: 'Read' },
      { unitname: 'Practice', learningsession: { clusterlist: '0' }, deliverySettings: { drill: 10000 } },
    ] } } };
    const courseAssignment = { assignmentId: 'assignment', courseId: 'course', TDFId: 'lesson', launchSource: 'courses', launchMode: 'individual' };
    let saved: any;
    const configs: Record<string, unknown> = { other: { overrides: { setspec: {} } } };
    const reads: any[] = [];
    const methods = createDashboardLearnerConfigMethods({
      requireSessionLesson: async () => undefined,
      Meteor: { Error: class extends Error { constructor(code: string, reason: string) { super(`${code}: ${reason}`); } } },
      getAccessibleTdf: async (userId, tdfId, options) => {
        expect(userId).to.equal('enrolled-learner');
        if (options.courseAssignment?.assignmentId !== courseAssignment.assignmentId) throw new Error('Course access denied');
        return { _id: tdfId, content };
      },
      UserDashboardCache: {
        findOneAsync: async (selector: any, options: any) => {
          reads.push({ selector, options });
          return { learnerTdfConfigs: configs };
        },
        upsertAsync: async (selector: any, modifier: any) => {
          expect(selector).to.deep.equal({ userId: 'enrolled-learner' });
          saved = modifier;
          for (const [path, value] of Object.entries(modifier.$set)) {
            expect(path).to.match(/^learnerTdfConfigs\.[A-Za-z0-9_-]+$/);
            configs[path.split('.')[1]!] = value;
          }
        },
        updateAsync: async (selector: any, modifier: any) => {
          expect(selector).to.deep.equal({ userId: 'enrolled-learner' });
          saved = modifier;
          for (const path of Object.keys(modifier.$unset)) delete configs[path.split('.')[1]!];
        },
      },
    });
    return { methods, courseAssignment, reads, configs, getSaved: () => saved };
  }

  it('saves and reads the caller settings using the course access boundary', async function() {
    const f = fixture();
    const result = await f.methods.saveLearnerTdfConfig.call({ userId: 'enrolled-learner' }, 'lesson',
      { unit: { '1': { deliverySettings: { drill: 2500 } } } }, { courseAssignment: f.courseAssignment });
    expect(result.config.overrides?.unit?.['1']?.deliverySettings?.drill).to.equal(2500);
    expect(f.configs).to.have.property('other');
    expect(f.getSaved().$set).to.deep.equal({ 'learnerTdfConfigs.lesson': result.config });
    expect(f.reads).to.have.length(0);
    expect(await f.methods.getLearnerTdfConfig.call({ userId: 'enrolled-learner' }, 'lesson')).to.deep.equal(result.config);
    expect(f.reads.at(-1)).to.deep.equal({ selector: { userId: 'enrolled-learner' }, options: { fields: { 'learnerTdfConfigs.lesson': 1 } } });
  });

  it('keeps independent concurrent saves and clears only the requested entry', async function() {
    const f = fixture();
    const save = (id: string, drill: number) => f.methods.saveLearnerTdfConfig.call(
      { userId: 'enrolled-learner' }, id, { unit: { '1': { deliverySettings: { drill } } } },
      { courseAssignment: { ...f.courseAssignment, TDFId: id } });
    const [a, b] = await Promise.all([save('lesson', 2500), save('second', 6000)]);
    expect(f.reads).to.have.length(0);
    expect(f.configs).to.include({ lesson: a.config, second: b.config });
    await save('lesson', 10000);
    expect(f.getSaved()).to.deep.equal({ $unset: { 'learnerTdfConfigs.lesson': 1 } });
    expect(Object.keys(f.configs)).to.have.members(['other', 'second']);
  });

  it('rejects field paths before a settings read or write', async function() {
    const f = fixture();
    for (const id of ['lesson.nested', '$other']) {
      for (const call of [
        () => f.methods.getLearnerTdfConfig.call({ userId: 'enrolled-learner' }, id),
        () => f.methods.saveLearnerTdfConfig.call({ userId: 'enrolled-learner' }, id,
          { unit: { '1': { deliverySettings: { drill: 3000 } } } }, { courseAssignment: f.courseAssignment }),
      ]) {
        try { await call(); expect.fail('Expected a rejected ID'); }
        catch (error: any) { expect(error.message).to.include('invalid-args'); }
      }
    }
    expect(f.reads).to.have.length(0);
    expect(f.getSaved()).to.equal(undefined);
  });

  it('does not save when the shared lesson-access check denies the course context', async function() {
    const f = fixture();
    try {
      await f.methods.saveLearnerTdfConfig.call({ userId: 'enrolled-learner' }, 'lesson',
        { unit: { '1': { deliverySettings: { drill: 2500 } } } }, { courseAssignment: { assignmentId: 'unrelated' } });
      expect.fail('Expected denial');
    } catch (error: any) { expect(error.message).to.equal('Course access denied'); }
    expect(f.getSaved()).to.equal(undefined);
  });

  it('rejects unauthenticated reads and writes before accessing storage', async function() {
    const f = fixture();
    for (const call of [
      () => f.methods.getLearnerTdfConfig.call({}, 'lesson'),
      () => f.methods.saveLearnerTdfConfig.call({}, 'lesson', {}),
    ]) {
      try { await call(); expect.fail('Expected authentication failure'); }
      catch (error: any) { expect(error.message).to.include('Must be logged in'); }
    }
    expect(f.reads).to.have.length(0);
  });

  it('returns no settings for an absent lesson or inherited object property', async function() {
    const f = fixture();
    expect(await f.methods.getLearnerTdfConfig.call({ userId: 'enrolled-learner' }, 'absent')).to.equal(null);
    expect(await f.methods.getLearnerTdfConfig.call({ userId: 'enrolled-learner' }, '__proto__')).to.equal(null);
  });
});
