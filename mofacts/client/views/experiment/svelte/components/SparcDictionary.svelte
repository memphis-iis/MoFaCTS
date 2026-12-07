<script>
  import { onMount, onDestroy } from 'svelte';
  import { createSparcDictionary } from '../services/sparcDictionary';
  import { getActiveUiLocale } from '../../../../lib/interfaceLocaleState';
  import { translatePlatformString } from '../../../../lib/interfaceI18n';
  export let active = false;
  const text = key => translatePlatformString(getActiveUiLocale(), key);
  const dictionary = createSparcDictionary();
  let query = '', results = [], searched = false, busy = false, error = '', shown = 12, generation = 0, disposed = false;
  let dictionaryReady = false, loadingManifest = true;
  async function prepare() {
    loadingManifest = true; error = '';
    try { await dictionary.ready(); if (!disposed) dictionaryReady = true; }
    catch (e) { if (!disposed) error = e.message === 'version' ? 'version' : 'unavailable'; }
    finally { if (!disposed) loadingManifest = false; }
  }
  onMount(() => { void prepare(); });
  onDestroy(() => { disposed = true; generation++; dictionary.destroy(); });
  async function search() {
    if (!active || busy || !dictionaryReady) return;
    const token = ++generation; busy = true; error = ''; results = []; searched = false; shown = 12;
    try {
      const entries = await dictionary.lookup(query);
      if (disposed || token !== generation) return;
      results = entries.flatMap(entry => entry.senses.map(sense => ({ ...sense, lemma: entry.lemma, pos: entry.pos })));
      searched = true;
    } catch (e) { if (!disposed && token === generation) error = ['invalid','limit','version'].includes(e.message) ? e.message : 'unavailable'; }
    finally { if (!disposed && token === generation) busy = false; }
  }
  function changed() { generation++; results = []; searched = false; busy = false; error = ''; }
</script>

<form on:submit|preventDefault={search}>
  <label for="sparc-dictionary-query">{text('tools.word')}</label>
  <div class="sparc-tools-controls"><input id="sparc-dictionary-query" lang="en" dir="ltr" maxlength="256" bind:value={query} on:input={changed} /><button type="submit" disabled={busy || !dictionaryReady || !query.trim()}>{text('tools.search')}</button></div>
</form>
{#if busy || loadingManifest}<p role="status">{text('common.loading')}</p>{/if}
{#if error}<p role="alert">{text(`tools.${error}`)}</p><button type="button" on:click={() => dictionaryReady ? search() : prepare()}>{text('tools.retry')}</button>{/if}
{#if searched && !results.length}<p role="status">{text('tools.noEntry')}</p>{/if}
<div aria-live="polite">
  {#each results.slice(0, shown) as sense}
    <article lang="en" dir="ltr" class="sparc-tools-definition">
      <h3>{sense.lemma} <small>({sense.pos})</small></h3>
      {#each sense.definition as definition}<p>{definition}</p>{/each}
      {#each sense.examples as example}<blockquote>{example}</blockquote>{/each}
      <p><span lang={getActiveUiLocale()}>{text('tools.synonyms')}:</span> {sense.synonyms.join(', ')}</p>
    </article>
  {/each}
</div>
{#if results.length > shown}<button type="button" on:click={() => shown += 12}>{text('tools.more')}</button>{/if}
<p class="sparc-tools-attribution"><a href="https://en-word.net/" target="_blank" rel="noopener noreferrer">{text('tools.source')}</a> <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · <a href="https://wordnet.princeton.edu/license-and-commercial-use" target="_blank" rel="noopener noreferrer">Princeton WordNet</a></p>
