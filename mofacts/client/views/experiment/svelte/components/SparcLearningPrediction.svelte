<script>
  import { getActiveUiLocale } from '../../../../lib/interfaceLocaleState';
  import { translatePlatformString } from '../../../../lib/interfaceI18n';
  import { SPARC_FIXED_GAIN_CRITERION } from '../../../../../../learning-components/units/sparcsession/sparcFixedGainModel';

  export let prediction;
  export let onConfirm = undefined;
  export let agentControlled = false;

  let bestCase = true;
  const text = (key, values) => translatePlatformString(getActiveUiLocale(), `sparc.moveMenu.${key}`, values);
  const percent = value => new Intl.NumberFormat(getActiveUiLocale(), {
    style: 'percent', maximumFractionDigits: 1,
  }).format(value);
  function percentagePoints(delta) {
    const value = new Intl.NumberFormat(getActiveUiLocale(), {
      maximumFractionDigits: 1, signDisplay: 'exceptZero',
    }).format(100 * delta);
    return text('percentagePoints', { value });
  }
  $: baseline = prediction?.before ?? 0;
  $: projected = prediction ? (bestCase ? prediction.best : prediction.worst) : 0;
  $: gain = projected - baseline;
  $: midpoint = (baseline + projected) / 2;
  $: gainLabel = `${text(gain < 0 ? 'loss' : 'gain')} ${percent(Math.abs(gain))}`;
  $: description = prediction
    ? `${text('mastery')}: ${percent(baseline)}. ${text(bestCase ? 'bestCase' : 'worstCase')}: ${percent(projected)}. ${gainLabel}. ${text('criterion')}: ${percent(SPARC_FIXED_GAIN_CRITERION)}`
    : `${text('mastery')}: —`;
</script>

{#snippet crown()}
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 7l5 4 4-7 4 7 5-4-3 12H6Z"/><path d="M6 16h12"/></svg>
{/snippet}

{#snippet fill(endpoint)}
  <span class="sparc-learning-preview-current" style:inline-size={`${100 * baseline}%`}></span>
  <span class="sparc-learning-preview-gain" class:is-loss={endpoint < baseline}
    style:inset-inline-start={`${100 * Math.min(endpoint, baseline)}%`}
    style:inline-size={`${100 * Math.abs(endpoint - baseline)}%`}></span>
  {#if prediction}
    <span class="sparc-learning-preview-endpoint" style:inset-inline-start={`${100 * endpoint}%`}></span>
  {/if}
{/snippet}

{#if agentControlled && prediction}
  <div class="sparc-learning-preview sparc-agent-prediction" aria-live="polite" aria-atomic="true">
    <span class="sr-only">{text('mastery')}: {percent(baseline)}. {text('criterion')}: {percent(SPARC_FIXED_GAIN_CRITERION)}.</span>
    <div class="sparc-prediction-grid">
      <div class="sparc-prediction-axis" aria-hidden="true">
        <span>{percent(0)}</span>
        <span class="sparc-prediction-criterion" style:inset-inline-start={`${100 * SPARC_FIXED_GAIN_CRITERION}%`}>
          {@render crown()}{percent(SPARC_FIXED_GAIN_CRITERION)}
        </span>
        <span>{percent(1)}</span>
      </div>
      {#each ['best', 'worst'] as scenario}
        {@const endpoint = prediction[scenario]}
        <span class="sparc-prediction-case">{text(scenario === 'best' ? 'bestCase' : 'worstCase')}</span>
        <div class="sparc-learning-preview-track" aria-hidden="true">
          {@render fill(endpoint)}
          <span class="sparc-learning-preview-goal" style:inset-inline-start={`${100 * SPARC_FIXED_GAIN_CRITERION}%`}></span>
        </div>
        <strong>{percent(endpoint)}</strong>
        <span class="sparc-prediction-change">{percentagePoints(endpoint - baseline)}</span>
      {/each}
    </div>
  </div>
{:else if !agentControlled}
  <div class="sparc-learning-preview">
    <div aria-live="polite">
      <span class="sr-only">{description}</span>
      <div class="sparc-learning-preview-track" aria-hidden="true">
        {@render fill(projected)}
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
          {@render crown()}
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
{/if}
