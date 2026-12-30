<script>
  import { onDestroy } from 'svelte';
  import { getActiveUiLocale } from '../../../../lib/interfaceLocaleState';
  import { translatePlatformString } from '../../../../lib/interfaceI18n';
  import { meteorCallAsync } from '../../../../lib/meteorAsync';
  import { DEFAULT_SIMULATION_TIMES } from '../../../../../common/lessonSimulation';
  import { startLessonMock, readLessonMock, simulateLesson } from '../services/lessonSimulation';

  import { populationDefaults } from '../../../../../../learning-components/runtime/simulationPopulation';

  export let tdfId;
  let population = { ...populationDefaults }, imported = '';
  import SimulationPopulation from './SimulationPopulation.svelte';
  const text = (key, values) => translatePlatformString(getActiveUiLocale(), 'sparc.simulator.' + key, values);
  const timingKeys = Object.keys(DEFAULT_SIMULATION_TIMES);
  let times = { ...DEFAULT_SIMULATION_TIMES };
  let saved = [], selected = '', count = 1, run, busy = false, pause = false, error = '', panel;
  onDestroy(() => { pause = true; });

  async function refresh() {
    saved = await meteorCallAsync('listLessonMocks', tdfId);
  }
  async function perform(action) {
    if (busy) return;
    busy = true;
    error = '';
    try {
      await action();
    } catch (e) {
      error = e.reason || e.message;
    } finally {
      busy = false;
    }
  }
  function selectRun() {
    return perform(async () => {
      run = selected ? await readLessonMock(tdfId, selected) : undefined;
      times = { ...(run?.times ?? DEFAULT_SIMULATION_TIMES) };
      count = run?.batch.studentsPerCondition ?? 1;
      population = run ? { ...run.population.settings, seed: run.population.seed } : { ...populationDefaults };
      imported = run?.population.fixed ? JSON.stringify({ students: run.population.students, items: run.population.items }) : '';
    });
  }
  function start() {
    pause = false;
    return perform(async () => {
      run = selected ? await readLessonMock(tdfId, selected) : await startLessonMock(tdfId, times, count, undefined,
        { ...(imported.trim() ? JSON.parse(imported) : {}), ...population });
      for (;;) {
        selected = run.sessionID;
        await refresh();
        await simulateLesson(run, () => pause, snapshot => { run = snapshot; });
        if (pause || !run.complete || !run.batch.nextSessionID) break;
        run = await startLessonMock(tdfId, run.times, run.batch.studentsPerCondition, run);
      }
      await refresh();
    });
  }
  function download() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(run, null, 2)], { type: 'application/json' }));
    link.download = 'lesson-' + run.sessionID + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
</script>

<details class="container my-2" bind:this={panel} on:toggle={() => panel.open ? perform(refresh) : pause = true}>
  <summary class="fw-semibold">{text('wholeLesson')}</summary>
  <p class="my-2">{text('privacy')} {text('batchHelp')}</p>
  <form on:submit|preventDefault={start}>
    <fieldset disabled={busy}>
      <label class="w-100">{text('user')}
        <select class="form-select" bind:value={selected} on:change={selectRun}>
          <option value="">{text('newUser')}</option>
          {#each saved as entry}
            <option value={entry.sessionID}>{text('batch', { id: entry.batch.id })} � {text('position', entry.batch)}</option>
          {/each}
        </select>
      </label>
      <fieldset class="row g-2 my-2" disabled={!!selected}>
        <legend class="h6">{text('seconds')}</legend>
        {#each timingKeys as field}
          <label class="col-6 col-md-3">{text('time.' + field)}
            <input class="form-control" type="number" required min={['study','question','openPractice'].includes(field) ? 0.001 : 0}
              step="0.001" bind:value={times[field]} />
          </label>
        {/each}
        <label class="col-6 col-md-3">Students per condition
          <input class="form-control" type="number" min="1" step="1" required bind:value={count} />
        </label>
        <SimulationPopulation bind:population bind:imported />
      </fieldset>
      <button class="btn btn-primary" type="submit" disabled={run?.complete && !run?.batch.nextSessionID}>
        {selected ? text('resumeBatch') : text('start')}
      </button>
      {#if run}<button class="btn btn-secondary" type="button" on:click={download}>{text('download')}</button>{/if}
    </fieldset>
    {#if busy}<button class="btn btn-secondary my-2" type="button" on:click={() => pause = true}>{text('pause')}</button>{/if}
  </form>
  {#if run}
    <p role="status">Student {run.student.id} · {run.TDFId} · {text('position', run.batch)} � {text('modeled', { seconds: run.elapsed })}
      � {run.complete && !run.batch.nextSessionID ? text('complete') : text('unit', { number: run.levelUnit + 1 })}</p>
  {/if}
  {#if error}<p role="alert" class="alert alert-danger">{error}</p>{/if}
</details>
