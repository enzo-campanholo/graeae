<script lang="ts">
  // "Click for sound", on a picture whose sound the browser refused until the page is
  // clicked: low on the picture's left, or an icon alone on a small one. Any click lets the
  // sound in, this one included. Under Persona 4 it is a slanted ink slab, and on a narrow
  // tile in the grid it sits in the caption instead (`where="caption"`, which the tile
  // renders from what this one tells it), off the picture
  // (src/app/themes/persona4/stage.css).
  import Icon from "$lib/components/Icon.svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import type { ShareKind } from "$lib/share.js";
  import { getSoundPrompt } from "./sound-prompt.ts";

  let {
    name,
    kind,
    small = false,
    where = "picture",
    onclick,
  }: { name: string; kind: ShareKind; small?: boolean; where?: "picture" | "caption"; onclick?: () => void } = $props();

  const tile = getSoundPrompt();
  // On the picture, it tells its tile it is there for as long as it is.
  $effect(() => {
    if (where === "picture" && tile) return tile.show(onclick);
  });
</script>

<button
  type="button"
  data-slot="click-for-sound"
  data-small={small || undefined}
  data-where={where}
  class={[
    "sound bg-raised/90 text-soft hover:text-fg absolute bottom-2 left-2 flex h-control-sm items-center gap-1.5 rounded-md text-xs transition-colors duration-150",
    small ? "w-control-sm justify-center" : "px-2.5",
  ]}
  aria-label={small ? t().room.stage.tile.clickForSoundLabel(name, kind) : undefined}
  {onclick}
>
  <Icon name="volume-off" class="size-icon-sm stroke-[1.75]" aria-hidden="true" />
  {#if !small}{t().room.stage.tile.clickForSound}{/if}
</button>

<style>
  /* Arrives as the screen notice does: 180ms, rising 4px. */
  .sound {
    box-shadow: var(--lift);
    animation: arrive 180ms var(--ease-out);
  }
  @keyframes arrive {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .sound {
      animation: none;
      transition: none;
    }
  }
</style>
