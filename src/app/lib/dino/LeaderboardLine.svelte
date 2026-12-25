<script lang="ts">
  // A line of the dino game's leaderboard. It is drawn, on cells that are each a whole number of
  // the screen's pixels; a screen reader has its words instead. A name the lettering cannot draw
  // is written in the app's own face, as its member typed it, and the dots start after it.
  import type { Attachment } from "svelte/attachments";
  import ClippedTip from "$lib/components/ClippedTip.svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import type { BoardFit, BoardLine } from "./board.ts";
  import { ARROW, LETTER, lettersOf, nameIn, pathOf, PITCH } from "./lettering.ts";

  let {
    fit,
    line,
    place,
    nameAt,
    yours,
  }: {
    fit: BoardFit;
    line: BoardLine;
    /** Its place, in words ("3rd"). */
    place: string;
    /** The letter place its name starts at. */
    nameAt: number;
    /** Given its element when it is your own; false when it is not. */
    yours: Attachment<HTMLElement> | false;
  } = $props();

  /** As the game writes them: five digits, or six. */
  const score = $derived(String(line.score).padStart(5, "0"));
  const scoreAt = $derived(fit.letters - score.length);
  /** The letters a name may have, with a dot between it and the score. */
  const room = $derived(Math.max(1, scoreAt - 1 - nameAt));
  const drawn = $derived(nameIn(line.name, room));
  /** In pixels, of a name that is written. */
  let written = $state(0);
  const width = (letters: number) => (letters * PITCH - (PITCH - LETTER)) * fit.cell;
  const dotsAt = $derived(nameAt + (drawn ? drawn.letters.length : Math.min(room, Math.ceil(written / (PITCH * fit.cell)))));
  const dots = $derived(pathOf(lettersOf(".".repeat(Math.max(0, scoreAt - dotsAt)))!, dotsAt));
  const words = $derived(
    (yours ? pathOf([ARROW], -fit.hang / PITCH) : "") +
      pathOf(lettersOf(place) ?? [], 0) +
      pathOf(drawn?.letters ?? [], nameAt) +
      pathOf(lettersOf(score)!, scoreAt),
  );
</script>

<li class={{ yours }} {@attach yours}>
  <svg aria-hidden="true" width={width(fit.letters)} height={LETTER * fit.cell} viewBox="0 0 {fit.letters * PITCH - (PITCH - LETTER)} {LETTER}">
    <path class="dots" d={dots} /><path d={words} />
  </svg>
  <span class="sr-only">{place}</span>
  <ClippedTip side="top" cut={drawn?.cut} taps>
    {#snippet trigger(props, measure)}
      {#if drawn}
        <span {...props} class="name rounded-sm" style:left="{nameAt * PITCH * fit.cell}px" style:width="{width(drawn.letters.length)}px">
          <bdi class="sr-only">{line.name}</bdi>
        </span>
      {:else}
        <!-- `dir`, so that what is cut of a name written from the right is its end. -->
        <span
          {...props}
          class="name written rounded-sm font-medium"
          dir="auto"
          style:left="{nameAt * PITCH * fit.cell}px"
          style:top="{fit.cell / 2}px"
          style:max-width="{width(room)}px"
          style:font-size="{PITCH * fit.cell}px"
          bind:offsetWidth={written}
          {@attach measure}>{line.name}</span
        >
      {/if}
    {/snippet}
    {#snippet content()}<bdi>{line.name}</bdi>{/snippet}
  </ClippedTip>
  <span class="sr-only">{#if yours}· {t().room.bar.youTag}{/if} {line.score}</span>
</li>

<style>
  /* Its colours go over to the night with the ground under them, as the keys' do (`Stage.svelte`). */
  li {
    position: relative;
    display: flex;
    align-items: center;
    color: var(--muted-text);
    transition: color var(--night);
  }
  .yours {
    color: var(--fg);
  }
  svg {
    overflow: visible; /* the marks over and under the letters, and the arrow */
    fill: currentColor;
    shape-rendering: crispEdges;
  }
  .dots {
    opacity: 0.4;
  }
  .name {
    position: absolute;
    height: 100%;
  }
  .written {
    overflow: hidden;
    align-content: center;
    line-height: 1.5;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
