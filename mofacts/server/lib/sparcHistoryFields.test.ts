import assert from 'node:assert/strict';
import { sparcHistoryFields } from '../../../learning-components/runtime/sparcHistoryFields';
import { getHistory } from '../orm';
import { practiceHistoryMetrics } from '../../common/practiceHistory';
import { HISTORY_EXPORT_SOURCE_PROJECTION, writeHistoryExport } from './historyExport';
import { createSparcSourceLoader } from './sparcHistorySources';
import { sparcHistoryWriteId } from './sparcHistoryWrite';
import { sparcVisualDecisionId } from './sparcFigureLibraryService';

describe('SPARC recorded history fields', function() {
  it('attaches sources and the target KC across batches without mixing mock and learner records', async function() {
    const scope = { userId: 'learner', TDFId: 'lesson', levelUnit: 0, sessionID: 'run', levelUnitType: 'sparc', eventType: 'sparc' };
    const row = (turn: string, suffix: string, nodes: object[] = [], questionId?: string) => ({
      ...scope, sparc: { pageKey: 'page', reportingVersion: 1, stateTransition: {
        transitionId: turn + ':' + suffix, event: { eventId: turn, type: 'response-submitted', source: { pageKey: 'page' },
          payload: { questionId } }, writes: nodes.map(node => ({ value: { node } })),
      } },
    });
    const reference = (entryId: string, similarity: number | null, source = similarity === null ? 'generated' : 'retrieved') => ({
      entryId, source, similarity,
    });
    const question = (turn: string, score: number | null, source?: string) => row(turn, 'primitive:question', [
      { id: turn + ':question', targetType: 'learningTarget', targetId: 'kc-' + turn, primitiveReference: reference('q-' + turn, score, source), referenceAnswer: 'private-key' },
    ]);
    const instruction = (turn: string, score: number | null) => row(turn, 'instruction:accepted', [
      { id: turn + ':explanation', primitiveReference: reference('i-' + turn, score) },
      { id: turn + ':richContent', figure: { assetId: 'img-' + turn } },
    ]);
    const checkpoints = [question('one', .98), instruction('one', null), question('two', null), instruction('two', .99),
      question('three', 0), question('four', null, 'authored'), instruction('four', null), question('five', null), instruction('five', null)];
    const saved = checkpoints.map(record => ({ ...record, _id: sparcHistoryWriteId(record)! }));
    const reads: number[] = [];
    const load = createSparcSourceLoader(async (ids, fields) => {
      reads.push(ids.length);
      assert.equal(fields['sparc.stateTransition.writes.value.node.referenceAnswer'], undefined);
      return saved.filter(r => ids.includes(r._id)).reverse();
    }, async ids => {
      reads.push(ids.length);
      return ['one', 'four', 'five'].map(turn => ({
        _id: sparcVisualDecisionId(scope.userId, scope.TDFId, scope.sessionID, turn),
        assetId: 'img-' + turn, tdfId: scope.TDFId, sessionId: scope.sessionID, userId: turn === 'five' ? 'other' : scope.userId,
        source: turn === 'one' ? 'semantic' : 'generated', similarity: turn === 'one' ? .96 : null,
      }));
    });
    const answer = (turn: string) => row('answer-' + turn, 'submission', [], turn + ':question');
    const chunks: string[] = [];
    await writeHistoryExport([...checkpoints, ...Array(109 - checkpoints.length).fill({ levelUnitType: 'model' }),
      answer('one'), answer('two'), answer('three'), answer('four'), answer('five'),
      { ...answer('one'), sessionID: 'other' }, { ...answer('one'), isMockUser: true }, row('two', 'assessment', [], 'one:question')],
    chunk => { chunks.push(chunk); }, error => { throw error; }, undefined, load);
    assert.deepEqual(reads, [12, 3]);
    assert.equal(HISTORY_EXPORT_SOURCE_PROJECTION['sparc.stateTransition.event.payload.questionId'], 1);
    assert.equal(HISTORY_EXPORT_SOURCE_PROJECTION['sparc.pageKey'], 1);
    const cells = chunks.map(chunk => chunk.replace(/\n$/, '').split('\t'));
    assert.equal(cells.length, 108);
    const kc = cells[0]!.indexOf('KC (Cluster)');
    assert.equal(cells[101]![kc], 'kc-one');
    assert.equal(cells[107]![kc], '');
    assert.equal(cells[107]!.at(-1), '1');
    const names = ['Instruction', 'Question', 'Figure'].flatMap(kind => ['Source', 'Entry ID', 'Similarity']
      .map(field => 'CF (SPARC ' + kind + ' ' + field + ')'));
    assert.deepEqual(cells[0]!.slice(-10), [...names, 'CF (Mock User)']);
    assert.ok(cells.slice(1).every(line => line.length === cells[0]!.length));
    assert.ok(!chunks.join('').includes('private-key'));
    const sources = (index: number) => cells[index]!.slice(-10, -1);
    for (const index of [1, 2, 100, 106, 107]) assert.deepEqual(sources(index), Array(9).fill(''));
    assert.deepEqual(sources(101), ['generated', 'i-one', '', 'retrieved', 'q-one', '0.98', 'retrieved', 'img-one', '0.96']);
    assert.deepEqual(sources(102), ['retrieved', 'i-two', '0.99', 'generated', 'q-two', '', 'retrieved', 'img-two', '']);
    assert.deepEqual(sources(103), ['', '', '', 'retrieved', 'q-three', '0', '', '', '']);
    assert.deepEqual(sources(104).slice(-6), ['authored', 'q-four', '', 'generated', 'img-four', '']);
    assert.deepEqual(sources(105).slice(-3), ['', 'img-five', '']);
  });
  it('exports simulated typed hits and blank misses once while excluding both from practice', function() {
    for (const correct of [true, false]) {
      const row = { isMockUser: true, levelUnitType: 'sparc', outcome: 'unknown', input: correct ? 'answer' : '',
        sparc: { reportingVersion: 1, stateTransition: { transitionId: 'q:submission',
          event: { eventId: 'q', type: 'response-submitted', payload: { correct } } } } };
      assert.equal(practiceHistoryMetrics(row).relevant, false);
      assert.equal(practiceHistoryMetrics(row).binaryOutcome, null);
      assert.equal(getHistory(row)['CF (SPARC Attempt)'], 1);
      assert.equal(getHistory(row).Outcome, correct ? 'CORRECT' : 'INCORRECT');
      assert.equal(getHistory({ ...row, isMockUser: false }).Outcome, 'unknown');
      row.sparc.stateTransition.transitionId = 'q:assessment';
      assert.equal(getHistory(row)['CF (SPARC Attempt)'], 0);
      assert.equal(getHistory(row).Outcome, 'unknown');
    }
  });

  it('keeps DataShop Input at 255 and preserves longer SPARC answers in the custom field', async function() {
    const answer = 'A'.repeat(64999) + 'Z';
    const chunks: string[] = [];
    await writeHistoryExport([
      { levelUnitType: 'sparc', input: answer },
      { levelUnitType: 'model', input: 'ordinary answer' },
      { levelUnitType: 'sparc', input: answer + 'overflow' },
    ], chunk => { chunks.push(chunk); }, error => { throw error; });
    const headers = chunks[0]!.trimEnd().split('\t');
    const cells = chunks[1]!.replace(/\n$/, '').split('\t');
    assert.equal(cells[headers.indexOf('Input')], answer.slice(0, 255));
    assert.equal(cells[headers.indexOf('CF (SPARC Answer)')], answer);
    assert.equal(chunks[2]!.replace(/\n$/, '').split('\t')[headers.indexOf('CF (SPARC Answer)')], '');
    assert.equal(chunks[3]!.replace(/\n$/, '').split('\t')[headers.indexOf('CF (SPARC Answer)')], answer);
  });
  const transition = { transitionId: 'turn:dialogue-turn', event: { eventId: 'turn', type: 'response-submitted' }, writes: [
    { value: { factType: 'learnerResponse.contribution', slots: { type: 'answer' } } },
    { value: { node: { speaker: 'learner', value: 'My answer' } } },
    { value: { node: { speaker: 'tutor', value: 'Explain the population mean.', action: 'pump' } } },
  ] };
  it('exports recorded feedback from existing bundled histories without inventing grades', async function() {
    const row = { levelUnitType: 'sparc', levelUnitName: 'Confidence interval', outcome: 'unknown',
      sparc: { stateTransition: transition } };
    const mapped = getHistory(row);
    assert.equal(mapped['Feedback Text'], 'Explain the population mean.');
    assert.equal(mapped['Feedback Classification'], undefined);
    assert.equal(mapped.Outcome, 'unknown');
    const chunks: string[] = [];
    await writeHistoryExport([row], chunk => { chunks.push(chunk); }, error => { throw error; });
    const headers = chunks[0]!.trimEnd().split('\t');
    const cells = chunks[1]!.trimEnd().split('\t');
    assert.equal(cells[headers.indexOf('Feedback Text')], 'Explain the population mean.');
    assert.equal(cells[headers.indexOf('Level (Unit)')], 'Confidence interval');
  });
  it('preserves explicitly recorded feedback and evaluation fields', function() {
    const mapped = getHistory({ outcome: 'incorrect', feedbackText: 'Recorded feedback', feedbackType: 'Incorrect',
      sparc: { stateTransition: transition } });
    assert.equal(mapped['Feedback Text'], 'Recorded feedback');
    assert.equal(mapped['Feedback Classification'], 'Incorrect');
    assert.equal(mapped.Outcome, 'INCORRECT');
  });
  it('exports sparse feedback but does not label subsequent questions as answer feedback', function() {
    const node = { speaker: 'tutor', value: 'The mean is fixed.', targetType: 'feedback', action: 'feedback' };
    assert.equal(sparcHistoryFields({ transitionId: 'turn:feedback', writes: [{ value: { node } }] }).feedbackText, node.value);
    assert.deepEqual(sparcHistoryFields({ transitionId: 'turn:question',
      writes: [{ value: { node: { ...node, targetType: 'learningTarget' } } }] }), {});
  });
});
