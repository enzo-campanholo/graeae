<script lang="ts">
  // The picture of a share you watch, filling its tile: what the media connection
  // receives, with its screen audio at the volume you set, unless you muted it. With no
  // picture to show (the fake media client receives nothing) it shows the share's kind,
  // faintly, on the letterbox, as your own preview does.
  //
  // A share chosen a moment ago is still on its way: the tile is there from the click,
  // and until the first frame of its picture the loading mark sits in the middle of the
  // letterbox. Like every loading state it stays out of sight for the first 300ms of the
  // move (`hold-back.ts`), so a watch that arrives sooner shows none.
  //
  // A browser may refuse to play sound on a page nobody has clicked yet (a reload that
  // brings the stage back). The picture then plays without it, and a small "Click for
  // sound" sits on it until the first click or key press anywhere on the page, which lets
  // the sound in.
  import Monitor from "@lucide/svelte/icons/monitor";
  import Video from "@lucide/svelte/icons/video";
  import VolumeOff from "@lucide/svelte/icons/volume-off";
  import { untrack } from "svelte";
  import BdiParts from "../BdiParts.svelte";
  import Mark from "../Mark.svelte";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import { gain } from "$lib/hearing.js";
  import { heldBack } from "$lib/hold-back.js";
  import { t, textOf } from "$lib/i18n/index.svelte.js";
  import type { ShareKind } from "$lib/share.js";

  let {
    name,
    kind,
    stream,
    arriving = false,
    onframe,
    volume = 100,
    muted = false,
    small = false,
  }: {
    name: string;
    kind: ShareKind;
    stream: MediaStream | null;
    /** Chosen, and not yet pulled to this tab: no stream yet, and none known to be missing. */
    arriving?: boolean;
    /** The picture's first frame is on screen. */
    onframe?: () => void;
    /** The volume, from 0 to 100, its screen audio plays at. */
    volume?: number;
    /** Whether the viewer muted it. */
    muted?: boolean;
    /** In the strip: "Click for sound" is an icon alone. */
    small?: boolean;
  } = $props();

  let video = $state<HTMLVideoElement | null>(null);
  /** The browser refused this picture's sound, and it plays muted until the page is clicked. */
  let refused = $state(false);
  /** The stream's first frame is on screen. */
  let framed = $state(false);
  /** On its way: chosen and not pulled yet, or pulled with no frame shown yet. */
  const connecting = $derived(arriving || (!!stream && !framed));

  /** The video has its first frame: the share has arrived. */
  function firstFrame() {
    if (framed) return;
    framed = true;
    onframe?.();
  }

  /** Plays the picture with its sound, or without when the browser refuses it. */
  function play(element: HTMLVideoElement) {
    element.muted = untrack(() => muted);
    element.play().then(
      () => (refused = false),
      () => {
        if (element.muted) return;
        refused = true;
        element.muted = true;
        element.play().catch(() => undefined);
      },
    );
  }

  $effect(() => {
    const element = video;
    if (!element) return;
    framed = false;
    element.srcObject = stream;
    play(element);
  });

  $effect(() => {
    if (!video) return;
    video.volume = gain(volume);
    if (!refused) video.muted = muted;
  });

  /** The page has been clicked or a key pressed: the browser lets the sound in now. */
  function retry() {
    if (refused && video) play(video);
  }
</script>

<svelte:document onpointerdown={retry} onkeydown={retry} />

{#if stream}
  <video
    bind:this={video}
    class="size-full object-contain"
    playsinline
    aria-label={t().room.stage.tile.pictureLabel(name, kind, connecting ? "connecting" : "live")}
    onloadeddata={firstFrame}
  ></video>
  {#if refused}
    <!-- An icon alone in the strip, named by its tooltip as an icon button is. -->
    <Tooltip.Root disabled={!small}>
      <Tooltip.Trigger>
        {#snippet child({ props })}
          <button
            {...props}
            type="button"
            class={[
              "sound bg-raised text-soft hover:text-fg absolute bottom-2 inset-s-2 flex h-control-sm items-center gap-1.5 rounded-md text-xs transition-colors duration-150 forced-colors:border",
              small ? "w-control-sm justify-center" : "ps-2 pe-2.5",
            ]}
            aria-label={small ? textOf(t().room.stage.tile.clickForSoundLabel(name, kind)) : undefined}
            onclick={retry}
          >
            <VolumeOff class="size-icon-sm" aria-hidden="true" />
            {#if !small}{t().room.stage.tile.clickForSound}{/if}
          </button>
        {/snippet}
      </Tooltip.Trigger>
      <Tooltip.Content side="top"><BdiParts parts={t().room.stage.tile.clickForSoundLabel(name, kind)} /></Tooltip.Content>
    </Tooltip.Root>
  {/if}
{:else if arriving}
  <div class="size-full" role="img" aria-label={t().room.stage.tile.pictureLabel(name, kind, "connecting")}></div>
{:else}
  <div class="text-letterbox-icon grid size-full place-items-center" role="img" aria-label={t().room.stage.tile.pictureLabel(name, kind, "noPicture")}>
    {#if kind === "screen"}<Monitor class="size-7" aria-hidden="true" />{:else}<Video class="size-7" aria-hidden="true" />{/if}
  </div>
{/if}
<!-- Outside the blocks above, so one fade carries it from the click to the first frame. -->
{#if connecting}
  <div class="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden="true">
    <span class="grid" {@attach heldBack}><Mark loading /></span>
  </div>
{/if}

<style>
  /* Arrives as the screen notice does: 180ms, rising 4px. */
  .sound {
    box-shadow: var(--lift);
    animation: arrive 180ms var(--ease-out);
  }
  @keyframes arrive {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .sound {
      animation: none;
      transition: none;
    }
  }
</style>
