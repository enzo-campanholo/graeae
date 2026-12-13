<script lang="ts">
  // Phase 10's variants (throwaway): the notes on one of your shares, as `OwnShare` decides
  // them (48 fps and the upload until dismissed, "Video only" for a screen with no sound,
  // software), drawn as `look` says: "panel", the real `SharerNote`s, or "line", each a label
  // line (soft with its close button when it can be dismissed, muted when quiet). A close
  // pressed from the keyboard sends the focus on to the share's Stop (`stop`).
  import X from "@lucide/svelte/icons/x";
  import { tick } from "svelte";
  import IconButton from "$lib/components/IconButton.svelte";
  import SharerNote from "$lib/components/room/SharerNote.svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import type { SharerNotes } from "$lib/media/sending.js";
  import type { ShareKind } from "$lib/share.js";

  let {
    kind,
    notes = null,
    audio = null,
    look,
    stop,
    class: className,
  }: {
    kind: ShareKind;
    notes?: SharerNotes | null;
    audio?: "on" | "off" | null;
    look: "panel" | "line";
    stop?: () => HTMLElement | null;
    class?: string;
  } = $props();

  let dismissed = $state({ at48: false, upload: false });

  async function dismiss(note: keyof typeof dismissed, event: MouseEvent) {
    dismissed[note] = true;
    if (event.detail !== 0) return;
    await tick();
    const now = document.activeElement;
    if (now === null || now === document.body) stop?.()?.focus();
  }

  const shown = $derived([
    ...(notes?.at48 && !dismissed.at48
      ? [{ id: "at48", text: t().room.ownShare.note48, dismiss: t().room.ownShare.note48Dismiss, ondismiss: (event: MouseEvent) => dismiss("at48", event) }]
      : []),
    ...(notes?.upload && !dismissed.upload
      ? [{ id: "upload", text: t().room.ownShare.noteUpload(notes.upload), dismiss: t().room.ownShare.noteUploadDismiss, ondismiss: (event: MouseEvent) => dismiss("upload", event) }]
      : []),
    ...(kind === "screen" && audio === null ? [{ id: "video-only", text: t().room.ownShare.noteVideoOnly }] : []),
    ...(notes?.software ? [{ id: "software", text: t().room.ownShare.noteSoftware }] : []),
  ]);
</script>

<div class={["grid", look === "line" && "gap-1", className]} aria-live="polite">
  {#each shown as note (note.id)}
    {#if look === "panel"}
      {#if "ondismiss" in note}
        <SharerNote label={note.dismiss ?? t().common.dismiss} ondismiss={note.ondismiss}>{note.text}</SharerNote>
      {:else}
        <!-- The quiet line takes its size and tone from where it sits, as OwnShare gives it. -->
        <div class="text-muted-foreground text-xs"><SharerNote>{note.text}</SharerNote></div>
      {/if}
    {:else if "ondismiss" in note}
      <div class="arrive-up flex items-start gap-1">
        <p class="text-soft flex-1 py-[max(0px,calc((var(--control-xs)-var(--label)*var(--label-lh))/2))] text-xs text-pretty">{note.text}</p>
        <IconButton label={note.dismiss ?? t().common.dismiss} size="icon-xs" side="top" class="-me-1 shrink-0" onclick={note.ondismiss}><X /></IconButton>
      </div>
    {:else}
      <p class="arrive-up text-muted-foreground text-xs text-pretty">{note.text}</p>
    {/if}
  {/each}
</div>
