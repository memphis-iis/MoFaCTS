<script>
  import { getActiveUiLocale } from '../../../../lib/interfaceLocaleState';
  import { translatePlatformString } from '../../../../lib/interfaceI18n';

  export let baseline;
  export let prediction;
  export let onConfirm = undefined;

  let bestCase = true;
  const text = key => translatePlatformString(getActiveUiLocale(), `sparc.moveMenu.${key}`);
  const percent = value => new Intl.NumberFormat(getActiveUiLocale(), {
    style: 'percent', maximumFractionDigits: 1,
  }).format(value);
  $: projected = prediction ? (bestCase ? prediction.best : prediction.worst) : baseline;
  $: description = prediction
    ? `${text('currentKnowledge')}: ${percent(baseline)}. ${text(bestCase ? 'bestCase' : 'worstCase')}: ${percent(projected)}`
    : `${text('currentKnowledge')}: ${percent(baseline)}`;
</script>

<div class="sparc-learning-preview">
  <div aria-live="polite">
    <div>{description}</div>
    <div class="sparc-learning-preview-track" aria-hidden="true">
      <span class="sparc-learning-preview-current" style:inline-size={`${100 * baseline}%`}></span>
      <span class="sparc-learning-preview-gain" style:inline-size={`${100 * (projected - baseline)}%`}></span>
      <span class="sparc-learning-preview-goal"></span>
    </div>
    {#if prediction}
      <div>{text('correctChance')}: {percent(prediction.success)}</div>
    {/if}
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
