<script>
  import { getActiveUiLocale } from '../../../../lib/interfaceLocaleState';
  import { translatePlatformString } from '../../../../lib/interfaceI18n';
  import { SPARC_FIXED_GAIN_CRITERION } from '../../../../../../learning-components/units/sparcsession/sparcFixedGainModel';

  export let prediction;
  export let onConfirm = undefined;

  let bestCase = true;
  const text = key => translatePlatformString(getActiveUiLocale(), `sparc.moveMenu.${key}`);
  const percent = value => new Intl.NumberFormat(getActiveUiLocale(), {
    style: 'percent', maximumFractionDigits: 1,
  }).format(value);
  $: baseline = prediction?.before ?? 0;
  $: projected = prediction ? (bestCase ? prediction.best : prediction.worst) : 0;
  $: gain = projected - baseline;
  $: midpoint = (baseline + projected) / 2;
  $: gainLabel = `${text(gain < 0 ? 'loss' : 'gain')} ${percent(Math.abs(gain))}`;
  $: description = prediction
    ? `${text('mastery')}: ${percent(baseline)}. ${text(bestCase ? 'bestCase' : 'worstCase')}: ${percent(projected)}. ${gainLabel}. ${text('criterion')}: ${percent(SPARC_FIXED_GAIN_CRITERION)}`
    : `${text('mastery')}: —`;
</script>

<div class="sparc-learning-preview">
  <div aria-live="polite">
    <span class="sr-only">{description}</span>
    <div class="sparc-learning-preview-track" aria-hidden="true">
      <span class="sparc-learning-preview-current" style:inline-size={`${100 * baseline}%`}></span>
      <span class="sparc-learning-preview-gain" class:is-loss={gain < 0}
        style:inset-inline-start={`${100 * Math.min(projected, baseline)}%`}
        style:inline-size={`${100 * Math.abs(projected - baseline)}%`}></span>
      {#if prediction}
        <span class="sparc-learning-preview-endpoint" style:inset-inline-start={`${100 * projected}%`}></span>
      {/if}
      <div class="sparc-learning-preview-labels">
        <span>{text('mastery')} {prediction ? percent(baseline) : '—'}</span>
        {#if prediction}
          <span>{percent(projected)}</span>
        {/if}
      </div>
      {#if prediction}
        <!-- Center the row on the hatching, with its nearest edge aligned to the track. -->
        <div class="sparc-learning-preview-delta-row" class:near-end={midpoint > 0.5}
          style:margin-inline-start={`${Math.max(0, 200 * midpoint - 100)}%`}
          style:margin-inline-end={`${Math.max(0, 100 - 200 * midpoint)}%`}>
          <span class="sparc-learning-preview-delta">{gain < 0 ? '← ' : ''}{gainLabel}</span>
        </div>
      {/if}
      <span class="sparc-learning-preview-goal" style:inset-inline-start={`${100 * SPARC_FIXED_GAIN_CRITERION}%`} title={`${text('criterion')}: ${percent(SPARC_FIXED_GAIN_CRITERION)}`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 7l5 4 4-7 4 7 5-4-3 12H6Z"/><path d="M6 16h12"/></svg>
      </span>
    </div>
  </div>
  <div class="sparc-learning-preview-actions">
    <div class="btn-group" role="group" aria-label={text('prediction')}>
      <button type="button" class="btn" class:btn-primary={bestCase} class:btn-secondary={!bestCase} aria-pressed={bestCase}
        disabled={!prediction} on:click={() => bestCase = true}>{text('bestCase')}</button>
      <button type="button" class="btn" class:btn-primary={!bestCase} class:btn-secondary={bestCase} aria-pressed={!bestCase}
        disabled={!prediction} on:click={() => bestCase = false}>{text('worstCase')}</button>
    </div>
    <button type="button" class="btn btn-primary" disabled={!onConfirm} on:click={onConfirm}>{text('confirm')}</button>
  </div>
</div>
