import { expect } from 'chai';
import { WebApp } from 'meteor/webapp';
import { selectToolEncoding } from './sparcToolsAssetsRoute';

describe('SPARC tools static asset boundary', () => {
  function origin() { const address = WebApp.httpServer.address(); if (!address || typeof address === 'string') throw Error('Missing HTTP listener'); return `http://127.0.0.1:${address.port}`; }
  it('serves only inventoried public assets with negotiated compression and HEAD semantics', async () => {
    const inventory = JSON.parse(await Assets.getTextAsync('sparc-tools-assets/inventory.json')) as Record<string, unknown>;
    const url = Object.keys(inventory).find(key => key.includes('wordnet-manifest'))!;
    const response = await fetch(origin() + url);
    expect(response.status).to.equal(200);
    expect(response.headers.get('cache-control')).to.equal('public, max-age=31536000, immutable');
    expect((await response.json()).version).to.equal(1);
    const head = await fetch(origin() + url, { method: 'HEAD' });
    expect(head.status).to.equal(200); expect(await head.text()).to.equal('');
    expect(selectToolEncoding('br;q=0, gzip;q=1')).to.equal('gzip');
    expect(selectToolEncoding('br;q=0, gzip;q=0, identity;q=0')).to.equal(null);
  });
  it('rejects traversal, queries, unknown paths and unsupported methods without caching errors', async () => {
    for (const [path, method, status] of [['/unknown', 'GET', 404], ['/..%2Fsettings.json', 'GET', 404], ['/?word=test','GET',404], ['/unknown','POST',405]] as const) {
      const response = await fetch(origin() + '/sparc-tools-assets' + path, { method });
      expect(response.status).to.equal(status); expect(response.headers.get('cache-control')).to.equal('no-store');
    }
  });
});
