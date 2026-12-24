export type LearningHistoryReadOptions = {
  /** A projection inside the authorized lesson or course scope. */
  readonly activeClusterKCs?: readonly (string | number)[];
  readonly courseAssignment?: {
    readonly assignmentId: string;
    readonly courseId: string;
    readonly TDFId: string;
    readonly launchSource: 'courses';
    readonly launchMode: 'individual' | 'progressive';
    readonly progressiveEndpointTdfId?: string;
    readonly progressiveRevisionId?: string;
    readonly progressiveReverseOrder?: boolean;
  } | null;
};

export type SparcHistoryReadOptions = Pick<LearningHistoryReadOptions, 'courseAssignment'> & {
  readonly replayPageKey?: string;
  readonly worksheetPageKey?: string;
  readonly worksheetCheckpointIndex?: number;
};

export type UnitEngineServerMethods = {
  readonly getLearningHistoryForUnit: (
    userId: any,
    tdfId: any,
    currentUnitNumber: number,
    resetStudentPerformance: boolean,
    options?: LearningHistoryReadOptions,
  ) => Promise<any[]>;
  readonly getSparcHistoryForUnit: (
    userId: string,
    tdfId: string,
    unitNumber: number,
    options?: SparcHistoryReadOptions,
  ) => Promise<unknown[]>;
  readonly getResponseKCMapForTdf: (tdfId: any) => Promise<Record<string, unknown>>;
  readonly getStimulusCrowdStatsForDeck: (
    tdfId: any,
    stimulusIdentities: Array<{ stimuliSetId: string | number; stimulusKC: string | number }>,
  ) => Promise<Array<{
    stimuliSetId: string | number;
    stimulusKC: string | number;
    correctCount: number;
    incorrectCount: number;
    totalCount: number;
  }>>;
};

export function getUnitEngineServerMethodNames(): Set<keyof UnitEngineServerMethods> {
  return new Set([
    'getLearningHistoryForUnit',
    'getSparcHistoryForUnit',
    'getResponseKCMapForTdf',
    'getStimulusCrowdStatsForDeck',
  ]);
}
