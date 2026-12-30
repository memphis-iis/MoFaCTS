import { observeSparcFeedback, type SparcFeedbackObserver } from '../../../../../../learning-components/units/sparcsession/sparcStateTransitionHistory';
import { sparcPolicyForAccount, isSparcCategorizedPolicy } from '../../../../../../learning-components/runtime/sparcInstructionalPolicies';
import { clientConsole } from '../../../../lib/clientLogger';
import { reportRecoverableWarning } from '../../../../lib/recoverableWarnings';
import type { SparcAnswerSubmissionPresentation, SparcStaleQuestionWarning } from '../../../../../common/recoverableWarnings';
import { SparcStaleQuestionError } from '../../../../../../learning-components/units/sparcsession/sparcMultipleChoiceQuestion';
import type { CanonicalHistoryRecord } from '../../../../../../learning-components/runtime/historyEnvelope';
import type {
  SparcControllerDisplay,
  SparcControllerResult,
} from './sparcController';
import {
  resolveSparcControllerDisplay,
} from './sparcController';
import type {
  SparcTrialDisplayAutoTutorRuleRuntimeParams,
} from '../../../../../../learning-components/units/sparcsession/SparcSessionUnitEngine';
import type {
  SparcTrialDisplayDialogueTurnScorer,
} from '../../../../../../learning-components/units/sparcsession/sparcTrialDisplayRuntimeBridge';
import type {
  SparcUtteranceGenerator,
} from '../../../../../../learning-components/units/sparcsession/sparcAutoTutorRuleRuntime';
import type { UnitEngineLike } from '../../../../../common/types';
import type { SparcOrientationGenerator } from '../../../../../../learning-components/units/sparcsession/sparcTurnOrientation';
import { insertCompressedHistory, insertCompressedHistoryBatch } from '../../../../lib/historyWire';
import {
  readSparcResumeSnapshot,
  rememberSparcRuntimeHistoryRecord,
} from './sparcRuntimeState';
import {
  applySparcStateTransition,
} from '../../../../../../learning-components/units/sparcsession/sparcStateReplay';

type SparcControllerDialogueDisplay = SparcControllerDisplay & {
  readonly pageKey: string;
  readonly unitType: 'sparc-autotutor-dialogue';
};

type SparcControllerDialogueEngine = UnitEngineLike & {
  readonly commitSparcTrialDisplayAutoTutorRules?: (
    params: SparcTrialDisplayAutoTutorRuleRuntimeParams
  ) => Promise<{
    readonly document?: unknown;
    readonly dialogueTurn?: {
      readonly transition?: Parameters<typeof applySparcStateTransition>[1];
      readonly historyRecord?: CanonicalHistoryRecord;
    };
  }>;
};

type SparcControllerDialogueCommitDeps = {
  readonly reportWarning?: (warning: SparcStaleQuestionWarning) => void | Promise<void>;
  readonly getIsAdmin?: () => boolean;
  readonly getUserId?: () => string | null;
  readonly writeHistory?: (historyRecord: CanonicalHistoryRecord) => Promise<void>;
  readonly writeHistoryBatch?: (records: readonly CanonicalHistoryRecord[]) => Promise<void>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function nonBlankString(value: unknown): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';
}

function defaultUserId(): string | null {
  const meteor = (globalThis as typeof globalThis & {
    Meteor?: { userId?: () => string | null };
  }).Meteor;
  return typeof meteor?.userId === 'function' ? meteor.userId() : null;
}

export function isSparcAutoTutorDisplay(display: unknown): display is SparcControllerDialogueDisplay {
  const sparcDisplay = resolveSparcControllerDisplay(
    isRecord(display) ? display : undefined,
    '[SPARC][Dialogue]',
  );
  return Boolean(
    sparcDisplay
      && sparcDisplay.unitType === 'sparc-autotutor-dialogue'
      && nonBlankString(sparcDisplay.pageKey).length > 0
      && Array.isArray(sparcDisplay.nodes),
  );
}

function requireSparcControllerDialogueDisplay(display: unknown): SparcControllerDialogueDisplay | null {
  const sparcDisplay = resolveSparcControllerDisplay(
    isRecord(display) ? display : undefined,
    '[SPARC][Dialogue]',
  );
  if (!sparcDisplay || sparcDisplay.unitType !== 'sparc-autotutor-dialogue') {
    return null;
  }
  const pageKey = nonBlankString(sparcDisplay.pageKey);
  if (!pageKey) {
    throw new Error('[SPARC][Dialogue] Controller dialogue display requires pageKey');
  }
  if (!Array.isArray(sparcDisplay.nodes)) {
    throw new Error('[SPARC][Dialogue] Controller dialogue display requires nodes array');
  }
  return sparcDisplay as unknown as SparcControllerDialogueDisplay;
}

async function personaCode(profile?: object) {
  if (!profile) return 'none';
  const canonical = JSON.stringify(profile, Object.keys(profile).sort());
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

type SparcAutoTutorCommitParams = {
  readonly personas?: import('../../../../../../learning-components/runtime/sparcPersonas').SparcPersonas;
  readonly signal?: AbortSignal;
  readonly onFeedback?: SparcFeedbackObserver;
  readonly submissionPresentation?: SparcAnswerSubmissionPresentation;
  readonly engine: UnitEngineLike | null | undefined;
  readonly currentDisplay: unknown;
  readonly sparcResult?: SparcControllerResult;
  readonly tdfId: unknown;
  readonly userId: unknown;
  readonly attemptId: unknown;
  readonly levelUnit: unknown;
  readonly scoreLearnerResponse: SparcTrialDisplayDialogueTurnScorer;
  readonly generateTutorUtterance: SparcUtteranceGenerator;
  readonly generateOrientation?: SparcOrientationGenerator;
  readonly onNodeValues?: (values: Record<string, unknown>) => void | Promise<void>;
  readonly deps?: SparcControllerDialogueCommitDeps;
};

export function commitSparcAutoTutorSubmit(params: SparcAutoTutorCommitParams & { readonly sparcResult: SparcControllerResult }) {
  return commitSparcAutoTutorEvent(params);
}

export function commitSparcAutoTutorDocumentLoad(params: Omit<SparcAutoTutorCommitParams, 'sparcResult'>) {
  return commitSparcAutoTutorEvent(params);
}

async function commitSparcAutoTutorEvent(params: SparcAutoTutorCommitParams): Promise<{
  readonly committed: boolean;
  readonly sparcNodeValues: Record<string, unknown>;
}> {
  params.signal?.throwIfAborted();
  const sparcDisplay = requireSparcControllerDialogueDisplay(params.currentDisplay);
  if (!sparcDisplay) {
    return { committed: false, sparcNodeValues: {} };
  }

  const tdfId = nonBlankString(params.tdfId);
  const userId = nonBlankString(params.userId);
  const attemptId = nonBlankString(params.attemptId);
  if (!tdfId || !userId || !attemptId) {
    throw new Error('[SPARC][Dialogue] History requires TDFId, userId, and attemptId');
  }
  const authenticatedUserId = params.deps?.getUserId ? params.deps.getUserId() : defaultUserId();
  if (authenticatedUserId !== userId) {
    throw new Error('[SPARC][Dialogue] History requires an authenticated user');
  }
  const isAdmin = params.deps?.getIsAdmin ? params.deps.getIsAdmin() : (await import('../../../../lib/roleUtils')).currentUserHasRole('admin');
  params.signal?.throwIfAborted();
  if (sparcDisplay.instructionalController?.policyId !== sparcPolicyForAccount(isAdmin, sparcDisplay.instructionalController?.policyId)) {
    throw new Error('AutoTutor account policy changed; reopen this lesson before submitting');
  }
  const levelUnit = Number(params.levelUnit);
  if (!Number.isFinite(levelUnit)) {
    throw new Error('[SPARC][Dialogue] History requires finite levelUnit');
  }

  const engine = params.engine as SparcControllerDialogueEngine | null | undefined;
  if (typeof engine?.commitSparcTrialDisplayAutoTutorRules !== 'function') {
    throw new Error('[SPARC][Dialogue] Submit requires SPARC session controller-dialogue commit support');
  }
  const sparcRuntime = readSparcResumeSnapshot({
    userId,
    TDFId: tdfId,
    levelUnit,
    pageKey: sparcDisplay.pageKey,
    display: sparcDisplay,
  });
  const priorHistoryRecords = sparcRuntime.retainedHistoryRecords;
  const startedAt = Date.now();
  let writtenHistoryCount = 0;

  try {
    await engine.commitSparcTrialDisplayAutoTutorRules({
      core: {
        ...(params.personas ? { personaCodes: {
          student: await personaCode(params.personas.student), teacher: await personaCode(params.personas.teacher),
        } } : {}),
        TDFId: tdfId,
        sessionID: String(priorHistoryRecords.at(-1)?.sessionID ?? `${attemptId}:${sparcDisplay.instructionalController!.policyId}:${startedAt}`),
        levelUnit,
        userId,
      },
      pageKey: sparcDisplay.pageKey,
      display: sparcDisplay,
      ...(params.sparcResult ? { result: params.sparcResult } : {}),
      document: sparcRuntime.document,
      replayState: sparcRuntime.replayState,
      priorHistoryRecords,
      scoreLearnerResponse: async (...args) => {
        params.signal?.throwIfAborted();
        const result = await params.scoreLearnerResponse(...args);
        params.signal?.throwIfAborted();
        return result;
      },
      generateTutorUtterance: async (...args) => {
        params.signal?.throwIfAborted();
        const result = await params.generateTutorUtterance(...args);
        params.signal?.throwIfAborted();
        return result;
      },
      ...(params.generateOrientation ? { generateOrientation: async (...args: Parameters<SparcOrientationGenerator>) => {
        params.signal?.throwIfAborted();
        const result = await params.generateOrientation!(...args);
        params.signal?.throwIfAborted();
        return result;
      } } : {}),
      history: {
        async writeCanonicalHistoryBatch(records) {
          params.signal?.throwIfAborted();
          if (params.deps?.writeHistoryBatch) await params.deps.writeHistoryBatch(records);
          else {
            if (params.deps?.writeHistory) throw new Error('Injected SPARC history requires an atomic batch writer');
            await insertCompressedHistoryBatch(records);
          }
          // Publish replay state only after every row has been durably accepted.
          for (const record of records) rememberSparcRuntimeHistoryRecord(record);
          writtenHistoryCount += records.length;
          params.signal?.throwIfAborted();
          await params.onNodeValues?.(readSparcResumeSnapshot({ userId, TDFId: tdfId, levelUnit, pageKey: sparcDisplay.pageKey, display: sparcDisplay }).nodeValues);
        },
        async writeCanonicalHistory(historyRecord: CanonicalHistoryRecord) {
          params.signal?.throwIfAborted();
          if (params.deps?.writeHistory) {
            await params.deps.writeHistory(historyRecord);
          } else {
            await insertCompressedHistory(historyRecord as Record<string, unknown>);
          }
          rememberSparcRuntimeHistoryRecord(historyRecord);
          observeSparcFeedback(historyRecord, async timing => {
            if (params.deps?.writeHistory) await params.deps.writeHistory(timing);
            else await insertCompressedHistory(timing);
            rememberSparcRuntimeHistoryRecord(timing);
          }, params.onFeedback);
          writtenHistoryCount += 1;
          // An already-issued write may finish after navigation. Retain its
          // durable checkpoint, but never continue the abandoned controller.
          params.signal?.throwIfAborted();
          const transitionId = (historyRecord.sparc as { stateTransition?: { transitionId?: string } })?.stateTransition?.transitionId ?? '';
          if (isSparcCategorizedPolicy(sparcDisplay.instructionalController?.policyId)
            && (transitionId.endsWith(':submission') || transitionId.endsWith(':feedback') || transitionId.endsWith(':orientation')
              || transitionId.endsWith(':instruction:accepted') || transitionId.includes(':primitive:'))) {
            await params.onNodeValues?.(readSparcResumeSnapshot({ userId, TDFId: tdfId, levelUnit, pageKey: sparcDisplay.pageKey, display: sparcDisplay }).nodeValues);
          }
        },
      },
    });
  } catch (error) {
    if (error instanceof SparcStaleQuestionError) {
      const warning: SparcStaleQuestionWarning = { code: 'sparc.staleQuestion', tdfId,
        pageKey: sparcDisplay.pageKey, diagnostic: error.diagnostic, presentation: params.submissionPresentation ?? null };
      void Promise.resolve().then(() => (params.deps?.reportWarning ?? reportRecoverableWarning)(warning)).catch(() => {
        clientConsole(1, '[SPARC] Unable to persist stale-question diagnostic.');
      });
    }
    throw error;
  }

  params.signal?.throwIfAborted();
  clientConsole(2, '[SPARC][Dialogue] committed controller turn', {
    levelUnit,
    triggeredBy: nonBlankString(params.sparcResult?.triggeredBy) || undefined,
    submittedNodeCount: Object.keys(params.sparcResult?.submittedNodes ?? {}).length,
    retainedHistoryCount: priorHistoryRecords.length,
    writtenHistoryCount,
    elapsedMs: Date.now() - startedAt,
  });

  return {
    committed: true,
    sparcNodeValues: { ...readSparcResumeSnapshot({ userId, TDFId: tdfId, levelUnit, pageKey: sparcDisplay.pageKey, display: sparcDisplay }).nodeValues,
      'learner-response-input': '' },
  };
}
