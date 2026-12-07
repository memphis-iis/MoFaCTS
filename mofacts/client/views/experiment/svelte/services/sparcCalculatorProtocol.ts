export type AngleMode = 'deg' | 'rad';
export type CalculatorResult = { exact: string | null; approximate: string | null };
export type CalculatorError = 'invalid' | 'unsupported' | 'nonfinite' | 'limit' | 'unavailable';
export type CalculatorRequest = { id: number; latex: string; angle: AngleMode };
export type CalculatorMessage = { type: 'ready' } | { type: 'result'; id: number; result: CalculatorResult }
  | { type: 'error'; id: number; error: CalculatorError };
export const CALCULATOR_INPUT_LIMIT = 4096;
export const CALCULATOR_OUTPUT_LIMIT = 20000;
