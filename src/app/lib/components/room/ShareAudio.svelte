<script lang="ts">
  // What a viewer hears of one watched share with screen audio, in its pill of controls:
  // mute, the volume, and "hear only this one" while another watched share has sound too.
  // In the strip beneath a focused share there is room for mute alone. The speaker shows
  // the volume, and a muted share's speaker and volume go dim, as the sharer's own audio
  // switch does while off.
  import Icon from "$lib/components/Icon.svelte";
  import { t } from "$lib/i18n/index.svelte.js";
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
    class={muted ? "text-dim" : undefined}
    onclick={() => onmute(!muted)}
  >
    {#if muted}<Icon name="volume-off" />{:else if volume === 0}<Icon name="volume" />{:else if volume < 50}<Icon name="volume-1" />{:else}<Icon name="volume-2" />{/if}
  </IconButton>
  {#if !compact}
    <input
      type="range"
      class={["volume mr-1.5 ml-0.5", { muted }]}
      min="0"
      max="100"
      step="5"
      value={volume}
      style:--level="{volume}%"
      aria-label={t().room.stage.audio.volumeOf(name, kind)}
      aria-valuetext={t().room.stage.audio.volumeValue(volume, muted)}
      oninput={(event) => onvolume(Number(event.currentTarget.value))}
    />
    {#if only !== null}
      <IconButton
        label={only ? t().room.stage.audio.hearEvery : t().room.stage.audio.hearOnly(name, kind)}
        {size}
        side="bottom"
        class={only ? "bg-raised-2 text-fg hover:bg-raised-2" : undefined}
        onclick={ononly}
      >
        <Icon name="headphones" />
      </IconButton>
    {/if}
  {/if}
</div>

<style>
  /* A 4px pill track on raised-2 filled in soft up to the volume, with a 14px knob, in a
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
    border-radius: var(--corner-md);
  }
  /* On a small picture the pill would outgrow it: the volume shortens. */
  @container (width < 400px) {
    .volume {
      width: 48px;
    }
  }
  .volume.muted {
    --fill: var(--dim);
    --knob: var(--dim);
  }
  .volume::-webkit-slider-runnable-track {
    height: 4px;
    border-radius: 9999px;
    background: linear-gradient(to right, var(--fill) var(--level), var(--raised-2) var(--level));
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
  .volume:hover::-webkit-slider-thumb,
  .volume:active::-webkit-slider-thumb {
    transform: scale(1.17);
  }
  .volume::-moz-range-track {
    height: 4px;
    border-radius: 9999px;
    background: var(--raised-2);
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
  }
  @media (prefers-reduced-motion: reduce) {
    .volume::-webkit-slider-thumb {
      transition: none;
    }
  }
</style>
