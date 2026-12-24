<script lang="ts">
  // The room's leaderboard of the dino game, in the game's own lettering (`lettering.ts`): a line
  // a member, with their place, their name and their best run here, in one column or two. Yours is
  // in foreground, with an arrow by it.
  // `StageGame.svelte` says where it goes; `board.ts`, how large it is and which lines it has.
  import { t } from "$lib/i18n/index.svelte.js";
  import { COLUMN_GAP, type BoardFit, type BoardLine } from "./board.ts";
  import LeaderboardLine from "./LeaderboardLine.svelte";

  let {
    fit,
    lines,
    you,
    newBest,
    least = 0,
  }: {
    fit: BoardFit;
    lines: BoardLine[];
    /** Your member id. */
    you: string | null;
    /** The run just ended is your new best, and on the leaderboard: your line flashes. */
    newBest: boolean;
    /** It keeps the height of this many lines, however few it has. */
    least?: number;
  } = $props();

  const heading = $props.id();
  const places = $derived(lines.map((line) => t().room.stage.dino.place(line.place)));
  /** Where the names of the column of the `i`th line start, clear of its longest place. */
  const nameAt = (i: number) => {
    const first = i - (i % fit.rows);
    return 1 + Math.max(...places.slice(first, first + fit.rows).map((place) => place.length));
  };
</script>

<section aria-labelledby={heading} style:padding-inline="{fit.before * fit.cell}px {fit.after * fit.cell}px">
  <h2 id={heading} class="sr-only">{t().room.stage.dino.leaderboard}</h2>
  <!-- With no markers a list is none to some screen readers (Safari's), unless it says so. -->
  <ol
    role="list"
    style:grid-template-rows="repeat({Math.min(fit.rows, lines.length)}, {fit.line}rem)"
    style:column-gap="{COLUMN_GAP * fit.cell}px"
    style:min-height="{least * fit.line}rem"
  >
    {#each lines as line, i (line.member)}
      {const yours = $derived(line.member === you)}
      <LeaderboardLine {fit} {line} place={places[i]!} nameAt={nameAt(i)} {yours} flashes={yours && newBest} />
    {/each}
  </ol>
</section>

<style>
  /* What a line is drawn in is larger than the line (`LeaderboardLine.svelte`), and is cut here,
     clear of the arrow and of the highest marks. */
  section {
    margin-block: -8px;
    padding-block: 8px;
    overflow: clip;
  }
  ol {
    display: grid;
    align-content: start;
    grid-auto-flow: column;
  }
</style>
