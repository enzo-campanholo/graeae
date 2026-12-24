<script lang="ts">
  // The room's leaderboard of the dino game, a bare list by the game's keys: a line a member,
  // with their place, their name and their best run here. Yours stands out in foreground, with
  // "you" or "new best" by its name. Nothing in it is pressed, so it has no panel and no hover.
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
    least = { lines: 0, apart: false },
    wraps = false,
  }: {
    form: BoardForm;
    lines: BoardLine[];
    /** Your member id. */
    you: string | null;
    /** The run just ended is your new best, and on the leaderboard. */
    newBest: boolean;
    /** It keeps the height of this many lines, however few it has, and of the gap over one set apart. */
    least?: { lines: number; apart: boolean };
    /** A long name takes more lines, where the page scrolls, rather than being cut. */
    wraps?: boolean;
  } = $props();

  const heading = $props.id();
  /** The digits of its longest place, so the names start on one line. */
  const digits = $derived(Math.max(1, ...lines.map((line) => String(line.place).length)));
</script>

<section class={[form, form === "pairs" && lines.length > 2 && "wide"]} aria-labelledby={heading}>
  <h2 id={heading} class={["text-xs font-normal", form === "pairs" && "sr-only"]}>{t().room.stage.dino.leaderboard}</h2>
  <!-- With no markers a list is none to some screen readers (Safari's), unless it says so. -->
  <ol
    role="list"
    style:--rows={form === "pairs" ? Math.ceil(lines.length / 2) : undefined}
    style:--digits={digits}
    style:--least={least.lines}
    class={{ gap: least.apart }}
  >
    {#each lines as line (line.member)}
      {const yours = $derived(line.member === you)}
      <li value={line.place} class={["text-sm", { yours, apart: line.apart, wraps }, yours && newBest && "best arrive-fade"]}>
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
    width: min(22rem, 100cqw); /* the keys' */
  }
  .beside {
    width: 15rem;
  }
  /* Two rows of pairs, on a phone held sideways, take the game's width there: at the keys' a long
     name left your own a letter. One row goes under the shares' panel, and is as wide. */
  .wide {
    width: min(26rem, 100cqw);
  }
  h2 {
    margin-bottom: 0.5rem;
    color: var(--muted-text);
    transition: color var(--night);
  }
  ol {
    min-height: calc(var(--least) * 1.625rem);
  }
  .gap {
    min-height: calc(var(--least) * 1.625rem + 0.5rem);
  }
  .pairs ol {
    display: grid;
    grid-auto-columns: minmax(0, auto); /* a column with less to say leaves the other more */
    grid-auto-flow: column;
    grid-template-rows: repeat(var(--rows), auto);
    column-gap: 24px;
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
    animation-delay: 180ms;
    animation-fill-mode: backwards;
  }
</style>
