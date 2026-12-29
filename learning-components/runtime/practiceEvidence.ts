/** Numeric format codes are part of the authored expression contract. Zero is unknown. */
export const PRACTICE_FORMATS = { text: 1, cloze: 2, 'multiple-choice': 3, 'true-false': 4 } as const;
export type PracticeEvidence = Readonly<{
  correct: boolean;
  eventId?: string | undefined;
  format?: keyof typeof PRACTICE_FORMATS | undefined;
  instructionAssistance?: number | undefined;
  formatAssistance?: number | undefined;
  time?: number | undefined;
  move?: string | undefined;
  unit?: string | undefined;
}>;

export function countPractice(history: readonly PracticeEvidence[], outcome: number, format?: number,
  instruction?: number, move?: string, unit?: string) {
  if (outcome !== 0 && outcome !== 1) throw new Error('practiceCount requires 1 for success or 0 for failure');
  if (format !== undefined && (!Number.isInteger(format) || format < 1 || format > 4)) {
    throw new Error('Unknown practice format');
  }
  return history.reduce((n, trial) => n + Number(Number(trial.correct) === outcome
    && (format === undefined || (trial.format && PRACTICE_FORMATS[trial.format]) === format)
    && (instruction === undefined || trial.instructionAssistance === instruction)
    && (move === undefined || trial.move === move) && (unit === undefined || trial.unit === unit)), 0);
}

/** Project one accepted Preview assessment. No synthetic stimulus or response identity. */
export function previewObservation(row: Record<string, any>) {
  const transition = row.sparc?.stateTransition;
  if (row.levelUnitType !== 'sparc' || !transition?.transitionId?.endsWith(':assessment')) return;
  const gain = transition.writes?.find((write: any) => write.value?.factType === 'instructional.modelObservation'
    && write.value.slots?.kind === 'gain' && write.value.slots.targetKind === 'expectation')?.value.slots;
  if (typeof gain?.correct !== 'boolean' || !gain.targetId) return;
  const format = gain.format ?? transition.event.payload?.responseFormat;
  const evidence: PracticeEvidence = {
    correct: gain.correct, time: row.time, eventId: transition.event.eventId,
    format: typeof format === 'string' && Object.hasOwn(PRACTICE_FORMATS, format) ? format as keyof typeof PRACTICE_FORMATS : undefined,
    instructionAssistance: gain.instructionAssistance, formatAssistance: gain.formatAssistance,
    move: gain.action, unit: 'sparc',
  };
  return { clusterKC: gain.targetId, levelUnitType: 'sparc', levelUnit: row.levelUnit, time: row.time,
    TDFId: row.TDFId, sessionID: row.sessionID, isMockUser: row.isMockUser,
    outcome: gain.correct ? 'correct' : 'incorrect', practiceEvidence: evidence };
}

export function flashcardFormat(unit: Record<string, unknown> | undefined, stim: Record<string, unknown>,
  forceButton = false, scheduleButton = false): 'multiple-choice' | 'text' {
  const flags = [unit?.buttontrial, unit?.buttonTrial, unit?.isButtonTrial];
  const hasButtons = flags.some(value => typeof value === 'string')
    ? flags.some(value => value === 'true') : flags.some(Boolean);
  const wrong = (value: unknown) => Array.isArray(value) ? value.length > 0 : typeof value === 'string' && value.trim().length > 0;
  return forceButton || scheduleButton || hasButtons || wrong(stim.incorrectResponses)
    || wrong((stim.response as { incorrectResponses?: unknown })?.incorrectResponses) ? 'multiple-choice' : 'text';
}
