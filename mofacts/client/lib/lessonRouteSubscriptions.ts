type Handle = { stop(): void };
type Callbacks = { onReady(): void; onStop(error?: unknown): void };
export type LessonSubscriptionRequest = [name: string, ...args: unknown[]];

/** Exactly one route owns the live handles. Cancellation settles a pending
 * render, and late callbacks from a preceding route cannot render or redirect. */
export function createLessonRouteSubscriptions(
  subscribe: (request: LessonSubscriptionRequest, callbacks: Callbacks) => Handle,
) {
  let active: { stop(): void } | undefined;

  function start(requests: LessonSubscriptionRequest[], failed: () => void) {
    active?.stop();
    const handles: Handle[] = [];
    let remaining = requests.length;
    let finish!: (ready: boolean) => void;
    const ready = new Promise<boolean>(resolve => { finish = resolve; });
    const owner = {
      ready,
      current: () => active === owner,
      stop() {
        if (!owner.current()) return;
        active = undefined;
        finish(false);
        for (const handle of handles) handle.stop();
      },
    };
    active = owner;
    function fail() {
      if (!owner.current()) return;
      owner.stop();
      failed();
    }
    if (!remaining) finish(true);
    for (const request of requests) {
      if (!owner.current()) break;
      let counted = false;
      try {
        const handle = subscribe(request, {
          onReady() {
            if (!owner.current() || counted) return;
            counted = true;
            if (--remaining === 0) finish(true);
          },
          onStop: fail,
        });
        if (owner.current()) handles.push(handle);
        else handle.stop();
      } catch {
        fail();
      }
    }
    return owner;
  }

  return { start, stop: () => active?.stop() };
}
