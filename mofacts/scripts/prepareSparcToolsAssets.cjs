// Deterministic, offline preparation. No learner data or startup downloads.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const JSZip = require('jszip');
const app = path.resolve(__dirname, '..');
const source = path.join(app, 'vendor-data/open-english-wordnet/2025');
const output = path.join(app, 'private/sparc-tools-assets');
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const normalize = s => s.normalize('NFC').trim().replace(/_/g, ' ').replace(/\s+/g, ' ').toLowerCase();
const prefix = '/sparc-tools-assets/';

async function prepare() {
  const archive = fs.readFileSync(path.join(source, 'english-wordnet-2025-json.zip'));
  if (digest(archive) !== '7d749f6e2c39e6970e4997839dcf6e42fd281f3c2fae0171d2192bae8cfa4b51') {
    throw Error('Open English WordNet archive checksum mismatch');
  }
  const zip = await JSZip.loadAsync(archive);
  const entries = {}, synsets = {};
  for (const name of Object.keys(zip.files).sort()) {
    if (!name.endsWith('.json')) continue;
    Object.assign(name.startsWith('entries-') ? entries : synsets, JSON.parse(await zip.files[name].async('string')));
  }
  const lookup = new Map(); let senses = 0;
  for (const lemma of Object.keys(entries).sort()) {
    for (const pos of Object.keys(entries[lemma]).sort()) {
      const entry = entries[lemma][pos];
      const record = { lemma, pos, senses: entry.sense.map(sense => {
        const synset = synsets[sense.synset];
        if (!synset || !Array.isArray(synset.definition)) throw Error('Unresolved WordNet sense');
        senses++;
        return { id: sense.id, definition: synset.definition,
          examples: (synset.example || []).map(value => typeof value === 'string' ? value : value.text), synonyms: synset.members };
      }) };
      for (const sense of record.senses) {
        if (typeof sense.id !== 'string' || !sense.definition.length
          || ![sense.definition, sense.examples, sense.synonyms].every(values => Array.isArray(values) && values.every(value => typeof value === 'string'))) {
          throw Error('Unsupported WordNet definition/example/member shape');
        }
      }
      for (const key of new Set([lemma, ...(entry.form || [])].map(normalize))) {
        if (!lookup.has(key)) lookup.set(key, []);
        lookup.get(key).push(record);
      }
    }
  }
  if (senses !== 185129 || Object.keys(synsets).length !== 107558) throw Error('WordNet source inventory mismatch');
  const files = new Map(), inventory = {};
  function add(relative, bytes, type) {
    const variants = { identity: { file: relative, bytes: bytes.length } };
    files.set(relative, bytes);
    for (const [encoding, compressed] of [['gzip', zlib.gzipSync(bytes, { level: 6 })],
      ['br', zlib.brotliCompressSync(bytes, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } })]]) {
      const file = `${relative}.${encoding}`; files.set(file, compressed);
      variants[encoding] = { file, bytes: compressed.length };
    }
    const url = prefix + relative; inventory[url] = { type, variants }; return url;
  }
  function json(name, value) {
    const bytes = Buffer.from(JSON.stringify(value));
    return add(`${name}.${digest(bytes)}.json`, bytes, 'application/json; charset=utf-8');
  }
  const shards = Array.from({ length: 256 }, () => Object.create(null));
  for (const key of [...lookup.keys()].sort()) shards[parseInt(digest(key).slice(0, 2), 16)][key] = lookup.get(key);
  const shardUrls = shards.map((shard, index) => json(`wordnet-${index}`, shard));
  const dictionaryManifestUrl = json('wordnet-manifest', { version: 1, dataset: 'Open English WordNet 2025', shards: shardUrls });
  const mathlive = path.join(app, 'node_modules/mathlive');
  if (JSON.parse(fs.readFileSync(path.join(mathlive, 'package.json'))).version !== '0.111.4') throw Error('Unexpected MathLive version');
  const fontRoot = path.join(mathlive, 'fonts');
  const fonts = fs.readdirSync(fontRoot).sort().filter(name => name.endsWith('.woff2'));
  if (!fonts.length) throw Error('MathLive fonts missing');
  // MathLive's supported loader reuses already-registered KaTeX families. The
  // app loads KaTeX CSS at startup: require byte identity, never assume it.
  for (const name of fonts) {
    if (!fs.readFileSync(path.join(fontRoot, name)).equals(fs.readFileSync(path.join(app, 'node_modules/katex/dist/fonts', name)))) {
      throw Error('MathLive/KaTeX font bytes differ; review the shared math-font contract before upgrading');
    }
  }
  const fontHash = digest(Buffer.concat(fonts.flatMap(name => [Buffer.from(name + '\0'), fs.readFileSync(path.join(fontRoot, name))])));
  const fontDirectoryUrl = `${prefix}mathlive-fonts/${fontHash}`;
  for (const name of fonts) add(`mathlive-fonts/${fontHash}/${name}`, fs.readFileSync(path.join(fontRoot, name)), 'font/woff2');
  for (const name of ['LICENSE.md', 'WNDB_License.txt']) {
    const bytes = fs.readFileSync(path.join(source, name));
    add(`notices/${digest(bytes)}/${name}`, bytes, 'text/plain; charset=utf-8');
  }
  for (const [name, license] of [['mathlive', 'LICENSE.txt'], ['@cortex-js/compute-engine', 'LICENSE'], ['complex.js', 'LICENSE']]) {
    const bytes = fs.readFileSync(path.join(app, 'node_modules', name, license));
    add(`notices/${digest(bytes)}/${name.replaceAll('/', '-')}-LICENSE.txt`, bytes, 'text/plain; charset=utf-8');
  }
  // @arnog/colors 0.8.2 declares MIT in its package metadata but ships no LICENSE.
  // Retain its actual upstream declaration, without inventing a copyright notice.
  const colorsMetadata = fs.readFileSync(path.join(app, 'node_modules/@arnog/colors/package.json'));
  add(`notices/${digest(colorsMetadata)}/arnog-colors-package.json`, colorsMetadata, 'application/json; charset=utf-8');
  const katexNotice = fs.readFileSync(path.join(app, 'public/licenses/katex-LICENSE.txt'));
  add(`notices/${digest(katexNotice)}/katex-LICENSE.txt`, katexNotice, 'text/plain; charset=utf-8');
  // Validate everything before publishing. Content-addressed files never change in place.
  for (const [relative, bytes] of files) {
    const file = path.join(output, relative); fs.mkdirSync(path.dirname(file), { recursive: true });
    if (!fs.existsSync(file) || !fs.readFileSync(file).equals(bytes)) fs.writeFileSync(file, bytes);
  }
  const writeChanged = (file, text) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) fs.writeFileSync(file, text);
  };
  writeChanged(path.join(output, 'inventory.json'), JSON.stringify(inventory));
  writeChanged(path.join(app, 'client/generated/sparcToolsAssets.ts'),
    `// Generated by prepare:sparc-tools-assets. Do not edit.\nexport const sparcToolsAssets = ${JSON.stringify({ dictionaryManifestUrl, fontDirectoryUrl })} as const;\n`);
  process.stdout.write(`SPARC tools: ${lookup.size} keys, ${senses} senses, ${fonts.length} fonts; inventory ${digest(JSON.stringify(inventory))}\n`);
}
prepare().catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
