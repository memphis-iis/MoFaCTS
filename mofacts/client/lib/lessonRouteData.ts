import { Meteor } from 'meteor/meteor';
import { Session } from 'meteor/session';
import { Tracker } from 'meteor/tracker';
import { sameCourseAssignmentLaunch } from './lessonRoute';
import { getCourseAssignmentLaunchContext } from './courseAssignmentLaunchContext';
import { createLessonRouteSubscriptions, type LessonSubscriptionRequest } from './lessonRouteSubscriptions';
import { translatePlatformString } from './interfaceI18n';
import { getActiveUiLocale } from './interfaceLocaleState';
import { clientConsole } from './userSessionHelpers';

const { FlowRouter } = require('meteor/ostrio:flow-router-extra');
const subscriptions = createLessonRouteSubscriptions(([name, ...args], callbacks) =>
  Tracker.nonreactive(() => Meteor.subscribe(name, ...args, callbacks)));
let current: { current(): boolean; tdfId: unknown } | undefined;
let observer: { stop(): void } | undefined;

function stopLessonData() {
  observer?.stop();
  observer = undefined;
  current = undefined;
  subscriptions.stop();
}

export function startLessonRouteData(surface: 'content' | 'instructions') {
  stopLessonData();
  const userId = Meteor.userId();
  const path = FlowRouter.current().path;
  const rootTdfId = Session.get('currentRootTdfId');
  const tdfId = Session.get('currentTdfId');
  const courseAssignment = getCourseAssignmentLaunchContext();
  const requests: LessonSubscriptionRequest[] = [
    ['files.assets.all', { rootTdfId, tdfId, courseAssignment }],
  ];
  if (surface === 'content' && !courseAssignment) {
    const target = Session.get('experimentTarget');
    if (target) requests.push(['tdfByExperimentTarget', target]);
    else requests.push(['currentTdf', tdfId]);
  }
  const onRoute = () => Boolean(userId) && Meteor.userId() === userId && FlowRouter.current()?.path === path
    && Session.get('currentRootTdfId') === rootTdfId
    && sameCourseAssignmentLaunch(getCourseAssignmentLaunchContext(), courseAssignment);
  const owner = subscriptions.start(requests, () => {
    stopLessonData();
    if (!onRoute()) return;
    clientConsole(1, '[Lesson route] Unable to load authorized lesson data');
    Session.set('uiMessage', { text: translatePlatformString(getActiveUiLocale(), 'lesson.runtimeLoadFailed'), variant: 'danger' });
    Session.set('appLoading', false);
    FlowRouter.go('/home');
  });
  // Check the live route at each await boundary as well as on Tracker flush.
  const route = { tdfId, ready: owner.ready, current: () => owner.current() && onRoute() };
  if (route.current()) {
    current = route;
    observer = Tracker.nonreactive(() => Tracker.autorun(() => {
      FlowRouter.watchPathChange();
      if (!onRoute()) stopLessonData();
    }));
  } else {
    owner.stop();
  }
  return route;
}

// Resume can select a child after the root route has already mounted. The
// selected child must have media before instructions, video or audio resolve.
export function captureLessonConditionLoad() {
  const owner = current;
  return async (conditionId: string) => {
    if (!owner?.current() || Session.get('currentTdfId') !== conditionId) return false;
    if (owner.tdfId === conditionId) return true;
    const next = startLessonRouteData('content');
    return await next.ready && next.current();
  };
}
