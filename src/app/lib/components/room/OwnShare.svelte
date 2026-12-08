<script lang="ts">
  // One of your own live shares at the foot of the bar: a small preview, who is
  // watching it, and Stop. A screen share with sound has its audio switch beside Stop; a
  // screen share that ended up with no sound says so in one line beneath.
  //
  // Beneath it too, the notes only you see, from the share's statistics: capture stuck at
  // 48 fps and an upload that cannot carry 1080p, each until you dismiss it or it no longer
  // holds, and a quiet line while the share is encoded in software.
  //
  // Under Persona 4 an ON AIR stamp leads the caption until Stop is pressed.
  import Icon from "$lib/components/Icon.svelte";
  import type { Snippet } from "svelte";
  import type { ShareKind } from "$lib/share.js";
  import type { SharerNotes } from "$lib/media/sending.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { watchersLine } from "$lib/words.js";
  import IconButton from "../IconButton.svelte";
  import Stamp from "../Stamp.svelte";
  import { theme } from "$lib/theme.svelte.js";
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

<figure data-slot="own-share" data-kind={kind} data-paired={paired || undefined} class="grid">
  <div data-slot="own-preview" class={["preview bg-letterbox relative aspect-video overflow-hidden rounded-lg", paired && "paired"]}>
    {@render children?.()}
  </div>
  <figcaption data-slot="own-caption" class="text-muted-foreground grid px-0.5 text-xs">
    <div data-slot="own-head" class="flex h-control-lg items-center justify-between gap-2">
      {#if !stopping}<Stamp text="ON AIR" tone="on-air" />{/if}
      <!-- Persona 4's card heads the preview with the kind, as the stage's captions do; the
           preview's and Stop's names already say it, so it is not read out again. -->
      {#if theme.persona4}<span data-slot="own-kind" aria-hidden="true">{t().room.shareKind(kind)}</span>{/if}
      {#if theme.persona4}<span class="me-auto"></span>{:else}{@render watching()}{/if}
      <span data-slot="own-actions" class="flex shrink-0 items-center gap-1">
        {#if audio}
          <IconButton
            label={t().room.ownShare.audioToggle(kind, audio === "on")}
            size="icon-xs"
            side="top"
            disabled={stopping}
            class={audio === "off" ? "text-dim" : undefined}
            onclick={() => onaudio?.(audio !== "on")}
          >
            {#if audio === "on"}<Icon name="volume-2" />{:else}<Icon name="volume-off" />{/if}
          </IconButton>
        {/if}
        <Button variant="destructive" size="xs" class="bg-raised px-2" aria-label={t().room.ownShare.stopLabel(kind)} disabled={stopping} onclick={onstop}>
          {t().room.ownShare.stop}
        </Button>
      </span>
    </div>
    <!-- Persona 4's card has its head over the preview and who is watching under it. -->
    {#if theme.persona4}{@render watching()}{/if}
    <div data-slot="own-notes" class="grid" aria-live="polite">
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

{#snippet watching()}
  <span data-slot="own-watchers" class="me-auto truncate" title={line.map((part) => part.text).join("")}>
    {#each line as part, i (i)}{#if part.name}<span class="text-soft font-medium">{part.text}</span>{:else}{part.text}{/if}{/each}
  </span>
{/snippet}

<style>
  /* On a short window (a 1366x768 laptop), two full-width previews and their notes would
     push the people and the Watch row out of the bar. Each preview steps down to a 16:9
     thumbnail 112px high, on the caption's left edge; at 1080p nothing changes. */
  @media (max-height: 800px) {
    .preview.paired {
      justify-self: start;
      /* Persona 4 steps it down further (--own-thumb), so its roster keeps Dark's rows. */
      height: var(--own-thumb, 112px);
    }
  }
</style>
