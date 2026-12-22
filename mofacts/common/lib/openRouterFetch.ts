import { createAiFlowRequestId, recordAiFlowEvent } from './aiFlowLogger';

const CONNECT_RETRY_DELAYS_MS = [1000, 2000, 4000] as const;
const DEFAULT_API_BASE_URL = 'https://openrouter.ai/api/v1';

/** Provider requests run on the server, where an operator may name a compatible gateway. */
export function openRouterApiUrl(path: string): string {
  const configured = typeof process === 'undefined' ? '' : process.env?.MOFACTS_OPENROUTER_API_BASE_URL?.trim();
  const baseUrl = (configured || DEFAULT_API_BASE_URL).replace(/\/+$/, '');
  return `${baseUrl}/${path}`;
}

// Only retry failures establishing a connection. A dropped socket or a response
// timeout can mean a paid generation was already accepted.
function connectionFailureCode(error: unknown): string | undefined {
  if (error instanceof AggregateError) {
    const codes = error.errors.map(connectionFailureCode);
    return codes.length && codes.every(Boolean) ? codes[0] : undefined;
  }
  if (!error || typeof error !== 'object') return undefined;
  const { code, syscall } = error as { code?: unknown; syscall?: unknown };
  if (code === 'UND_ERR_CONNECT_TIMEOUT' || code === 'EAI_AGAIN' || code === 'ECONNREFUSED') return code;
  if (syscall === 'connect' && (code === 'ETIMEDOUT' || code === 'ENETUNREACH' || code === 'EHOSTUNREACH')) return code;
  return undefined;
}

function waitForRetry(delay: number, signal?: AbortSignal | null): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, delay);
    function abort() {
      clearTimeout(timer);
      reject(signal?.reason);
    }
    signal?.addEventListener('abort', abort, { once: true });
  });
}

/** Retry one replayable provider request within its original deadline, never the learning turn. */
export async function fetchOpenRouter(
  url: string,
  init: RequestInit & { body?: string },
  { fetchImpl = fetch, requestId }: { fetchImpl?: typeof fetch; requestId?: string } = {},
): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    init.signal?.throwIfAborted();
    try {
      return await fetchImpl(url, { ...init, redirect: 'error' });
    } catch (error) {
      init.signal?.throwIfAborted();
      const delay = CONNECT_RETRY_DELAYS_MS[attempt];
      if (error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError')) throw error;
      const code = connectionFailureCode(error instanceof TypeError ? error.cause ?? error : error);
      if (!code || delay === undefined) throw error;
      requestId ??= createAiFlowRequestId('openrouter');
      recordAiFlowEvent({
        id: requestId, provider: 'openrouter', status: 'retrying', title: 'OpenRouter connection',
        providerErrorCode: code, retryAfterMs: delay,
      });
      await waitForRetry(delay, init.signal);
    }
  }
}
