import { ComputeEngine } from '@cortex-js/compute-engine';
import type { AngleMode, CalculatorResult, CalculatorError } from './sparcCalculatorProtocol';
import { CALCULATOR_INPUT_LIMIT, CALCULATOR_OUTPUT_LIMIT } from './sparcCalculatorProtocol';

export class CalculatorFailure extends Error {
  constructor(readonly code: CalculatorError) { super(code); }
}
// Expressions only: no persistent assignments, control flow or executable programs.
const forbidden = new Set(['Assign', 'Declare', 'Function', 'Block', 'Loop', 'While', 'For', 'Do',
  'Return', 'Break', 'Continue', 'Evaluate', 'Apply', 'Random', 'RandomExpression']);
function validateTree(value: unknown, depth = 0): void {
  if (depth > 100) throw new CalculatorFailure('limit');
  if (Array.isArray(value)) {
    if (typeof value[0] === 'string' && forbidden.has(value[0])) throw new CalculatorFailure('unsupported');
    for (const child of value) validateTree(child, depth + 1);
  } else if (value && typeof value === 'object') {
    for (const child of Object.values(value)) validateTree(child, depth + 1);
  }
}
function decimal(value: number | { toPrecision(digits: number): unknown }): string {
  const rounded = String(value.toPrecision(12));
  const parts = rounded.match(/^(-?)(\d+)(?:\.(\d*))?(?:e([+-]?\d+))?$/i);
  if (!parts) throw new CalculatorFailure('nonfinite');
  const all = parts[2]! + (parts[3] ?? '');
  const first = all.search(/[1-9]/);
  if (first < 0) return '0';
  const digits = all.slice(first).replace(/0+$/, '');
  const exponent = parts[2]!.length - first - 1 + Number(parts[4] ?? 0);
  if (exponent < -6 || exponent >= 12) return `${parts[1]}${digits[0]}${digits.length > 1 ? '.' + digits.slice(1) : ''}e${exponent}`;
  const point = exponent + 1;
  const fixed = point <= 0 ? '0.' + '0'.repeat(-point) + digits
    : point >= digits.length ? digits + '0'.repeat(point - digits.length) : digits.slice(0, point) + '.' + digits.slice(point);
  return parts[1] + fixed;
}
export function createCalculatorEvaluator() {
  const engine = new ComputeEngine({ precision: 20, latexOptions: { imaginaryUnit: '\\mathrm{i}' } });
  engine.iterationLimit = 10000;
  return (latex: string, angle: AngleMode): CalculatorResult => {
    if (!latex.trim()) throw new CalculatorFailure('invalid');
    if (latex.length > CALCULATOR_INPUT_LIMIT) throw new CalculatorFailure('limit');
    engine.angularUnit = angle;
    return engine.withTimeLimit({ ms: 1800, label: 'student-calculator' }, () => {
      // Validate before canonicalization/evaluation can execute any expression.
      const parsed = engine.parse(latex, { form: 'raw' });
      if (!parsed.isValid) throw new CalculatorFailure('invalid');
      validateTree(parsed.json);
      const result = parsed.canonical.evaluate();
      const numeric = result.N();
      if (numeric.isFinite === false || (typeof numeric.json === 'string' && ['NaN','Infinity','Undefined','ComplexInfinity'].includes(numeric.json))) {
        throw new CalculatorFailure('nonfinite');
      }
      const real = numeric.re, imaginary = numeric.im;
      let approximate: string | null = null;
      if (!Number.isNaN(real) && !Number.isNaN(imaginary)) {
        const realText = decimal(numeric.bignumRe ?? real);
        const imagText = decimal(numeric.bignumIm ?? imaginary);
        const negative = imagText.startsWith('-'), magnitude = negative ? imagText.slice(1) : imagText;
        approximate = imagText === '0' ? realText
          : `${realText === '0' ? (negative ? '-' : '') : `${realText} ${negative ? '-' : '+'} `}${magnitude === '1' ? '' : magnitude}i`;
      }
      // Numeric literals advertise exactness; symbolic expressions are exact representations.
      const exact = 'isExact' in result && result.isExact === false ? null : result.latex;
      if ((exact?.length ?? 0) + (approximate?.length ?? 0) > CALCULATOR_OUTPUT_LIMIT) throw new CalculatorFailure('limit');
      return { exact, approximate };
    });
  };
}
