<script>
  import { onDestroy } from 'svelte';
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
  const percent = value => (100 * value).toFixed(1) + '%';
  const logits = value => Number(value.toPrecision(4));
  const commonFields = [['traits', 'Traits'], ['abilities', 'Abilities'], ['experiences', 'Experiences']];
  const roles = [
    { key: 'student', label: 'Student', fields: [...commonFields, ['personalInterests', 'Personal interests']] },
    { key: 'teacher', label: 'Teacher', fields: [...commonFields, ['teachingStyle', 'Teaching style']] },
  ];
  function emptyDraft() {
    return Object.fromEntries(roles.map(role => [role.key, Object.fromEntries(role.fields.map(([key]) => [key, '']))]));
  }
  let draft = emptyDraft();
  function readPersonas() {
    return parseSparcPreviewPersonas(Object.fromEntries(roles.map(role => [role.key,
      Object.fromEntries(role.fields.map(([key]) => [key, draft[role.key][key].split(/\r?\n/).map(line => line.trim()).filter(Boolean)])),
    ])));
  }
  let values = targets.map(() => SPARC_COMPETITIVE_DEFAULTS.initialExpectation);
  let model = { ...SPARC_SIMULATION_DEFAULTS };
  let count = 1, batch = null;
  let menuStrategy = 'random';
  $: canAdvance = !!batch?.nextSessionID && !saved.some(student => student.sessionID === batch.nextSessionID);
  let dialog, simulator, selected = '', saved = [], busy = false, playing = false, error = '';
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
    menuStrategy = 'random';
    draft = emptyDraft();
    error = '';
  }
  onDestroy(exit);

  async function open() {
    observing = true;
    dialog.showModal();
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
    if (dialog?.open) dialog.close();
  }
  async function load(id) {
    selected = id;
    error = '';
    if (!id) return;
    busy = true;
    try {
      const run = await store.read(id);
      if (dialog?.open) present(createInstance(run));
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
      const run = { ...lesson, sessionID, personas: readPersonas(), model: parseSparcSimulationModel(model),
        ...(isSparcStudentPolicy(lesson.policyId) ? { menuStrategy } : {}),
        records: [], initial: Object.fromEntries(targets.map((target, i) => [target.clusterKC, values[i]])) };
      const created = await store.create(run, count);
      if (dialog?.open) present(createInstance(created));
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
          initial: previous.initial, model: previous.model ?? SPARC_SIMULATION_DEFAULTS,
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
  <div>
    <button type="button" class="btn btn-secondary btn-sm" disabled={busy} on:click={open}>Student simulator</button>
  </div>
  <dialog bind:this={dialog} on:close={() => { if (!view) observing = false; }} aria-label="SPARC student simulator" class="sparc-mock-dialog">
    <div class="d-flex align-items-center justify-content-between gap-2">
      <h2 class="h5">Student simulator · {isSparcStudentPolicy(lesson.policyId) ? 'Student' : 'Agent'} control</h2>
      <button type="button" class="btn btn-secondary" on:click={() => dialog.close()}>Close</button>
    </div>
    <p>Start a new run to watch the mock student work through the lesson automatically. Select a saved user to review or resume a paused run.</p>
    <p>Each new run creates a mock user excluded from standard learner analyses. Questions and instruction use the shared library. Embeddings and generation can use paid provider calls. Responses and scores are simulated locally.</p>
    <label>Mock user
      <select bind:value={selected} disabled={busy} on:change={e => load(e.currentTarget.value)}>
        <option value="">New mock user</option>
        {#each saved as student}
          <option value={student.sessionID}>
            {#if student.batch}Batch {student.batch.id.slice(0, 8)} · Student {student.batch.position} of {student.batch.total} · {/if}mock-{student.sessionID}
          </option>
        {/each}
      </select>
    </label>
    {#if error}<p role="alert" class="text-danger">{error}</p>{/if}
    {#if !selected}
      <form on:submit|preventDefault={start}>
        <label class="d-flex gap-2 align-items-center my-2">
          Number of simulated students
          <input class="form-control" type="number" min="1" step="1" required disabled={busy} bind:value={count} />
        </label>
        {#if isSparcStudentPolicy(lesson.policyId)}
          <label class="d-flex gap-2 align-items-center my-2">
            Menu strategy
            <select class="form-select" bind:value={menuStrategy} disabled={busy}>
              {#each Object.entries(SPARC_MENU_STRATEGIES) as [id, label]}
                <option value={id}>{label}</option>
              {/each}
            </select>
          </label>
        {/if}
        {#if count > 1}
          <p>Students run one at a time with the same starting settings. Keep this tab open. To resume, select the highest numbered student in the batch.</p>
        {/if}
        <details>
          <summary>Student and teacher personas (optional)</summary>
          <p>Both start blank. Enter one description per line, up to eight per field and 240 characters per line.
            Descriptions go to the AI tutor and may be stored with shared library content. Use fictional details.</p>
          <div class="row">
            {#each roles as role}
              <fieldset class="col-12 col-md-6" disabled={busy}>
                <legend class="h6">{role.label} persona</legend>
                {#each role.fields as [key, label]}
                  <label class="d-block mb-2">{label}
                    <textarea class="form-control" rows="2" bind:value={draft[role.key][key]}></textarea>
                  </label>
                {/each}
              </fieldset>
            {/each}
          </div>
        </details>
        <fieldset class="mb-3" disabled={busy}>
          <legend class="h6">Student model</legend>
          <div class="row g-2">
            <label class="col-12 col-md-4">Student proficiency (logits)
              <input class="form-control" type="number" step="any" required bind:value={model.proficiencyOffset} />
            </label>
            <label class="col-12 col-md-4">Learning-rate multiplier
              <input class="form-control" type="number" min="0" step="any" required bind:value={model.learningRateMultiplier} />
            </label>
            <label class="col-12 col-md-4">Assistance discount
              <input class="form-control" type="number" min="0" step="any" required bind:value={model.assistanceDiscount} />
            </label>
          </div>
          <p class="small mt-2 mb-0">SPARC and the student both divide gains by (1 + discount × instructional assistance). Only the student uses the proficiency offset and learning-rate multiplier.</p>
        </fieldset>
        <p>Set each KC’s base probability from 0 to 1. SPARC starts its own estimates at {percent(SPARC_COMPETITIVE_DEFAULTS.initialExpectation)}.</p>
        {#each targets as target, i}
          <label class="d-flex gap-2 align-items-center mb-2">
            <input class="form-control" type="number" min="0" max="1" step="any" required disabled={busy} bind:value={values[i]} />
            <span><strong>{target.clusterKC}</strong> · {target.text}</span>
          </label>
        {/each}
        <button class="btn btn-primary" disabled={busy}>Start simulation</button>
      </form>
    {/if}
  </dialog>
{:else}
  {@const personas = simulator.snapshot().personas}
  {@const settings = simulator.snapshot().model}
  {@const latest = view.trials.at(-1)}
  {@const current = view.knowledge.find(kc => kc.id === (view.question?.targetId ?? latest?.id))}
  <section class="sparc-mock-panel" aria-label="Student simulation">
    <div class="sparc-mock-controls">
      <strong>Simulation · {isSparcStudentPolicy(lesson.policyId) ? 'Student' : 'Agent'} control</strong>
      <span role="status">{#if batch}Student {batch.position} of {batch.total} · {/if}{view.trials.length} answered · {view.recordCount} history records</span>
      {#if !view.complete || canAdvance}
        {#if playing}
          <button type="button" class="btn btn-primary btn-sm" on:click={pause}>Pause</button>
        {:else}
          <button type="button" class="btn btn-primary btn-sm" disabled={busy || (!view.complete && !ready)} on:click={runAutomatically}>{batch ? 'Resume batch' : 'Run automatically'}</button>
          {#if !view.complete}
          <button type="button" class="btn btn-secondary btn-sm" disabled={busy || !ready} on:click={step}>
            {view.interrupted ? 'Resume turn' : view.choosing ? 'Choose move' : view.question ? 'Answer question' : 'Begin lesson'}
          </button>
          {/if}
        {/if}
      {/if}
      <button type="button" class="btn btn-secondary btn-sm" on:click={exit}>{batch && (!view.complete || canAdvance) ? 'Stop batch' : 'Exit simulation'}</button>
    </div>
    {#if error}<p role="alert" class="text-danger">{error}</p>{/if}
    <div class="sparc-mock-metrics">
      {#if busy}<span>Processing turn…</span>
      {:else if view.complete}<strong>All KCs reached mastery.{#if batch && batch.position === batch.total} Batch complete.{/if}</strong>
      {:else if !ready}<span>Loading lesson content…</span>
      {:else if view.choosing}<span>Choosing a move</span>
      {:else if view.question}<span>P(correct) {percent(view.probability)} · Assistance +{view.question.assistance}</span>{/if}
      {#if current}<span>{current.id} · Actual {percent(current.actual)} · SPARC estimate {percent(current.estimated)}</span>{/if}
      {#if latest}<span>Last answer · {latest.correct ? 'Correct' : 'Incorrect'} · +{logits(latest.gain)} logits</span>{/if}
      {#if view.totalSeconds !== null}<span>Modeled time · {view.totalSeconds} s</span>{/if}
    </div>
    <details>
      <summary>Run details and history</summary>
      <p>mock-{view.sessionID}</p>
      {#if simulator.snapshot().menuStrategy}
        <p>Menu strategy · {SPARC_MENU_STRATEGIES[simulator.snapshot().menuStrategy]}</p>
      {/if}
      {#if settings}
        <p>Student proficiency {settings.proficiencyOffset} logits · Learning-rate multiplier {settings.learningRateMultiplier} · Assistance discount {settings.assistanceDiscount}</p>
      {/if}
      <button type="button" class="btn btn-secondary btn-sm" disabled={busy} on:click={download}>Download JSON</button>
      {#if view.question}<p>{view.question.targetId} · {view.question.action.slice('instruction.dynamic.'.length)}</p>{/if}
      {#if personas === null}
        <p role="status">This run began before personas were recorded. Further turns use blank personas.</p>
      {:else}
        <details>
          <summary>Student persona · {personas.student ? 'Custom' : 'Blank'} / Teacher persona · {personas.teacher ? 'Custom' : 'Blank'}</summary>
          {#each roles as role}
            {#if personas[role.key]}
              <h3 class="h6">{role.label} persona</h3>
              <dl>
                {#each role.fields as [key, label]}
                  {#if personas[role.key][key].length}
                    <dt>{label}</dt>
                    {#each personas[role.key][key] as line}<dd>{line}</dd>{/each}
                  {/if}
                {/each}
              </dl>
            {/if}
          {/each}
          {#if !personas.student && !personas.teacher}<p>No persona descriptions were supplied.</p>{/if}
        </details>
      {/if}
      <div class="table-responsive">
        <table class="table table-sm">
          <thead><tr><th>KC</th><th>Initial</th><th>Actual</th><th>SPARC estimate</th></tr></thead>
          <tbody>{#each view.knowledge as kc}
            <tr><th>{kc.id}</th><td>{percent(kc.initial)}</td><td>{percent(kc.actual)}</td><td>{percent(kc.estimated)}</td></tr>
          {/each}</tbody>
        </table>
      </div>
      {#each [...view.trials].reverse() as row, i}
        <details open={i === 0}>
          <summary>#{view.trials.length-i} · {row.id} · {row.correct ? 'Correct' : 'Incorrect'} · +{logits(row.gain)} logits{#if row.modeledSeconds !== null} · {row.modeledSeconds} s modeled{/if}</summary>
          <p>Student gain +{logits(row.gain)} logits · SPARC gain +{logits(row.estimatedGain)} logits</p>
          <p>{row.question}</p>
          <p>Response · {row.response === '' ? 'Left blank' : row.response}</p>
          <p>{row.action.slice('instruction.dynamic.'.length)} · Assistance +{row.assistance} · P(correct) {percent(row.probability)} · Actual {percent(row.actual)} · Estimated {percent(row.estimated)}</p>
        </details>
      {/each}
    </details>
  </section>
{/if}
