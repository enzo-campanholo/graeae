<script lang="ts">
  // The stage: an inset panel filling the rest of the room, holding the shares you
  // watch in a grid of 1 column for one share, 2 for up to four, 3 for up to six and
  // 4 beyond (fewer where the tiles would be too narrow for their controls). The tiles are
  // sized from the whole stage and packed together in its middle. With a share focused,
  // that one takes the stage and the others drop to a strip beneath it. With nothing to
  // show it shows `empty`.
  //
  // A warning about the usage budget runs across its top, above the shares, which make
  // room for it.
  //
  // While the room's connection is lost the stage keeps playing what it shows, and after
  // about 3 seconds a small "Reconnecting…" sits at its top, over the pictures.
  import type { Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { t } from "$lib/i18n/index.svelte.js";
  import { scrollEdges } from "$lib/scroll-edges.js";
  import Mark from "../Mark.svelte";

  let {
    count,
    children,
    focused,
    strip,
    empty,
    warning,
    reconnecting = false,
    look,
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
    /**
     * The dino game is on: "same" in the page's theme, or the other theme, on the stage alone,
     * for the game's night. The ground goes from one to the other as the game's own does.
     */
    look?: "same" | "light" | "dark";
  } = $props();

  // The table's columns, unless they would make a tile narrower than its controls need: then as
  // many as leave each tile that wide (the stage zoomed to 200%, or narrow beside the bar).
  // Where even those rows are too tall for the stage, the tiles fill their column instead and
  // the grid scrolls, under a fade at each edge with more beyond it, so a tile's controls are
  // never cut off by its picture. Scrolling, it keeps its scrollbar's gutter, so a scrollbar
  // that takes room cannot drop a column a frame after it appears.
  /** The gap between tiles. */
  const GAP = 12;
  /**
   * The narrowest a tile in the grid may be (160px at a 16px root): its picture still holds its
   * controls (mute, "hear only", Focus, Fullscreen and Stop), wrapped in two rows.
   */
  const MIN_TILE_REM = 10;
  const table = $derived(count <= 1 ? 1 : count <= 4 ? 2 : count <= 6 ? 3 : 4);
  let area = $state<{ width: number; height: number; gutter: number; min: number; caption: number } | null>(null);
  const fit = $derived.by(() => {
    if (!area) return { columns: table, scroll: false };
    const { width, height, gutter, min, caption } = area;
    const most = (width: number) => Math.max(1, Math.min(table, Math.floor((width + GAP) / (min + GAP))));
    const columns = most(width);
    const rows = Math.ceil(count / columns);
    const across = (width - (columns - 1) * GAP) / columns;
    const down = (((height - (rows - 1) * GAP) / rows - caption) * 16) / 9;
    const scroll = down < min && across > down;
    // Scrolling, the scrollbar's gutter is no room for tiles; fewer columns only make the
    // rows taller still, so the grid scrolls all the same.
    return { columns: scroll ? most(width - gutter) : columns, scroll };
  });
  const columns = $derived(fit.columns);
  const rows = $derived(Math.ceil(count / columns));

  /**
   * Keeps `area` to the grid's size, the width a scrollbar's gutter takes, the root's font size
   * and the caption's height. The size is its border box, which the gutter, coming and going
   * with the scrolling it decides, does not change: so the columns are right in the frame the
   * grid starts to scroll, and the observer never sees the size it set (a "ResizeObserver loop"
   * error). The gutter is measured on a hidden box styled as the grid is when it scrolls (its
   * gutter kept whether or not a scrollbar shows), at each resize, as a zoom changes it. The box
   * goes in the body, not the grid, so the scroll fade's observer of the grid's children never
   * re-observes the grid mid-delivery (which Firefox would report as that error).
   */
  const measured: Attachment<HTMLElement> = (element) => {
    const read = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const caption = getComputedStyle(element).getPropertyValue("--caption").trim();
      const probe = document.createElement("div");
      probe.style.cssText = "position: absolute; visibility: hidden; inline-size: 100px; block-size: 50px; overflow-y: auto; scrollbar-gutter: stable";
      document.body.append(probe);
      const gutter = probe.offsetWidth - probe.clientWidth;
      probe.remove();
      area = {
        width: element.offsetWidth,
        height: element.offsetHeight,
        gutter,
        min: MIN_TILE_REM * rem,
        caption: parseFloat(caption) * (caption.endsWith("rem") ? rem : 1),
      };
    };
    read();
    const sizes = new ResizeObserver(read);
    sizes.observe(element, { box: "border-box" });
    return () => sizes.disconnect();
  };
</script>

<!-- The skip link before the bar lands here: it takes the focus for that alone, with no ring. -->
<main
  id="stage"
  tabindex="-1"
  class={[
    "bg-stage text-fg relative flex min-w-0 flex-1 flex-col gap-3 rounded-xl p-3 focus:outline-none forced-colors:border",
    look && "playing",
    look !== "same" && look,
  ]}
  aria-label={t().room.stage.label}
>
  <!-- Always in the page, so a screen reader hears the warning when it appears. -->
  <div class="grid shrink-0 empty:sr-only" role="status">{@render warning?.()}</div>
  <div class="relative min-h-0 flex-1">
    <!-- Always in the page, so a screen reader hears the note appear; pinned to the top of
         the shares area so it never overlaps a wrapped budget strip above it. -->
    <div class="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center" role="status">
      {#if reconnecting}
        <!-- Arrives settling 4px down from above, as things at the top of the stage do. -->
        <p class="note arrive-down bg-raised text-soft flex h-control-sm items-center gap-2 rounded-md px-2.5 text-xs forced-colors:border">
          <Mark size="sm" loading />{t().room.stage.reconnecting}
        </p>
      {/if}
    </div>
    {#if count === 0}
      <!-- Scrolls on a stage too short for it (many live shares to choose from, or the room at
           200% zoom), starting from its top rather than cut at both ends, under a fade at each
           edge with more beyond it; the padding keeps a focus outline at its edge whole. A
           container, so a panel under the share buttons (FootPanel.svelte) keeps within its width.
           While "Reconnecting…" shows, 40px above and below keep what it holds from under the
           note, still centred where there is room. -->
      <div
        class={["@container scroll-fade grid h-full place-items-center-safe overflow-y-auto overscroll-contain p-1", reconnecting && "py-10"]}
        style:scroll-padding-top={reconnecting ? "2.5rem" : undefined}
        {@attach scrollEdges}
      >
        {@render empty?.()}
      </div>
    {:else if focused}
      <div class="flex h-full flex-col gap-3">
        <div class="area min-h-0 flex-1" style:--cols={1} style:--rows={1}>
          <div class="grid h-full place-content-center">{@render focused()}</div>
        </div>
        {#if strip && count > 1}
          <!-- Overflowing, the strip scrolls under a soft fade at each end with more beyond it, as
               the bar's people do. -->
          <ul class="scroll-fade-inline flex shrink-0 justify-center-safe gap-3 overflow-x-auto overscroll-x-contain px-4" aria-label={t().room.stage.otherShares} {@attach scrollEdges}>
            {@render strip()}
          </ul>
        {/if}
      </div>
    {:else}
      <div
        class={["area h-full", fit.scroll && "scroll-fade overflow-y-auto overscroll-contain [scrollbar-gutter:stable]", fit.scroll && reconnecting && "pt-10"]}
        style:--cols={columns}
        style:--rows={rows}
        style:--scrolling={fit.scroll ? 1 : 0}
        style:scroll-padding-top={fit.scroll && reconnecting ? "2.5rem" : undefined}
        {@attach measured}
        {@attach scrollEdges}
      >
        <!-- Rows of `columns` tiles, the last one centred under the others when it is short. A grid
             that scrolls starts from its top, so while "Reconnecting…" shows it starts 40px
             down, its top row's controls clear of the note. -->
        <div class="tiles mx-auto flex min-h-full flex-wrap content-center items-start justify-center gap-3">
          {@render children?.()}
        </div>
      </div>
    {/if}
  </div>
</main>

<style>
  .playing {
    transition: background-color 1.5s cubic-bezier(0.65, 0.05, 0.36, 1);
  }
  .area {
    container-type: size;
  }
  /* As wide as `--cols` tiles and their gaps, so each row holds the table's number of
     tiles even when they are limited by height and more would fit. A tile's width is
     worked out in StageTile.svelte the same way, at the 16:9 every tile has today; 1px
     spares the rounding. While the grid scrolls (`--scrolling` 1), the height sets no limit. */
  .tiles {
    max-width: calc(
      var(--cols) *
        min(
          (100cqw - (var(--cols) - 1) * 12px) / var(--cols),
          max(((100cqh - (var(--rows) - 1) * 12px) / var(--rows) - var(--caption)) * 16 / 9, var(--scrolling, 0) * 100cqw)
        ) +
        (var(--cols) - 1) * 12px + 1px
    );
  }
  .note {
    box-shadow: var(--lift);
  }
</style>
