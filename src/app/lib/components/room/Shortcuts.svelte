<script lang="ts">
  // One-off picks for the whole room, as three icons at the right of the "Here" heading:
  // every webcam, everything, nothing. They follow nobody. Each is named by its tooltip
  // ("Watch every webcam", "Watch everything", "Watch nothing"), and the group is "Watch".
  // The one whose pick the stage holds rests lit, as a pressed control: a raised-2 pill
  // inside the edge, as a watched share icon. None is while the
  // stage holds anything else. "Nothing" is a closed eye, not the eye-off that stops
  // watching one share on a tile.
  import EyeClosed from "@lucide/svelte/icons/eye-closed";
  import Eye from "@lucide/svelte/icons/eye";
  import Video from "@lucide/svelte/icons/video";
  import type { Component } from "svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import type { Shortcut } from "$lib/room-client.svelte.js";
  import IconButton from "../IconButton.svelte";

  let { picked = null, onpick }: { picked?: Shortcut | null; onpick?: (what: Shortcut) => void } = $props();

  const shortcuts: { what: Shortcut; icon: Component }[] = [
    { what: "webcams", icon: Video },
    { what: "everything", icon: Eye },
    { what: "nothing", icon: EyeClosed },
  ];
</script>

<div class="flex items-center gap-0.5" role="group" aria-label={t().room.shortcuts.groupLabel}>
  {#each shortcuts as shortcut (shortcut.what)}
    {@const lit = shortcut.what === picked}
    <IconButton
      label={t().room.shortcuts[shortcut.what]}
      size="icon-xs"
      pressed={lit}
      class={lit ? "bg-raised-2 text-fg inset-ring inset-ring-edge hover:bg-raised-2-hover forced-colors:border" : "text-faint"}
      onclick={() => onpick?.(shortcut.what)}
    >
      <shortcut.icon />
    </IconButton>
  {/each}
</div>
