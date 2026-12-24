import { Meteor } from 'meteor/meteor';
import { SavedAdaptiveUnitSequenceError } from '../../common/adaptiveUnitSequence';
import { Session } from 'meteor/session';
import { setCardEntryIntent } from './cardEntryIntent';
import { clientConsole } from './clientLogger';
import { prepareLessonLaunchContext } from './lessonLaunchInitializer';
import { shouldResumeLockedMultiTdfUnit } from './lessonLaunchLockPolicy';
import { resolveUnitSpeechRecognitionEnabled } from './speechRecognitionConfig';
import { sessionCleanUp } from './sessionUtils';
import { setCourseAssignmentLaunchContext } from './courseAssignmentLaunchContext';
import { learnerConfigHasSetSpecAudioOverride } from './learnerSettings';
import { hasExperimentTag, resolveExperimentAudioSettings } from './lessonAudioSettings';
import type { CourseAssignmentHistoryContext } from '../../common/courseAssignments.contracts';
import { translatePlatformString } from './interfaceI18n';
import { getActiveUiLocale } from './interfaceLocaleState';
import { buildActiveLessonRouteLocation } from './activeLessonRoute';
import { setPracticeLaunchMode, type PracticeLaunchMode } from './practiceLaunchMode';
import {
  setAudioEnabled,
  setAudioEnabledView,
  setAudioInputSensitivity,
  setAudioInputSensitivityView,
  setAudioPromptFeedbackSpeakingRate,
  setAudioPromptFeedbackSpeakingRateView,
  setAudioPromptFeedbackView,
  setAudioPromptFeedbackVoice,
  setAudioPromptFeedbackVoiceView,
  setAudioPromptFeedbackVolume,
  setAudioPromptMode,
  setAudioPromptQuestionSpeakingRate,
  setAudioPromptQuestionSpeakingRateView,
  setAudioPromptQuestionVolume,
  setAudioPromptVoice,
  setAudioPromptVoiceView,
} from './state/audioState';

const { FlowRouter } = require('meteor/ostrio:flow-router-extra');

type LessonLaunchOptions = {
  currentTdfId: unknown;
  currentStimuliSetId: unknown;
  ignoreOutOfGrammarResponses?: unknown;
  speechOutOfGrammarFeedback?: unknown;
  how: 'Course assignment launch' | 'Progressive course assignment launch' | 'learningAnalytics'
    | 'Practice' | 'Lesson route bootstrap' | 'Auto-selected by experiment target';
  isMultiTdf?: boolean;
  isExperiment?: boolean;
  isRefresh?: boolean;
  courseAssignment?: CourseAssignmentHistoryContext | null;
  practiceLaunchMode?: PracticeLaunchMode;
  practice?: {
    ownerPreview: { conditionTdfId: string | null } | null;
    markLaunchLoadingTiming: (event: string, detail?: Record<string, unknown>) => void;
    setLaunchLoadingMessage: (message: string) => void;
    finishLaunchLoading: (reason: string) => void;
    onCompleted: () => void;
    prepareAudio: () => Promise<void>;
    onAudioFailure: (error: unknown) => void;
  };
};

function goToActiveLessonSurface(surface: '/content' | '/instructions'): void {
  const location = buildActiveLessonRouteLocation(surface);
  FlowRouter.go(location.path, {}, location.queryParams);
}

export async function selectTdf(options: LessonLaunchOptions) {
  const {
    currentTdfId, currentStimuliSetId, ignoreOutOfGrammarResponses, speechOutOfGrammarFeedback,
    how, isMultiTdf, isExperiment, isRefresh, practice,
  } = options;
  clientConsole(2, 'Starting lesson', { isMultiTdf, source: how });
  const source = practice ? 'practiceMenu.selectTdf' : 'lessonLaunch.selectTdf';
  sessionCleanUp();
  if (practice?.ownerPreview) {
    Session.set('ownerDashboardLaunch', true);
    Session.set('preselectedConditionTdfId', practice.ownerPreview.conditionTdfId);
  }
  setPracticeLaunchMode(options.practiceLaunchMode ?? 'normal');
  setCourseAssignmentLaunchContext(options.courseAssignment ?? null);
  Session.set('uiMessage', null);

  let preparedLaunch;
  try {
    preparedLaunch = await prepareLessonLaunchContext({
      currentTdfId,
      currentStimuliSetId,
      ignoreOutOfGrammarResponses,
      speechOutOfGrammarFeedback,
      source,
      ...(practice && {
        setLaunchLoadingMessage: practice.setLaunchLoadingMessage,
        markLaunchLoadingTiming: practice.markLaunchLoadingTiming,
      }),
      courseAssignment: options.courseAssignment ?? null,
    });
  } catch (error) {
    clientConsole(1, '[LessonLaunch] Failed to load launch-ready TDF');
    setCourseAssignmentLaunchContext(null);
    if (error instanceof SavedAdaptiveUnitSequenceError || (options.courseAssignment && error instanceof Meteor.Error)) throw error;
    throw new Error(translatePlatformString(getActiveUiLocale(), 'dashboard.unableToLoadSelectedLesson'), { cause: error });
  }

  const curTdfContent = preparedLaunch.content;
  const setspec = curTdfContent.tdfs.tutor.setspec;
  Session.set('showPageNumbers', setspec.showPageNumbers || false);
  Session.set('curTdfTips', setspec.tips);
  const { launchProgress, unitCount } = preparedLaunch;

  if (launchProgress.moduleCompleted) {
    clientConsole(2, '[LessonLaunch] Blocking lesson relaunch because persisted state is completed', {
      unitCount,
      persistedUnitNumber: launchProgress.persistedUnitNumber,
      lastUnitCompleted: launchProgress.lastUnitCompleted,
    });
    if (practice) practice.onCompleted();
    else Session.set('uiMessage', {
      text: translatePlatformString(getActiveUiLocale(), 'dashboard.lessonAlreadyCompleted'),
      variant: 'warning',
    });
    setCourseAssignmentLaunchContext(null);
    return;
  }

  const user = Meteor.user() as any;
  const audioSettings = user?.audioSettings || {};
  let audioPromptMode;
  let audioInputEnabled;
  let audioPromptFeedbackSpeakingRate;
  let audioPromptQuestionSpeakingRate;
  let audioPromptVoice;
  let audioInputSensitivity;
  let audioPromptQuestionVolume;
  let audioPromptFeedbackVolume;
  let audioPromptFeedbackVoice;

  if (isExperiment || hasExperimentTag(setspec)) {
    ({ audioPromptMode, audioInputMode: audioInputEnabled,
      audioPromptFeedbackSpeakingRate, audioPromptQuestionSpeakingRate,
      audioPromptVoice, audioInputSensitivity, audioPromptQuestionVolume,
      audioPromptFeedbackVolume, audioPromptFeedbackVoice,
    } = resolveExperimentAudioSettings(setspec));
  } else {
    audioPromptMode = learnerConfigHasSetSpecAudioOverride(String(currentTdfId), 'audioPromptMode')
      ? setspec.audioPromptMode || 'silent' : audioSettings.audioPromptMode || 'silent';
    audioInputEnabled = learnerConfigHasSetSpecAudioOverride(String(currentTdfId), 'audioInputEnabled')
      ? resolveUnitSpeechRecognitionEnabled(null, setspec)
      : audioSettings.audioInputMode || false;
    audioPromptFeedbackSpeakingRate = audioSettings.audioPromptFeedbackSpeakingRate || 1;
    audioPromptQuestionSpeakingRate = audioSettings.audioPromptQuestionSpeakingRate || 1;
    audioPromptVoice = audioSettings.audioPromptVoice || 'en-US-Standard-A';
    audioInputSensitivity = learnerConfigHasSetSpecAudioOverride(String(currentTdfId), 'audioInputSensitivity')
      ? setspec.audioInputSensitivity : audioSettings.audioInputSensitivity;
    audioPromptQuestionVolume = audioSettings.audioPromptQuestionVolume || 0;
    audioPromptFeedbackVolume = audioSettings.audioPromptFeedbackVolume || 0;
    audioPromptFeedbackVoice = audioSettings.audioPromptFeedbackVoice || 'en-US-Standard-A';
  }

  setAudioPromptMode(audioPromptMode);
  setAudioPromptFeedbackView(audioPromptMode === 'feedback' || audioPromptMode === 'all');
  setAudioEnabledView(audioInputEnabled);
  setAudioPromptFeedbackSpeakingRateView(audioPromptFeedbackSpeakingRate);
  setAudioPromptQuestionSpeakingRateView(audioPromptQuestionSpeakingRate);
  setAudioPromptVoiceView(audioPromptVoice);
  setAudioInputSensitivityView(audioInputSensitivity);
  setAudioPromptQuestionVolume(audioPromptQuestionVolume);
  setAudioPromptFeedbackVolume(audioPromptFeedbackVolume);
  setAudioPromptFeedbackVoiceView(audioPromptFeedbackVoice);

  setAudioPromptFeedbackSpeakingRate(audioPromptFeedbackSpeakingRate);
  setAudioPromptQuestionSpeakingRate(audioPromptQuestionSpeakingRate);
  setAudioPromptVoice(audioPromptVoice);
  setAudioPromptFeedbackVoice(audioPromptFeedbackVoice);
  setAudioInputSensitivity(audioInputSensitivity);

  setAudioEnabled(Session.get('experimentTarget') ? resolveUnitSpeechRecognitionEnabled(null, setspec) : audioInputEnabled);

  try {
    practice?.markLaunchLoadingTiming('hasUserPersonalKeys:start');
    const keyStatus = await (Meteor as any).callAsync('hasUserPersonalKeys', currentTdfId, options.courseAssignment ?? null);
    Session.set('speechAPIKeyConfigured', keyStatus?.hasSR === true);
    Session.set('ttsAPIKeyConfigured', keyStatus?.hasTTS === true);
    practice?.markLaunchLoadingTiming('hasUserPersonalKeys:complete', { hasSR: keyStatus?.hasSR === true, hasTTS: keyStatus?.hasTTS === true });
  } catch (error) {
    Session.set('speechAPIKeyConfigured', false);
    Session.set('ttsAPIKeyConfigured', false);
    clientConsole(1, '[LessonLaunch] Could not determine resolved audio key availability');
    if (hasExperimentTag(setspec)) {
      if (!practice) throw error;
      practice.onAudioFailure(error);
      return;
    }
  }

  if (practice) {
    try {
      await practice.prepareAudio();
    } catch (error) {
      practice.onAudioFailure(error);
      return;
    }
  }

  if (!isRefresh) {
    const multi = options.courseAssignment ? curTdfContent.isMultiTdf : isMultiTdf;
    if (multi && !shouldResumeLockedMultiTdfUnit(launchProgress, curTdfContent.tdfs.tutor.unit)) {
      practice?.finishLaunchLoading('multi-tdf-select');
      FlowRouter.go('/multiTdfSelect');
    } else {
      practice?.setLaunchLoadingMessage(translatePlatformString(getActiveUiLocale(), 'common.loadingContent'));
      setCardEntryIntent(launchProgress.intent, { source });
      goToActiveLessonSurface(multi ? '/content' : preparedLaunch.entryRoute!.route);
    }
  }
  return preparedLaunch.entryRoute;
}
