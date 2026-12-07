import { expect } from 'chai';
import { detachmentCandidates, normalizeDictionaryKey } from './sparcDictionary';

describe('SPARC WordNet morphology rules', () => {
  it('normalizes aliases without removing accents or meaningful hyphens', () => {
    expect(normalizeDictionaryKey('  Café_AU  lait ')).to.equal('café au lait');
    expect(normalizeDictionaryKey('well-known')).to.equal('well-known');
  });
  it('uses the documented POS-specific detachment rules, including ful', () => {
    expect(detachmentCandidates('dogs', 'n')).to.include('dog');
    expect(detachmentCandidates('boxes', 'n')).to.include('box');
    expect(detachmentCandidates('boxesful', 'n')).to.include('boxful');
    expect(detachmentCandidates('asking', 'v')).to.include('ask');
    expect(detachmentCandidates('better', 'r')).to.deep.equal([]);
  });
});
