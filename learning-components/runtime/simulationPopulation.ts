import { normalizeClusterKC } from './sharedModelPracticeIdentity';

export const populationDefaults = Object.freeze({
  seed: 1, abilityMean: 0, abilitySD: 0, easinessMean: 0, easinessSD: 0,
});
export type PopulationInput = { [K in keyof typeof populationDefaults]: number } & {
  students?: { id: string; random_intercept: number }[];
  items?: { id: string; kc_intercept: number }[];
};

export const generatorVersion = 'mulberry32-v1';

export function derivedSeed(seed: number, ...keys: string[]) {
  let hash = seed >>> 0;
  for (const ch of JSON.stringify(keys)) hash = Math.imul(hash ^ ch.codePointAt(0)!, 16777619);
  return hash >>> 0;
}

export function simulationRandom(initial: number) {
  if (!Number.isInteger(initial) || initial < 0 || initial > 0xffffffff) throw new Error('Invalid 32-bit simulation seed');
  let state = initial;
  return {
    state: () => state,
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let n = Math.imul(state ^ state >>> 15, state | 1);
      n ^= n + Math.imul(n ^ n >>> 7, n | 61);
      return ((n ^ n >>> 14) >>> 0) / 4294967296;
    },
  };
}

export function buildPopulation(input: PopulationInput, count: number, ids: readonly unknown[]) {
  if (!Number.isSafeInteger(count) || count < 1 || !input || !Object.keys(populationDefaults).every(key =>
    Number.isFinite(input[key as keyof typeof populationDefaults])) || input.abilitySD < 0 || input.easinessSD < 0) {
    throw new Error('Invalid population settings');
  }
  simulationRandom(input.seed);
  const seed = derivedSeed(input.seed, 'population');
  function draw(kind: string, id: string, mean: number, sd: number) {
    const random = simulationRandom(derivedSeed(seed, kind, id)).next;
    return mean + sd * Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  }
  const keys = new Set(ids.map(normalizeClusterKC));
  const fixed = input.students !== undefined || input.items !== undefined;
  if (fixed && (!Array.isArray(input.students) || !Array.isArray(input.items))) throw new Error('Supply students and items together');
  const students = input.students ?? Array.from({ length: count }, (_, i) => {
    const id = String(i + 1);
    return { id, random_intercept: draw('student', id, input.abilityMean, input.abilitySD) };
  });
  const items = input.items?.map(row => ({ id: normalizeClusterKC(row.id), kc_intercept: row.kc_intercept }))
    ?? [...keys].map(id => ({ id, kc_intercept: draw('item', id, input.easinessMean, input.easinessSD) }));
  if (students.length !== count || new Set(students.map(s => s.id)).size !== count ||
    students.some(s => typeof s.id !== 'string' || !s.id.trim() || s.id !== s.id.trim() || !Number.isFinite(s.random_intercept))) {
    throw new Error('Provide one unique student ID and finite intercept per student');
  }
  const available = new Set(items.map(i => i.id));
  if (items.length !== available.size || items.some(i => !Number.isFinite(i.kc_intercept))
    || [...keys].some(id => !available.has(id))) throw new Error('Invalid or missing KC intercept');
  return { students: students.map(({ id, random_intercept }) => ({ id, random_intercept })), items,
    seed: input.seed, populationSeed: seed, version: generatorVersion, fixed,
    settings: { abilityMean: input.abilityMean, abilitySD: input.abilitySD, easinessMean: input.easinessMean, easinessSD: input.easinessSD } };
}

export type Population = ReturnType<typeof buildPopulation>;

export function matchedPair(position: number, population: Population, conditions: readonly string[]) {
  const n = population.students.length;
  const TDFId = conditions[Math.floor((position - 1) / n)];
  const student = population.students[(position - 1) % n];
  if (!Number.isSafeInteger(position) || !TDFId || !student) throw new Error('Invalid student-condition pair');
  return { TDFId, student };
}
