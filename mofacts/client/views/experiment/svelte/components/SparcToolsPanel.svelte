<script>
  import { onDestroy } from 'svelte';
  import { getActiveUiLocale } from '../../../../lib/interfaceLocaleState';
  import { translatePlatformString } from '../../../../lib/interfaceI18n';
  export let visible = false;
  export let toolsEnabled = false;
  export let simulator = undefined;
  const text = (key) => translatePlatformString(getActiveUiLocale(), key);
  let opened = false, tab = 'calculator', Calculator, Dictionary, loading = '', error = '';
  let summary, panel, disposed = false;
  async function load() {
    if (!toolsEnabled || !opened || !visible || loading || (tab === 'calculator' ? Calculator : Dictionary)) return;
    const requested = tab; loading = requested; error = '';
    try {
      const module = requested === 'calculator' ? await import('./SparcCalculator.svelte') : await import('./SparcDictionary.svelte');
      if (!disposed) { if (requested === 'calculator') Calculator = module.default; else Dictionary = module.default; }
    } catch { if (!disposed) error = 'version'; }
    finally { if (!disposed) loading = ''; }
  }
  $: if (toolsEnabled && opened && visible && tab && !loading && !error) load();
  $: if (!visible) opened = false;
  function close() {
    // A launcher can be activated before the native toggle event updates bind:open.
    panel.open = false;
    opened = false;
    window.mathVirtualKeyboard?.hide();
    summary?.focus();
  }
  function keydown(event) {
    event.stopPropagation();
    if (event.key === 'Escape') {
      if (event.defaultPrevented) return;
      if (window.mathVirtualKeyboard?.visible) { window.mathVirtualKeyboard.hide(); return; }
      event.preventDefault(); close();
    }
  }
  function selectTab(value) { tab = value; error = ''; }
  function tabKey(event) {
    if (['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) {
      event.preventDefault(); selectTab(event.key === 'Home' ? 'calculator' : event.key === 'End' ? 'dictionary' : tab === 'calculator' ? 'dictionary' : 'calculator');
      panel.querySelector(`#sparc-tools-tab-${tab}`)?.focus();
    }
  }
  onDestroy(() => { disposed = true; });
</script>

<details class="sparc-tools-popout" bind:open={opened} bind:this={panel} on:keydown={keydown} on:keyup|stopPropagation on:keypress|stopPropagation>
  <summary bind:this={summary}><svg viewBox="0 0 24 24" aria-hidden="true" class:expanded={opened}><path d="m15 6-6 6 6 6" /></svg>{text('tools.title')}</summary>
  <section aria-label={text('tools.title')} class="sparc-tools-body">
    {#if simulator}
      <button type="button" disabled={simulator.busy} aria-controls="sparc-simulator-setup"
        on:click={() => { close(); simulator.open(summary); }}>{text('sparc.simulator.title')}</button>
    {/if}
    <div hidden={!toolsEnabled} inert={!toolsEnabled}>
      <div role="tablist" aria-label={text('tools.title')} on:keydown={tabKey}>
        <button type="button" role="tab" id="sparc-tools-tab-calculator" aria-controls="sparc-tools-calculator" aria-selected={tab === 'calculator'} tabindex={tab === 'calculator' ? 0 : -1} on:click={() => selectTab('calculator')}>{text('tools.calculator')}</button>
        <button type="button" role="tab" id="sparc-tools-tab-dictionary" aria-controls="sparc-tools-dictionary" aria-selected={tab === 'dictionary'} tabindex={tab === 'dictionary' ? 0 : -1} on:click={() => selectTab('dictionary')}>{text('tools.dictionary')}</button>
      </div>
      {#if loading}<p role="status">{text('common.loading')}</p>{/if}
      {#if error}<p role="alert">{text(`tools.${error}`)}</p><button type="button" on:click={() => { error = ''; load(); }}>{text('tools.retry')}</button>{/if}
      <div id="sparc-tools-calculator" role="tabpanel" aria-labelledby="sparc-tools-tab-calculator" hidden={tab !== 'calculator'} inert={tab !== 'calculator' || !opened || !visible}>
        {#if Calculator}<svelte:component this={Calculator} active={toolsEnabled && visible && opened && tab === 'calculator'} />{/if}
      </div>
      <div id="sparc-tools-dictionary" role="tabpanel" aria-labelledby="sparc-tools-tab-dictionary" hidden={tab !== 'dictionary'} inert={tab !== 'dictionary' || !opened || !visible}>
        {#if Dictionary}<svelte:component this={Dictionary} active={toolsEnabled && visible && opened && tab === 'dictionary'} />{/if}
      </div>
    </div>
    <button type="button" on:click={close}>{text('common.close')}</button>
  </section>
</details>
