<script lang="ts">
  // The dino game on the empty stage, in place of its choices: the game as wide as the stage,
  // up to twice its own size, and under it its keys, drawn as the real ones lie (Esc at the
  // left, Space, the arrow at the right) with what each does beneath.
  // Escape, or a press of Close, brings the choices back. Someone else's share going live does
  // not end a run: once it is over, the shares to watch come under the keys (`shares`).
  //
  // Loaded when it is first opened (`Room.svelte`), so the room's own code does not carry it.
  import ArrowDown from "@lucide/svelte/icons/arrow-down";
  import type { Snippet } from "svelte";
  import KeyCap from "$lib/components/KeyCap.svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import { theme } from "$lib/theme.svelte.js";
  import DinoGame from "./DinoGame.svelte";

  let {
    active,
    shares,
    onnight,
    onclose,
  }: {
    /** The room is on screen, with nothing over it or asking; otherwise the game waits, and its keys with it. */
    active: boolean;
    /** The shares others have live, to watch, shown while no run is on. */
    shares?: Snippet;
    /** The game's night came or went: the stage takes the other theme for it. */
    onnight?: (night: boolean) => void;
    onclose: () => void;
  } = $props();

  let over = $state(false);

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
     not move it; where there are too many for that, it gives way upwards, then the stage scrolls. -->
<div class="arrive-fade grid h-full w-full grid-rows-[minmax(0,2fr)_auto_minmax(min-content,3fr)] justify-items-center">
  <div class="row-start-2 w-full max-w-[1200px]">
    <DinoGame label={t().room.stage.dino.label} dark={theme.dark} held={!active} {onnight} onover={(value) => (over = value)} />
  </div>
  <div class="row-start-3 grid content-start justify-items-center gap-6 pt-8 pb-2">
    <div class="keys text-muted-foreground text-xs">
      <button type="button" aria-label={t().common.close} aria-keyshortcuts="Escape" onclick={onclose}>
        <KeyCap size="lg" codes={["Escape"]}>Esc</KeyCap>{t().common.close}
      </button>
      <span><KeyCap size="lg" codes={["Space", "ArrowUp"]}>{t().room.stage.dino.space}</KeyCap>{t().room.stage.dino.jump}</span>
      <span><KeyCap size="lg" codes={["ArrowDown"]}><ArrowDown class="size-icon-xs" /><span class="sr-only">{t().room.stage.dino.down}</span></KeyCap>{t().room.stage.dino.duck}</span>
    </div>
    {#if over && shares}<div class="arrive-grow">{@render shares()}</div>{/if}
  </div>
</div>

<style>
  .keys {
    display: grid;
    width: min(22rem, 100cqw);
    grid-template-columns: 3.5rem 1fr 3.5rem;
    gap: 8px;
    text-align: center;
    /* Its words go over to the night with the ground under them (`Stage.svelte`). */
    --cap-fade: 1.5s;
    transition: color var(--cap-fade) cubic-bezier(0.65, 0.05, 0.36, 1);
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
      color: var(--fg);
    }
  }
  button:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 4px;
  }
</style>
