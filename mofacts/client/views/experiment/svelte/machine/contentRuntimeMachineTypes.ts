import { DEFAULT_DELIVERY_SETTINGS, SR_CONFIG } from './constants';
import type { SparcControllerResult } from '../services/sparcController';
import type { PendingTrial } from '../services/pendingTrial';

export type DeliverySettings = typeof DEFAULT_DELIVERY_SETTINGS & Record<string, unknown>;
export type PreparedAdvanceMode = 'none' | 'seamless' | 'direct';

export interface CurrentDisplay extends Record<string, unknown> {
  text?: string;
  clozeText?: string;
  audioSrc?: string;
  videoSrc?: string;
  imgSrc?: string;
}

export interface ButtonChoice extends Record<string, unknown> {
  verbalChoice?: string;
  buttonName?: unknown;
  buttonValue?: string;
  isImage?: boolean;
}

export interface EngineIndices extends Record<string, unknown> {
  clusterIndex?: number;
  stimIndex?: number;
  whichStim?: number;
  probabilityEstimate?: unknown;
}

export interface AudioState {
  ttsRequested: boolean;
  recordingLocked: boolean;
  waitingForTranscription: boolean;
  srAttempts: number;
  maxSrAttempts: number;
}

export interface VideoSessionState {
  isActive: boolean;
  checkpoints: unknown[];
  currentCheckpointIndex: number;
  pendingQuestionIndex: number | null;
  ended: boolean;
}

export interface TrialTimestamps {
  trialStart: number;
  trialEnd: number | undefined;
  firstKeypress: number | undefined;
  timeoutStart: number | undefined;
  inputEnabled: number | undefined;
  feedbackStart: number | undefined;
  feedbackEnd: number | undefined;
}

export interface PreparedAdvanceResult extends CardSelectionResult {
  preparedAdvanceMode?: PreparedAdvanceMode;
  preparedSelection?: Record<string, unknown> | null;
}

export interface ContentRuntimeMachineContext {
  navigationRequested: boolean;
  pendingTrial?: PendingTrial | undefined;
  currentDisplay: CurrentDisplay;
  questionDisplay: CurrentDisplay | undefined;
  hasMultipleClozeBlanks: boolean;
  currentAnswer: string;
  originalAnswer: string;
  userAnswer: string;
  feedbackMessage: string;
  feedbackText: string;
  feedbackRevealStarted: boolean;
  sparcResult: SparcControllerResult | null;
  sparcNodeValues: Record<string, unknown>;
  isCorrect: boolean;
  isTimeout: boolean;
  feedbackTimeoutMs: number | undefined;
  reviewEntry: string;
  buttonTrial: boolean;
  buttonList: ButtonChoice[];
  testType: string;
  deliverySettings: DeliverySettings;
  setspec: Record<string, unknown> | undefined;
  audio: AudioState;
  srGrammarMatch: boolean | null;
  engine: unknown;
  engineIndices: EngineIndices | null;
  userId: string;
  attemptId: string;
  unitId: number;
  tdfId: string;
  speechHintExclusionList: string;
  questionIndex: number;
  alternateDisplayIndex: number | null;
  source: string;
  wasReportedForRemoval: boolean;
  timeoutResetCounter: number;
  consecutiveTimeouts: number;
  errorMessage: string | undefined;
  unitFinished: boolean | undefined;
  preparedAdvanceMode: PreparedAdvanceMode;
  preparedTrial: PreparedAdvanceResult | null;
  incomingPreparationComplete: boolean;
  incomingReady: boolean;
  practiceLaunchMode: 'normal' | 'blocks';
  blocksNeedsTray: boolean;
  blocksTrayGeneration: number;
  videoSession: VideoSessionState;
  timestamps: TrialTimestamps;
}

export interface ContentRuntimeMachineEvent extends Record<string, unknown> {
  type: string;
  userId?: string;
  attemptId?: string;
  unitId?: number;
  tdfId?: string;
  source?: string;
  userAnswer?: string;
  timestamp?: number;
  checkpointIndex?: number;
  questionIndex?: number;
  unitFinished?: boolean;
  feedbackText?: string;
  feedbackHtml?: string;
  practiceLaunchMode?: string;
  sparcResult?: SparcControllerResult | null;
  sparcNodeValues?: Record<string, unknown>;
}

export interface CardSelectionResult extends Record<string, unknown> {
  currentDisplay?: CurrentDisplay;
  hasMultipleClozeBlanks?: boolean;
  currentAnswer?: string;
  originalAnswer?: string;
  buttonTrial?: boolean;
  buttonList?: ButtonChoice[];
  testType?: string;
  deliverySettings?: Partial<DeliverySettings>;
  setspec?: Record<string, unknown>;
  engineIndices?: EngineIndices | null;
  engine?: unknown;
  unitFinished?: boolean;
  questionIndex?: number;
  preparedAdvanceMode?: PreparedAdvanceMode;
  speechHintExclusionList?: string;
  sparcNodeValues?: Record<string, unknown>;
}

export interface UpdateEngineResult {
  unitFinished?: boolean;
}

export type MachineArgs = {
  context: ContentRuntimeMachineContext;
  event: ContentRuntimeMachineEvent;
};

export type CardSelectionDoneArgs = {
  context: ContentRuntimeMachineContext;
  event: { output?: CardSelectionResult };
};

export type UpdateEngineDoneArgs = {
  event: { output?: UpdateEngineResult };
};

export type PreparedAdvanceDoneArgs = {
  context: ContentRuntimeMachineContext;
  event: { output?: PreparedAdvanceResult };
};

export const initialContext: ContentRuntimeMachineContext = {
  navigationRequested: false,
  currentDisplay: {},
  questionDisplay: undefined,
  hasMultipleClozeBlanks: false,
  currentAnswer: '',
  originalAnswer: '',
  userAnswer: '',
  feedbackMessage: '',
  feedbackText: '',
  feedbackRevealStarted: false,
  sparcResult: null,
  sparcNodeValues: {},
  isCorrect: false,
  isTimeout: false,
  feedbackTimeoutMs: undefined,
  reviewEntry: '',
  buttonTrial: false,
  buttonList: [],
  testType: 'd',
  deliverySettings: DEFAULT_DELIVERY_SETTINGS,
  setspec: {},
  audio: {
    ttsRequested: false,
    recordingLocked: false,
    waitingForTranscription: false,
    srAttempts: 0,
    maxSrAttempts: SR_CONFIG.MAX_ATTEMPTS,
  },
  srGrammarMatch: null,
  engine: null,
  engineIndices: null,
  userId: '',
  attemptId: '',
  unitId: -1,
  tdfId: '',
  speechHintExclusionList: '',
  questionIndex: 1,
  alternateDisplayIndex: null,
  source: 'keyboard',
  wasReportedForRemoval: false,
  timeoutResetCounter: 0,
  consecutiveTimeouts: 0,
  errorMessage: undefined,
  unitFinished: undefined,
  preparedAdvanceMode: 'none',
  preparedTrial: null,
  incomingPreparationComplete: false,
  incomingReady: false,
  practiceLaunchMode: 'normal',
  blocksNeedsTray: false,
  blocksTrayGeneration: 0,
  videoSession: {
    isActive: false,
    checkpoints: [],
    currentCheckpointIndex: 0,
    pendingQuestionIndex: null,
    ended: false,
  },
  timestamps: {
    trialStart: 0,
    trialEnd: undefined,
    firstKeypress: undefined,
    timeoutStart: undefined,
    inputEnabled: undefined,
    feedbackStart: undefined,
    feedbackEnd: undefined,
  },
};
