import { expect } from 'chai';
import { LESSON_PROVIDER_KEY_FIELDS } from '../../common/lessonProviderKeys';
import { removeRuntimeTdfSecrets } from '../lib/runtimeTdf';
import { buildLearnerAnalyticsOverview, createLearnerAnalyticsMethods } from './learnerAnalyticsMethods';

class MeteorError extends Error {
  error: string;

  constructor(error: string, message: string) {
    super(message);
    this.error = error;
  }
}

// Apply the method's dotted inclusion fields to the in-memory fixture, preserving array indexes.
function projectFixture(value: any, fields: string[]): any {
  if (fields.includes('') || value == null) return value;
  if (Array.isArray(value)) return value.map(entry => projectFixture(entry, fields));
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(value)) {
    const paths = fields.filter(field => field === key || field.startsWith(key + '.'));
    if (paths.length) result[key] = projectFixture(value[key], paths.map(path => path.slice(key.length + 1)));
  }
  return result;
}

export function createMethodFixture(rowCount = 0) {
  const rows: Array<Record<string, any>> = Array.from({ length: rowCount }, (_, index) => ({
    _id: String(index + 1).padStart(6, '0'),
    userId: 'learner',
    TDFId: 'lesson',
    levelUnit: 0,
    levelUnitType: 'model',
    outcome: index % 2 === 0 ? 'correct' : 'incorrect',
    recordedServerTime: new Date(index * 1000).toISOString(),
  }));
  const historyQueries: Array<{ selector: any; options: any }> = [];
  let authorizationChecks = 0;
  let authorized = true;
  const checkpoint = { sequence: 0, repairRevision: 0 };
  let historyRead: (() => void) | undefined;
  const lesson = {
    TDFId: 'lesson',
    displayName: 'Lesson',
    firstContentUnitType: 'learning',
    currentStimuliSetId: null,
    progress: { lastPracticed: '2026-08-08T12:00:00.000Z' },
  };
  const rootTdfDoc = {
    _id: 'lesson',
    stimuliSetId: null,
    content: { tdfs: { tutor: { unit: [{}] } } },
  };
  const tdfs = new Map<string, any>([['lesson', rootTdfDoc]]);
  const tdfQueries: Array<{ _id: string; fields: Record<string, number> }> = [];
  const flatStimuli: Record<string, unknown>[] = [];
  const Histories = {
    find(selector: any, options: any = {}) {
      historyQueries.push({ selector, options });
      let selected = rows.filter((row) => (
        row.userId === selector.userId
        && selector.TDFId.$in.includes(row.TDFId)
        && (row.historySequence === undefined || row.historySequence <= selector.$or[1].historySequence.$lte)
        && (!selector._id?.$lte || row._id <= selector._id.$lte)
        && (!selector._id?.$gt || row._id > selector._id.$gt)
        && !(selector.$nor || []).some((clause: Record<string, unknown>) => Object.entries(clause).every(([key, value]) => row[key] === value))
      ));
      selected.sort((left, right) => {
        if (options.sort?.recordedServerTime === -1) {
          const byTime = right.recordedServerTime.localeCompare(left.recordedServerTime);
          if (byTime) return byTime;
        }
        return options.sort?._id === -1 ? right._id.localeCompare(left._id) : left._id.localeCompare(right._id);
      });
      if (Number.isSafeInteger(options.limit)) selected = selected.slice(0, options.limit);
      if (options.fields) {
        selected = selected.map(row => projectFixture(row, Object.keys(options.fields)));
      }
      return {
        fetchAsync: async () => { historyRead?.(); return selected; },
        countAsync: async () => selected.length,
      };
    },
  };
  const methods = createLearnerAnalyticsMethods({
    Meteor: { Error: MeteorError },
    Tdfs: {
      findOneAsync: async ({ _id, $or }: any, { fields }: any) => {
        tdfQueries.push({ _id, fields });
        if ($or && !authorized) return null;
        return projectFixture(tdfs.get(_id), Object.keys(fields));
      },
      find: (selector: any, { fields }: any) => ({ fetchAsync: async () => {
        expect(selector.$or).to.deep.include({ ownerId: 'learner' });
        return [...tdfs.values()].filter(tdf => tdf.content?.tdfs?.tutor?.setspec?.conditionTdfIds
          ?.includes(selector['content.tdfs.tutor.setspec.conditionTdfIds'])).map(tdf => projectFixture(tdf, Object.keys(fields)));
      } }),
    },
    Histories,
    readHistorySource: async () => ({ ...checkpoint }),
    StimulusCrowdStats: { find: () => ({ fetchAsync: async () => [] }) },
    getPracticeDashboardSnapshot: async () => {
      authorizationChecks += 1;
      return { lessons: authorized ? [lesson] : [] };
    },
    getStimuliSetById: async () => flatStimuli,
    getResponseKCMapForTdf: async () => ({}),
    now: () => Date.parse('2026-08-08T12:00:00.000Z'),
  });
  return {
    rows,
    lesson,
    tdfs,
    tdfQueries,
    flatStimuli,
    methods,
    historyQueries,
    checkpoint,
    onHistoryRead(callback: () => void) { historyRead = callback; },
    get authorizationChecks() { return authorizationChecks; },
    revokeAuthorization() { authorized = false; },
  };
}

const providerFields = Object.fromEntries(LESSON_PROVIDER_KEY_FIELDS.map(key => [key, 'private-marker']));

function familyRoot() {
  return { _id: 'lesson', content: { tdfs: { tutor: { setspec: {
    ...providerFields, condition: ['first.json', 'second.json'], conditionTdfIds: ['first', 'second'],
  } } } } };
}

export function modelLesson(_id: string) {
  const targets = {
    expectations: [{ id: 'expectation', content: [{ text: 'private-marker' }] }],
    misconceptions: [{ id: 'misconception', content: [{ text: 'private-marker' }] }],
  };
  return {
    _id, stimuliSetId: 37, userId: 'private-marker',
    content: { tdfs: { tutor: {
      setspec: { ...providerFields, lessonname: 'Sample' },
      deliverySettings: [{ optimalThreshold: 0.78, branchingEnabled: false, fontsize: 22 }],
      unit: [
        { unitinstructions: 'private-marker' },
        { learningsession: { clusterlist: '0' }, deliverySettings: { optimalThreshold: 0.8, drill: true } },
      ],
    } } },
    rawStimuliFile: { setspec: {
      sparcPages: [{ display: { autoTutorTargets: targets } }],
      clusters: [{ clusterKC: 'c', stims: [{
        stimulusKC: 'item', parameter: '0.2,0.8,0.1', response: { correctResponse: 'Alpha' },
        display: { text: 'private-marker' },
      }] }],
    } },
  };
}

describe('learnerAnalyticsMethods', function() {
  it('sanitizes a copy of runtime lessons without changing their stored keys or authored targets', function() {
    const stored = modelLesson('lesson');
    const sanitized = removeRuntimeTdfSecrets(stored);
    expect(sanitized.content.tdfs.tutor.setspec).to.deep.equal({ lessonname: 'Sample' });
    expect(sanitized.rawStimuliFile.setspec.sparcPages[0]?.display.autoTutorTargets).to.deep.equal({
      expectations: [{ id: 'expectation' }], misconceptions: [{ id: 'misconception' }],
    });
    expect(stored).to.deep.equal(modelLesson('lesson'));
  });

  for (const modelId of ['lesson', 'second']) {
    it(`limits analytics to model inputs for the ${modelId === 'lesson' ? 'root lesson' : 'latest practiced condition'}`, async function() {
      const fixture = createMethodFixture(2);
      if (modelId === 'second') {
        fixture.tdfs.set('lesson', familyRoot());
        // The most recently practiced condition need not have the greatest history id.
        fixture.rows[0]!.TDFId = 'second';
        fixture.rows[0]!.recordedServerTime = new Date(2000).toISOString();
        fixture.rows[1]!.TDFId = 'first';
      }
      fixture.tdfs.set(modelId, modelLesson(modelId));
      const stimulus = { stimuliSetId: 37, clusterKC: 'c', stimulusKC: 'item', responseKC: 'r', correctResponse: 'Alpha', params: '0.2,0.8,0.1' };
      fixture.flatStimuli.push({ ...stimulus, textStimulus: 'private-marker', imageStimulus: 'private-marker' });
      Object.assign(fixture.lesson, { learnerConfig: {
        source: { tdfId: 'private-marker' },
        overrides: { setspec: { audioPromptMode: 'all' }, unit: { '1': { deliverySettings: { optimalThreshold: 0.85, drill: false } } } },
      } });
      const source = await fixture.methods.getLearnerLessonAnalyticsSource.call({ userId: 'learner' }, { rootTdfId: 'lesson' });
      const input = source.modelInput;
      if (!input) throw new Error('Expected model input');
      expect(input.tdfDoc).to.include({ _id: modelId, stimuliSetId: 37 });
      expect(input.tdfDoc).not.to.have.property('userId');
      expect(input.tdfDoc).not.to.have.nested.property('content.tdfs.tutor.setspec');
      expect(input.tdfDoc).not.to.have.nested.property('rawStimuliFile.setspec.sparcPages');
      expect(input.tdfDoc).to.have.deep.nested.property('content.tdfs.tutor.unit', [
        {}, { learningsession: { clusterlist: '0' }, deliverySettings: { optimalThreshold: 0.85 } },
      ]);
      expect(input.tdfDoc).to.have.deep.nested.property('content.tdfs.tutor.deliverySettings', [{ optimalThreshold: 0.78, branchingEnabled: false }]);
      expect(input.flatStimuli).to.deep.equal([stimulus]);
      expect(input).not.to.have.property('learnerConfig');
      const serialized = JSON.stringify(source);
      for (const key of [...LESSON_PROVIDER_KEY_FIELDS, 'conditionTdfIds', 'private-marker']) {
        expect(serialized).not.to.contain(key);
      }
      expect(fixture.tdfQueries.map(query => query._id)).to.deep.equal(modelId === 'lesson' ? ['lesson'] : ['lesson', 'second']);
      for (const { fields } of fixture.tdfQueries) {
        expect(fields).not.to.have.property('content');
        expect(fields).not.to.have.property('rawStimuliFile');
        expect(fields).to.have.property('content.tdfs.tutor.unit.learningsession.calculateProbability', 1);
        expect(fields).to.have.property('rawStimuliFile.setspec.clusters.stims.response.correctResponse', 1);
      }
      expect(fixture.tdfs.get(modelId)).to.deep.equal(modelLesson(modelId));
    });
  }

  it('omits the model when no condition has been practiced by this learner', async function() {
    const fixture = createMethodFixture(1);
    fixture.tdfs.set('lesson', familyRoot());
    fixture.rows.push({ ...fixture.rows[0], userId: 'someone-else', TDFId: 'second' });
    const source = await fixture.methods.getLearnerLessonAnalyticsSource.call({ userId: 'learner' }, { rootTdfId: 'lesson' });
    expect(source).not.to.have.property('modelInput');
    expect(fixture.tdfQueries.map(query => query._id)).to.deep.equal(['lesson']);
  });

  it('excludes historical copies from snapshot bounds, counts and pages while retaining originals', async function() {
    const fixture = createMethodFixture(2);
    fixture.rows[0]!.levelUnitType = 'schedule';
    fixture.rows[0]!.modelEvidenceSource = 'assessment';
    fixture.rows.push({ ...fixture.rows[0], _id: '000003', levelUnitType: 'model' });
    const source = await fixture.methods.getLearnerLessonAnalyticsSource.call({ userId: 'learner' }, { rootTdfId: 'lesson' });
    expect(source.historyRowCount).to.equal(2);
    expect(source.historyPage.rows.map((row: any) => row._id)).to.deep.equal(['000001', '000002']);
    expect(source.historyPage.rows[0]).to.include({ levelUnitType: 'schedule', modelEvidenceSource: 'assessment' });
    for (const query of fixture.historyQueries) {
      expect(query.selector.$nor).to.deep.equal([{ levelUnitType: 'model', modelEvidenceSource: 'assessment' }]);
    }
  });

  it('offers only practiced study sets and defaults to the most recent one', function() {
    const overview = buildLearnerAnalyticsOverview({
      lessons: [
        { TDFId: 'unused', displayName: 'Unused', firstContentUnitType: 'learning', progress: { lastPracticed: null } },
        { TDFId: 'older', displayName: 'Older', firstContentUnitType: 'learning', progress: { lastPracticed: '2026-08-01T12:00:00.000Z' } },
        { TDFId: 'newer', displayName: 'Newer', firstContentUnitType: 'autotutor', progress: { lastPracticed: '2026-08-08T12:00:00.000Z' } },
      ],
    });

    expect(overview.lessons.map((lesson) => lesson.rootTdfId)).to.deep.equal(['newer', 'older']);
    expect(overview.defaultLessonId).to.equal('newer');
  });

  it('requires authentication and lesson authorization for source data', async function() {
    const fixture = createMethodFixture();
    let unauthenticated: unknown;
    try {
      await fixture.methods.getLearnerLessonAnalyticsSource.call({ userId: null }, { rootTdfId: 'lesson' });
    } catch (error) {
      unauthenticated = error;
    }
    expect(unauthenticated).to.be.instanceOf(MeteorError).and.have.property('error', 'not-authorized');

    fixture.revokeAuthorization();
    let unauthorized: unknown;
    try {
      await fixture.methods.getLearnerLessonAnalyticsSource.call({ userId: 'learner' }, { rootTdfId: 'lesson' });
    } catch (error) {
      unauthorized = error;
    }
    expect(unauthorized).to.be.instanceOf(MeteorError).and.have.property('error', 'not-authorized');
  });

  it('returns a versioned empty source without unrelated learner fields', async function() {
    const fixture = createMethodFixture();
    const source = await fixture.methods.getLearnerLessonAnalyticsSource.call(
      { userId: 'learner' },
      { rootTdfId: 'lesson' },
    );
    expect(source.version).to.equal(1);
    expect(source.historyRowCount).to.equal(0);
    expect(source.historyPage).to.deep.equal({ version: 1, rows: [], nextCursor: null });
    expect(source).not.to.have.property('modelInput');
  });

  it('uses stable, self-scoped 1000-row pagination and reauthorizes every page', async function() {
    const fixture = createMethodFixture(1002);
    for (const index of [0, 1000]) {
      Object.assign(fixture.rows[index]!, {
        responseValue: 'private-marker', problemStartTime: 1000,
        sparc: { practiceObservation: { practiceDurationMs: 1200, text: 'private-marker' } },
      });
    }
    const source = await fixture.methods.getLearnerLessonAnalyticsSource.call(
      { userId: 'learner' },
      { rootTdfId: 'lesson' },
    );
    expect(source.historyPage.rows).to.have.length(1000);
    expect(source.historyRowCount).to.equal(1002);
    expect(source.historyPage.nextCursor).to.be.a('string');
    if (!source.historyPage.nextCursor) throw new Error('Expected another history page');

    fixture.rows.push({
      _id: '001000-extra', userId: 'learner', TDFId: 'lesson', levelUnit: 0, historySequence: 1,
      levelUnitType: 'model', outcome: 'correct', recordedServerTime: new Date().toISOString(),
    });
    fixture.checkpoint.sequence = 1;
    const secondPage = await fixture.methods.getLearnerLessonAnalyticsHistoryPage.call(
      { userId: 'learner' },
      { rootTdfId: 'lesson', cursor: source.historyPage.nextCursor },
    );
    expect(secondPage.rows).to.have.length(2);
    for (const page of [source.historyPage, secondPage]) {
      expect(page.rows[0]?.sparc).to.deep.equal({ practiceObservation: { practiceDurationMs: 1200 } });
      expect(page.rows[0]).not.to.have.property('problemStartTime');
      expect(JSON.stringify(page)).not.to.contain('private-marker');
    }
    expect(secondPage.nextCursor).to.equal(null);
    expect(fixture.authorizationChecks).to.equal(1);
    expect(Object.keys(fixture.tdfQueries[1]!.fields).some(key => key.startsWith('rawStimuliFile'))).to.equal(false);
    expect(fixture.historyQueries.every(({ selector }) => selector.userId === 'learner')).to.equal(true);
    const pageQuery = fixture.historyQueries.find(({ options }) => options.limit === 1001);
    expect(pageQuery?.options.fields).to.not.have.property('userId');
  });

  for (const timing of ['before', 'during']) {
    it(`rejects a repair ${timing} a continuation read, preserving the unsequenced baseline`, async function() {
      const f = createMethodFixture(1001);
      f.rows[1000]!.historySequence = 1;
      f.checkpoint.sequence = 1;
      const context = { userId: 'learner' };
      const source = await f.methods.getLearnerLessonAnalyticsSource.call(context, { rootTdfId: 'lesson' });
      expect(source.historyRowCount).to.equal(1001);
      const cursor = source.historyPage.nextCursor!;
      if (timing === 'before') f.checkpoint.repairRevision++;
      else f.onHistoryRead(() => f.checkpoint.repairRevision++);
      let error: any;
      try { await f.methods.getLearnerLessonAnalyticsHistoryPage.call(context, { rootTdfId: 'lesson', cursor }); }
      catch (caught) { error = caught; }
      expect(error?.error).to.equal('invalid-state');
    });
  }

  it('refuses further pages if a formerly independent lesson becomes a hidden child', async function() {
    const f = createMethodFixture(1001);
    const context = { userId: 'learner' };
    const source = await f.methods.getLearnerLessonAnalyticsSource.call(context, { rootTdfId: 'lesson' });
    const parent = familyRoot();
    parent.content.tdfs.tutor.setspec.conditionTdfIds[0] = 'lesson';
    f.tdfs.set('parent', { ...parent, _id: 'parent' });
    let error: any;
    try {
      await f.methods.getLearnerLessonAnalyticsHistoryPage.call(context, { rootTdfId: 'lesson', cursor: source.historyPage.nextCursor! });
    } catch (caught) { error = caught; }
    expect(error?.error).to.equal('not-authorized');
  });

  it('rejects invalid cursors before reading another history page', async function() {
    const fixture = createMethodFixture();
    let caught: unknown;
    try {
      await fixture.methods.getLearnerLessonAnalyticsHistoryPage.call(
        { userId: 'learner' },
        { rootTdfId: 'lesson', cursor: 'not-a-cursor' },
      );
    } catch (error) {
      caught = error;
    }
    expect(caught).to.be.instanceOf(MeteorError).and.have.property('error', 'invalid-args');
    expect(fixture.historyQueries).to.deep.equal([]);
  });

  it('keeps unpracticed conditions out of the cursor and rejects a changed family before the next read', async function() {
    const fixture = createMethodFixture(1001);
    const root = familyRoot();
    fixture.tdfs.set('lesson', root);
    fixture.tdfs.set('second', modelLesson('second'));
    for (const row of fixture.rows) row.TDFId = 'second';
    const context = { userId: 'learner' };
    const source = await fixture.methods.getLearnerLessonAnalyticsSource.call(context, { rootTdfId: 'lesson' });
    const cursor = source.historyPage.nextCursor;
    if (!cursor) throw new Error('Expected another history page');
    const decoded = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    expect(decoded).to.have.keys(['version', 'rootTdfId', 'familyDigest', 'sequence', 'repairRevision', 'afterId']);
    expect(Object.values(decoded)).not.to.include('first');
    const request = { rootTdfId: 'lesson', cursor };
    const next = await fixture.methods.getLearnerLessonAnalyticsHistoryPage.call(context, request);
    expect(next.rows).to.have.length(1);
    const reads = fixture.historyQueries.length;
    root.content.tdfs.tutor.setspec.conditionTdfIds[0] = 'replacement';
    for (const expected of ['invalid-args', 'not-authorized']) {
      if (expected === 'not-authorized') fixture.revokeAuthorization();
      let caught: unknown;
      try {
        await fixture.methods.getLearnerLessonAnalyticsHistoryPage.call(context, request);
      } catch (error) {
        caught = error;
      }
      expect(caught).to.be.instanceOf(MeteorError).and.have.property('error', expected);
      expect(fixture.historyQueries).to.have.length(reads);
    }
  });
});
