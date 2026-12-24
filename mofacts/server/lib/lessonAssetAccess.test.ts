import { strict as assert } from 'node:assert';
import { resolveLessonAssetAccess } from './lessonAssetAccess';
import { progressiveRevisionId } from './progressiveAssignmentRevision';

describe('runtime lesson media authorization', function() {
  it('selects only the requested condition, including numeric and string set identities', async function() {
    const deps = {
      findAccessibleAssetRoot: async () => ({ stimuliSetId: 1, content: { tdfs: { tutor: { setspec: {
        condition: ['a.json', 'b.json'], conditionTdfIds: ['a', 'b'],
      } } } } }),
      Tdfs: { findOneAsync: async (selector: any) => {
        assert.equal(selector._id, 'b');
        assert.deepEqual(selector.tdfAvailability, { $ne: 'repair-required' });
        return { stimuliSetId: 3 };
      } },
    } as any;
    const resolve = (tdfId: string) => resolveLessonAssetAccess(deps, 'learner', { rootTdfId: 'root', tdfId });
    assert.deepEqual(await resolve('root'), { live: true, setIds: [1, '1'] });
    assert.deepEqual(await resolve('b'), { live: true, setIds: [3, '3'] });
    await assert.rejects(resolve('unrelated'), { error: 403 });
    await assert.rejects(resolve('invalid.path'), { error: 'invalid-args' });
  });

  it('uses only the validated progressive prefix and rechecks current membership', async function() {
    const ids = ['first', 'endpoint', 'later'];
    const revision = progressiveRevisionId(ids);
    const rows = (items: any[]) => ({ fetchAsync: async () => items });
    let enrolled = true;
    const deps = {
      normalizeCanonicalId: (value: unknown) => typeof value === 'string' ? value : null,
      Assignments: { findOneAsync: async () => ({ assignmentType: 'progressive', memberTdfIds: ids,
        progressiveRevisions: { [revision]: ids } }) },
      Courses: { find: () => rows([{ _id: 'course' }]) },
      SectionUserMap: { find: () => rows(enrolled ? [{ sectionId: 's' }] : []) },
      Sections: { find: () => rows([{ courseId: 'course' }]) },
      getMethodAuthorizationDeps: () => ({ userIsInRoleAsync: async () => false }),
      Tdfs: { find: (selector: any) => {
        assert.deepEqual(selector._id.$in, ['first', 'endpoint']);
        return rows([{ stimuliSetId: 's1' }, { stimuliSetId: 's2' }]);
      } },
    } as any;
    const request = { rootTdfId: 'endpoint', tdfId: 'endpoint', courseAssignment: {
      assignmentId: 'assignment', courseId: 'course', TDFId: 'endpoint', launchSource: 'courses',
      launchMode: 'progressive', progressiveEndpointTdfId: 'endpoint', progressiveRevisionId: revision,
    } };
    const resolve = () => resolveLessonAssetAccess(deps, 'learner', request);
    assert.deepEqual(await resolve(), { live: false, setIds: ['s1', 's2'] });
    enrolled = false;
    await assert.rejects(resolve(), { error: 403 });
  });
});
