<script lang="ts">
  // One watched share on the stage: the picture at its own shape, with the member's
  // name and the kind of share beneath it. In the grid, and as the focused share, it is
  // as wide as its column allows or as tall as its row allows, whichever is less; in the
  // strip beneath a focused share it is a small, fixed height, and a click on it focuses
  // it. Its controls sit on the picture's corner and show while the pointer is on the
  // tile or a control has the keyboard's focus. Any tile can go fullscreen, from its
  // button or a double-click on the picture. A share that goes out at two qualities has
  // the viewer's choice of quality among its controls, and its caption carries a small
  // "720p" mark while it arrives at the lower quality. A share with screen audio leads its
  // controls with what the viewer hears of it: mute, volume and "hear only this one".
  //
  // Under Persona 4 (src/app/themes/persona4/stage.css) the tile is a television set,
  // the caption a nameplate ribbon, and the controls sit in the caption's row, never on
  // the picture, except fullscreen, where the picture is all there is.
  import Icon from "$lib/components/Icon.svelte";
  import type { Snippet } from "svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import { theme } from "$lib/theme.svelte.js";
  import type { ShareKind } from "$lib/share.js";
  import type { QualityChoice as Quality } from "../../../../shared/socket/index.ts";
  import IconButton from "../IconButton.svelte";
  import QualityChoice from "./QualityChoice.svelte";
  import ShareAudio from "./ShareAudio.svelte";
  import ClickForSound from "./ClickForSound.svelte";
  import { setSoundPrompt } from "./sound-prompt.ts";

  let {
    name,
    kind,
    videoOnly = false,
    audio = null,
    quality = null,
    lower = false,
    aspect = 16 / 9,
    place = "grid",
    followed = false,
    onstop,
    onfocus,
    onunfocus,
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
    /** The share of the member you follow: under Persona 4 its set is ringed. */
    followed?: boolean;
    /** Stop watching this share. */
    onstop?: () => void;
    /** Focus this share: from the grid's control, or a click on it in the strip. */
    onfocus?: () => void;
    /** Back to the grid, from the focused share. */
    onunfocus?: () => void;
    children?: Snippet;
  } = $props();

  const size = $derived(place === "strip" ? "icon-xs" : "icon-sm");

  let picture = $state<HTMLDivElement | null>(null);
  let fullscreen = $state(false);
  /** Under Persona 4 the controls sit in the caption's row, off the picture, but for fullscreen. */
  const inCaption = $derived(theme.persona4 && !fullscreen);

  /** A "Click for sound" on the picture, with what its click does: the caption offers it too. */
  let soundPrompt = $state<{ onclick: (() => void) | undefined } | null>(null);
  setSoundPrompt({
    show(onclick) {
      const shown = { onclick };
      soundPrompt = shown;
      return () => {
        if (soundPrompt === shown) soundPrompt = null;
      };
    },
  });

  function onfullscreenchange() {
    fullscreen = !!picture && document.fullscreenElement === picture;
  }

  /** Fills the screen with the picture, or gives the screen back if it already has it. */
  function toggleFullscreen() {
    if (!picture) return;
    const change = fullscreen ? document.exitFullscreen() : picture.requestFullscreen();
    // A browser that refuses (no user gesture, or not allowed) leaves the tile as it was.
    change.catch(() => {});
  }
</script>

<svelte:document {onfullscreenchange} />

<!-- The buttons a tile offers: on the picture's corner, or under Persona 4 in the caption's row. -->
{#snippet controls()}
  {#if audio}
    <div class={{ "mr-1": place !== "strip" }}><ShareAudio {name} {kind} {...audio} compact={place === "strip"} /></div>
  {/if}
  <!-- Too small to choose from in the strip: focus the share to choose. -->
  {#if quality && place !== "strip"}
    <div class="mr-1"><QualityChoice {name} {kind} value={quality.value} fold={inCaption} onchoose={quality.onchoose} /></div>
  {/if}
  {#if place === "grid" && onfocus}
    <IconButton label={t().room.stage.tile.focus(name, kind)} {size} side="bottom" onclick={onfocus}><Icon name="layout-panel-top" /></IconButton>
  {:else if place === "focused" && onunfocus}
    <IconButton label={t().room.stage.tile.backToGrid} {size} side="bottom" onclick={onunfocus}><Icon name="layout-grid" /></IconButton>
  {/if}
  <IconButton
    label={fullscreen ? t().room.stage.tile.leaveFullscreen : t().room.stage.tile.fullscreen(name, kind)}
    {size}
    side="bottom"
    onclick={toggleFullscreen}
  >
    {#if fullscreen}<Icon name="minimize" />{:else}<Icon name="maximize" />{/if}
  </IconButton>
  {#if onstop}
    <IconButton label={t().room.stage.tile.stopWatching(name, kind)} {size} side="bottom" onclick={onstop}><Icon name="eye-off" /></IconButton>
  {/if}
{/snippet}

<figure
  data-slot="stage-tile"
  data-place={place}
  data-followed={followed || undefined}
  class={["tile grid min-w-0 gap-1.5", place]}
  style:--aspect={aspect}
>
  <div
    bind:this={picture}
    data-slot="tile-picture"
    class="picture bg-letterbox relative overflow-hidden rounded-lg"
    style:aspect-ratio={aspect}
    role="presentation"
    ondblclick={toggleFullscreen}
  >
    {@render children?.()}
    {#if place === "strip" && onfocus}
      <!-- The whole picture focuses this share; the controls sit above it. -->
      <button
        type="button"
        data-slot="tile-focus-area"
        class="hover:bg-fg/6 absolute inset-0 cursor-pointer rounded-lg transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        aria-label={t().room.stage.tile.focus(name, kind)}
        onclick={onfocus}
      ></button>
    {/if}
    {#if !inCaption}
      <div class={["controls bg-raised/90 absolute flex gap-0.5 rounded-md p-0.5", place === "strip" ? "top-1 right-1" : "top-2 right-2"]}>
        {@render controls()}
      </div>
    {/if}
  </div>
  <figcaption data-slot="tile-caption" class="flex h-[calc(var(--caption)-0.375rem)] min-w-0 items-baseline gap-1.5 px-0.5">
    <!-- Laid out as its parts alone, but under Persona 4 one nameplate ribbon. -->
    <span data-slot="tile-hud" class="contents">
      <!-- The name gives way last: in the strip's narrow caption the kind truncates first. -->
      <span data-slot="tile-name" class="text-soft max-w-full shrink-0 truncate font-medium">{name}</span>
      <span data-slot="tile-kind" class="text-dim truncate text-xs"
        >{#if theme.persona4}<Icon name={kind === "screen" ? "monitor" : "video"} />{/if}<span data-slot="tile-kind-word"
          >{t().room.shareKind(kind)}</span
        >{#if videoOnly}<span aria-hidden="true" data-slot="tile-dot">&nbsp;·</span>
          <span data-slot="tile-tag">{t().room.stage.tile.videoOnlyTag}</span>{:else if audio?.muted}<span aria-hidden="true" data-slot="tile-dot"
            >&nbsp;·</span
          >
          <span data-slot="tile-tag">{t().room.stage.tile.mutedTag}</span>{/if}</span
      >
      {#if lower}
        <span
          data-slot="tile-tag"
          data-tone="lower"
          class="mark bg-raised text-muted-foreground shrink-0 self-center rounded-sm px-1 text-tag font-medium tabular-nums"
          ><span class="sr-only">{t().room.stage.tile.receivedAtSr}&nbsp;</span>720p</span
        >
      {/if}
    </span>
    <!-- Under Persona 4 a narrow tile in the grid shows "Click for sound" here, off the
         picture, and a wider one on the picture: stage.css shows one of the two. -->
    {#if inCaption && place === "grid" && soundPrompt}
      <ClickForSound {name} {kind} where="caption" onclick={soundPrompt.onclick} />
    {/if}
    {#if inCaption}
      <div data-slot="tile-controls" data-place={place}>{@render controls()}</div>
    {/if}
  </figcaption>
</figure>

<style>
  /* In the grid and focused: 12px between tiles (`--tile-gap`, wider under Persona 4), and the caption (`--caption`) under each picture. */
  .tile {
    width: min(
      (100cqw - (var(--cols) - 1) * var(--tile-gap, 12px)) / var(--cols),
      ((100cqh - (var(--rows) - 1) * var(--tile-gap, 12px)) / var(--rows) - var(--caption)) * var(--aspect)
    );
    animation: arrive 240ms var(--ease-out);
  }
  /* In the strip: a small, fixed height. */
  .tile.strip {
    width: calc(96px * var(--aspect));
  }
  /* Its controls fit themselves to the picture's width: a small picture has a shorter volume. */
  .picture {
    container-type: inline-size;
  }
  /* Fullscreen: the picture alone, filling the screen on the letterbox. */
  .picture:fullscreen {
    aspect-ratio: auto !important;
    border-radius: 0;
  }
  /* Out of the picture's way until the pointer or the keyboard is on the tile. */
  .controls {
    opacity: 0;
    transition: opacity 150ms var(--ease-out);
  }
  .picture:hover .controls,
  .controls:focus-within {
    opacity: 1;
  }
  @media (hover: none) {
    .controls {
      opacity: 1;
    }
  }
  .mark {
    animation: mark 180ms var(--ease-out);
  }
  @keyframes mark {
    from {
      opacity: 0;
    }
  }
  @keyframes arrive {
    from {
      opacity: 0;
      transform: scale(0.985);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .tile {
      animation: none;
    }
    .controls {
      transition: none;
    }
    .mark {
      animation: none;
    }
  }
</style>
