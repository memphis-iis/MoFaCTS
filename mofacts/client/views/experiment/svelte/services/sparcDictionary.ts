import { sparcToolsAssets } from '../../../../generated/sparcToolsAssets';
export type DictionaryEntry = { lemma: string; pos: string; senses: { id: string; definition: string[]; examples: string[]; synonyms: string[] }[] };
type Shard = Record<string, DictionaryEntry[]>;
type Pos = 'n' | 'v' | 'a' | 'r';
export const normalizeDictionaryKey = (value: string): string => value.normalize('NFC').trim().replace(/_/g, ' ').replace(/\s+/g, ' ').toLowerCase();
const rules: Record<Pos, [string, string][]> = {
  n: [['s',''],['ses','s'],['xes','x'],['zes','z'],['ches','ch'],['shes','sh'],['men','man'],['ies','y']],
  v: [['s',''],['ies','y'],['es','e'],['es',''],['ed','e'],['ed',''],['ing','e'],['ing','']],
  a: [['er',''],['est',''],['er','e'],['est','e']], r: [],
};
const prepositions = new Set(['to','at','of','on','off','in','out','up','down','from','with','into','for','about','between']);
export function detachmentCandidates(word: string, pos: Pos): string[] {
  const ful = pos === 'n' && word.endsWith('ful');
  const stem = ful ? word.slice(0, -3) : word;
  return [...new Set(rules[pos].filter(([suffix]) => stem.length > suffix.length && stem.endsWith(suffix))
    .map(([suffix, ending]) => stem.slice(0, -suffix.length) + ending + (ful ? 'ful' : '')))];
}
const part = (entry: DictionaryEntry): string => entry.pos[0] === 's' ? 'a' : entry.pos[0] ?? '';

export function createSparcDictionary() {
  const lifetime = new AbortController();
  const cache = new Map<number, { data: Shard; bytes: number }>();
  const inFlight = new Map<number, Promise<Shard>>();
  let manifest: Promise<string[]> | undefined;
  let generation = 0;
  let activeRequests = 0;
  const waiting: (() => void)[] = [];
  async function fetchText(url: string): Promise<string> {
    if (activeRequests >= 2) await new Promise<void>(resolve => waiting.push(resolve));
    else activeRequests++;
    try {
      lifetime.signal.throwIfAborted();
      const response = await fetch(url, { signal: AbortSignal.any([lifetime.signal, AbortSignal.timeout(30000)]), credentials: 'omit' });
      if (!response.ok) throw new Error(response.status === 404 ? 'version' : 'unavailable');
      const bytes = await response.arrayBuffer();
      if (bytes.byteLength > 1024 * 1024) throw new Error('unavailable');
      const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(value => value.toString(16).padStart(2, '0')).join('');
      if (!url.endsWith(`.${hash}.json`)) throw new Error('unavailable');
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } finally {
      const next = waiting.shift(); if (next) next(); else activeRequests--;
    }
  }
  function loadManifest(): Promise<string[]> {
    return manifest ??= fetchText(sparcToolsAssets.dictionaryManifestUrl).then(text => {
      const data = JSON.parse(text);
      if (data.version !== 1 || !Array.isArray(data.shards) || data.shards.length !== 256
        || data.shards.some((url: unknown) => typeof url !== 'string' || !/^\/sparc-tools-assets\/wordnet-\d+\.[a-f0-9]{64}\.json$/.test(url))) throw new Error('unavailable');
      return data.shards as string[];
    }).catch(error => { manifest = undefined; throw error; });
  }
  async function shard(index: number): Promise<Shard> {
    const hit = cache.get(index);
    if (hit) { cache.delete(index); cache.set(index, hit); return hit.data; }
    if (inFlight.has(index)) return inFlight.get(index)!;
    const request = (async () => {
      const urls = await loadManifest();
      const text = await fetchText(urls[index]!);
      if (text.length > 1024 * 1024) throw new Error('unavailable');
      const data = JSON.parse(text) as Shard;
      if (!data || Array.isArray(data) || typeof data !== 'object') throw new Error('unavailable');
      cache.set(index, { data, bytes: new TextEncoder().encode(text).byteLength });
      while (cache.size > 8 || [...cache.values()].reduce((sum, item) => sum + item.bytes, 0) > 4 * 1024 * 1024) cache.delete(cache.keys().next().value!);
      return data;
    })();
    inFlight.set(index, request);
    try { return await request; } finally { inFlight.delete(index); }
  }
  return {
    ready: loadManifest,
    async lookup(raw: string): Promise<DictionaryEntry[]> {
      const query = normalizeDictionaryKey(raw), token = ++generation;
      if (!query || query.length > 256) throw new Error('invalid');
      const used = new Set<number>();
      const memo = new Map<string, DictionaryEntry[]>();
      // Sequential reads are bounded to one active shard request per query.
      async function read(key: string): Promise<DictionaryEntry[]> {
        if (token !== generation || lifetime.signal.aborted) throw new Error('cancelled');
        if (memo.has(key)) return memo.get(key)!;
        const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)))[0]!;
        used.add(hash); if (used.size > 32) throw new Error('limit');
        const data = await shard(hash);
        const entries = Object.hasOwn(data, key) ? data[key]! : [];
        if (!Array.isArray(entries) || entries.some(entry => typeof entry.lemma !== 'string' || typeof entry.pos !== 'string' || !Array.isArray(entry.senses))) throw new Error('unavailable');
        memo.set(key, entries); return entries;
      }
      async function bases(word: string, pos: Pos): Promise<string[]> {
        const direct = (await read(word)).filter(entry => part(entry) === pos);
        const exceptions = direct.filter(entry => normalizeDictionaryKey(entry.lemma) !== word);
        if (exceptions.length) return [...new Set([word, ...exceptions.map(entry => normalizeDictionaryKey(entry.lemma))])];
        const result = [word];
        for (const candidate of detachmentCandidates(word, pos)) {
          if ((await read(candidate)).some(entry => part(entry) === pos && normalizeDictionaryKey(entry.lemma) === candidate)) result.push(candidate);
        }
        return result;
      }
      const found = new Map<string, DictionaryEntry>();
      const add = (entries: DictionaryEntry[], pos?: Pos) => {
        for (const entry of entries) if (!pos || part(entry) === pos) found.set(`${entry.lemma}\0${entry.pos}`, entry);
      };
      add(await read(query));
      const word = query.includes('.') && !found.size ? query.replaceAll('.', '') : query;
      if (word !== query) add(await read(word));
      for (const pos of ['n','v','a','r'] as const) {
        const exact = (await read(word)).filter(entry => part(entry) === pos);
        if (exact.some(entry => normalizeDictionaryKey(entry.lemma) !== word)) { add(exact); continue; }
        const tokens = word.split(/([ -])/);
        const words = tokens.filter((_value, index) => index % 2 === 0);
        const preposition = pos === 'v' && words.some(value => prepositions.has(value));
        let candidates = [''];
        for (let index = 0; index < tokens.length; index++) {
          const value = tokens[index]!;
          const variants = index % 2 || (preposition && index !== 0 && index !== tokens.length - 1)
            ? [value] : await bases(value, preposition && index === tokens.length - 1 ? 'n' : pos);
          candidates = candidates.flatMap(candidate => variants.map(variant => candidate + variant));
          if (candidates.length > 128) throw new Error('limit');
        }
        for (const candidate of new Set(candidates)) add(await read(candidate), pos);
      }
      return [...found.values()];
    },
    destroy() { generation++; lifetime.abort(); cache.clear(); inFlight.clear(); },
  };
}
