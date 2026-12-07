import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
const require = createRequire(new URL('../../mofacts/package.json', import.meta.url));
const JSZip = require('jszip');
const source = 'C:/dev/mofacts_config/Release Acceptance';
const output = path.resolve(process.argv[2] || 'tmp/production-acceptance-fixtures.zip');
if (process.env.MOFACTS_CONFIG_REPO && path.resolve(process.env.MOFACTS_CONFIG_REPO).toLowerCase() !== path.resolve('C:/dev/mofacts_config').toLowerCase()) throw Error('Canonical config repository differs');
const zip = new JSZip();
for (const name of (await fs.readdir(source)).filter(name => /\.(?:json|mp4)$/.test(name)).sort()) {
  zip.file(name, await fs.readFile(path.join(source, name)), { date: new Date('2026-12-06T00:00:00Z') });
}
const bytes = await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE'});
await fs.writeFile(output,bytes,{flag:'wx',mode:0o600});
console.log(JSON.stringify({state:'fixture-package-built',sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length}));
