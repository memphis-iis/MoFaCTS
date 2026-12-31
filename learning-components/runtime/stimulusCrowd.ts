import { createStimulusKey, isAssessmentHistoryCopy, isBlankIdentityValue, type StimulusItemIdentity } from './historyStimulusIdentity';
import { previewObservation } from './practiceEvidence';
import { normalizeClusterKC } from './sharedModelPracticeIdentity';

export type CrowdCounts = { correctCount: number; incorrectCount: number };
export type CrowdSnapshot = [string, CrowdCounts][];

export function crowdInputs({ correctCount = 0, incorrectCount = 0 }: Partial<CrowdCounts> = {}) {
  if (!Number.isSafeInteger(correctCount) || correctCount < 0 || !Number.isSafeInteger(incorrectCount) || incorrectCount < 0) {
    throw new Error('Invalid stimulus crowd counts');
  }
  return {
    crowdStimSuccessCount: correctCount, crowdStimFailureCount: incorrectCount,
    crowdStimTotalTests: correctCount + incorrectCount,
    crowdStimLogit: Math.log((1 + correctCount) / (1 + incorrectCount)),
  };
}

export function isTimeoutResponse(row: Record<string, unknown>) {
  return row.conditionTypeD === 'timeout' || row.source === 'timeout' || row.action === '[timeout]';
}

/** Population and access checks belong to the caller. */
export function scoredCrowdTrial(row: Record<string, unknown>) {
  return (row.levelUnitType === 'model' || row.levelUnitType === 'schedule')
    && !isAssessmentHistoryCopy(row) && isBlankIdentityValue(row.eventType)
    && !isTimeoutResponse(row) && (row.outcome === 'correct' || row.outcome === 'incorrect');
}

export function addCrowdAnswer(counts: CrowdCounts | undefined, correct: boolean): CrowdCounts {
  return { correctCount: (counts?.correctCount ?? 0) + Number(correct),
    incorrectCount: (counts?.incorrectCount ?? 0) + Number(!correct) };
}

export function crowdForDeck(counts: ReadonlyMap<string, CrowdCounts>, items: readonly StimulusItemIdentity[]) {
  return items.flatMap(item => {
    const found = counts.get(createStimulusKey(item));
    return found ? [{ ...item, ...found, totalCount: found.correctCount + found.incorrectCount }] : [];
  });
}

/** A Preview expectation names the first stimulus of its authored cluster.
 * Never pool sibling stimuli. Standalone previews have only the page's target IDs. */
export function previewStimulusKeys(clusters: readonly { clusterKC?: unknown; stims: Record<string, any>[] }[]) {
  const keys = new Map<string, string>();
  for (const cluster of clusters) {
    const first = cluster.stims[0];
    if (!first) continue;
    const kc = normalizeClusterKC(cluster.clusterKC ?? first.clusterKC);
    const key = createStimulusKey({ stimuliSetId: first.stimuliSetId, stimulusKC: first.stimulusKC });
    keys.set(kc, keys.has(kc) && keys.get(kc) !== key ? '' : key);
  }
  return (id: string) => {
    const key = keys.get(normalizeClusterKC(id));
    if (!key) throw new Error('Preview target requires a unique authored stimulus');
    return key;
  };
}

/** Consume exactly one accepted mock row. The same projection is used on resume
 * and when advancing to the next learner. Updates replace, never mutate, seed counts. */
export function observeMockTrial(counts: Map<string, CrowdCounts>, row: Record<string, any>,
  previewKey: (id: string) => string) {
  if (row.isMockUser !== true) throw new Error('Expected a server-accepted simulated trial');
  if (row.tdfDeletedAt !== undefined || isTimeoutResponse(row)) return;
  const preview = previewObservation(row);
  if (!preview && !scoredCrowdTrial(row)) return;
  const key = preview ? previewKey(preview.clusterKC)
    : createStimulusKey({ stimuliSetId: row.stimuliSetId, stimulusKC: row.stimulusKC });
  counts.set(key, addCrowdAnswer(counts.get(key), (preview ?? row).outcome === 'correct'));
}
