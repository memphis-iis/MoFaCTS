import { expect } from 'chai';
import { conditionCountIndex } from './conditionCounts';

describe('condition counts on entry and completion', function() {
  const root = (ids: string[], conditionCounts = [0, 1]) => ({
    content: { tdfs: { tutor: { setspec: { condition: ['first.json', 'second.json'], conditionTdfIds: ids } } } },
    conditionCounts,
  });

  it('uses the canonical ID at its assigned position', function() {
    expect(conditionCountIndex(root(['a', 'b']), 'b', 'test')).to.equal(1);
    expect(conditionCountIndex(root(['b', 'a']), 'b', 'test')).to.equal(0);
    expect(() => conditionCountIndex(root(['a', 'b']), 'second.json', 'test')).to.throw('does not belong');
  });

  it('rejects partial, duplicate or out-of-scope mappings before writing a count', function() {
    expect(() => conditionCountIndex(root(['a']), 'a', 'test')).to.throw('mapping');
    expect(() => conditionCountIndex(root(['a', 'a']), 'a', 'test')).to.throw('mapping');
    expect(() => conditionCountIndex(root(['a', 'b']), 'other', 'test')).to.throw('does not belong');
    expect(() => conditionCountIndex(root(['a', 'b'], [0]), 'a', 'test')).to.throw('length');
  });
});
