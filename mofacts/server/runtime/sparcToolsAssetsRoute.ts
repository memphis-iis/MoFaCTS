import { WebApp } from 'meteor/webapp';
import { registerProtocolHttpMount } from '../securitySurfaces/registerHttpRoutes';
import { SPARC_TOOLS_HTTP_VERIFICATION } from '../../common/securityAudit/verificationCatalog';
import type { IncomingMessage, ServerResponse } from 'node:http';

type Variant = { file: string; bytes: number };
type Asset = { type: string; variants: Record<'identity' | 'br' | 'gzip', Variant> };
type Inventory = Record<string, Asset>;
const prefix = '/sparc-tools-assets';
let inventory: Promise<Inventory> | undefined;

export function selectToolEncoding(header: string): 'identity' | 'br' | 'gzip' | null {
  const accepted = new Map(header.split(',').map(part => {
    const [name, ...parameters] = part.trim().split(';');
    const parameter = parameters.find(p => p.trim().startsWith('q='));
    const quality = parameter ? Number(parameter.trim().slice(2)) : 1;
    return [name?.trim().toLowerCase(), Number.isFinite(quality) && quality >= 0 && quality <= 1 ? quality : 0];
  }));
  const quality = (name: string) => accepted.get(name) ?? (name === 'identity' ? (accepted.get('*') === 0 ? 0 : 1) : accepted.get('*') ?? 0);
  return (['br', 'gzip', 'identity'] as const).filter(name => quality(name) > 0)
    .sort((a, b) => quality(b) - quality(a))[0] ?? null;
}

export async function serveSparcToolsAsset(req: IncomingMessage, res: ServerResponse,
  readInventory: () => Promise<Inventory>, read: (file: string) => Promise<Uint8Array>): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.setHeader('Allow', 'GET, HEAD'); res.writeHead(405); res.end(); return; }
  // Connect strips the mount prefix. Exact lookup rejects traversal, queries and encodings.
  const url = prefix + (req.url ?? '');
  try {
    const assets = await readInventory();
    const asset = Object.hasOwn(assets, url) ? assets[url] : undefined;
    if (!asset) { res.writeHead(404); res.end(); return; }
    res.setHeader('Vary', 'Accept-Encoding');
    const encoding = selectToolEncoding(String(req.headers['accept-encoding'] ?? ''));
    if (!encoding) { res.writeHead(406); res.end(); return; }
    const variant = asset.variants[encoding];
    // Read before successful headers so a broken build cannot emit an immutable error.
    const bytes = await read(variant.file);
    if (bytes.byteLength !== variant.bytes) throw new Error('Asset inventory mismatch');
    res.setHeader('Content-Type', asset.type);
    res.setHeader('Content-Length', variant.bytes);
    if (encoding !== 'identity') res.setHeader('Content-Encoding', encoding);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.writeHead(200); res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch {
    res.writeHead(500); res.end();
  }
}

registerProtocolHttpMount(WebApp, 'connectHandlers', prefix, {
  surfaceId: 'middleware:sparc-tools-assets',
  policy: { kind: 'public-asset-marker' }, dataEgress: { kind: 'public-asset' },
  verification: SPARC_TOOLS_HTTP_VERIFICATION,
}, (req, res) => serveSparcToolsAsset(req, res,
  () => inventory ??= Assets.getTextAsync('sparc-tools-assets/inventory.json').then(text => JSON.parse(text) as Inventory),
  file => Assets.getBinaryAsync(`sparc-tools-assets/${file}`)));
