import { EVENTS } from './constants';
import { assign } from './contentRuntimeMachineActionTypes';
import { PendingTrial } from '../services/pendingTrial';

// The same presentation can reach logging from evaluation, study or a direct
// transition. Keep its identity across retries, release it only after advancement.
export const beginTrialCommit = assign({
  pendingTrial: ({ context }) => context.pendingTrial ?? new PendingTrial(),
});

export const finishTrialCommit = assign({ pendingTrial: () => undefined });

function retryAt(target: string) {
  return { on: { [EVENTS.RETRY_TRIAL]: { target: '#contentRuntimeMachine.' + target } } };
}

/** No page reload, new submission, or implicit retry from a navigation request.
 * The original leave promise has been rejected. A later leave is a new request. */
export const trialSaveFailed = {
  entry: [
    assign({ navigationRequested: () => false }),
    'disableInput', 'stopRecording', 'stopTTS', 'logError',
  ],
  initial: 'history',
  states: {
    evaluation: retryAt('presenting.validating'),
    history: retryAt('transition.logging'),
    state: retryAt('transition.updatingState'),
    engine: retryAt('transition.trackingPerformance'),
  },
  on: { '*': {} },
};
