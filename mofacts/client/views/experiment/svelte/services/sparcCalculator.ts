import type { AngleMode, CalculatorMessage, CalculatorResult } from './sparcCalculatorProtocol';

/** Instantiated only by the lazily imported calculator component. */
export function createSparcCalculator() {
  const worker = new Worker(new URL('./sparcCalculatorWorker.ts', import.meta.url));
  let disposed = false, serial = 0;
  let pending: { id: number; resolve: (value: CalculatorResult) => void; reject: (error: Error) => void } | null = null;
  let timer: ReturnType<typeof setTimeout>;
  let readyResolve: () => void, readyReject: (error: Error) => void;
  const ready = new Promise<void>((resolve, reject) => { readyResolve = resolve; readyReject = reject; });
  function stop(code: string) {
    if (disposed) return;
    disposed = true;
    clearTimeout(timer);
    worker.terminate();
    readyReject(new Error(code));
    pending?.reject(new Error(code)); pending = null;
  }
  timer = setTimeout(() => stop('unavailable'), 30000);
  worker.onerror = () => stop('unavailable');
  worker.onmessageerror = () => stop('unavailable');
  worker.onmessage = ({ data }: MessageEvent<CalculatorMessage>) => {
    if (disposed) return;
    if (data.type === 'ready') { clearTimeout(timer); readyResolve(); return; }
    if (!pending || pending.id !== data.id) return;
    clearTimeout(timer);
    const current = pending; pending = null;
    if (data.type === 'result') current.resolve(data.result);
    else { current.reject(new Error(data.error)); if (data.error === 'limit') stop('limit'); }
  };
  return {
    ready,
    async calculate(latex: string, angle: AngleMode): Promise<CalculatorResult> {
      await ready;
      if (disposed) throw new Error('unavailable');
      if (pending) throw new Error('busy');
      return new Promise((resolve, reject) => {
        const id = ++serial;
        pending = { id, resolve, reject };
        timer = setTimeout(() => stop('limit'), 2000);
        worker.postMessage({ id, latex, angle });
      });
    },
    destroy() { stop('disposed'); },
  };
}
