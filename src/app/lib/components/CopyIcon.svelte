<script lang="ts">
  // A "Copy" button's icon, which turns to a check for the moment after a copy and back. The
  // two cross-fade in place, the one going shrinking to a quarter and blurring as the other
  // grows back (300ms, `--ease-swap`); under reduced motion they only cross-fade. Both stay
  // in the page, so the swap moves nothing around them, and the first draw shows one at rest.
  import Check from "@lucide/svelte/icons/check";
  import Copy from "@lucide/svelte/icons/copy";

  let { copied }: { copied: boolean } = $props();
</script>

<!-- `data-slot="icon"`: a button keeps its icon side's tighter padding, as for an icon of its own. -->
<span class="swap grid shrink-0 place-items-center" data-slot="icon">
  <Check class={[!copied && "gone"]} />
  <Copy class={[copied && "gone"]} />
</span>

<style>
  .swap > :global(svg) {
    grid-area: 1 / 1;
    transition-property: opacity, scale, filter;
    transition-duration: 300ms;
    transition-timing-function: var(--ease-swap);
  }
  .swap > :global(.gone) {
    opacity: 0;
    scale: 0.25;
    filter: blur(4px);
  }
  @media (prefers-reduced-motion: reduce) {
    .swap > :global(.gone) {
      scale: 1;
      filter: none;
    }
  }
</style>
