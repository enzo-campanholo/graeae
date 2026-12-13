<script lang="ts">
  // The stage: an inset panel filling the rest of the room, holding the shares you
  // watch in a grid of 1 column for one share, 2 for up to four, 3 for up to six and
  // 4 beyond. The tiles are sized from the whole stage and packed together in its
  // middle. With a share focused, that one takes the stage and the others drop to a
  // strip beneath it. With nothing to show it shows `empty`.
  //
  // A warning about the usage budget runs across its top, above the shares, which make
  // room for it.
  //
  // While the room's connection is lost the stage keeps playing what it shows, and after
  // about 3 seconds a small "Reconnecting…" sits at its top, over the pictures.
  import type { Snippet } from "svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import Mark from "../Mark.svelte";

  let {
    count,
    children,
    focused,
    strip,
    empty,
    warning,
    reconnecting = false,
  }: {
    count: number;
    /** The grid's tiles. */
    children?: Snippet;
    /** The focused share, which replaces the grid. */
    focused?: Snippet;
    /** The other watched shares, beneath the focused one. Each is an item of a list. */
    strip?: Snippet;
    empty?: Snippet;
    /** A warning across the stage's top, above the shares. */
    warning?: Snippet;
    /** The room's connection has been lost for about 3 seconds and is reconnecting. */
    reconnecting?: boolean;
  } = $props();

  const columns = $derived(count <= 1 ? 1 : count <= 4 ? 2 : count <= 6 ? 3 : 4);
  const rows = $derived(Math.ceil(count / columns));
</script>

<!-- The skip link before the bar lands here: it takes the focus for that alone, with no ring. -->
<main
  id="stage"
  tabindex="-1"
  class="bg-stage relative flex min-w-0 flex-1 flex-col gap-3 rounded-xl p-3 focus:outline-none forced-colors:border"
  aria-label={t().room.stage.label}
>
  <!-- Always in the page, so a screen reader hears the warning when it appears. -->
  <div class="grid shrink-0 empty:sr-only" role="status">{@render warning?.()}</div>
  <div class="relative min-h-0 flex-1">
    <!-- Always in the page, so a screen reader hears the note appear; pinned to the top of
         the shares area so it never overlaps a wrapped budget strip above it. -->
    <div class="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center" role="status">
      {#if reconnecting}
        <p class="note bg-raised text-soft flex h-control-sm items-center gap-2 rounded-md px-2.5 text-xs forced-colors:border">
          <Mark size="sm" loading />{t().room.stage.reconnecting}
        </p>
      {/if}
    </div>
    {#if count === 0}
      <!-- Scrolls on a stage too short for it (the room at 200% zoom), starting from its top
           rather than cut at both ends; the padding keeps a focus outline at its edge whole. -->
      <div class="grid h-full place-items-center-safe overflow-y-auto overscroll-contain p-1">{@render empty?.()}</div>
    {:else if focused}
      <div class="flex h-full flex-col gap-3">
        <div class="area min-h-0 flex-1" style:--cols={1} style:--rows={1}>
          <div class="grid h-full place-content-center">{@render focused()}</div>
        </div>
        {#if strip && count > 1}
          <!-- Overflowing, the strip scrolls under a soft fade at each end, as the bar's people do. -->
          <ul class="strip flex shrink-0 justify-center-safe gap-3 overflow-x-auto overscroll-x-contain px-4" aria-label={t().room.stage.otherShares}>
            {@render strip()}
          </ul>
        {/if}
      </div>
    {:else}
      <div class="area h-full" style:--cols={columns} style:--rows={rows}>
        <!-- Rows of `columns` tiles, the last one centred under the others when it is short. -->
        <div class="tiles mx-auto flex h-full flex-wrap content-center items-start justify-center gap-3">
          {@render children?.()}
        </div>
      </div>
    {/if}
  </div>
</main>

<style>
  .area {
    container-type: size;
  }
  /* As wide as `--cols` tiles and their gaps, so each row holds the table's number of
     tiles even when they are limited by height and more would fit. A tile's width is
     worked out in StageTile.svelte the same way, at the 16:9 every tile has today; 1px
     spares the rounding. */
  .tiles {
    max-width: calc(
      var(--cols) *
        min(
          (100cqw - (var(--cols) - 1) * 12px) / var(--cols),
          ((100cqh - (var(--rows) - 1) * 12px) / var(--rows) - var(--caption)) * 16 / 9
        ) +
        (var(--cols) - 1) * 12px + 1px
    );
  }
  .strip {
    mask-image: linear-gradient(to right, transparent, #000 16px, #000 calc(100% - 16px), transparent);
  }
  /* Arrives as the screen notice does: 180ms, rising 4px. */
  .note {
    box-shadow: var(--lift);
    animation: arrive 180ms var(--ease-out);
  }
  @keyframes arrive {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .note {
      animation: none;
    }
  }
</style>
