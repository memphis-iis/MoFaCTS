<script>
  import { onDestroy } from 'svelte';
  import SparcAutoTutorProgress from './SparcAutoTutorProgress.svelte';
  import SparcToolsPanel from './SparcToolsPanel.svelte';
  export let context;
  export let identity = '';
  export let allowed = true;
  export let toolsEnabled = false;
  const presentation = context.presentation;
  let stack;
  function trackClearance(element) {
    const route = element.parentElement;
    const measure = () => route.style.setProperty('--lesson-tools-clearance', `${element.hidden ? 0 : element.getBoundingClientRect().height}px`);
    const observer = new ResizeObserver(measure); observer.observe(element); measure();
    return { destroy() { observer.disconnect(); route.style.removeProperty('--lesson-tools-clearance'); } };
  }
  $: active = Boolean(identity && allowed && $presentation);
  $: showTools = Boolean(toolsEnabled || $presentation?.simulator);
  $: visible = active && Boolean(showTools || $presentation?.progress);
  $: context.element.set(stack ?? null);
  onDestroy(() => context.element.set(null));
</script>

<div class="sparc-tools-stack" bind:this={stack} use:trackClearance hidden={!visible} inert={!visible}>
  {#if $presentation?.progress}
    {#key $presentation.scope}<SparcAutoTutorProgress snapshot={$presentation.progress} />{/key}
  {/if}
  {#key identity}
    <div hidden={!showTools} inert={!showTools}>
      <SparcToolsPanel visible={active && showTools} {toolsEnabled} simulator={$presentation?.simulator} />
    </div>
  {/key}
</div>
