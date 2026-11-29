import type { SparcAssessmentReport } from '../../runtime/sparcReporting';
import type { SparcWorkingMemoryFact } from './sparcSessionContracts';

/** Snapshot the actual scored state; only cited learner answers establish practice. */
export function buildSparcAssessmentReport(
  before: readonly SparcWorkingMemoryFact[], after: readonly SparcWorkingMemoryFact[],
  responseId: string,
): SparcAssessmentReport {
  const targets: SparcAssessmentReport['targets'] = [];
  for (const [kind, authoredType, scoreType, idSlot, valueSlot] of [
    ['expectation', 'autotutor.expectation', 'learningTarget.score', 'clusterKC', 'coverage'],
    ['misconception', 'autotutor.misconception', 'diagnostic.misconceptionScore', 'id', 'supportStrength'],
  ] as const) {
    for (const authored of before.filter(f => f.factType === authoredType)) {
      const id = String(authored.slots?.[idSlot] ?? '');
      if (!id) continue;
      const previous = Number([...before].reverse().find(f => f.factType === scoreType && f.slots?.[idSlot] === id)?.slots?.[valueSlot] ?? 0);
      const next = Number([...after].reverse().find(f => f.factType === scoreType && f.slots?.[idSlot] === id)?.slots?.[valueSlot] ?? previous);
      targets.push({ kind, id, before: previous, after: next, change: next - previous });
    }
  }
  // Retained evidence is cumulative. Only citations to this answer establish
  // practice in this turn/period; rescoring an old citation does not add practice.
  const practicedTargetIds = after.filter(f => f.factType === 'instructional.evidence' && f.slots?.kind === 'expectation'
    && Array.isArray(f.slots.citations) && f.slots.citations.some(c => c.responseId === responseId))
    .map(f => String(f.slots?.id)).filter(id => targets.some(t => t.kind === 'expectation' && t.id === id));
  return { targets, practicedTargetIds: [...new Set(practicedTargetIds)] };
}
