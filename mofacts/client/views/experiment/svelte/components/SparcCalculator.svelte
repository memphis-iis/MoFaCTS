<script>
  import { onMount, onDestroy } from 'svelte';
  import { MathfieldElement } from 'mathlive';
  import DOMPurify from 'dompurify';
  import { sparcToolsAssets } from '../../../../generated/sparcToolsAssets';
  import { createSparcCalculator } from '../services/sparcCalculator';
  import { renderSparcInstructionMarkdown } from '../services/sparcInstructionMarkdown';
  import { getActiveUiLocale } from '../../../../lib/interfaceLocaleState';
  import { translatePlatformString } from '../../../../lib/interfaceI18n';
  export let active = false;
  const text = (key) => translatePlatformString(getActiveUiLocale(), key);
  let host, field, calculator, ready = false, busy = false, error = '', result = null;
  let angle = 'deg', revision = 0, initialization = 0, disposed = false;
  MathfieldElement.fontsDirectory = sparcToolsAssets.fontDirectoryUrl;
  MathfieldElement.soundsDirectory = null;
  MathfieldElement.computeEngine = null;
  function invalidate() { revision++; result = null; error = ''; }
  async function initialize() {
    const token = ++initialization;
    ready = false; error = '';
    calculator?.destroy();
    const instance = createSparcCalculator(); calculator = instance;
    let fontTimer;
    try {
      // Preparation verifies these existing KaTeX faces are byte-identical to
      // MathLive's pinned fonts. FontFaceSet.ready alone does not load them.
      const faces = [...document.fonts].filter(face => face.family.startsWith('KaTeX_'));
      if (faces.length < 20) throw new Error('unavailable');
      const fonts = Promise.race([
        Promise.all(faces.map(face => face.load())),
        new Promise((_, reject) => { fontTimer = setTimeout(() => reject(new Error('unavailable')), 30000); }),
      ]);
      await Promise.all([instance.ready, fonts]);
      if (!disposed && token === initialization) ready = true;
    }
    catch { if (!disposed && token === initialization) error = 'unavailable'; }
    finally { clearTimeout(fontTimer); }
  }
  async function calculate() {
    if (!ready || busy || !active) return;
    const token = ++revision;
    busy = true; error = ''; result = null;
    try { const value = await calculator.calculate(field.value, angle); if (!disposed && token === revision) result = value; }
    catch (e) {
      if (disposed) return;
      if (e.message === 'limit' || e.message === 'unavailable') { ready = false; error = e.message; }
      else if (token === revision) error = ['invalid','unsupported','nonfinite'].includes(e.message) ? e.message : 'invalid';
    }
    finally { if (!disposed) busy = false; }
  }
  function clear() { field.value = ''; invalidate(); }
  function hideKeyboard() { window.mathVirtualKeyboard?.hide(); field?.blur(); }
  $: if (!active) hideKeyboard();
  function exactHtml(latex) { return renderSparcInstructionMarkdown(`\\(${latex}\\)`, DOMPurify.sanitize.bind(DOMPurify), text('sparc.mathRenderError')); }
  onMount(() => {
    field = new MathfieldElement();
    field.setAttribute('aria-label', text('tools.expression'));
    field.mathVirtualKeyboardPolicy = 'auto';
    field.addEventListener('input', invalidate);
    host.appendChild(field);
    field.menuItems = [];
    document.body.classList.add('sparc-tools-math');
    void initialize();
    return () => { field.removeEventListener('input', invalidate); field.remove(); document.body.classList.remove('sparc-tools-math'); };
  });
  onDestroy(() => { disposed = true; revision++; hideKeyboard(); calculator?.destroy(); });
</script>

<form on:submit|preventDefault={calculate} aria-label={text('tools.calculator')}>
  <div bind:this={host} class="sparc-tools-mathfield"></div>
  <div class="sparc-tools-controls">
    <label>{text('tools.calculator')}
      <select bind:value={angle} on:change={invalidate}>
        <option value="deg">{text('tools.deg')}</option><option value="rad">{text('tools.rad')}</option>
      </select>
    </label>
    <button type="submit" disabled={!ready || busy}>{text('tools.calculate')}</button>
    <button type="button" on:click={clear}>{text('tools.clear')}</button>
  </div>
  {#if (!ready && !error) || busy}<p role="status">{text('common.loading')}</p>{/if}
  {#if error}<p role="alert">{text(`tools.${error}`)}</p>{/if}
  {#if !ready && error}<button type="button" on:click={initialize}>{text('tools.retry')}</button>{/if}
  <div aria-live="polite" class="sparc-tools-result">
    {#if result}
      <strong>{text('tools.exact')}</strong>
      {#if result.exact !== null}<div dir="ltr">{@html exactHtml(result.exact)}</div>{:else}<p>{text('tools.exactUnavailable')}</p>{/if}
      <strong>{text('tools.approximate')}</strong>
      <p dir="ltr">{result.approximate ?? text('tools.noNumeric')}</p>
    {/if}
  </div>
</form>
