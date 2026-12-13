<script lang="ts">
  // One of your own live shares at the foot of the bar: a small preview, who is
  // watching it, and Stop. A screen share with sound has its audio switch beside Stop; a
  // screen share that ended up with no sound says so in one line beneath.
  //
  // Beneath it too, the notes only you see, from the share's statistics: capture stuck at
  // 48 fps and an upload that cannot carry 1080p, each until you dismiss it or it no longer
  // holds, and a quiet line while the share is encoded in software.
  import Volume2 from "@lucide/svelte/icons/volume-2";
  import VolumeOff from "@lucide/svelte/icons/volume-off";
  import type { Snippet } from "svelte";
  import type { ShareKind } from "$lib/share.js";
  import type { SharerNotes } from "$lib/media/sending.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { watchersLine } from "$lib/words.js";
  import IconButton from "../IconButton.svelte";
  import SharerNote from "./SharerNote.svelte";

  let {
    kind,
    watchers,
    audio = null,
    stopping = false,
    onstop,
    onaudio,
    notes = null,
    children,
    paired = false,
  }: {
    kind: ShareKind;
    watchers: readonly string[];
    /** A screen share's sound: on, or turned off by you. Null when it has none. */
    audio?: "on" | "off" | null;
    /** Stop was pressed and the share is ending. */
    stopping?: boolean;
    onstop?: () => void;
    /** Turn the share's sound on (true) or off (false). */
    onaudio?: (on: boolean) => void;
    /** What only you are told of this share, from its statistics. Null before it is live. */
    notes?: SharerNotes | null;
    /** The preview itself: the local video. */
    children?: Snippet;
    /** Your screen and webcam are both live, so on a short window each preview steps down. */
    paired?: boolean;
  } = $props();

  const line = $derived(watchersLine(watchers));

  /** Notes you dismissed. One comes back if it goes away by itself and later holds again. */
  let dismissed = $state({ at48: false, upload: false });
  $effect(() => {
    if (!notes?.at48 && dismissed.at48) dismissed.at48 = false;
    if (!notes?.upload && dismissed.upload) dismissed.upload = false;
  });
</script>

<figure class={["grid", paired && "paired"]}>
  <div class="preview bg-letterbox relative aspect-video overflow-hidden rounded-lg">
    {@render children?.()}
  </div>
  <figcaption class="caption text-muted-foreground grid px-0.5 text-xs">
    <div class="head flex min-h-control-lg items-center justify-between gap-2">
      <span class="watchers truncate tabular-nums" title={line.map((part) => part.text).join("")}>
        {#each line as part, i (i)}{#if part.strong}<bdi class="text-soft font-medium">{part.text}</bdi>{:else}{part.text}{/if}{/each}
      </span>
      <span class="controls flex shrink-0 items-center gap-1">
        {#if audio}
          <IconButton
            label={t().room.ownShare.audioToggle(kind, audio === "on")}
            size="icon-xs"
            side="top"
            disabled={stopping}
            class={audio === "off" ? "text-dim" : undefined}
            onclick={() => onaudio?.(audio !== "on")}
          >
            {#if audio === "on"}<Volume2 />{:else}<VolumeOff />{/if}
          </IconButton>
        {/if}
        <Button variant="destructive" size="xs" class="bg-raised px-2" aria-label={t().room.ownShare.stopLabel(kind)} disabled={stopping} onclick={onstop}>
          {t().room.ownShare.stop}
        </Button>
      </span>
    </div>
    <div class="notes grid" aria-live="polite">
      {#if notes?.at48 && !dismissed.at48}
        <SharerNote label={t().room.ownShare.note48Dismiss} ondismiss={() => (dismissed.at48 = true)}>
          {t().room.ownShare.note48}
        </SharerNote>
      {/if}
      {#if notes?.upload && !dismissed.upload}
        <SharerNote label={t().room.ownShare.noteUploadDismiss} ondismiss={() => (dismissed.upload = true)}>
          {t().room.ownShare.noteUpload(notes.upload)}
        </SharerNote>
      {/if}
      {#if kind === "screen" && audio === null}
        <SharerNote>{t().room.ownShare.noteVideoOnly}</SharerNote>
      {/if}
      {#if notes?.software}
        <SharerNote>{t().room.ownShare.noteSoftware}</SharerNote>
      {/if}
    </div>
  </figcaption>
</figure>

<style>
  /* On a short window (a 1366x768 laptop), two full-width previews and their notes would
     push the people and the Watch row out of the bar. Each share steps down to a row: a
     160x90 thumbnail with who is watching beside it, wrapping, and the sound switch and Stop
     at the row's bottom end; its notes run the bar's width under it. The caption takes both
     of the share's columns as a subgrid, so the notes stay in it. At 1080p nothing changes. */
  @media (max-height: 800px) {
    .paired {
      grid-template-columns: 160px minmax(0, 1fr);
      grid-template-rows: auto auto;
      column-gap: 12px;
      padding-block-end: 8px;
    }
    .paired .preview {
      grid-area: 1 / 1;
    }
    .paired .caption {
      grid-area: 1 / 1 / span 2 / -1;
      grid-template-columns: subgrid;
      grid-template-rows: subgrid;
    }
    .paired .head {
      grid-area: 1 / 2;
      min-height: 0;
      flex-direction: column;
      align-items: stretch;
      justify-content: space-between;
      padding-block: 2px 0;
    }
    .paired .watchers {
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 3;
      line-clamp: 3;
      white-space: normal;
      text-wrap: pretty;
    }
    .paired .controls {
      align-self: flex-end;
    }
    .paired .notes {
      grid-area: 2 / 1 / auto / -1;
    }
    .paired .notes:has(> :global(*)) {
      padding-block-start: 8px;
    }
    .paired .notes > :global(:first-child) {
      margin-block-start: 0;
    }
    .paired .notes > :global(:last-child) {
      margin-block-end: 0;
      padding-block-end: 0;
    }
  }
</style>
