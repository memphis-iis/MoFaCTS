import { strict as assert } from 'assert';
import { buildSparcAssessmentReport } from './sparcAssessmentReport';
import { assertSparcReporting } from '../../runtime/sparcReporting';

describe('SPARC assessment reporting evidence', () => {
  it('records unchanged targets and both score directions without counting scores as practice', () => {
    const before = [
      { factType: 'autotutor.expectation', slots: { clusterKC: 'a' } },
      { factType: 'autotutor.expectation', slots: { clusterKC: 'b' } },
      { factType: 'autotutor.misconception', slots: { id: 'm' } },
      { factType: 'learningTarget.score', slots: { clusterKC: 'a', coverage: .3 } },
      { factType: 'diagnostic.misconceptionScore', slots: { id: 'm', supportStrength: .8 } },
    ];
    const report = buildSparcAssessmentReport(before, [
      { factType: 'learningTarget.score', slots: { clusterKC: 'a', coverage: .7 } },
      { factType: 'diagnostic.misconceptionScore', slots: { id: 'm', supportStrength: .1 } },
      { factType: 'instructional.evidence', slots: { kind: 'expectation', id: 'a', citations: [{ responseId: 'answer:learner', start: 0, end: 3 }] } },
      { factType: 'instructional.evidence', slots: { kind: 'expectation', id: 'b', citations: [{ responseId: 'older-answer:learner', start: 0, end: 5 }] } },
    ], 'answer:learner');
    assertSparcReporting({ reportingVersion: 1, assessment: report });
    assert.deepEqual(report.practicedTargetIds, ['a']);
    assert.deepEqual(report.targets.map(t => [t.id, t.before, t.after]), [['a', .3, .7], ['b', 0, 0], ['m', .8, .1]]);
    assert.ok(report.targets[0]!.change > 0 && report.targets[2]!.change < 0);
    assert.throws(() => assertSparcReporting({ reportingVersion: 1, assessment: { ...report, practicedTargetIds: ['unknown'] } }), /Invalid SPARC/);
  });
});
