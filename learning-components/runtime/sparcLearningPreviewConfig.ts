import { isSparcCategorizedPolicy } from './sparcInstructionalPolicies';

export function resolveSparcLearningPreview(value: unknown, policyId: unknown): boolean {
  if (value === undefined || value === false) return false;
  if (value !== true) throw new Error('sparcsession.learningPreview must be a boolean');
  if (!isSparcCategorizedPolicy(policyId)) {
    throw new Error('sparcsession.learningPreview requires a categorized agent or student AutoTutor page');
  }
  return true;
}
