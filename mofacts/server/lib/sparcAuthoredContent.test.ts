import { strict as assert } from 'node:assert';
import { createMoveLibraryService, SparcCandidateUnusableError, type MoveEntry, type MoveRequest, type MoveStore } from './sparcMoveLibraryService';
import { SparcContentAlreadyUsedError } from './sparcContentUse';
import { sparcPrimitiveContentUseKeys } from '../../../learning-components/runtime/sparcContentUseIdentity';
import { sparcInstructionalNeedText } from '../../../learning-components/runtime/sparcInstructionalNeed';
import { omitSparcAuthoredContent, sparcAuthoredContentErrors, SPARC_AUTHORED_PIECE_MAX_BYTES } from '../../../learning-components/runtime/sparcAuthoredContent';
import { SPARC_MOVE_LIBRARY_VERSION, type SparcPrimitiveQuery } from '../../../learning-components/runtime/sparcMoveLibraryContract';

const target = { clusterKC: 'Photo.Carbon', text: 'Carbon in glucose comes from carbon dioxide.' };
const misconception = { id: 'm1', text: 'Plants get their mass from soil.' };

const sources = [{ label: 'Unit 3 reader', text: 'Light energy becomes chemical energy in glucose.' }];
const explanation = { kind: 'instruction', text: 'Light powers sugar production.', sources };
const example = { kind: 'instruction', text: 'Carbon in glucose comes from carbon dioxide.',
  support: { supportHeading: 'Worked Example', text: 'A leaf in labeled CO2 makes labeled glucose.', sources } };
const question = { kind: 'question', responseFormat: 'text', text: 'What gas supplies the carbon in glucose?', referenceAnswer: 'Carbon dioxide' };
const secondQuestion = { ...question, text: 'Where does the carbon in a leaf come from?' };
const choiceQuestion = { kind: 'question', responseFormat: 'multiple-choice', text: 'Which gas is taken in?', choices: [
  { id: 'a', label: 'Carbon dioxide', correct: true },
  { id: 'b', label: 'Oxygen', correct: false },
  { id: 'c', label: 'Nitrogen', correct: false },
] };

const page = (expectations: object[], misconceptions: object[] = [], pageId = 'carbon') =>
  ({ pageId, display: { autoTutorTargets: { expectations, misconceptions } } });
const lesson = (...content: object[]) => [page([{ ...target, content }])];

type Options = { user?: string; run?: string; pageId?: string; target?: string; text?: string; responseFormat?: string; support?: 'written' | 'visual' };
function query(kind: 'instruction' | 'question', turn: number, options: Options = {}): SparcPrimitiveQuery {
  const { support, responseFormat = 'text' } = options;
  return {
    tdfId: 'lesson', pageId: options.pageId ?? 'carbon', sessionId: options.run ?? 'run', eventId: `turn-${turn}`, previousQuestions: [],
    context: {
      version: SPARC_MOVE_LIBRARY_VERSION, kind, target: options.target ?? 'photo.carbon', move: 'fixture', assistance: 1, responseFormat,
      requirements: 'Meaning', focus: '[]', dependencies: '{}', specification: 'fixture',
      components: kind === 'question' ? ['question'] : support ? ['explanation', 'richContent', 'question'] : ['explanation', 'question'],
      ...(support ? { supportKind: support } : {}),
    },
    queryText: sparcInstructionalNeedText({ target: { texts: [options.text ?? target.text] }, assistance: 1, evidence: [] }),
  };
}

function fixture(pages: unknown) {
  const entries = new Map<string, MoveEntry>();
  const requests = new Map<string, MoveRequest>();
  const removed = new Set<string>();
  const store: MoveStore = {
    request: async id => requests.get(id),
    entry: async id => entries.get(id),
    removed: async id => removed.has(id),
    // Stands in for the run-wide reuse rule, which the content-use storage owns.
    async saveRequest(value) {
      const sameRun = [...requests.values()].filter(saved => saved.userId === value.userId && saved.query.sessionId === value.query.sessionId);
      if (sameRun.some(saved => saved.contentUseKeys!.some(key => value.contentUseKeys!.includes(key)))) throw new SparcContentAlreadyUsedError();
      requests.set(value._id, value);
      return value;
    },
    saveEntry: async entry => { entries.set(entry._id, entry); },
    list: async () => [],
    revise: async entry => { entries.set(entry._id, entry); },
  };
  const service = createMoveLibraryService({ embeddingModel: 'fixture', loadLessonPages: async () => pages, store });
  /** Look up one component and report where it came from. */
  async function next(kind: 'instruction' | 'question', turn: number, options: Options = {}, selection: Parameters<typeof service.lookup>[2] = null) {
    const result = await service.lookup(options.user ?? 'learner', query(kind, turn, options), selection, [1, 0]);
    return result.status === 'hit' ? `${result.reference.source}: ${result.content.text}` : result.status;
  }
  return { store, entries, removed, service, next };
}

describe('Authored SPARC content', () => {
  it('uses unshown authored pieces, then the library, then generation', async () => {
    const f = fixture(lesson(question, explanation, secondQuestion));
    const library = await f.service.publish('author', { query: query('question', 1, { run: 'seed' }), embedding: [1, 0] },
      { text: 'A library question?', referenceAnswer: 'Yes' });
    const selection = { entryId: library.reference.entryId, similarity: .97 };
    assert.equal(await f.next('question', 1, {}, selection), `authored: ${question.text}`);
    assert.equal(await f.next('question', 2, {}, selection), `authored: ${secondQuestion.text}`);
    assert.equal(await f.next('question', 3, {}, selection), 'retrieved: A library question?');
    assert.equal(await f.next('question', 4), 'generate');
    assert.equal(await f.next('question', 1), `authored: ${question.text}`, 'Reload restores the accepted piece');
    assert.equal(await f.next('question', 1, { run: 'restart' }), `authored: ${question.text}`);
    assert.equal(await f.next('question', 1, { user: 'another' }), `authored: ${question.text}`);
    assert.equal(f.entries.size, 3, 'Learners and runs share one catalog entry per piece');
  });

  it('isolates identical authored items and revisions by lesson and rejects shared selection', async () => {
    const f = fixture(lesson(question));
    await f.next('question', 1);
    const [first] = [...f.entries.values()];
    assert.equal(first!.authoredTdfId, 'lesson');
    await f.service.revise('admin', first!._id, { text: 'Revised question?', referenceAnswer: 'Yes' });
    const other = { ...query('question', 1, { run: 'second' }), tdfId: 'other' };
    const result = await f.service.lookup('learner', other, null, [1, 0]);
    assert.equal(result.status, 'hit');
    if (result.status === 'hit') {
      assert.notEqual(result.reference.entryId, first!._id);
      assert.equal(result.content.text, question.text);
    }
    const noMatch = { ...other, pageId: 'other-page', eventId: 'turn-2' };
    await assert.rejects(f.service.lookup('learner', noMatch, { entryId: first!._id, similarity: 1 }, [1, 0]),
      SparcCandidateUnusableError);
  });

  it('matches the support and response format of the move', async () => {
    const f = fixture(lesson(example, explanation, question, choiceQuestion));
    assert.equal(await f.next('instruction', 1, { support: 'visual' }), 'generate');
    assert.equal(await f.next('instruction', 2), `authored: ${explanation.text}`);
    assert.equal(await f.next('instruction', 3, { support: 'written' }), `authored: ${example.text}`);
    assert.equal(await f.next('question', 1, { responseFormat: 'multiple-choice' }), `authored: ${choiceQuestion.text}`);
    assert.equal(await f.next('question', 2, { responseFormat: 'cloze' }), 'generate');
  });

  it('matches the target on the current page', async () => {
    const instruction = (text: string) => ({ kind: 'instruction', text });
    const f = fixture([
      page([{ ...target, content: [instruction('For the expectation.')] }],
        [{ id: 'photo.carbon', text: 'Another belief', content: [instruction('For a misconception with the same ID.')] },
          { ...misconception, content: [instruction('For the first page.')] }]),
      page([], [{ ...misconception, content: [instruction('For the second page.')] }], 'mass'),
    ]);
    const { id, text } = misconception;
    assert.equal(await f.next('instruction', 1, { text: 'Another belief' }), 'authored: For a misconception with the same ID.');
    assert.equal(await f.next('instruction', 2), 'authored: For the expectation.');
    assert.equal(await f.next('instruction', 3, { target: id, text }), 'authored: For the first page.');
    assert.equal(await f.next('instruction', 4, { target: id, text, pageId: 'mass' }), 'authored: For the second page.');
    assert.equal(await f.next('instruction', 5, { target: id, text, pageId: 'missing', user: 'another' }), 'generate');
  });

  it('generates as before for a lesson without authored content', async () => {
    for (const pages of [undefined, [], [{ display: {} }], [page([target, null as any])]]) {
      const f = fixture(pages);
      assert.equal(await f.next('question', 1), 'generate');
      assert.equal(f.entries.size, 0);
    }
  });

  it('honors catalog revision and administrative removal', async () => {
    const f = fixture(lesson(question, secondQuestion));
    await f.next('question', 1);
    const [id] = f.entries.keys();
    await f.service.revise('admin', id!, { text: 'Which gas supplies carbon?', referenceAnswer: 'Carbon dioxide' });
    assert.equal(await f.next('question', 1, { user: 'after revision' }), 'authored: Which gas supplies carbon?');
    f.entries.delete(id!);
    f.removed.add(id!);
    assert.equal(await f.next('question', 1, { user: 'after removal' }), `authored: ${secondQuestion.text}`);
    assert.equal(await f.next('question', 1, { user: 'after revision' }), 'authored: Administrative removal');
  });

  it('uses the next piece when an administrator removes one during its first use', async () => {
    const f = fixture(lesson(question, secondQuestion));
    const { saveEntry } = f.store;
    f.store.saveEntry = async entry => {
      if (entry.content.text === question.text) throw new SparcCandidateUnusableError('Cannot restore administratively removed content');
      await saveEntry(entry);
    };
    assert.equal(await f.next('question', 1), `authored: ${secondQuestion.text}`);
  });

  it('carries sources without counting them as teaching text', async () => {
    const f = fixture(lesson(example));
    const result = await f.service.lookup('learner', query('instruction', 1, { support: 'written' }), null, [1, 0]);
    assert.ok(result.status === 'hit');
    assert.deepEqual(result.content.support!.sources, sources);
    const { sources: _sources, ...support } = result.content.support!;
    const useKeys = (content: Parameters<typeof sparcPrimitiveContentUseKeys>[0]) => sparcPrimitiveContentUseKeys(content, text => text);
    assert.deepEqual(useKeys(result.content), useKeys({ ...result.content, support }));
  });

  it('removes authored content, and nothing else, from a learner copy', () => {
    const pages = (content?: object) => [page([{ ...target, ...content }], [{ ...misconception, ...content }]), { display: {} }];
    const copy = { setspec: { sparcPages: pages({ content: [question] }) } };
    omitSparcAuthoredContent(copy);
    assert.deepEqual(copy, { setspec: { sparcPages: pages() } });
    omitSparcAuthoredContent(undefined);
  });

  it('explains each invalid piece at upload', () => {
    const { text } = explanation;
    const invalid: Array<[unknown, RegExp]> = [
      ['text', /must be an object/],
      [{ ...explanation, kind: 'feedback' }, /kind must be instruction or question/],
      [{ ...explanation, title: 'x' }, /Unexpected field title/],
      [{ ...explanation, responseFormat: 'text' }, /Unexpected field responseFormat/],
      [{ ...explanation, text: 'x'.repeat(SPARC_AUTHORED_PIECE_MAX_BYTES) }, /exceeds the limit of 3072/],
      [{ ...explanation, sources: [] }, /Sources require/],
      [{ ...explanation, sources: null }, /sources must be a nonempty array/],
      [{ ...explanation, support: null }, /support must be a nonempty object/],
      [{ ...explanation, support: { text, supportHeading: null } }, /supportHeading must be a nonempty string/],
      [{ ...explanation, support: { text, supportHeading: '' } }, /supportHeading must be a nonempty string/],
      [{ ...explanation, support: { text, supportHeading: '<b>' } }, /Invalid support heading/],
      [{ ...explanation, support: { text, figure: {} } }, /Unexpected field figure/],
      [{ ...question, responseFormat: 'essay' }, /Invalid question response format/],
      [{ ...question, referenceAnswer: '' }, /referenceAnswer must be a nonempty string/],
      [{ ...question, choices: choiceQuestion.choices }, /Unexpected question choices/],
      [{ ...choiceQuestion, choices: choiceQuestion.choices.slice(1) }, /3 or 4 choices/],
      [{ kind: 'question', responseFormat: 'text', text: 'What?' }, /requires a nonblank reference answer/],
    ];
    const errors = sparcAuthoredContentErrors([explanation, example, question, ...invalid.map(([piece]) => piece)], 'target', true);
    assert.equal(errors.length, invalid.length);
    errors.forEach((error, index) => {
      assert.ok(error.startsWith(`target.content[${index + 3}]: `), error);
      assert.match(error, invalid[index]![1]);
    });
    assert.deepEqual(sparcAuthoredContentErrors({}, 'target', true), ['target.content must be an array']);
    assert.deepEqual(sparcAuthoredContentErrors([], 'target', false), ['target.content requires a category-aware instructional policy']);
  });
});
