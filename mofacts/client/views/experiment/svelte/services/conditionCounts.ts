import { validateConditionFamilyTutor } from '../../../../../common/lib/tdfIdentityContract';

export function validateConditionCounts(
  conditionCounts: unknown,
  conditionOptions: string[],
  source: string
): number[] {
  if (!Array.isArray(conditionCounts)) {
    throw new Error(`${source}: root TDF conditionCounts must be an array when loadbalancing is enabled.`);
  }
  if (conditionCounts.length !== conditionOptions.length) {
    throw new Error(
      `${source}: root TDF conditionCounts length ${conditionCounts.length} does not match condition length ${conditionOptions.length}.`
    );
  }
  return conditionCounts.map((count, index) => {
    if (!Number.isFinite(Number(count)) || Number(count) < 0) {
      throw new Error(`${source}: invalid condition count at index ${index}.`);
    }
    return Number(count);
  });
}

export function conditionCountIndex(
  root: { content: { tdfs: { tutor: unknown } }; conditionCounts?: unknown },
  conditionId: unknown,
  source: string,
): number {
  const family = validateConditionFamilyTutor(root.content.tdfs.tutor, { requireCanonicalIds: true });
  if (!family.isConditionRoot || family.errors.length) {
    throw new Error(`${source}: missing or invalid condition mapping.`);
  }
  validateConditionCounts(root.conditionCounts, family.conditionFileNames, source);
  const index = typeof conditionId === 'string' ? family.conditionTdfIds.indexOf(conditionId) : -1;
  if (index < 0) throw new Error(`${source}: active condition does not belong to the root lesson.`);
  return index;
}
