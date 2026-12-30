<script>
  import SimulationPopulation from './SimulationPopulation.svelte';
  import { buildPopulation, populationDefaults } from '../../../../../../learning-components/runtime/simulationPopulation';
  let distribution = { ...populationDefaults }, fixedTable = '';
  import { onDestroy, tick } from 'svelte';
  import { getActiveUiLocale } from '../../../../lib/interfaceLocaleState';
  import { translatePlatformString } from '../../../../lib/interfaceI18n';
  import { createSparcStudentSimulator } from '../../../../../../learning-components/units/sparcsession/sparcStudentSimulator';
  import { SPARC_COMPETITIVE_DEFAULTS } from '../../../../../../learning-components/units/sparcsession/sparcCompetitiveSelection';
  import { parseSparcPreviewPersonas } from '../../../../../../learning-components/runtime/sparcPersonas';
  import { parseSparcSimulationModel, SPARC_SIMULATION_DEFAULTS } from '../../../../../../learning-components/runtime/sparcSimulationModel';
  import { hasSparcInstructionTable } from '../services/sparcInstructionMarkdown';
  import { isSparcStudentPolicy } from '../../../../../../learning-components/runtime/sparcInstructionalPolicies';
  import { SPARC_MENU_STRATEGIES } from '../../../../../../learning-components/runtime/sparcSimulationStrategy';
  import { sparcMockHistory } from '../services/sparcMockHistory';
  import { createOpaqueSparcOpenRouterSessionId } from '../services/sparcOpenRouterSession';

  export let display;
  export let tdfId;
  export let levelUnit;
  export let createTutor;
  export let observing = false;
  export let view = null;
  export let ready = false;
  export let questionPresentation = null;
  export let turnClock;
  const targets = display.autoTutorTargets.expectations;
  const lesson = { TDFId: tdfId, levelUnit: Number(levelUnit), pageKey: display.pageKey, policyId: display.instructionalController.policyId };
  const store = sparcMockHistory(lesson);
  const ui = (key, values) => translatePlatformString(getActiveUiLocale(), key, values);
  const text = (key, values) => ui(`sparc.simulator.${key}`, values);
  const control = text(isSparcStudentPolicy(lesson.policyId) ? 'studentControl' : 'agentControl');
  const verdict = correct => ui(correct ? 'feedback.correct' : 'feedback.incorrect');
  const position = batch => text('position', { position: batch.position, total: batch.total });
  const percent = new Intl.NumberFormat(getActiveUiLocale(), {
    style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1,
  }).format;
  const logits = new Intl.NumberFormat(getActiveUiLocale(), { maximumSignificantDigits: 4 }).format;
  const commonFields = ['traits', 'abilities', 'experiences'];
  const roles = [
    { key: 'student', fields: [...commonFields, 'personalInterests'] },
    { key: 'teacher', fields: [...commonFields, 'teachingStyle'] },
  ];
  function emptyDraft() {
    return Object.fromEntries(roles.map(role => [role.key, Object.fromEntries(role.fields.map(key => [key, '']))]));
  }
  let draft = emptyDraft();
  function readPersonas() {
    return parseSparcPreviewPersonas(Object.fromEntries(roles.map(role => [role.key,
      Object.fromEntries(role.fields.map(key => [key, draft[role.key][key].split(/\r?\n/).map(line => line.trim()).filter(Boolean)])),
    ])));
  }
  let values = targets.map(() => SPARC_COMPETITIVE_DEFAULTS.initialExpectation);
  let model = { ...SPARC_SIMULATION_DEFAULTS };
  let count = 1, batch = null;
  let menuStrategy = 'random';
  $: canAdvance = !!batch?.nextSessionID && !saved.some(student => student.sessionID === batch.nextSessionID);
  export let onBusyChange;
  let busy = false;
  $: onBusyChange(busy);
  let toolsSummary, setupButton, simulator, selected = '', saved = [], playing = false, error = '';
  let timer;
  function pause() {
    playing = false;
    clearTimeout(timer);
  }
  function exit() {
    pause();
    view = simulator = null;
    observing = false;
    selected = '';
    batch = null;
    count = 1;
    distribution = { ...populationDefaults };
    fixedTable = "";
    menuStrategy = 'random';
    draft = emptyDraft();
    error = '';
  }
  onDestroy(exit);

  function focusPanel(element) {
    element.focus();
  }
  async function exitSimulation() {
    exit();
    await tick();
    toolsSummary?.focus();
  }
  async function closeSetup() {
    observing = false;
    selected = '';
    await tick();
    toolsSummary?.focus();
  }
  // Keep keyboard input in the setup controls out of the lesson shortcuts.
  function setupKeys(element) {
    const events = new AbortController();
    const handleKey = event => {
      event.stopPropagation();
      if (event.type === 'keydown' && observing && event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) {
        event.preventDefault();
        closeSetup();
      }
    };
    for (const type of ['keydown', 'keyup', 'keypress']) {
      element.addEventListener(type, handleKey, { signal: events.signal });
    }
    return { destroy: () => events.abort() };
  }
  export async function openSetup(summary) {
    // An outstanding list, read or create must settle before setup can reopen.
    if (busy || observing) return;
    toolsSummary = summary;
    observing = true;
    tick().then(() => setupButton?.focus());
    busy = true;
    error = '';
    try { saved = await store.list(); }
    catch (e) { error = e.message; }
    finally { busy = false; }
  }
  function createInstance(run) {
    const tutor = createTutor({ ...lesson, sessionID: run.sessionID }, run.personas === null ? {} : run.personas);
    const instance = createSparcStudentSimulator(display, run, { ...tutor, hasTable: hasSparcInstructionTable },
      next => store.append(next, instance.snapshot().records.length), Math.random,
      () => { if (simulator === instance) view = instance.inspect(); },
      (eventId, save) => { if (simulator === instance) turnClock.arm(eventId, save); });
    return instance;
  }
  function present(instance) {
    view = instance.inspect();
    simulator = instance;
    selected = view.sessionID;
    batch = instance.snapshot().batch;
  }
  async function load(id) {
    selected = id;
    error = '';
    if (!id) return;
    busy = true;
    try {
      const run = await store.read(id);
      if (observing) present(createInstance(run));
    }
    catch (e) { error = e.message; selected = ''; }
    finally { busy = false; }
  }
  async function start() {
    if (busy) return;
    error = '';
    busy = true;
    try {
      const sessionID = createOpaqueSparcOpenRouterSessionId();
      const population = buildPopulation({ ...(fixedTable.trim() ? JSON.parse(fixedTable) : {}), ...distribution },
        count, targets.map(target => target.clusterKC));
      const run = { ...lesson, population, sessionID, personas: readPersonas(), model: parseSparcSimulationModel(model),
        ...(isSparcStudentPolicy(lesson.policyId) ? { menuStrategy } : {}),
        records: [], initial: Object.fromEntries(targets.map((target, i) => [target.clusterKC, values[i]])) };
      const created = await store.create(run, count);
      if (observing) present(createInstance(created));
    } catch (e) { error = e.message; }
    finally { busy = false; }
    if (view) await runAutomatically();
  }
  async function runAutomatically() {
    playing = true;
    await step();
  }
  // Give each presented question a full reading interval after its support is visible.
  $: {
    clearTimeout(timer);
    if (playing && !busy && view && (view.complete ? canAdvance : ready)) timer = setTimeout(step, 1800);
  }
  async function step() {
    if (busy || !simulator || (view.complete && (!playing || !canAdvance))) return;
    busy = true;
    error = '';
    try {
      if (view.complete) {
        const previous = simulator.snapshot();
        const run = await store.create({ ...lesson, sessionID: batch.nextSessionID,
          ...(previous.menuStrategy ? { menuStrategy: previous.menuStrategy } : {}),
          initial: previous.initial, population: previous.population, model: previous.model ?? SPARC_SIMULATION_DEFAULTS,
          personas: previous.personas, records: [] }, batch.total, previous.sessionID);
        if (!simulator) return;
        present(createInstance(run));
        if (!playing || view.complete) return;
      }
      await simulator.step(questionPresentation);
    } catch (e) { error = e.message; pause(); }
    finally {
      busy = false;
      if (simulator) view = simulator.inspect();
    }
    if (view?.complete && !batch?.nextSessionID) pause();
  }
  async function download() {
    pause();
    busy = true;
    error = '';
    try {
      const sources = new Map();
      const run = await store.read(selected, sources);
      if (!simulator) return;
      simulator = createInstance(run);
      view = simulator.inspect();
      downloadSnapshot(sources);
    } catch (e) { error = e.message; }
    finally { busy = false; }
  }
  function downloadSnapshot(sources) {
    const link = document.createElement('a');
    const trials = view.trials.map(trial => ({ ...trial, sources: sources.get(trial.questionId) ?? {} }));
    link.href = URL.createObjectURL(new Blob([JSON.stringify({ ...simulator.snapshot(), trials,
      knowledge: view.knowledge, totalSeconds: view.totalSeconds, complete: view.complete }, null, 2)], { type: 'application/json' }));
    link.download = 'sparc-mock-' + selected + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
</script>

{#if !view}
  <section id="sparc-simulator-setup" class="sparc-mock-setup" hidden={!observing}
    aria-labelledby="sparc-simulator-title" aria-busy={busy} use:setupKeys>
    <button type="button" class="btn btn-secondary btn-sm" bind:this={setupButton} on:click={closeSetup}>
      {ui('common.close')}
    </button>
    <h2 class="h5" id="sparc-simulator-title">{text('title')} · {control}</h2>
    <p>{text('intro')}</p>
    <p>{text('privacy')}</p>
    <label class="sparc-mock-option">{text('user')}
      <select class="form-select" bind:value={selected} disabled={busy} on:change={e => load(e.currentTarget.value)}>
        <option value="">{text('newUser')}</option>
        {#each saved as student}
          <option value={student.sessionID}>
            {#if student.batch}{text('batch', { id: student.batch.id.slice(0, 8) })} · {position(student.batch)} · {/if}mock-{student.sessionID}
          </option>
        {/each}
      </select>
    </label>
    {#if error}<p role="alert" class="text-danger" tabindex="-1" use:focusPanel>{error}</p>{/if}
    {#if !selected}
      <form on:submit|preventDefault={start}>
        <label class="d-flex gap-2 align-items-center my-2">
          {text('count')}
          <input class="form-control" type="number" min="1" step="1" required disabled={busy} bind:value={count} />
        </label>
        {#if isSparcStudentPolicy(lesson.policyId)}
          <label class="sparc-mock-option my-2">
            {text('strategy')}
            <select class="form-select" bind:value={menuStrategy} disabled={busy}>
              {#each Object.keys(SPARC_MENU_STRATEGIES) as id}
                <option value={id}>{text(id)}</option>
              {/each}
            </select>
          </label>
        {/if}
        <details>
          <summary>Population and seed</summary>
          <SimulationPopulation bind:population={distribution} bind:imported={fixedTable} />
        </details>
        {#if count > 1}
          <p>{text('batchHelp')}</p>
        {/if}
        <details>
          <summary>{text('personas')}</summary>
          <p>{text('personaHelp')}</p>
          <div class="row">
            {#each roles as role}
              <fieldset class="col-12 col-md-6" disabled={busy}>
                <legend class="h6">{text(role.key)}</legend>
                {#each role.fields as key}
                  <label class="d-block mb-2">{text(key)}
                    <textarea class="form-control" rows="2" bind:value={draft[role.key][key]}></textarea>
                  </label>
                {/each}
              </fieldset>
            {/each}
          </div>
        </details>
        {#if !display.instructionalController?.calculateProbability && !display.instructionalController?.simulateProbability}
        <fieldset class="mb-3" disabled={busy}>
          <legend class="h6">{text('model')}</legend>
          <div class="row g-2">
            <label class="col-12 col-md-4">{text('proficiency')}
              <input class="form-control" type="number" step="any" required bind:value={model.proficiencyOffset} />
            </label>
            <label class="col-12 col-md-4">{text('rate')}
              <input class="form-control" type="number" min="0" step="any" required bind:value={model.learningRateMultiplier} />
            </label>
            <label class="col-12 col-md-4">{text('discount')}
              <input class="form-control" type="number" min="0" step="any" required bind:value={model.assistanceDiscount} />
            </label>
          </div>
          <p class="small mt-2 mb-0">{text('modelHelp')}</p>
        </fieldset>
        {/if}
        <p>{text('probabilityHelp', { percent: percent(SPARC_COMPETITIVE_DEFAULTS.initialExpectation) })}</p>
        {#each targets as target, i}
          <label class="d-flex gap-2 align-items-center mb-2">
            <input class="form-control" type="number" min="0" max="1" step="any" required disabled={busy} bind:value={values[i]} />
            <span><strong>{target.clusterKC}</strong> · {target.text}</span>
          </label>
        {/each}
        <button class="btn btn-primary" disabled={busy}>{text('start')}</button>
      </form>
    {/if}
  </section>
{:else}
  {@const personas = simulator.snapshot().personas}
  {@const settings = simulator.snapshot().model}
  {@const latest = view.trials.at(-1)}
  {@const current = view.knowledge.find(kc => kc.id === (view.question?.targetId ?? latest?.id))}
  <section class="sparc-mock-panel" aria-label={text('simulation')} tabindex="-1" use:focusPanel>
    <div class="sparc-mock-controls">
      <strong>{text('simulation')} · {control}</strong>
      <span role="status">{#if batch}{position(batch)} · {/if}{text('progress', { answered: view.trials.length, records: view.recordCount })}</span>
      {#if !view.complete || canAdvance}
        {#if playing}
          <button type="button" class="btn btn-primary btn-sm" on:click={pause}>{text('pause')}</button>
        {:else}
          <button type="button" class="btn btn-primary btn-sm" disabled={busy || (!view.complete && !ready)} on:click={runAutomatically}>{text(batch ? 'resumeBatch' : 'auto')}</button>
          {#if !view.complete}
          <button type="button" class="btn btn-secondary btn-sm" disabled={busy || !ready} on:click={step}>
            {text(view.interrupted ? 'resumeTurn' : view.choosing ? 'choose' : view.question ? 'answer' : 'begin')}
          </button>
          {/if}
        {/if}
      {/if}
      <button type="button" class="btn btn-secondary btn-sm" on:click={exitSimulation}>{text(batch && (!view.complete || canAdvance) ? 'stop' : 'exit')}</button>
    </div>
    {#if error}<p role="alert" class="text-danger">{error}</p>{/if}
    <div class="sparc-mock-metrics">
      {#if busy}<span>{text('processing')}</span>
      {:else if view.complete}<strong>{text('mastery')}{#if batch && batch.position === batch.total} {text('complete')}{/if}</strong>
      {:else if !ready}<span>{ui('common.loadingContent')}</span>
      {:else if view.choosing}<span>{text('choosing')}</span>
      {:else if view.question}<span>{text('probability')} {percent(view.probability)} · {text('assistance')} +{view.question.assistance}</span>{/if}
      {#if current}<span>{current.id} · {text('actual')} {percent(current.actual)} · {text('estimated')} {percent(current.estimated)}</span>{/if}
      {#if latest}<span>{text('last')} · {verdict(latest.correct)} · {text('logitValue', { value: logits(latest.gain) })}</span>{/if}
      {#if view.totalSeconds !== null}<span>{text('modeled', { seconds: view.totalSeconds })}</span>{/if}
    </div>
    <details>
      <summary>{text('details')}</summary>
      <p>mock-{view.sessionID}</p>
      {#if simulator.snapshot().menuStrategy}
        <p>{text('strategy')} · {text(simulator.snapshot().menuStrategy)}</p>
      {/if}
      {#if settings}
        <p>{text('proficiency')} {settings.proficiencyOffset} · {text('rate')} {settings.learningRateMultiplier} · {text('discount')} {settings.assistanceDiscount}</p>
      {/if}
      <button type="button" class="btn btn-secondary btn-sm" disabled={busy} on:click={download}>{text('download')}</button>
      {#if view.question}<p>{view.question.targetId} · {view.question.action.slice('instruction.dynamic.'.length)}</p>{/if}
      {#if personas === null}
        <p role="status">{text('prior')}</p>
      {:else}
        <details>
          <summary>{text('student')} · {text(personas.student ? 'custom' : 'blank')} / {text('teacher')} · {text(personas.teacher ? 'custom' : 'blank')}</summary>
          {#each roles as role}
            {#if personas[role.key]}
              <h3 class="h6">{text(role.key)}</h3>
              <dl>
                {#each role.fields as key}
                  {#if personas[role.key][key].length}
                    <dt>{text(key)}</dt>
                    {#each personas[role.key][key] as line}<dd>{line}</dd>{/each}
                  {/if}
                {/each}
              </dl>
            {/if}
          {/each}
          {#if !personas.student && !personas.teacher}<p>{text('empty')}</p>{/if}
        </details>
      {/if}
      <div class="table-responsive">
        <table class="table table-sm">
          <thead><tr><th scope="col">KC</th><th scope="col">{text('initial')}</th><th scope="col">{text('actual')}</th><th scope="col">{text('estimated')}</th></tr></thead>
          <tbody>{#each view.knowledge as kc}
            <tr><th scope="row">{kc.id}</th><td>{percent(kc.initial)}</td><td>{percent(kc.actual)}</td><td>{percent(kc.estimated)}</td></tr>
          {/each}</tbody>
        </table>
      </div>
      {#each [...view.trials].reverse() as row, i}
        <details open={i === 0}>
          <summary>#{view.trials.length-i} · {row.id} · {verdict(row.correct)} · {text('logitValue', { value: logits(row.gain) })}{#if row.modeledSeconds !== null} · {text('modeled', { seconds: row.modeledSeconds })}{/if}</summary>
          <p>{text('gains', { actual: logits(row.gain), estimated: logits(row.estimatedGain) })}</p>
          <p>{row.question}</p>
          <p>{text('response')} · {row.response === '' ? text('leftBlank') : row.response}</p>
          <p>{row.action.slice('instruction.dynamic.'.length)} · {text('assistance')} +{row.assistance} · {text('probability')} {percent(row.probability)} · {text('actual')} {percent(row.actual)} · {text('estimated')} {percent(row.estimated)}</p>
        </details>
      {/each}
    </details>
  </section>
{/if}
