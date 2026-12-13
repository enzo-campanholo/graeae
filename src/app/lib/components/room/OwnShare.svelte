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
  import { tick, type Snippet } from "svelte";
  import type { ShareKind } from "$lib/share.js";
  import type { SharerNotes } from "$lib/media/sending.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { watchersLine } from "$lib/words.js";
  import BdiParts from "../BdiParts.svelte";
  import ClippedTip from "../ClippedTip.svelte";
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
  } = $props();

  const line = $derived(watchersLine(watchers));
  const uid = $props.id();

  /** Notes you dismissed. One comes back if it goes away by itself and later holds again. */
  let dismissed = $state({ at48: false, upload: false });
  $effect(() => {
    if (!notes?.at48 && dismissed.at48) dismissed.at48 = false;
    if (!notes?.upload && dismissed.upload) dismissed.upload = false;
  });

  // Its close button goes with the note, so, pressed from the keyboard, the focus goes on to
  // this share's Stop rather than to nothing. (A click leaves it, as a click anywhere does.)
  let stopButton = $state<HTMLElement | null>(null);
  async function dismiss(note: keyof typeof dismissed, event: MouseEvent) {
    dismissed[note] = true;
    if (event.detail !== 0) return;
    await tick();
    const now = document.activeElement;
    if (now === null || now === document.body) stopButton?.focus();
  }
</script>

<figure class="share grid grid-cols-1">
  <div class="preview picture-edge bg-letterbox relative aspect-video overflow-hidden rounded-lg">
    {@render children?.()}
  </div>
  <figcaption class="caption text-muted-foreground grid grid-cols-1 px-0.5 text-xs">
    <div class="head flex min-h-control-lg items-center justify-between gap-2">
      <!-- Cut short (to a line, or to three as a row), who is watching opens whole in a
           tooltip on hover and on focus; Stop is described by it, so the keyboard hears it. -->
      <ClippedTip side="top">
        {#snippet trigger(props, measure)}
          <span {...props} id="{uid}-watchers" class="watchers truncate tabular-nums" {@attach measure}>
            {#each line as part, i (i)}{#if part.strong}<bdi class="text-soft font-medium">{part.text}</bdi>{:else}{part.text}{/if}{/each}
          </span>
        {/snippet}
        {#snippet content()}<BdiParts parts={line} />{/snippet}
      </ClippedTip>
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
        <Button
          variant="destructive"
          size="xs"
          class="bg-raised aria-disabled:bg-raised/40 px-2"
          aria-label={t().room.ownShare.stopLabel(kind)}
          aria-describedby="{uid}-watchers"
          bind:ref={stopButton}
          aria-disabled={stopping ? "true" : undefined}
          onclick={() => !stopping && onstop?.()}
        >
          {t().room.ownShare.stop}
        </Button>
      </span>
    </div>
    <div class="notes grid" aria-live="polite">
      {#if notes?.at48 && !dismissed.at48}
        <SharerNote label={t().room.ownShare.note48Dismiss} ondismiss={(event) => dismiss("at48", event)}>
          {t().room.ownShare.note48}
        </SharerNote>
      {/if}
      {#if notes?.upload && !dismissed.upload}
        <SharerNote label={t().room.ownShare.noteUploadDismiss} ondismiss={(event) => dismiss("upload", event)}>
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
  /* When your shares at full width would not fit the bar's foot (the bar sets
     `data-compact` on the foot from what it measures: two shares on a 1366x768 laptop, or
     one with its notes on a shorter window), each steps down to a row: a 160x90 thumbnail
     with who is watching beside it, wrapping, and the sound switch and Stop at the row's
     bottom end; its notes run the bar's width under it. The caption takes both of the
     share's columns as a subgrid, so the notes stay in it. Shares are 12px apart, 8px after
     the last. */
  :global([data-compact]) > .share {
    grid-template-columns: 160px minmax(0, 1fr);
    grid-template-rows: auto auto;
    column-gap: 12px;
    padding-block-end: 8px;
  }
  :global([data-compact]) > .share:not(:last-child) {
    padding-block-end: 12px;
  }
  /* A three-line caption can run taller than the thumbnail; the thumbnail keeps 16:9. */
  :global([data-compact]) > .share .preview {
    grid-area: 1 / 1;
    align-self: start;
  }
  :global([data-compact]) > .share .caption {
    grid-area: 1 / 1 / span 2 / -1;
    grid-template-columns: subgrid;
    grid-template-rows: subgrid;
  }
  :global([data-compact]) > .share .head {
    grid-area: 1 / 2;
    min-height: 0;
    flex-direction: column;
    align-items: stretch;
    justify-content: space-between;
    gap: 4px;
    padding-block: 2px 0;
  }
  :global([data-compact]) > .share .watchers {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    white-space: normal;
    overflow-wrap: anywhere;
    text-wrap: pretty;
  }
  :global([data-compact]) > .share .controls {
    align-self: flex-end;
  }
  :global([data-compact]) > .share .notes {
    grid-area: 2 / 1 / auto / -1;
  }
  :global([data-compact]) > .share .notes:has(> :global(*)) {
    padding-block-start: 8px;
  }
  :global([data-compact]) > .share .notes > :global(:first-child) {
    margin-block-start: 0;
  }
  /* The share's own padding ends it: the last note's margin goes, and a quiet line's
     padding, but a dismissible note keeps the padding inside its panel. */
  :global([data-compact]) > .share .notes > :global(:last-child) {
    margin-block-end: 0;
  }
  :global([data-compact]) > .share .notes > :global(p.note:last-child) {
    padding-block-end: 0;
  }
</style>
