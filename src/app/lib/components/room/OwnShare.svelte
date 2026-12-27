<script lang="ts">
  // One of your own live shares at the foot of the bar, as one raised unit: a small preview,
  // what it is ("Your screen"), who is watching it, and Stop. A screen share with sound has
  // its audio switch beside Stop. Between them is the way to another source inside the live share:
  // for a screen the browser's picker again, and for a webcam, while there is another camera,
  // `CameraSwitch`; a failure of either is a note beneath. A screen share that sends no sound says
  // so in one line beneath. Stop has an id (`stop-screen`, `stop-webcam`), for the focus to go on to
  // when the share button that started it leaves the bar.
  //
  // Beneath it too, inside the unit, the notes only you see, from the share's statistics:
  // capture stuck at 48 fps and an upload that cannot carry 1080p, each until you dismiss it
  // or it no longer holds, and a quiet line while the share is encoded in software; a rule
  // above each one, across the unit, sets them off from the head and from each other.
  import ArrowLeftRight from "@lucide/svelte/icons/arrow-left-right";
  import Volume2 from "@lucide/svelte/icons/volume-2";
  import VolumeOff from "@lucide/svelte/icons/volume-off";
  import { tick, type Snippet } from "svelte";
  import type { ShareKind } from "$lib/share.js";
  import type { Blocked, CameraChoice, CameraWanted, ScreenSound } from "$lib/media/index.js";
  import type { SharerNotes } from "$lib/media/sending.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { watchersLine } from "$lib/words.js";
  import BdiParts from "../BdiParts.svelte";
  import ClippedTip from "../ClippedTip.svelte";
  import IconButton from "../IconButton.svelte";
  import CameraSwitch from "./CameraSwitch.svelte";
  import SharerNote from "./SharerNote.svelte";

  let {
    kind,
    watchers,
    audio = null,
    stopping = false,
    onstop,
    onaudio,
    camera = null,
    switching = false,
    unswitched = null,
    another = false,
    oncamera,
    onchange,
    onunswitched,
    onanother,
    notes = null,
    children,
  }: {
    kind: ShareKind;
    watchers: readonly string[];
    /** A screen share's sound: on, turned off by you, or not one it can send. Null when it has none. */
    audio?: ScreenSound;
    /** Stop was pressed and the share is ending. */
    stopping?: boolean;
    onstop?: () => void;
    /** Turn the share's sound on (true) or off (false). */
    onaudio?: (on: boolean) => void;
    /** The other cameras a webcam can go to. Null when there is none. */
    camera?: CameraChoice | null;
    /** The webcam is going to another camera, or you are picking another screen. */
    switching?: boolean;
    /** The last change did not work: what kept that camera or the picker from starting. */
    unswitched?: { why: Blocked | null } | null;
    oncamera?: (wanted: CameraWanted) => void;
    /** Pick something else for the screen share to show. */
    onchange?: () => void;
    /** The line on that change was dismissed. */
    onunswitched?: () => void;
    /** A webcam is on another camera than the one chosen on this device, which is not there. */
    another?: boolean;
    /** The line on that was dismissed. */
    onanother?: () => void;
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
  const dismiss = (note: keyof typeof dismissed, event: MouseEvent) => goes(event, () => (dismissed[note] = true));
  async function goes(event: MouseEvent, dismissing: () => void) {
    dismissing();
    if (event.detail !== 0) return;
    await tick();
    const now = document.activeElement;
    if (now === null || now === document.body) stopButton?.focus();
  }

  // Where the bar's foot scrolls (a phone held sideways), the line on a source that did not start
  // would come under its edge, and the press would seem lost: it is brought into view, once the
  // bar has made room for it on the next frame.
  let notesBox = $state<HTMLElement | null>(null);
  $effect(() => {
    if (!unswitched && !another) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => notesBox?.firstElementChild?.scrollIntoView({ block: "nearest" }));
    });
    return () => cancelAnimationFrame(frame);
  });

  // Stop pressed from a key (or a screen reader, `detail` 0) ends the share, and the unit goes
  // with its focus: the focus goes back to the share button that returns in its place, not to
  // the page. After a click, even on a Stop that Tab had reached, it is let go, as a click
  // anywhere lets it go. And only while Stop still holds it: the stop may take a moment, and
  // a member who has since clicked elsewhere or moved the focus on keeps where they went.
  let handBack = false;
  let moved: ((event: Event) => void) | null = null;
  const listen = (on: boolean) => {
    if (!moved) return;
    for (const type of ["pointerdown", "focusin"]) {
      if (on) document.addEventListener(type, moved, { capture: true });
      else document.removeEventListener(type, moved, { capture: true });
    }
  };
  function stop(event: MouseEvent) {
    if (stopping) return;
    handBack = event.detail === 0;
    if (handBack && !moved) {
      moved = (input) => {
        if (input.type === "pointerdown" || input.target !== stopButton) handBack = false;
      };
      listen(true);
    }
    onstop?.();
  }
  $effect(() => {
    if (!stopButton) return;
    return () => {
      listen(false);
      moved = null;
      if (!handBack) return;
      void tick().then(() => {
        const now = document.activeElement;
        if (now === null || now === document.body) document.getElementById(`share-${kind}`)?.focus();
      });
    };
  });
</script>

<figure class="share">
  <div class="preview picture-edge bg-letterbox relative aspect-video overflow-hidden rounded-lg">
    {@render children?.()}
  </div>
  <figcaption class="caption">
    <div class="head">
      <!-- Which share it is, in words, as forced colours wash the picture out; then who is
           watching, cut short (to a line, or to three stepped down), whole in a tooltip on
           hover and on focus. Stop is described by it, so the keyboard hears it. The words
           are for the eye: the preview already names the share to a screen reader. -->
      <span class="words">
        <span class="label text-soft text-sm font-medium" aria-hidden="true">{t().room.ownShare.previewLabel(kind, true)}</span>
        <ClippedTip side="top">
          {#snippet trigger(props, measure)}
            <span {...props} id="{uid}-watchers" class="watchers text-muted-foreground truncate text-xs tabular-nums" {@attach measure}>
              {#each line as part, i (i)}{#if part.strong}<bdi class="text-soft font-medium">{part.text}</bdi>{:else}{part.text}{/if}{/each}
            </span>
          {/snippet}
          {#snippet content()}<BdiParts parts={line} />{/snippet}
        </ClippedTip>
      </span>
      <!-- On the raised unit, both hover to raised-2, and Stop rests on it. -->
      <span class="controls flex shrink-0 items-center gap-1">
        {#if audio === "on" || audio === "off"}
          <IconButton
            label={t().room.ownShare.audioToggle(kind, audio === "on")}
            size="icon-xs"
            side="top"
            disabled={stopping}
            class={["hover:bg-raised-2", audio === "off" && "text-dim"].filter(Boolean).join(" ")}
            onclick={() => onaudio?.(audio !== "on")}
          >
            {#if audio === "on"}<Volume2 />{:else}<VolumeOff />{/if}
          </IconButton>
        {/if}
        {#if camera}<CameraSwitch choice={camera} off={stopping || switching} onchoose={oncamera} />{/if}
        {#if onchange}
          <IconButton label={t().room.ownShare.change} size="icon-xs" side="top" disabled={stopping || switching} class="hover:bg-raised-2" onclick={onchange}>
            <ArrowLeftRight />
          </IconButton>
        {/if}
        <Button
          id="stop-{kind}"
          variant="destructive"
          size="xs"
          class="bg-raised-2 aria-disabled:bg-raised-2/40 min-w-control-xs px-2 forced-colors:border"
          aria-label={t().room.ownShare.stopLabel(kind)}
          aria-describedby="{uid}-watchers"
          bind:ref={stopButton}
          aria-disabled={stopping ? "true" : undefined}
          onclick={stop}
        >
          {t().room.ownShare.stop}
        </Button>
      </span>
    </div>
    <!-- The bar leaves the foot room for the share above its notes (`data-notes`): on a short
         window the notes scroll, and the people keep their rows. -->
    <div bind:this={notesBox} class="notes" data-notes aria-live="polite">
      {#if unswitched}
        <SharerNote
          inShare
          label={t().common.dismiss}
          ondismiss={(event) => goes(event, () => onunswitched?.())}
          problem={kind === "screen" ? t().room.ownShare.changeFailed(unswitched.why) : t().room.ownShare.camera.failed(unswitched.why)}
        />
      {/if}
      {#if another}
        <SharerNote inShare label={t().common.dismiss} ondismiss={(event) => goes(event, () => onanother?.())}>
          {t().room.ownShare.camera.another}
        </SharerNote>
      {/if}
      {#if notes?.at48 && !dismissed.at48}
        <SharerNote inShare label={t().room.ownShare.note48Dismiss} ondismiss={(event) => dismiss("at48", event)}>
          {t().room.ownShare.note48}
        </SharerNote>
      {/if}
      {#if notes?.upload && !dismissed.upload}
        <SharerNote inShare label={t().room.ownShare.noteUploadDismiss} ondismiss={(event) => dismiss("upload", event)}>
          {t().room.ownShare.noteUpload(notes.upload)}
        </SharerNote>
      {/if}
      {#if kind === "screen" && audio === null}
        <SharerNote inShare>{t().room.ownShare.noteVideoOnly}</SharerNote>
      {:else if audio === "unsent"}
        <SharerNote inShare>{t().room.ownShare.noteUnsent}</SharerNote>
      {/if}
      {#if notes?.software}
        <SharerNote inShare>{t().room.ownShare.noteSoftware}</SharerNote>
      {/if}
    </div>
  </figcaption>
</figure>

<style>
  /* One raised unit: its 12px corners around the 8px preview, 4px in, and under it what the
     share is, who is watching with Stop, and its notes, so what belongs to which share is
     drawn. Under forced colours, which drop its tone, an edge. */
  .share {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
    padding: 4px;
    border-radius: 12px;
    background: var(--raised);
  }
  @media (forced-colors: active) {
    .share {
      border: 1px solid;
    }
  }
  /* At the unit's width, not the watchers' unbroken line; the words start 10px in (the
     unit's 4px and their own 6px), under the preview's corner. */
  .caption {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    padding-block: 0 2px;
    padding-inline: 6px 2px;
  }
  .head {
    display: flex;
    min-height: var(--control-sm);
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .words {
    display: grid;
    min-width: 0;
  }
  /* The notes read as a list: a 1px raised-2 rule above each one, between the head and the
     first and between one note and the next, so nothing hangs above the head or under the
     last. Every note's box is its text (a dismissible note's close button stands out of it
     by 4.5px above and below: `SharerNote`), so each rule is 6.5px from the text on either
     side: 14px between notes and above the first (the head's words above it, or stepped
     down the thumbnail's row), the rule 7.5px above its note. The close button keeps 2px
     clear of it, its ring on its edge. Under the last note its text is 9px from the unit's
     edge in both layouts (3px here, the caption's 2px and the unit's 4px; 5px and 4px
     stepped down). That keeps the room tight enough that a share's notes cost the
     shares at full width no more than they must: at 1920x953 both shares, with two notes
     on the screen, stay whole.
     The rule is the note's own, so it rises with it (`arrive-up`) and goes when it is
     dismissed. It runs to the unit's edges, through the unit's 4px and the 6px and 2px the
     words sit in from it (the caption's padding at full width, the notes' own stepped
     down, both logical, so it mirrors), and, a border, it stays under forced colours, in
     CanvasText. */
  .notes {
    display: grid;
    gap: 14px;
  }
  .notes:has(> :global(*)) {
    padding-block: 14px 3px;
  }
  /* A finger's close button is 44px over a line of text of 19px: the notes stand far enough
     apart for two of them. */
  @media (pointer: coarse) {
    .notes {
      gap: 26px;
    }
  }
  .notes > :global(*) {
    position: relative;
  }
  .notes > :global(*)::before {
    content: "";
    position: absolute;
    inset-inline: -10px -6px;
    top: -7.5px;
    border-top: 1px solid var(--raised-2);
  }
  /* When your shares at full width would not fit the bar's foot (the bar sets
     `data-compact` on the foot from what it measures: two shares on a 1366x768 laptop, or
     one with its notes on a shorter window), each steps down: a 112x63 thumbnail beside
     what it is, with the sound switch and Stop at the end of that line, and who is watching
     (to three lines) under it, about the thumbnail's height in all; its notes run the unit's
     width under both. */
  :global([data-compact]) > .share {
    grid-template-columns: 112px minmax(0, 1fr);
    gap: 0 10px;
  }
  :global([data-compact]) > .share .preview {
    align-self: start;
  }
  :global([data-compact]) > .share .caption {
    display: contents;
  }
  :global([data-compact]) > .share .head {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      "label controls"
      "watchers watchers";
    align-content: start;
    align-items: center;
    gap: 2px 4px;
    padding-inline-end: 2px;
  }
  :global([data-compact]) > .share .words {
    display: contents;
  }
  :global([data-compact]) > .share .label {
    grid-area: label;
    overflow-wrap: anywhere;
  }
  :global([data-compact]) > .share .controls {
    grid-area: controls;
  }
  :global([data-compact]) > .share .watchers {
    grid-area: watchers;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    white-space: normal;
    overflow-wrap: anywhere;
    text-wrap: pretty;
  }
  :global([data-compact]) > .share .notes {
    grid-column: 1 / -1;
    padding-inline: 6px 2px;
  }
  :global([data-compact]) > .share .notes:has(> :global(*)) {
    padding-block: 14px 5px;
  }
</style>
