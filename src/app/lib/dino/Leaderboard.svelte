<script lang="ts">
  // The room's leaderboard of the dino game, a bare list by the game's keys: a line a member,
  // with their place, their name and their best run here. Yours stands out in foreground, with
  // "you" by its name; a new best says so there, and has a tone behind it. Nothing in it is
  // pressed, so it has no panel and no hover.
  // `StageGame.svelte` says where it goes and which lines it has (`board.ts`, which counts on the
  // heights here).
  import ClippedTip from "$lib/components/ClippedTip.svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import type { BoardForm, BoardLine } from "./board.ts";

  let {
    form,
    lines,
    you,
    newBest,
    showed = false,
    headed = true,
    least = { lines: 0, apart: false },
    wraps = false,
  }: {
    form: BoardForm;
    lines: BoardLine[];
    /** Your member id. */
    you: string | null;
    /** The run just ended is your new best, and on the leaderboard. */
    newBest: boolean;
    /** Your line was on screen already when the new best came: it changes there, and does not arrive again. */
    showed?: boolean;
    /** The heading is seen; otherwise it is only heard. */
    headed?: boolean;
    /** It keeps the height of this many lines, however few it has, and of the gap over one set apart. */
    least?: { lines: number; apart: boolean };
    /** A long name takes more lines, where the page scrolls, rather than being cut. */
    wraps?: boolean;
  } = $props();

  const heading = $props.id();
  /** The digits of its longest place, so the names start on one line. */
  const digits = $derived(Math.max(1, ...lines.map((line) => String(line.place).length)));
  /** Two by two: the rows, and the columns, of which yours takes what your line needs before the other. */
  const rows = $derived(Math.ceil(lines.length / 2));
  const columns = $derived.by(() => {
    const others = "minmax(0, 1fr)";
    if (lines.length < 2) return others;
    const own = Math.floor(lines.findIndex((line) => line.member === you) / rows);
    return [0, 1].map((column) => (column === own ? "fit-content(62%)" : others)).join(" ");
  });
</script>

<section class={[form, { wraps }, form === "pairs" && lines.length > 2 && "wide"]} aria-labelledby={heading}>
  <h2 id={heading} class={["text-xs font-normal", !headed && "sr-only"]}>{t().room.stage.dino.leaderboard}</h2>
  <!-- With no markers a list is none to some screen readers (Safari's), unless it says so. -->
  <ol
    role="list"
    style:--rows={form === "pairs" ? rows : undefined}
    style:--columns={form === "pairs" ? columns : undefined}
    style:--digits={digits}
    style:--least={least.lines}
    class={{ gap: least.apart }}
  >
    {#each lines as line (line.member)}
      {const yours = $derived(line.member === you)}
      <li value={line.place} class={["text-sm", { yours, apart: line.apart, wraps }, yours && newBest && (showed ? "best showed" : "best arrive-fade")]}>
        <span class="place text-xs">{line.place}</span>
        <span class="who">
          {#if wraps}
            <bdi class="font-medium">{line.name}</bdi>
          {:else}
            <ClippedTip side="top">
              {#snippet trigger(props, measure)}
                <span {...props} class="name rounded-sm font-medium" {@attach measure}><bdi>{line.name}</bdi></span>
              {/snippet}
              {#snippet content()}<bdi>{line.name}</bdi>{/snippet}
            </ClippedTip>
          {/if}
          <!-- Two spans, so the words come in their own colour, not over the night's 1.5s. -->
          {#if yours && newBest}<span class="tag text-xs">· {t().room.stage.dino.newBest}</span>
          {:else if yours}<span class="tag text-xs">· {t().room.bar.youTag}</span>{/if}
        </span>
        <span class="score">{line.score}</span>
      </li>
    {/each}
  </ol>
</section>

<style>
  section {
    --width: min(22rem, 100cqw - 8px); /* the keys', but where the stage's edge would cut a new best's tone */
    width: var(--width);
  }
  section.wraps {
    --width: min(22rem, 100cqw);
  }
  .beside {
    --width: clamp(15rem, 50cqw - 13.5rem, 17rem); /* what the keys, in the middle, leave with 2.5rem between */
  }
  /* Two rows of pairs, on a phone held sideways, take the game's width there: at the keys' a long
     name left your own a letter. One row goes under the shares' panel, and is as wide. */
  .wide {
    --width: min(26rem, 100cqw - 8px);
  }
  h2 {
    margin-bottom: 0.5rem;
    color: var(--muted-text);
    transition: color var(--night);
  }
  /* One row under the shares' panel, close under it: the heading keeps it from passing for a share. */
  .pairs h2 {
    margin-bottom: 0.25rem;
  }
  ol {
    min-height: calc(var(--least) * 1.625rem);
  }
  .gap {
    min-height: calc(var(--least) * 1.625rem + 0.5rem);
  }
  .pairs ol {
    display: grid;
    grid-auto-flow: column;
    grid-template-columns: var(--columns);
    grid-template-rows: repeat(var(--rows), auto);
    column-gap: 40px; /* a score stays nearer its own name than the next member's place */
  }
  /* Its colours go over to the night with the ground under them, as the keys' do (`Stage.svelte`). */
  li {
    display: flex;
    min-height: 1.625rem;
    align-items: baseline;
    gap: 10px;
    padding-block: 2px;
    color: var(--soft);
    transition: color var(--night);
  }
  .pairs li {
    min-width: 0;
  }
  .pairs .yours {
    min-width: calc((var(--width) - 40px) / 2);
  }
  .apart {
    margin-top: 0.5rem;
  }
  .pairs .apart {
    margin-top: 0;
  }
  .place {
    flex: none;
    min-width: calc(var(--digits) * 1ch);
    color: var(--muted-text);
    font-variant-numeric: tabular-nums;
    text-align: end;
    transition: color var(--night);
  }
  .who {
    display: flex;
    min-width: 0;
    flex: 1;
    align-items: baseline;
    gap: 0.3em;
  }
  .wraps .who {
    display: block;
    overflow-wrap: anywhere;
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tag {
    flex: none;
    color: var(--dim);
    white-space: nowrap;
    transition: color var(--night);
  }
  .score {
    flex: none;
    font-variant-numeric: tabular-nums;
  }
  .yours,
  .yours .place,
  .best .tag {
    color: var(--fg);
  }
  .yours .score {
    font-weight: 500;
  }
  /* A new best arrives after the lines it joins, so it is seen to come. */
  .best {
    position: relative;
    isolation: isolate;
    animation-delay: 180ms;
    animation-fill-mode: backwards;
  }
  /* Its tone, a box of its own so that it is there with the line, not over the night's 1.5s. */
  .best::before {
    content: "";
    position: absolute;
    z-index: -1;
    border-radius: 6px;
    background: var(--raised-2);
    inset: 0 -8px;
    transition: background-color var(--night);
  }
  .showed::before {
    animation: fade-in 180ms var(--ease-out);
  }
  @media (forced-colors: active) {
    .best::before {
      border: 1px solid;
    }
  }
</style>
