import assert from 'node:assert/strict';
import { sparcHistoryFields } from '../../../learning-components/runtime/sparcHistoryFields';
import { getHistory } from '../orm';
import { writeHistoryExport } from './historyExport';

describe('SPARC recorded history fields', function() {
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
  const transition = { transitionId: 'turn:dialogue-turn', writes: [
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
    assert.equal(cells[headers.indexOf('Level (Unitname)')], 'Confidence interval');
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
