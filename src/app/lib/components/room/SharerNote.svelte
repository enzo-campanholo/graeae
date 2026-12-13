<script lang="ts">
  // A note on your own live share that only you see, driven by its statistics. A note
  // with `ondismiss` sits on a small raised panel with a close button; a quiet one is a
  // single muted line, like "Video only". Neither blocks anything; each rises 4px as it comes.
  // `note` is what OwnShare finds them by, to end a stepped-down share on its last one.
  import X from "@lucide/svelte/icons/x";
  import type { Snippet } from "svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import IconButton from "../IconButton.svelte";

  let {
    label,
    ondismiss,
    children,
  }: {
    /** What the close button says it closes. */
    label?: string;
    /** The close button pressed: its click, whose `detail` is 0 from the keyboard. */
    ondismiss?: (event: MouseEvent) => void;
    children: Snippet;
  } = $props();
</script>

{#if ondismiss}
  <div class="note arrive-up bg-raised mb-2 flex items-start gap-1 rounded-lg py-1.5 ps-2.5 pe-1 forced-colors:border">
    <p class="text-soft flex-1 py-[max(0px,calc((var(--control-xs)-var(--label)*var(--label-lh))/2))] text-xs text-pretty">{@render children()}</p>
    <IconButton label={label ?? t().common.dismiss} size="icon-xs" side="top" class="hover:bg-raised-2 shrink-0" onclick={ondismiss}>
      <X />
    </IconButton>
  </div>
{:else}
  <p class="note arrive-up -mt-1 pb-2 text-pretty">{@render children()}</p>
{/if}
