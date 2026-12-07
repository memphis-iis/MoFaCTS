import { fixedGainKnowledge } from '../../../../../../learning-components/units/sparcsession/sparcFixedGainModel';
import type {
  SparcAuthoredDocument,
  SparcWorkingMemoryFact,
} from '../../../../../../learning-components/units/sparcsession/sparcSessionContracts';
import type {
  SparcReplayState,
} from '../../../../../../learning-components/units/sparcsession/sparcStateReplay';
import {
  buildSparcWorkingMemoryFacts,
} from '../../../../../../learning-components/units/sparcsession/sparcWorkingMemoryFacts';

export const SPARC_DIALOGUE_PROGRESS_FACTS_VALUE_KEY = '__sparcDialogueProgressFacts';

const SPARC_DIALOGUE_PROGRESS_FACT_TYPES = new Set([
  'learningTarget.score',
  'diagnostic.misconceptionScore',
  'session.turnState',
  'controller.completionState',
  'learningTarget.selected',
  'diagnostic.misconceptionSelected',
]);

export function buildSparcDialogueProgressFacts(params: {
  readonly document: SparcAuthoredDocument;
  readonly replayState: SparcReplayState;
}): readonly SparcWorkingMemoryFact[] {
  const facts = buildSparcWorkingMemoryFacts(params);
  const progress = facts.filter(fact => SPARC_DIALOGUE_PROGRESS_FACT_TYPES.has(fact.factType));
  if (!params.document.instructionalController?.learningPreview) return progress;
  return progress.filter(fact => !['learningTarget.score', 'diagnostic.misconceptionScore'].includes(fact.factType))
    .concat(facts.flatMap((fact): SparcWorkingMemoryFact[] => {
      if (fact.factType === 'autotutor.expectation') {
        const clusterKC = fact.slots?.clusterKC;
        return [{ factType: 'learningTarget.score', slots: { clusterKC,
          coverage: fixedGainKnowledge(facts, `expectation:${clusterKC}`) } }];
      }
      if (fact.factType === 'diagnostic.misconceptionScore') {
        const id = fact.slots?.id;
        const key = `misconception:${id}`;
        return [facts.some(entry => entry.factType === 'instructional.modelObservation' && entry.slots?.targetKey === key)
          ? { ...fact, slots: { ...fact.slots, supportStrength: 1 - fixedGainKnowledge(facts, key) } } : fact];
      }
      return [];
    }));
}
