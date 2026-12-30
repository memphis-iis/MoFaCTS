import { practiceBudgetReached } from '../../learning-components/runtime/practiceBudget';
import { detectTdfUnitType } from './fieldApplicability';

export const DEFAULT_SIMULATION_TIMES = Object.freeze({
  question: 10, study: 10, instruction: 10, visual: 10, review: 10, feedback: 0, openPractice: 600,
});
export type SimulationTimes = { -readonly [K in keyof typeof DEFAULT_SIMULATION_TIMES]: number };

export function simulationTimes(input: unknown): SimulationTimes {
  if (!input || typeof input !== 'object') throw new Error('Missing simulation timing');
  const result = { ...DEFAULT_SIMULATION_TIMES } as SimulationTimes;
  for (const key of Object.keys(result) as (keyof SimulationTimes)[]) {
    const value = (input as SimulationTimes)[key];
    if (!Number.isFinite(value) || value < 0 || (['question', 'study', 'openPractice'].includes(key) && value < .001)) {
      throw new Error('Invalid simulated seconds for ' + key);
    }
    result[key] = value;
  }
  return result;
}

export function simulationUnitType(unit: Record<string, any>): 'model' | 'schedule' | 'instruction-only' | 'sparc' | undefined {
  const kind = detectTdfUnitType(unit);
  if (kind === 'learning') return 'model';
  if (kind === 'assessment') return 'schedule';
  if (kind === 'instructions') return 'instruction-only';
  if (kind === 'sparc' && unit.sparcsession.learningPreview === true) return 'sparc';
  return undefined;
}

type SimulationUnit = Record<string, any>;

/** Reproduce structural insertions independently of client-generated question lists. */
export function simulationSequence(authored: SimulationUnit[], templates: SimulationUnit[], completed: number) {
  const sequence = [...authored];
  for (let index = 0; index < completed && index < sequence.length; index++) {
    const unit = sequence[index]!;
    if (!unit.adaptiveLogic || !unit.adaptive) continue;
    for (const [key, entry] of Object.entries(unit.adaptive)) {
      const [position, mode] = String(entry).split(',');
      const destination = Number(position) - 1;
      const template = templates[Number(unit.adaptiveUnitTemplate?.[Number(key)] ?? key)];
      if (mode !== 't' || !Number.isSafeInteger(destination) || destination <= index ||
          !template?.assessmentsession || template.adaptive) {
        throw new Error('Unsupported adaptive target ' + entry + ' in unit ' + (index + 1));
      }
      sequence.splice(destination, 0, template);
    }
  }
  return sequence;
}

export function checkSimulationUnits(units: SimulationUnit[], templates: SimulationUnit[] = []) {
  if (!Array.isArray(units) || !units.length) throw new Error('A simulation requires a lesson with units');
  const unsupported = simulationSequence(units, templates, Infinity).flatMap((unit, i) => simulationUnitType(unit) ? [] :
    [String(i + 1) + ' (' + (unit.unitname || detectTdfUnitType(unit) || 'unknown') + ')']);
  if (unsupported.length) throw new Error('Unsupported simulation units: ' + unsupported.join(', '));
}

export function practiceDuration(timing: SimulationTimes, outcome: 'correct' | 'incorrect' | 'study') {
  return outcome === 'study' ? timing.study : timing.question +
    (outcome === 'correct' ? timing.feedback : timing.review);
}

export function practiceComplete(trials: number, elapsed: number, maxTrials: number,
  settings: Record<string, any>, timing: SimulationTimes, studyOnly: boolean) {
  if (maxTrials > 0 && trials >= maxTrials) return true;
  const maximum = Number(settings.displayMaxSeconds || 0);
  if (maximum > 0) return elapsed >= maximum;
  const practice = Number(settings.practiceseconds || 0);
  if (!Number(settings.displayMinSeconds) && practice >= 1) return practiceBudgetReached(elapsed, practice);
  if (maxTrials > 0 && !studyOnly) return false;
  return elapsed >= Math.max(timing.openPractice, Number(settings.displayMinSeconds || 0));
}
