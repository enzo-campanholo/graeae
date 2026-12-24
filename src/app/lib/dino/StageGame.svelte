<script lang="ts">
  // The dino game on the empty stage, in place of its choices: the game as wide as the stage,
  // up to twice its own size, and under it its keys, drawn as the real ones lie (Esc at the
  // left, Space, the arrow at the right) with what each does beneath.
  // Escape, or a press of Close, brings the choices back. Someone else's share going live does
  // not end a run: once it is over, the shares to watch come under the keys (`shares`).
  //
  // Once a run is over the room's leaderboard comes beside the keys, or under them and the
  // shares where the stage is too narrow (`board.ts`), and goes with the next run. It keeps its
  // place meanwhile, so nothing moves as it comes or goes.
  //
  // Loaded when it is first opened (`Room.svelte`), so the room's own code does not carry it.
  import ArrowDown from "@lucide/svelte/icons/arrow-down";
  import { untrack, type Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { narrow } from "$lib/abilities.svelte.js";
  import { Announcer } from "$lib/announce.svelte.js";
  import KeyCap from "$lib/components/KeyCap.svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import { theme } from "$lib/theme.svelte.js";
  import { boardFit, boardLines, type BoardEntry, type BoardForm } from "./board.ts";
  import DinoGame from "./DinoGame.svelte";
  import Leaderboard from "./Leaderboard.svelte";

  let {
    active,
    shares,
    leaderboard,
    you,
    onended,
    onnight,
    onclose,
  }: {
    /** The room is on screen, with nothing over it or asking; otherwise the game waits, and its keys with it. */
    active: boolean;
    /** The shares others have live, to watch, shown while no run is on. */
    shares?: Snippet;
    /** The room's leaderboard as the instance has said it, first place first. */
    leaderboard: BoardEntry[];
    /** Your member id. */
    you: string | null;
    /** A run ended with this score: whether it is your new best in the room, as far as this tab knows. */
    onended: (score: number) => boolean;
    /** The game's night came or went: the stage takes the other theme for it. */
    onnight?: (night: boolean) => void;
    onclose: () => void;
  } = $props();

  /** The run just ended; null while one is on. */
  let run = $state.raw<{ score: number; best: boolean } | null>(null);
  const over = $derived(run !== null);
  const yours = $derived(leaderboard.find((entry) => entry.member === you));
  /** The run just ended is your new best, and the instance has put it on the leaderboard. */
  const newBest = $derived(!!run?.best && yours?.score === run.score);

  // A new best takes a round trip to be on the leaderboard. Until then the board is held unseen,
  // so your old line does not show only to give way to the new one; but not for long, as no
  // answer comes while the connection is lost.
  const HOLD_MS = 300;
  /** The run that was held for as long as that, and whether your old line showed then. */
  let held = $state.raw<{ run: typeof run; showed: boolean } | null>(null);
  const heldOut = $derived(run !== null && held?.run === run);
  const shown = $derived(run !== null && (!run.best || heldOut || (yours !== undefined && yours.score >= run.score)));
  $effect(() => {
    if (!run || shown) return;
    const holding = setTimeout(() => (held = { run, showed: yours !== undefined }), HOLD_MS);
    return () => clearTimeout(holding);
  });

  // A screen reader hears the end of a run: with your place, once the instance has answered a
  // new best, or without it when no answer comes in a second (the connection is lost). An answer
  // that comes later, the run still the last, is heard as well. Then nothing more is said of the
  // run, though another device of yours may do better meanwhile.
  const said = new Announcer();
  /** The run nothing more is to be said of. */
  let told: typeof run = null;
  $effect(() => {
    if (!run || run === told) return;
    const { score, best } = run;
    const tell = () =>
      untrack(() => {
        // A line lower than the run is one the instance has yet to bring up to date.
        const line = yours && yours.score >= score ? { score: yours.score, place: leaderboard.indexOf(yours) + 1, of: leaderboard.length } : null;
        said.say(t().room.stage.dino.over(score, best && (!line || newBest), line));
      });
    if (!best || newBest) {
      told = run;
      return tell();
    }
    const unanswered = setTimeout(tell, 1_000);
    return () => clearTimeout(unanswered);
  });

  let stage = $state.raw<{ width: number; height: number; rem: number } | null>(null);
  let keys = $state(0);
  let offered = $state(0);
  /** What the stage has inside it for the game and all that goes with it: the size of what scrolls, not of what it holds. */
  const measured: Attachment<HTMLElement> = (element) => {
    const scroller = element.parentElement!;
    const read = () => {
      const { paddingInlineStart, paddingInlineEnd, paddingTop, paddingBottom } = getComputedStyle(scroller);
      stage = {
        width: scroller.clientWidth - parseFloat(paddingInlineStart) - parseFloat(paddingInlineEnd),
        height: scroller.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom),
        rem: parseFloat(getComputedStyle(document.documentElement).fontSize),
      };
    };
    read();
    const sizes = new ResizeObserver(read);
    sizes.observe(scroller);
    return () => sizes.disconnect();
  };
  const fit = $derived(stage && boardFit({ ...stage, keys, shares: over && shares ? offered : 0, narrow: narrow.current }));
  const lines = $derived(fit ? boardLines(leaderboard, you, fit) : []);
  /**
   * The lines the page keeps room for under the keys of an upright phone, where the bar is under
   * the stage: with one more for you while you have none, and the gap over yours where some are
   * left out, so no run of yours moves it.
   */
  const entries = $derived(leaderboard.length + (yours ? 0 : 1));
  const least = $derived(narrow.current && fit ? { lines: Math.min(fit.lines, entries), apart: entries > fit.lines } : undefined);

  // Back from what was over it, the focus is on what opened that, whose Space and arrows would
  // be its own: the game takes them again, once the focus has been given back.
  let waited = false;
  $effect(() => {
    if (!active) waited = true;
    else if (waited) {
      waited = false;
      const frame = requestAnimationFrame(() => document.getElementById("stage")?.focus({ preventScroll: true }));
      return () => cancelAnimationFrame(frame);
    }
  });

  // Heard before anything else hears it, while `active` still says what the press found: one
  // that closes an overlay, a menu or a panel leaves the game, and a tooltip left open under the
  // pointer, which takes an Escape for itself, does not keep the game open.
  function onkeydowncapture(event: KeyboardEvent) {
    if (event.key !== "Escape" || !active) return;
    if (event.target instanceof Element && event.target.closest("[role=menu], [role=dialog]")) return;
    onclose();
  }
</script>

<svelte:window {onkeydowncapture} />

<!-- The game a little above the middle, so the shares that come under the keys have room and do
     not move it; where there are too many for that, it gives way upwards, then the stage scrolls.
     On a stage too short for a leaderboard under it there (`fit.atTop`), it starts at the top. -->
<div
  class={["arrive-fade flex h-full w-full flex-col items-center", !fit?.atTop && "before:flex-[2_1_0px]"]}
  {@attach measured}
>
  <div class="w-full max-w-[1200px] shrink-0">
    <DinoGame label={t().room.stage.dino.label} dark={theme.dark} held={!active} {onnight} onover={(score) => (run = score === null ? null : { score, best: onended(score) })} />
  </div>
  <div class="relative w-full max-w-[1200px] flex-[3_0_0px]">
    <p class="sr-only" role="status">{said.text}</p>
    <div class="grid content-start justify-items-center gap-6 pt-8 pb-2">
      <div class="keys text-muted-foreground text-xs" bind:offsetHeight={keys}>
        <button type="button" aria-label={t().common.close} aria-keyshortcuts="Escape" onclick={onclose}>
          <KeyCap size="lg" codes={["Escape"]}>Esc</KeyCap>{t().common.close}
        </button>
        <span><KeyCap size="lg" codes={["Space", "ArrowUp"]}>{t().room.stage.dino.space}</KeyCap>{t().room.stage.dino.jump}</span>
        <span><KeyCap size="lg" codes={["ArrowDown"]}><ArrowDown class="size-icon-xs" /><span class="sr-only">{t().room.stage.dino.down}</span></KeyCap>{t().room.stage.dino.duck}</span>
      </div>
      {#if over && shares}<div class="arrive-grow" bind:offsetHeight={offered}>{@render shares()}</div>{/if}
      {#if fit?.form && fit.form !== "beside"}{@render board(fit.form)}{/if}
    </div>
    <!-- Its scores end where the game's own score does. -->
    {#if fit?.form === "beside"}<div class="absolute end-[2%] top-8">{@render board(fit.form)}</div>{/if}
  </div>
</div>

{#snippet board(form: BoardForm)}
  <!-- Under its heading, one row goes 12px under the shares' panel, not the 24px between the rest. -->
  <div class={[shown && lines.length > 0 ? "arrive-fade" : "invisible", form === "pairs" && fit?.headed && "-mt-3"]}>
    <Leaderboard {form} {lines} {you} {newBest} showed={heldOut && held!.showed} headed={fit?.headed} {least} wraps={narrow.current} />
  </div>
{/snippet}

<style>
  .keys {
    display: grid;
    width: min(22rem, 100cqw);
    grid-template-columns: 3.5rem 1fr 3.5rem;
    gap: 8px;
    text-align: center;
    /* Its words go over to the night with the ground under them (`Stage.svelte`). */
    --cap-fade: var(--night);
    transition: color var(--night);
  }
  .keys > * {
    display: grid;
    min-width: 0;
    justify-items: center;
    gap: 6px;
    border-radius: 8px;
  }
  @media (hover: hover) {
    button:hover {
      --cap-name: var(--fg);
      color: var(--fg);
      transition: color 150ms;
    }
  }
</style>
