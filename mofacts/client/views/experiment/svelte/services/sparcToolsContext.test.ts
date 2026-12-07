import { expect } from 'chai';
import { get } from 'svelte/store';
import { createSparcToolsContext } from './sparcToolsContext';

describe('SPARC route tools presentation ownership', () => {
  it('ignores a destroyed surface after a new registration and clears current presentation', () => {
    const owner = createSparcToolsContext();
    const old = owner.register();
    old.update({ scope: 'old', progress: null });
    const current = owner.register();
    current.update({ scope: 'current', progress: null });
    old.destroy(); old.update({ scope: 'stale', progress: null });
    expect(get(owner.presentation)?.scope).to.equal('current');
    current.destroy(); expect(get(owner.presentation)).to.equal(null);
    owner.destroy();
  });
});
