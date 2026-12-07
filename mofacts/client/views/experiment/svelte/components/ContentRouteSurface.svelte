<script>
  import { onDestroy, setContext } from 'svelte';
  import { createSparcToolsContext, SPARC_TOOLS_CONTEXT } from '../services/sparcToolsContext';
  import SparcToolsHost from './SparcToolsHost.svelte';
  import { get } from 'svelte/store';
  import { Tracker } from 'meteor/tracker';
  import { Session } from 'meteor/session';
  import ContentSurface from './ContentSurface.svelte';
  import GazeCalibration from './GazeCalibration.svelte';
  import GazeDot from './GazeDot.svelte';
  import SkeletonDemoUnit from './SkeletonDemoUnit.svelte';
  import { contentSurfaceRevision } from '../services/contentSurfaceInstance';
  import { unitIsFinished } from '../services/unitProgression';
  import { gazeState, getGazeContext, setGazeContext, cancelGazeCalibration } from '../services/gazeTracking';
  import { initializeEngine } from '../services/unitEngineService';
  import { getEngine, setEngine } from '../../../../lib/engineManager';
  import { resolveUnitEngineTypeForUnit } from '../../engineConstructors';
  import { finishLaunchLoading } from '../../../../lib/launchLoading';
  export let tdfId;
  export let unitId;
  export let userId;
  export let attemptId = '';
  export let sparcTools = false;
  const toolsContext = createSparcToolsContext();
  setContext(SPARC_TOOLS_CONTEXT, toolsContext);
  $: toolsIdentity = userId && tdfId && attemptId ? JSON.stringify([userId, tdfId, attemptId]) : '';
  let unit = null;
  let recalibrating = false;
  let initialCalibrationPending = false;
  let lastUnit;
  let engineReady = Promise.resolve();
  let engineError = '';
  let entryGeneration = 0;
  const computation = Tracker.autorun(() => {
    const file = Session.get('currentTdfFile');
    const number = Session.get('currentUnitNumber');
    unit = Session.get('currentTdfUnit');
    const entryKey = `${Session.get('currentTdfId')}:${number}:${Boolean(unit?.gazecalibrationsession)}:${Boolean(unit?.skeletondemosession)}:${unit?.gazeTracking === true}`;
    if (lastUnit !== entryKey) {
      initialCalibrationPending = unit?.gazeTracking === true &&
        (getGazeContext().lessonId !== String(tdfId || '') || !get(gazeState).calibrated);
      recalibrating = initialCalibrationPending;
      lastUnit = entryKey;
      engineError = '';
      const token = ++entryGeneration;
      if (unit?.gazecalibrationsession) {
        const type = resolveUnitEngineTypeForUnit(unit, 'gazeCalibration.entry');
        engineReady = initializeEngine(file, number, type).then(engine => {
          if (token === entryGeneration) setEngine(engine);
        }).catch(error => { engineError = error.message; });
      }
    }
    if (unit?.gazecalibrationsession || initialCalibrationPending) finishLaunchLoading('gaze-calibration-ready');
  });
  $: calibrationUnit = Boolean(unit?.gazecalibrationsession);
  $: skeletonDemoUnit = Boolean(unit?.skeletondemosession);
  $: enabled = unit?.gazeTracking === true && !skeletonDemoUnit;
  $: setGazeContext({ lessonId: String(tdfId || ''), unitId: Number(unitId), enabled: enabled && !calibrationUnit });
  async function completeCalibration() {
    if (calibrationUnit) {
      await engineReady;
      if (engineError) return;
      const engine = getEngine();
      if (!engine || typeof engine.completeCalibration !== 'function') throw new Error('Calibration engine is not ready');
      engine.completeCalibration();
      await unitIsFinished('Gaze calibration complete');
    }
    else {
      recalibrating = false;
      initialCalibrationPending = false;
    }
  }
  onDestroy(() => {
    entryGeneration++;
    computation.stop();
    toolsContext.destroy();
    cancelGazeCalibrationIfOpen();
    setGazeContext({ lessonId: String(tdfId || ''), unitId: Number(unitId), enabled: false });
  });
  function cancelGazeCalibrationIfOpen() {
    if (recalibrating) cancelGazeCalibration();
  }
</script>

<div class="sparc-tools-route">
<SparcToolsHost context={toolsContext} identity={toolsIdentity} toolsEnabled={sparcTools} allowed={!skeletonDemoUnit && !calibrationUnit && !initialCalibrationPending && !recalibrating} />
{#if skeletonDemoUnit}
  {#key lastUnit}
    <SkeletonDemoUnit />
  {/key}
{:else if calibrationUnit}
  {#if engineError}<p role="alert">{engineError}</p>{:else}<GazeCalibration on:complete={completeCalibration} />{/if}
{:else}
  {#if !initialCalibrationPending}
    {#key $contentSurfaceRevision}
      <ContentSurface {tdfId} {unitId} {userId} {...$$restProps} />
    {/key}
  {/if}
  {#if enabled}
    <aside class="gaze-status" aria-label="Gaze tracking">
      <span role="status">{$gazeState.status}</span>
      {#if !$gazeState.calibrated && !recalibrating}
        <button on:click={() => recalibrating = true}>Calibrate gaze</button>
      {/if}
    </aside>
    {#if recalibrating}
      <div class="calibration-panel"><GazeCalibration on:complete={completeCalibration} /></div>
    {:else}
      <GazeDot />
    {/if}
  {/if}
{/if}
</div>
<style>
  .gaze-status { position: fixed; bottom: .5rem; right: .5rem; z-index: 9998;
    padding: .3rem; background: white; color: black; border: 1px solid #555; }
  .calibration-panel { background: white; color: black; border: 1px solid #555; }
</style>
