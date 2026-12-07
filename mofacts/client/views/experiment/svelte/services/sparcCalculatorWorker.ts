import { CalculatorFailure, createCalculatorEvaluator } from './sparcCalculatorEvaluation';
import type { CalculatorMessage, CalculatorRequest } from './sparcCalculatorProtocol';
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<CalculatorRequest>) => void) | null;
  postMessage(message: CalculatorMessage): void;
};
const evaluate = createCalculatorEvaluator();
scope.onmessage = ({ data }) => {
  try {
    if (typeof data.latex !== 'string' || !['deg', 'rad'].includes(data.angle)) throw new CalculatorFailure('invalid');
    scope.postMessage({ type: 'result', id: data.id, result: evaluate(data.latex, data.angle) });
  } catch (error) {
    scope.postMessage({ type: 'error', id: data.id,
      error: error instanceof CalculatorFailure ? error.code : error instanceof Error && error.name === 'CancellationError' ? 'limit' : 'invalid' });
  }
};
scope.postMessage({ type: 'ready' });
