<script>
  export let population;
  export let imported;
  const populationLabels = { seed: 'Simulation seed', abilityMean: 'Student ability mean', abilitySD: 'Student ability SD',
    easinessMean: 'KC easiness mean', easinessSD: 'KC easiness SD' };
</script>

<div class="row g-2">
    {#each Object.keys(populationLabels) as key}
      <label class="col-6 col-md-3">{populationLabels[key]}
        <input class="form-control" type="number" required step={key === 'seed' ? 1 : 'any'}
          min={key === 'seed' || key.endsWith('SD') ? 0 : undefined} bind:value={population[key]} />
      </label>
    {/each}
    <label>Fixed population JSON (optional, replaces mean and SD settings)
      <textarea class="form-control" bind:value={imported} placeholder={'{"students":[{"id":"1","random_intercept":0}],"items":[{"id":"kc","kc_intercept":0}]}'}></textarea>
    </label>
</div>
