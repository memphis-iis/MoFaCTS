<script>
  import { onMount } from 'svelte';

  export let onSelect;
  export let selectionLabel;
  export let selected = undefined;

  let frame;
  let content;
  let visible = false;
  let transform = 'scale(0)';

  onMount(() => {
    function measure(width, height) {
      const w = Math.max(content.offsetWidth, content.scrollWidth);
      const h = Math.max(content.offsetHeight, content.scrollHeight);
      return { w, h, scale: Math.min(1, width / w, height / h), layout: content.style.width };
    }

    function fit() {
      if (!visible || !content.childElementCount) return;
      const style = getComputedStyle(frame);
      const left = parseFloat(style.paddingLeft);
      const top = parseFloat(style.paddingTop);
      const width = frame.clientWidth - left - parseFloat(style.paddingRight);
      const height = frame.clientHeight - top - parseFloat(style.paddingBottom);
      if (width <= 0 || height <= 0) return;

      // Start at the theme's reading width. When there is spare vertical
      // space, wrap into a narrower column before shrinking the whole preview.
      content.style.removeProperty('width');
      let best = measure(width, height);
      let low = Math.ceil(width);
      let high = content.offsetWidth;
      if (best.w * height > best.h * width) {
        while (low < high && best.scale < 1) {
          const mid = Math.floor((low + high) / 2);
          content.style.width = mid + 'px';
          const candidate = measure(width, height);
          if (candidate.scale > best.scale) best = candidate;
          if (candidate.w * height > candidate.h * width) high = mid;
          else low = mid + 1;
        }
      }
      content.style.width = best.layout;
      const { w, h, scale } = best;
      const x = left + (width - w * scale) / 2;
      const y = top + (height - h * scale) / 2;
      transform = `translate(${x}px, ${y}px) scale(${scale})`;
    }

    let pending;
    const sizeObserver = new ResizeObserver(() => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(fit);
    });
    sizeObserver.observe(frame);
    sizeObserver.observe(content);
    const visibilityObserver = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        visible = true;
        visibilityObserver.disconnect();
      }
    }, { rootMargin: '200px' });
    visibilityObserver.observe(frame);
    return () => { cancelAnimationFrame(pending); sizeObserver.disconnect(); visibilityObserver.disconnect(); };
  });
</script>

<div class="sparc-library-thumbnail" bind:this={frame}>
  <div class="sparc-library-thumbnail-content sparc-library-thumbnail-miniature" bind:this={content} style:transform aria-hidden="true" inert>
    {#if visible}<slot />{/if}
  </div>
  <button type="button" class="sparc-library-thumbnail-select" aria-label={selectionLabel} aria-pressed={selected} on:click={onSelect}></button>
</div>
