<script lang="ts">
  // What a viewer hears of one watched share with screen audio, in its pill of controls:
  // mute, the volume, and "hear only this one" while another watched share has sound too.
  // In the strip beneath a focused share there is room for mute alone. A browser that keeps a
  // video's volume at 1 (an iPhone's) gets no volume, and still mutes. The speaker shows
  // the volume, and a muted share's speaker and volume go dim, as the sharer's own audio
  // switch does while off.
  import Headphones from "@lucide/svelte/icons/headphones";
  import Volume from "@lucide/svelte/icons/volume";
  import Volume1 from "@lucide/svelte/icons/volume-1";
  import Volume2 from "@lucide/svelte/icons/volume-2";
  import VolumeOff from "@lucide/svelte/icons/volume-off";
  import { t } from "$lib/i18n/index.svelte.js";
  import { videoVolume } from "$lib/abilities.svelte.js";
  import type { ShareKind } from "$lib/share.js";
  import IconButton from "../IconButton.svelte";

  let {
    name,
    kind,
    volume,
    muted,
    only,
    compact = false,
    onvolume,
    onmute,
    ononly,
  }: {
    name: string;
    kind: ShareKind;
    /** From 0 to 100. */
    volume: number;
    muted: boolean;
    /** Whether this is the one share heard; null while no other watched share has sound. */
    only: boolean | null;
    /** In the strip: mute alone, in a smaller button. */
    compact?: boolean;
    onvolume: (volume: number) => void;
    onmute: (muted: boolean) => void;
    ononly: () => void;
  } = $props();

  const size = $derived(compact ? "icon-xs" : "icon-sm");
</script>

<div class="flex items-center">
  <IconButton
    label={muted ? t().room.stage.audio.unmute(name, kind) : t().room.stage.audio.mute(name, kind)}
    {size}
    side="bottom"
    class={muted ? "text-dim hover:bg-raised-2" : "hover:bg-raised-2"}
    onclick={() => onmute(!muted)}
  >
    {#if muted}<VolumeOff />{:else if volume === 0}<Volume />{:else if volume < 50}<Volume1 />{:else}<Volume2 />{/if}
  </IconButton>
  {#if !compact}
    {#if videoVolume.settable}
      <input
        type="range"
        class={["volume ms-0.5 me-1.5", { muted }]}
        min="0"
        max="100"
        step="5"
        value={volume}
        style:--level="{volume}%"
        aria-label={t().room.stage.audio.volumeOf(name, kind)}
        aria-valuetext={t().room.stage.audio.volumeValue(volume, muted)}
        oninput={(event) => onvolume(Number(event.currentTarget.value))}
      />
    {/if}
    {#if only !== null}
      <IconButton
        label={only ? t().room.stage.audio.hearEvery : t().room.stage.audio.hearOnly(name, kind)}
        {size}
        side="bottom"
        class={only ? "bg-raised-2 text-fg hover:bg-raised-2-hover inset-ring inset-ring-edge chosen-edge" : "hover:bg-raised-2"}
        onclick={ononly}
      >
        <Headphones />
      </IconButton>
    {/if}
  {/if}
</div>

<style>
  /* A 4px pill track in the track grey, filled in soft up to the volume, with a 14px knob, in a
     target as high as an icon button (`--control-sm`). Muted, the fill and the knob go
     dim, which still reads over a bright picture. */
  .volume {
    --fill: var(--soft);
    --knob: var(--fg);
    appearance: none;
    width: 72px;
    height: var(--control-sm);
    background: transparent;
    cursor: pointer;
    border-radius: 6px;
  }
  /* On a small picture the pill would outgrow it: the volume shortens. */
  @container (width < 400px) {
    .volume {
      width: 48px;
    }
  }
  /* On one under 240px (two side by side at 200% zoom) it goes, as in the strip: the tile's
     controls would outgrow the picture's height (`StageTile.svelte`). */
  @container (width < 15rem) {
    .volume {
      display: none;
    }
  }
  .volume.muted {
    --fill: var(--dim);
    --knob: var(--dim);
  }
  /* The track grey is 1.5:1 on the pill, so the track's extent is drawn by a 1px edge inside
     it (`--edge`, 3:1 and more against the pill and the track), as a field's is. */
  .volume::-webkit-slider-runnable-track {
    height: 4px;
    border-radius: 9999px;
    background: linear-gradient(to right, var(--fill) var(--level), var(--track) var(--level));
    box-shadow: inset 0 0 0 1px var(--edge);
  }
  .volume::-webkit-slider-thumb {
    appearance: none;
    width: 14px;
    height: 14px;
    margin-top: -5px;
    border-radius: 9999px;
    background: var(--knob);
    transition: transform 150ms var(--ease-out);
  }
  .volume:active::-webkit-slider-thumb {
    transform: scale(1.17);
  }
  .volume::-moz-range-track {
    height: 4px;
    border-radius: 9999px;
    background: var(--track);
    box-shadow: inset 0 0 0 1px var(--edge);
  }
  .volume::-moz-range-progress {
    height: 4px;
    border-radius: 9999px;
    background: var(--fill);
  }
  .volume::-moz-range-thumb {
    width: 14px;
    height: 14px;
    border: none;
    border-radius: 9999px;
    background: var(--knob);
    transition: transform 150ms var(--ease-out);
  }
  .volume:active::-moz-range-thumb {
    transform: scale(1.17);
  }
  /* The knob grows under a pointer that hovers; a tap would leave it grown. */
  @media (hover: hover) {
    .volume:hover::-webkit-slider-thumb {
      transform: scale(1.17);
    }
    .volume:hover::-moz-range-thumb {
      transform: scale(1.17);
    }
  }
  /* Forced colours would drop the edge (a shadow) and paint the knob and fill as the page: the
     range draws itself in the system's colours instead. Unforced, its focus ring would keep
     the dim grey too, so it takes the system's Highlight, as the strip's picture button does. */
  @media (forced-colors: active) {
    .volume {
      forced-color-adjust: none;
      --fill: Highlight;
      --knob: CanvasText;
      --track: Canvas;
      --edge: CanvasText;
    }
    .volume.muted {
      --fill: GrayText;
      --knob: GrayText;
    }
    .volume:focus-visible {
      outline-color: Highlight;
    }
  }
  /* One rule each: a browser drops a whole list holding a pseudo-element it does not know. */
  @media (prefers-reduced-motion: reduce) {
    .volume::-webkit-slider-thumb {
      transition: none;
    }
    .volume::-moz-range-thumb {
      transition: none;
    }
  }
</style>
