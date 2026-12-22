import { isSparcStudentPolicy } from './sparcInstructionalPolicies';

/** A mock student's menu rule is independent of the lesson policy and learner model. */
export const SPARC_MENU_STRATEGIES = {
  random: 'Random',
  'unassisted-text': 'Unassisted short answer',
  'maximum-success': 'Maximum success',
} as const;
export type SparcMenuStrategy = keyof typeof SPARC_MENU_STRATEGIES;

export function parseSparcMenuStrategy(policyId: string, value: unknown): SparcMenuStrategy | undefined {
  if (!isSparcStudentPolicy(policyId)) {
    if (value !== undefined) throw new Error('Only student control supports a menu strategy');
    return undefined;
  }
  // Before strategies were configurable every student-controlled run sampled uniformly.
  if (value === undefined) return 'random';
  if (typeof value !== 'string' || !Object.hasOwn(SPARC_MENU_STRATEGIES, value)) {
    throw new Error('Invalid simulated student menu strategy');
  }
  return value as SparcMenuStrategy;
}
