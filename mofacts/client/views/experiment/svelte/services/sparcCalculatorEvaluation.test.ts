import { expect } from 'chai';
import { createCalculatorEvaluator } from './sparcCalculatorEvaluation';

describe('SPARC calculator expression contract', () => {
  const evaluate = createCalculatorEvaluator();
  it('keeps exact fractions and roots alongside rounded approximations', () => {
    expect(evaluate('1/3', 'deg')).to.deep.equal({ exact: '\\frac{1}{3}', approximate: '0.333333333333' });
    expect(evaluate('\\sqrt{2}', 'deg')).to.deep.equal({ exact: '\\sqrt{2}', approximate: '1.41421356237' });
    expect(evaluate('0.1+0.2', 'deg')).to.deep.equal({ exact: null, approximate: '0.3' });
  });
  it('supports complex numbers, angle changes and symbolic results', () => {
    expect(evaluate('\\sqrt{-1}', 'deg').approximate).to.equal('i');
    expect(evaluate('\\sin(30)', 'deg').approximate).to.equal('0.5');
    expect(evaluate('\\sin(\\pi/2)', 'rad').approximate).to.equal('1');
    expect(evaluate('x+1', 'deg').approximate).to.equal(null);
  });
  it('rejects undefined arithmetic, oversized input and assignments without retaining bindings', () => {
    for (const value of ['1/0', '0/0']) expect(() => evaluate(value, 'deg')).to.throw('nonfinite');
    expect(() => evaluate('1'.repeat(4097), 'deg')).to.throw('limit');
    expect(() => evaluate('x:=4', 'deg')).to.throw();
    expect(evaluate('x+1', 'deg').approximate).to.equal(null);
  });
});
