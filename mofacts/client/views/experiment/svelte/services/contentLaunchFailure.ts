import { getActiveUiLocale } from '../../../../lib/interfaceLocaleState';
import { translatePlatformString } from '../../../../lib/interfaceI18n';

export interface ContentLaunchFailureUser {
  readonly loginParams?: {
    readonly loginMode?: string;
  };
}

export interface ContentLaunchFailureDependencies {
  readonly finishLaunchLoading: (reason: 'content-initialization-failed') => void;
  readonly getLoginMode: () => unknown;
  readonly getUser: () => ContentLaunchFailureUser | null | undefined;
  readonly routeTo: (path: '/experimentError' | '/home') => void;
  readonly setSessionValue: (key: string, value: unknown) => void;
}

export function isExperimentParticipantSession(params: {
  readonly user: ContentLaunchFailureUser | null | undefined;
  readonly loginMode: unknown;
}): boolean {
  return params.user?.loginParams?.loginMode === 'experiment' ||
    params.loginMode === 'experiment';
}

export function routeContentInitializationFailure(deps: ContentLaunchFailureDependencies): void {
  const locale = getActiveUiLocale();
  deps.finishLaunchLoading('content-initialization-failed');
  deps.setSessionValue('appLoading', false);

  if (isExperimentParticipantSession({
    user: deps.getUser(),
    loginMode: deps.getLoginMode(),
  })) {
    deps.setSessionValue('uiMessage', null);
    deps.setSessionValue('experimentError', {
      title: translatePlatformString(locale, 'lesson.experimentPaused'),
      message: translatePlatformString(locale, 'lesson.experimentStartFailed'),
      note: translatePlatformString(locale, 'lesson.experimentContact'),
    });
    deps.setSessionValue('suppressAuthenticatedChrome', true);
    deps.routeTo('/experimentError');
    return;
  }

  deps.setSessionValue('uiMessage', {
    text: translatePlatformString(locale, 'dashboard.lessonStartFailed'),
    variant: 'danger',
  });
  deps.routeTo('/home');
}
