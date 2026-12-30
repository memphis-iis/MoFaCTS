/** Numeric format codes are part of the authored expression contract. Zero is unknown. */
export const PRACTICE_FORMATS = { text: 1, cloze: 2, 'multiple-choice': 3, 'true-false': 4 } as const;
export type PracticeEvidence = Readonly<{
  correct: boolean | null; // null denotes a separately presented study
  eventId?: string | undefined;
  format?: keyof typeof PRACTICE_FORMATS | undefined;
  instructionAssistance?: number | undefined;
  formatAssistance?: number | undefined;
  time?: number | undefined;
  move?: string | undefined;
  unit?: string | undefined;
}>;

export type PracticeFilter = [outcome: 0 | 1 | 'any' | 'study' | 'scored', format?: number | null,
  instruction?: number | null, move?: string | null, unit?: string | null];

function matcher(...filters: PracticeFilter) {
  const [outcome, format, instruction, move, unit] = filters;
  // Null explicitly leaves an intermediate positional filter open in an equation.
  if (filters.length > 5 || ![0, 1, 'any', 'study', 'scored'].includes(outcome)) throw new Error('Invalid practice outcome');
  if (format != null && (!Number.isInteger(format) || format < 1 || format > 4)) throw new Error('Unknown practice format');
  if ((instruction != null && !Number.isFinite(instruction)) || (move != null && typeof move !== 'string')
    || (unit != null && typeof unit !== 'string')) throw new Error('Invalid practice filter');
  return (trial: PracticeEvidence) => (outcome === 'any' || (trial.correct === null ? outcome === 'study'
    : outcome === 'scored' || Number(trial.correct) === outcome))
    && (format == null || (trial.format && PRACTICE_FORMATS[trial.format]) === format)
    && (instruction == null || trial.instructionAssistance === instruction)
    && (move == null || trial.move === move) && (unit == null || trial.unit === unit);
}

export function countPractice(history: readonly PracticeEvidence[], ...filters: PracticeFilter) {
  const matches = matcher(...filters);
  return history.reduce((n, trial) => n + Number(matches(trial)), 0);
}

export function elapsedSeconds(now: number, previous: number) {
  if (!Number.isFinite(now) || !Number.isFinite(previous) || previous < 0 || now < previous) {
    throw new Error('Invalid learning interval from ' + previous + ' to ' + now);
  }
  return (now - previous) / 1000;
}

export function learningTime(outcome: 'correct' | 'incorrect' | 'study', presentation: number,
  submission: number, firstAction?: number | null, feedbackStart?: number | null) {
  const action = firstAction ?? submission;
  elapsedSeconds(action, presentation);
  elapsedSeconds(submission, action);
  if (outcome === 'study') return presentation;
  if (outcome === 'incorrect' && feedbackStart != null) {
    elapsedSeconds(feedbackStart, submission);
    return feedbackStart;
  }
  return action;
}

export function simulatedTrialTiming(presentation: number, questionSeconds: number, choice: boolean) {
  const submission = presentation + Math.round(questionSeconds * 1000);
  const action = choice ? submission : Math.max(presentation, submission - 1000);
  return { submission, action };
}

export function previousTrial(history: readonly PracticeEvidence[], now: number | undefined, ...filters: PracticeFilter | []) {
  const matches = filters.length ? matcher(...filters) : matcher('any');
  for (let i = history.length - 1; i >= 0; i--) {
    const t = history[i]!;
    if (!matches(t)) continue;
    return Object.freeze({ correct: Number(t.correct === true), incorrect: Number(t.correct === false),
      study: Number(t.correct === null), outcome: t.correct === null ? 'study' : t.correct ? 'correct' : 'incorrect',
      format: t.format ? PRACTICE_FORMATS[t.format] : 0, instructionAssistance: t.instructionAssistance,
      formatAssistance: t.formatAssistance, move: t.move, unit: t.unit, learningTime: t.time,
      hasTime: Number(t.time !== undefined), elapsed: t.time === undefined || now === undefined ? undefined : elapsedSeconds(now, t.time) });
  }
  return null;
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
    correct: gain.correct, time: gain.time ?? row.time, eventId: transition.event.eventId,
    format: typeof format === 'string' && Object.hasOwn(PRACTICE_FORMATS, format) ? format as keyof typeof PRACTICE_FORMATS : undefined,
    instructionAssistance: gain.instructionAssistance, formatAssistance: gain.formatAssistance,
    move: gain.action, unit: 'sparc',
  };
  return { clusterKC: gain.targetId, levelUnitType: 'sparc', levelUnit: row.levelUnit, time: row.time, learningTime: evidence.time, historySequence: row.historySequence,
    TDFId: row.TDFId, sessionID: row.sessionID, isMockUser: row.isMockUser,
    outcome: gain.correct ? 'correct' : 'incorrect', practiceEvidence: evidence };
}

export function presentedFormat(button: boolean, choices: readonly unknown[], cloze: unknown): keyof typeof PRACTICE_FORMATS {
  if (!button) return cloze ? 'cloze' : 'text';
  const labels = new Set(choices.map(label => String(label).trim().toLowerCase()));
  return choices.length === 2 && labels.has('true') && labels.has('false') ? 'true-false' : 'multiple-choice';
}

export function flashcardFormat(unit: Record<string, unknown> | undefined, stim: Record<string, unknown>,
  forceButton = false, scheduleButton = false): keyof typeof PRACTICE_FORMATS {
  const flags = [unit?.buttontrial, unit?.buttonTrial, unit?.isButtonTrial];
  const hasButtons = flags.some(value => typeof value === 'string')
    ? flags.some(value => value === 'true') : flags.some(Boolean);
  const wrong = (value: unknown) => Array.isArray(value) ? value.length > 0 : typeof value === 'string' && value.trim().length > 0;
  const button = forceButton || scheduleButton || hasButtons || wrong(stim.incorrectResponses)
    || wrong((stim.response as { incorrectResponses?: unknown })?.incorrectResponses);
  return presentedFormat(button, Array.isArray(unit?.buttonOptions) ? unit.buttonOptions : [], stim.clozeStimulus);
}
