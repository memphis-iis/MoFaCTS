// Owner: Dashboard Platform Team
// Contracts for dashboard cache method payloads and computed aggregates.
import type { LearnerTdfConfig } from '../../common/lib/learnerTdfConfig';
import type { ProfileAvatarType } from '../../common/profileAvatar';

export type DashboardOutcome = 'correct' | 'incorrect' | string;

export interface DashboardHistoryRecord {
  _id?: string;
  outcome?: DashboardOutcome;
  CFEndLatency?: number | null;
  CFFeedbackLatency?: number | null;
  itemId?: string | number | null;
  stimuliSetId?: string | number | null;
  stimulusKC?: string | number | null;
  KCId?: string | number | null;
  KCDefault?: string | number | null;
  clusterKC?: string | number | null;
  CFStimFileIndex?: string | number | null;
  problemName?: string | number | null;
  recordedServerTime?: number | string | Date | null;
  time?: number | string | Date | null;
  TDFId?: string;
  userId?: string;
  levelUnitType?: string;
  modelEvidenceSource?: string;
  levelUnit?: number | string | null;
  sessionID?: string | null;
  CFNote?: string | null;
  sparc?: unknown;
}

export interface DashboardTdfStats {
  displayName: string;
  totalTrials: number;
  correctTrials: number;
  incorrectTrials: number;
  totalTimeMs: number;
  timeRecorded?: boolean;
  itemsRecorded?: boolean;
  totalTimeMinutes: number;
  itemsPracticedCount: number;
  itemsPracticedApplies?: boolean;
  practicedItemKeys?: string[];
  totalSessions: number;
  sessionDateKeys?: string[];
  overallAccuracy: number | null;
  accuracyApplies: boolean;
  accuracyWeightedCorrect?: number;
  accuracyWeightedTotal?: number;
  firstPracticeDate: Date | null;
  lastPracticeDate: Date | null;
  lastPracticeTimestamp: number;
  lastProcessedHistoryId: string | null;
  lastProcessedTimestamp: string | number | Date | null;
}

export type DashboardStatsByTdf = Record<string, DashboardTdfStats>;

export interface DashboardSummaryStats {
  totalTdfsAttempted: number;
  totalTrialsAllTime: number;
  totalTimeAllTime: number;
  overallAccuracyAllTime: number;
  lastActivityDate: Date | null;
}

export interface DashboardUsageSummary {
  totalTrials: number;
  weightedAccuracy: number;
  totalTimeMinutes: number;
  averageSessionDays: number;
  averageItemsPracticed: number;
  lastActivityDate: Date | null;
  practicedSystemCount: number;
}

export type ComputePracticeTimeMs = (
  endLatency: number | null | undefined,
  feedbackLatency: number | null | undefined
) => number;

export interface InitializeDashboardCacheResult {
  success: true;
  tdfCount: number;
}

export interface EnsureDashboardCacheCurrentResult {
  success: true;
  action: 'current' | 'refreshed';
  tdfCount: number;
  reason?: 'missing' | 'version' | 'missing-cursor' | 'repair' | 'invalid-stats' | 'history-newer' | 'requested';
}

export interface PracticeDashboardProgressStats {
  timeRecorded?: boolean;
  attempts: number;
  accuracy: number | null;
  accuracyApplies: boolean;
  totalTimeMinutes: number;
  itemsPracticed: number | null;
  itemsPracticedApplies: boolean;
  totalPracticeItems: number | null;
  sessionDays: number;
  lastPracticed: Date | number | string | null;
  lastPracticedTimestamp: number;
}

export interface PracticeDashboardCreator {
  displayName: string;
  avatarType: ProfileAvatarType;
  avatarIconId: string | null;
  avatarImageData: string | null;
}

export interface PracticeDashboardSnapshotLesson {
  TDFId: string;
  displayName: string;
  creatorIndex: number | null;
  fileName?: string;
  tags: string[];
  contentLanguage?: string;
  recommendedUiLocales?: string[];
  translationStatus?: string;
  availability: 'available' | 'repair-required';
  currentStimuliSetId: string | number | null;
  learnerConfig: LearnerTdfConfig | null;
  progress: PracticeDashboardProgressStats;
  completed: boolean;
  locked: boolean;
  hidden: boolean;
  isUsed: boolean;
  hasBeenAttempted: boolean;
  audioInputEnabled: boolean;
  audioPromptMode: string;
  hasSpeechAPIKey: boolean;
  hasTTSAPIKey: boolean;
  firstContentUnitType: 'video' | 'autotutor' | 'assessment' | 'learning' | 'sparc' | 'conditionPool' | null;
  hasConfigurableSettings: boolean;
  hasLearnerConfigurableSettings: boolean;
  isMultiTdf: boolean;
  isOwner: boolean;
  blocksEligible: boolean;
  conditions: Array<{ fileName: string; tdfId: string | null; count: number }> | null;
}

export interface PracticeDashboardSnapshot {
  version: typeof import('../../common/Definitions').PRACTICE_DASHBOARD_SNAPSHOT_VERSION;
  userId: string;
  generatedAt: number;
  creators: PracticeDashboardCreator[];
  lessons: PracticeDashboardSnapshotLesson[];
}
