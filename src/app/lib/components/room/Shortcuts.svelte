<script lang="ts">
  // One-off picks for the whole room, as three icons at the right of the "Here" heading:
  // every webcam, everything, nothing. They follow nobody. Each is named by its tooltip
  // ("Watch every webcam", "Watch everything", "Watch nothing"), and the group is "Watch".
  // The one whose pick the stage holds rests lit, as a pressed control: the foreground on a
  // raised-2 pill, as a watched share icon has the eye's ink. The lit glyph is 4.11:1 (dark)
  // and 4.62:1 (light) in luminance from a faint one, so it shows in greyscale and the pill
  // needs no edge; more contrast closes that gap, so there the pill takes back a 1px edge,
  // and forced colours, which drop both, a border. One not lit hovers to the same pill and
  // stays faint, so it never looks lit. None is while the stage holds anything else.
  // "Nothing" is a closed eye, not the eye-off that stops watching one share on a tile.
  import EyeClosed from "@lucide/svelte/icons/eye-closed";
  import Eye from "@lucide/svelte/icons/eye";
  import Video from "@lucide/svelte/icons/video";
  import type { Component } from "svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import type { Shortcut } from "$lib/room-client.svelte.js";
  import IconButton from "../IconButton.svelte";

  let {
    picked = null,
    stopped = false,
    onpick,
  }: {
    picked?: Shortcut | null;
    /** Nobody can watch now (the usage budget is used up): all three are off, and none lit. */
    stopped?: boolean;
    onpick?: (what: Shortcut) => void;
  } = $props();

  const shortcuts: { what: Shortcut; icon: Component }[] = [
    { what: "webcams", icon: Video },
    { what: "everything", icon: Eye },
    { what: "nothing", icon: EyeClosed },
  ];
</script>

<div class="flex items-center gap-0.5" role="group" aria-label={t().room.shortcuts.groupLabel}>
  {#each shortcuts as shortcut (shortcut.what)}
    {const lit = $derived(!stopped && shortcut.what === picked)}
    <IconButton
      label={t().room.shortcuts[shortcut.what]}
      size="icon-xs"
      pressed={lit}
      disabled={stopped}
      class={[
        "not-forced-colors:pointer-coarse:touch-pill",
        lit
          ? "bg-raised-2 text-fg hover:bg-raised-2-hover contrast-more:inset-ring contrast-more:inset-ring-edge forced-colors:border"
          : stopped
            ? "text-faint hover:bg-transparent hover:text-faint"
            : "text-faint hover:bg-raised-2 hover:text-faint",
      ].join(" ")}
      onclick={() => onpick?.(shortcut.what)}
    >
      <shortcut.icon />
    </IconButton>
  {/each}
</div>
