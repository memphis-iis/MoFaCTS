import type { SparcQuestionPresentation } from '../../../../../../learning-components/runtime/sparcReporting';
import type { SparcTurnHeading } from './sparcTurnHeadings';

type Message = { id: string; turnEventId?: string; targetType?: string; completionOrientation?: boolean };
type Review = { eventId: string; start?: number; save: (start: number, end?: number) => Promise<void> };

/** Observe only the rendered conversation. Restoring an old transcript never
 * starts a review. A live feedback checkpoint arms it for one response. */
export function createSparcTurnClock(now: () => number, onFailure: (failed: boolean) => void) {
  let scope: string | undefined;
  let heading = 0;
  let turnStartTime: number | undefined;
  let question: SparcQuestionPresentation | undefined;
  let review: Review | undefined;
  const pending: Array<() => Promise<void>> = [];
  let writing: Promise<void> | undefined;

  function flush() {
    if (!writing && pending.length) {
      writing = (async () => {
        while (pending.length) {
          await pending[0]!();
          pending.shift();
        }
        onFailure(false);
      })().catch(() => onFailure(true)).finally(() => { writing = undefined; });
    }
    return writing;
  }

  return {
    flush,
    arm(eventId: string, save: Review['save']) {
      review = { eventId, save };
    },
    input() {
      if (question) question.firstInputTime ??= now();
    },
    observe(key: string, messages: Message[], headings: Map<string, SparcTurnHeading>,
      questionId: string | undefined, questionHeading: string | undefined, completed: boolean) {
      const time = now();
      if (scope !== key) {
        scope = key;
        heading = 0;
        turnStartTime = undefined;
        question = undefined;
        review = undefined;
      }
      // Menu selection replaces the menu node but preserves its turn number.
      if (headings.size > heading) {
        heading = headings.size;
        turnStartTime = time;
      }
      if (questionId && questionId !== question?.questionId) {
        question = { questionId, problemStartTime: time,
          ...(turnStartTime !== undefined && questionHeading && headings.get(questionHeading)?.count === heading
            ? { turnStartTime } : {}) };
      }
      if (review) {
        const current = review;
        const feedback = messages.findIndex(m => m.turnEventId === current.eventId && m.targetType === 'feedback');
        if (feedback !== -1) {
          if (current.start === undefined) {
            current.start = time;
            pending.push(() => current.save(time));
          }
          const start = current.start;
          if (completed || messages.slice(feedback + 1).some(m => headings.has(m.id) || m.completionOrientation)) {
            review = undefined;
            if (time >= start) pending.push(() => current.save(start, time));
          }
          void flush();
        }
      }
      return questionId ? question : undefined;
    },
  };
}
