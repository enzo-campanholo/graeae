<script lang="ts">
  // The picture of a share you watch, filling its tile: what the media connection
  // receives, with its screen audio at the volume you set, unless you muted it. With no
  // picture to show (the fake media client receives nothing) it shows the share's kind,
  // faintly, on the letterbox, as your own preview does; under Persona 4, on the channel's
  // static, as any surface with no signal yet (src/app/themes/persona4/stage.css).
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
  import Icon from "$lib/components/Icon.svelte";
  import { untrack } from "svelte";
  import Mark from "../Mark.svelte";
  import ClickForSound from "./ClickForSound.svelte";
  import { gain } from "$lib/hearing.js";
  import { heldBack } from "$lib/hold-back.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import type { ShareKind } from "$lib/share.js";
  import { theme } from "$lib/theme.svelte.js";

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
    <ClickForSound {name} {kind} {small} onclick={retry} />
  {/if}
{:else if arriving}
  <div data-slot="tile-no-signal" class="size-full" role="img" aria-label={t().room.stage.tile.pictureLabel(name, kind, "connecting")}></div>
{:else}
  <div
    data-slot="tile-no-signal"
    class="text-faint grid size-full place-items-center"
    role="img"
    aria-label={t().room.stage.tile.pictureLabel(name, kind, "noPicture")}
  >
    {#if kind === "screen"}<Icon name="monitor" class="size-7" aria-hidden="true" />{:else}<Icon name="video" class="size-7" aria-hidden="true" />{/if}
  </div>
{/if}
<!-- Under Persona 4 a picture on its way shows the channel's static until its first frame, then
     the picture alone. -->
{#if connecting && stream && theme.persona4}
  <div data-slot="tile-no-signal" class="pointer-events-none absolute inset-0" aria-hidden="true"></div>
{/if}
<!-- Outside the blocks above, so one fade carries it from the click to the first frame.
     Persona 4 also has the loading screen's large set, which it shows on a wide picture. -->
{#if connecting}
  <div data-slot="tile-connecting" class="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden="true">
    <span class="grid" {@attach heldBack}><Mark loading />{#if theme.persona4}<Mark size="lg" loading />{/if}</span>
  </div>
{/if}
