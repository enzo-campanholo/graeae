<script lang="ts">
  // One watched share on the stage: the picture at its own shape, with the member's
  // name and the kind of share beneath it. In the grid, and as the focused share, it is
  // as wide as its column allows or as tall as its row allows, whichever is less; in the
  // strip beneath a focused share it is a small, fixed height, and a click on it focuses
  // it. Its controls sit on the picture's corner and show while the pointer is on the
  // tile or a control has the keyboard's focus. Where the pointer cannot hover, a tap on the
  // picture shows them, and another, or about 3 seconds without a press, hides them; in the
  // strip there are none. Any tile can go fullscreen, from its button or a double-click on the
  // picture; where the browser has no fullscreen for elements, the same button fills the window
  // with the picture instead, and Escape leaves as well. A share that goes out at two qualities has
  // the viewer's choice of quality among its controls, and its caption carries a small
  // "720p" mark while it arrives at the lower quality. A share with screen audio leads its
  // controls with what the viewer hears of it: mute, volume and "hear only this one".
  import EyeOff from "@lucide/svelte/icons/eye-off";
  import LayoutGrid from "@lucide/svelte/icons/layout-grid";
  import LayoutPanelTop from "@lucide/svelte/icons/layout-panel-top";
  import Maximize from "@lucide/svelte/icons/maximize";
  import Minimize from "@lucide/svelte/icons/minimize";
  import { untrack, type Snippet } from "svelte";
  import { t, textOf } from "$lib/i18n/index.svelte.js";
  import { noHover, showsAlone } from "$lib/abilities.svelte.js";
  import type { ShareKind } from "$lib/share.js";
  import type { QualityChoice as Quality } from "../../../../shared/socket/index.ts";
  import IconButton from "../IconButton.svelte";
  import QualityChoice from "./QualityChoice.svelte";
  import ShareAudio from "./ShareAudio.svelte";

  let {
    name,
    kind,
    videoOnly = false,
    audio = null,
    quality = null,
    lower = false,
    aspect = 16 / 9,
    place = "grid",
    tile,
    drawn,
    onstop,
    onfocus,
    onunfocus,
    claim = false,
    onclaimed,
    children,
  }: {
    name: string;
    kind: ShareKind;
    /** A screen share with no screen audio: its caption says "video only". */
    videoOnly?: boolean;
    /** A share with screen audio: what this tab hears of it, and how to change that. Null for none. */
    audio?: {
      volume: number;
      muted: boolean;
      only: boolean | null;
      onvolume: (volume: number) => void;
      onmute: (muted: boolean) => void;
      ononly: () => void;
    } | null;
    /** A share at two qualities: the one this tab watches it at, and how to choose another. Null for one quality. */
    quality?: { value: Quality; onchoose: (quality: Quality) => void } | null;
    /** A share at two qualities that arrives at the lower one: its caption carries the "720p" mark. */
    lower?: boolean;
    /** The picture's width over its height, once the video reports it. */
    aspect?: number;
    /** In the grid, the one focused share, or in the strip beneath it. */
    place?: "grid" | "focused" | "strip";
    /** Which share it shows, the same in every place (`data-tile`), so the focus can find the tiles beside one that goes. */
    tile?: string;
    /**
     * The shares already drawn on the stage, by `tile`, which this one joins as it mounts. One
     * new there grows in; one already there has only moved (between the grid, the focus and the
     * strip, each of which mounts its own tiles) and comes up as it was, with no arrival.
     */
    drawn?: Set<string>;
    /** Stop watching this share. */
    onstop?: (byKeyboard: boolean) => void;
    /** Focus this share: from the grid's control, or a click on it in the strip. */
    onfocus?: (byKeyboard: boolean) => void;
    /** Show watched shares again, from the focused share. */
    onunfocus?: (byKeyboard: boolean) => void;
    /** Just moved here by the keyboard: its Focus or Back control takes the focus as it mounts, so the focus is not dropped. */
    claim?: boolean;
    onclaimed?: () => void;
    children?: Snippet;
  } = $props();

  const size = $derived(place === "strip" ? "icon-xs" : "icon-sm");

  /** New on the stage as it mounts, so it grows in (`arrive-grow`): read once, as it mounts. */
  const arrives = untrack(() => {
    if (!tile || !drawn) return true;
    const fresh = !drawn.has(tile);
    drawn.add(tile);
    return fresh;
  });

  let picture = $state<HTMLDivElement | null>(null);
  let move = $state<HTMLElement | null>(null);

  $effect(() => {
    if (!claim || !move) return;
    move.focus();
    onclaimed?.();
  });

  /** A press from the keyboard (Enter or Space) clicks with no count. */
  const byKeyboard = (event: MouseEvent) => event.detail === 0;
  let fullscreen = $state(false);

  function onfullscreenchange() {
    if (showsAlone === "screen") fullscreen = !!picture && document.fullscreenElement === picture;
  }

  /** Fills the screen with the picture, or gives the screen back if it already has it. */
  function toggleFullscreen() {
    if (!picture || !showsAlone) return;
    if (showsAlone === "window") {
      fillWindow(!fullscreen);
      return;
    }
    const change = fullscreen ? document.exitFullscreen() : picture.requestFullscreen();
    // A browser that refuses (no user gesture, or not allowed) leaves the tile as it was.
    change.catch(() => {});
  }

  /**
   * Fills the window with the picture as a manual popover, or puts it back. A popover is drawn
   * over the page and measured from the window, whatever holds it (the grid's scroll, its fade
   * and its container among them), without moving in the document, so its video plays on. It is
   * one only while it fills the window: an element with the attribute is hidden until shown.
   */
  function fillWindow(fill: boolean) {
    if (!picture) return;
    if (fill) {
      picture.popover = "manual";
      picture.showPopover();
    } else {
      picture.hidePopover();
      picture.popover = null;
    }
    fullscreen = fill;
  }

  // What the browser does for a real fullscreen: Escape leaves it, before anything else hears
  // the key, and so does the focus going to anything it covers.
  function onkeydowncapture(event: KeyboardEvent) {
    if (event.key !== "Escape" || !fullscreen || showsAlone !== "window") return;
    event.preventDefault();
    event.stopPropagation();
    fillWindow(false);
  }
  function onfocusin(event: FocusEvent) {
    if (!fullscreen || showsAlone !== "window" || !(event.target instanceof Node)) return;
    // A tap on the picture itself puts the focus on the stage around it.
    if (!picture?.contains(event.target) && !event.target.contains(picture)) fillWindow(false);
  }

  /** How long the controls a tap brought up stay with no press on them. */
  const TAPPED_MS = 3_000;
  let controls = $state<HTMLDivElement | null>(null);
  /** A tap brought up the controls. The keyboard's focus shows them too, by the styles alone. */
  let tapped = $state(false);
  let hiding: ReturnType<typeof setTimeout> | undefined;

  function keepTapped() {
    clearTimeout(hiding);
    hiding = setTimeout(() => (tapped = false), TAPPED_MS);
  }
  $effect(() => () => clearTimeout(hiding));

  // On the click, once the tap is over: at rest the controls take no touch, so the tap that
  // shows them lands on the picture and never presses one.
  function onclick(event: MouseEvent) {
    if (!noHover.current || place === "strip" || !(event.target instanceof Element)) return;
    if (controls?.contains(event.target)) keepTapped();
    else if (!event.target.closest("button")) {
      tapped = !tapped;
      keepTapped();
    }
  }
  // For a mouse alone: two quick taps show the controls and hide them, or show them and press one.
  function ondblclick() {
    if (!noHover.current) toggleFullscreen();
  }
  // While one is held, as the volume is while it is dragged, the count waits.
  function onpointerdown() {
    clearTimeout(hiding);
  }
  function onpointerup() {
    if (tapped) keepTapped();
  }
</script>

<svelte:window {onkeydowncapture} />
<svelte:document {onfullscreenchange} {onfocusin} {onpointerup} onpointercancel={onpointerup} />

<figure class={["tile grid min-w-0 gap-1.5", place, arrives && "arrive-grow"]} style:--aspect={aspect} data-tile={tile}>
  <!-- Keeps the picture's place while it fills the window, so nothing under it moves. -->
  <div style:aspect-ratio={aspect}>
    <div
      bind:this={picture}
      class={["picture picture-edge bg-letterbox relative isolate touch-manipulation overflow-hidden rounded-lg", fullscreen && showsAlone === "window" && "fills-window"]}
      style:aspect-ratio={aspect}
      role="presentation"
      {onclick}
      {ondblclick}
    >
      {@render children?.()}
      {#if place === "strip" && onfocus}
        <!-- The whole picture focuses this share; the controls sit above it. Its focus sits on the
             picture, whatever it shows, so it is two-toned: the grey outline 2px inside the
             frame over a 2px letterbox band inside that, one of the two clear of any picture;
             forced colours drop the band, and there the outline takes the system's Highlight. -->
        <button
          type="button"
          class="hover:bg-fg/6 absolute inset-0 z-1 cursor-pointer rounded-lg transition-colors duration-150 focus-visible:-outline-offset-2 focus-visible:inset-ring-4 focus-visible:inset-ring-letterbox forced-colors:focus-visible:outline-[Highlight]"
          aria-label={textOf(t().room.stage.tile.focus(name, kind))}
          onclick={(event) => onfocus(byKeyboard(event))}
        ></button>
      {/if}
      <!-- On a picture too narrow for them in one line, the controls wrap from the end rather than
           run off the picture's start. On one under 240px (two tiles side by side at 200% zoom),
           even wrapped they outgrow its height: the quality choice and the volume go, as in the
           strip, and Focus brings them back on a picture large enough. The pill is opaque and
           lifted, so its buttons' raised-2 under the pointer and "Hear only" while on hold the
           same step on any picture; its corners are its buttons' 6px plus its 2px padding. -->
      <div
        bind:this={controls}
        role="presentation"
        {onpointerdown}
        class={[
          tapped && "tapped",
          "controls bg-raised shadow-lift absolute z-1 flex flex-wrap justify-end gap-0.5 rounded-lg p-0.5 forced-colors:border",
          place === "strip" ? "top-1 inset-e-1 max-w-[calc(100%-0.5rem)]" : "top-2 inset-e-2 max-w-[calc(100%-1rem)]",
        ]}
      >
        {#if audio}
          <div class={["audio", place !== "strip" && "me-1"]}><ShareAudio {name} {kind} {...audio} compact={place === "strip"} /></div>
        {/if}
        <!-- Too small to choose from in the strip: focus the share to choose. -->
        {#if quality && place !== "strip"}
          <div class="quality me-1"><QualityChoice {name} {kind} value={quality.value} onchoose={quality.onchoose} /></div>
        {/if}
        {#if place === "grid" && onfocus}
          <IconButton label={t().room.stage.tile.focus(name, kind)} {size} side="bottom" class="hover:bg-raised-2" bind:ref={move} onclick={(event) => onfocus(byKeyboard(event))}><LayoutPanelTop /></IconButton>
        {:else if place === "focused" && onunfocus}
          <IconButton label={t().room.stage.tile.unfocus} {size} side="bottom" class="hover:bg-raised-2" bind:ref={move} onclick={(event) => onunfocus(byKeyboard(event))}><LayoutGrid /></IconButton>
        {/if}
        {#if showsAlone}
          <IconButton
            label={fullscreen ? t().room.stage.tile.leaveFullscreen : t().room.stage.tile.fullscreen(name, kind)}
            {size}
            side="bottom"
            class="hover:bg-raised-2"
            onclick={toggleFullscreen}
          >
            {#if fullscreen}<Minimize />{:else}<Maximize />{/if}
          </IconButton>
        {/if}
        {#if onstop}
          <IconButton label={t().room.stage.tile.stopWatching(name, kind)} {size} side="bottom" class="hover:bg-raised-2" onclick={(event) => onstop(byKeyboard(event))}><EyeOff /></IconButton>
        {/if}
      </div>
    </div>
  </div>
  <figcaption class="flex h-[calc(var(--caption)-0.375rem)] min-w-0 items-baseline gap-1.5 px-0.5">
    <!-- On a caption too narrow for all of it, "video only" or "muted" gives way first, then
         the name, whole in its title (and named in full by the tile's controls); the kind
         stays, so two shares of one member with a long name still tell apart. -->
    <span class="text-soft min-w-0 truncate font-medium" title={name}><bdi>{name}</bdi></span>
    <span class="text-dim shrink-0 text-xs">{t().room.shareKind(kind)}</span>
    {#if videoOnly || audio?.muted}
      <span class="text-dim -ms-1.5 min-w-0 shrink-[10000] truncate text-xs"><span aria-hidden="true">&nbsp;·</span> {videoOnly ? t().room.stage.tile.videoOnlyTag : t().room.stage.tile.mutedTag}</span>
    {/if}
    {#if lower}
      <span class="arrive-fade bg-raised text-muted-foreground shrink-0 self-center rounded-sm px-1 text-tag font-medium tabular-nums"
        ><span class="sr-only">{t().room.stage.tile.receivedAtSr}&nbsp;</span>720p</span
      >
    {/if}
  </figcaption>
</figure>

<style>
  /* In the grid and focused: 12px between tiles, and the caption (`--caption`) under each picture.
     In a grid that scrolls (`--scrolling` 1, Stage.svelte), as wide as its column. */
  .tile {
    width: min(
      (100cqw - (var(--cols) - 1) * 12px) / var(--cols),
      max(((var(--tall) - (var(--rows) - 1) * 12px) / var(--rows) - var(--caption)) * var(--aspect), var(--scrolling, 0) * 100cqw)
    );
    /* New on the stage, it grows in from 98.5% (`arrive-grow`), over a little longer than a panel, as it can be as big as the stage. */
    animation-duration: 240ms;
  }
  /* In the strip: a small, fixed height (`--strip` in app.css). */
  .tile.strip {
    width: calc(var(--strip) * var(--aspect));
  }
  /* Its controls fit themselves to the picture's width: a small picture has a shorter volume. */
  .picture {
    container-type: inline-size;
  }
  @container (width < 15rem) {
    .quality {
      display: none;
    }
  }
  /* Under a finger each is 44px (`touch-sizes`), so a picture that small holds Focus, Fullscreen
     and Stop on its one line, and one under 17rem has no height for the choice of quality too. */
  @media (pointer: coarse) {
    @container (width < 15rem) {
      .audio {
        display: none;
      }
    }
    @container (width < 17rem) {
      .quality {
        display: none;
      }
    }
  }
  /* Fullscreen: the picture alone, filling the screen on the letterbox, with no edge. */
  .picture:fullscreen {
    aspect-ratio: auto !important;
    border-radius: 0;
  }
  .picture:fullscreen::after,
  .fills-window::after {
    content: none;
  }
  /* The same in the window, over the browser's own styles for a popover. A pinch still zooms it,
     and nothing scrolls under it. */
  .fills-window {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0;
    border: 0;
    aspect-ratio: auto !important;
    border-radius: 0;
    touch-action: pinch-zoom;
  }
  /* Out of the picture's way until the pointer or the keyboard is on the tile, or, for a pointer
     that cannot hover, until a tap on the picture. They fade in under the pointer, and are there
     at once for the keyboard, so the focus ring Tab draws on one is never faint. */
  .controls {
    opacity: 0;
    transition: opacity 150ms var(--ease-out);
  }
  @media (hover: hover) {
    .controls:focus-within {
      opacity: 1;
      transition: none;
    }
    .picture:hover .controls {
      opacity: 1;
    }
  }
  @media (hover: none) {
    /* Unseen, they take no touch; a screen reader still finds them. */
    .controls {
      pointer-events: none;
    }
    .controls.tapped,
    .controls:has(:global(:focus-visible)) {
      opacity: 1;
      pointer-events: auto;
    }
    /* The keyboard's focus alone, not the one a tap leaves on a button: that would keep them
       over a picture shown fullscreen. */
    .controls:has(:global(:focus-visible)) {
      transition: none;
    }
    .strip .controls {
      display: none;
    }
  }
</style>
