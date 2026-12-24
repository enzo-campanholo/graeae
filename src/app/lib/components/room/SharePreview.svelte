<script lang="ts">
  // The picture in your own share's preview: what this device captures. A screen sits at
  // its own aspect on the letterbox, so a portrait window or an ultrawide screen shows
  // all of what is shared; a webcam fills the preview, mirrored as a mirror would show
  // you, unless it is a phone's back camera, which shows what is in front of you. With no picture to show (the fake media client captures nothing) it shows the
  // share's kind, faintly, on the letterbox.
  import Monitor from "@lucide/svelte/icons/monitor";
  import Video from "@lucide/svelte/icons/video";
  import { t } from "$lib/i18n/index.svelte.js";
  import type { LiveCamera } from "$lib/media/index.js";
  import type { ShareKind } from "$lib/share.js";

  let { kind, stream, camera = null }: { kind: ShareKind; stream: MediaStream | null; camera?: LiveCamera | null } = $props();

  let video = $state<HTMLVideoElement | null>(null);

  $effect(() => {
    if (video) video.srcObject = stream;
  });
  // On a phone that lets one camera go before it opens the other, the stream ran out for a
  // moment, which may have stopped what plays it.
  $effect(() => {
    if (camera) void video?.play().catch(() => undefined);
  });
</script>

{#if stream}
  <video
    bind:this={video}
    class={["size-full", kind === "webcam" ? "object-cover" : "object-contain", kind === "webcam" && camera?.facing !== "back" && "-scale-x-100"]}
    autoplay
    muted
    playsinline
    aria-label={t().room.ownShare.previewLabel(kind, true)}
  ></video>
{:else}
  <div class="text-letterbox-icon grid size-full place-items-center" role="img" aria-label={t().room.ownShare.previewLabel(kind, false)}>
    {#if kind === "screen"}<Monitor class="size-7" aria-hidden="true" />{:else}<Video class="size-7" aria-hidden="true" />{/if}
  </div>
{/if}
