<script lang="ts">
  // A note on your own live share that only you see, driven by its statistics. Inside a
  // share (`OwnShare`), every note is a label line: soft with a close button when it can be
  // dismissed, muted when quiet, like "Video only". On its own by the share buttons ("Now
  // sharing from your other device"), a dismissible note sits on a small raised panel with
  // its close button. Neither blocks anything; each rises 4px as it comes.
  import X from "@lucide/svelte/icons/x";
  import type { Snippet } from "svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import IconButton from "../IconButton.svelte";

  let {
    label,
    ondismiss,
    inShare = false,
    children,
  }: {
    /** What the close button says it closes. */
    label?: string;
    /** The close button pressed: its click, whose `detail` is 0 from the keyboard. */
    ondismiss?: (event: MouseEvent) => void;
    /** It sits inside a share's raised unit, as a line, rather than on a panel of its own. */
    inShare?: boolean;
    children: Snippet;
  } = $props();

  // The room that centres a line of label text on the 28px close button. In a share, a quiet
  // note keeps the same above and below, so every note's text sits the same distance from
  // the rules between them (`OwnShare`).
  const centred = "py-[max(0px,calc((var(--control-xs)-var(--label)*var(--label-lh))/2))]";
</script>

{#if ondismiss}
  <!-- The close button hovers to raised-2, whether on the share's unit or the panel, both raised. -->
  <div class={["arrive-up flex items-start gap-1", !inShare && "bg-raised mb-2 rounded-lg py-1.5 ps-2.5 pe-1 forced-colors:border"]}>
    <p class={["text-soft flex-1 text-xs text-pretty", centred]}>{@render children()}</p>
    <IconButton label={label ?? t().common.dismiss} size="icon-xs" side="top" class="hover:bg-raised-2 shrink-0" onclick={ondismiss}>
      <X />
    </IconButton>
  </div>
{:else}
  <p class={["arrive-up text-muted-foreground text-xs text-pretty", inShare && centred]}>{@render children()}</p>
{/if}
