<script lang="ts">
  // Persona 4's standby set over the empty stage: a round-shouldered television showing
  // what the channel has, colour bars while nothing is watched, static while the member
  // you follow is off air, and an OFF AIR card once the month's budget is used up. Its
  // chin carries the channel and the set's TV badge. It is decoration, hidden from
  // assistive technology, as the heading under it says the same; under any other
  // appearance it renders nothing. Its look is src/app/themes/persona4/stage.css.
  import { theme } from "$lib/theme.svelte.js";
  import Stamp from "../Stamp.svelte";

  // `channel` is what its chin reads: the room's, or CH-00 for Nothing here, a channel with none.
  let { signal, channel = "CH-01" }: { signal: "bars" | "static" | "off-air"; channel?: string } = $props();

  // SMPTE colour bars: seven bars, the castellations under them, and the PLUGE row.
  const top = ["grey", "yellow", "cyan", "green", "magenta", "red", "blue"];
  const middle = ["blue", "black", "magenta", "black", "cyan", "black", "grey"];
  const low = ["minus-i", "white", "plus-q", "black", "sub", "black", "super", "black"];
</script>

{#if theme.persona4}
  <div data-slot="standby-set" data-signal={signal} aria-hidden="true">
    <div data-slot="standby-screen">
      {#if signal === "bars"}
        <div data-slot="smpte">
          {#each [top, middle, low] as row, index (index)}
            <div>
              {#each row as bar, at (at)}<i style:background={bar === "white" ? "#fff" : `var(--smpte-${bar})`}></i>{/each}
            </div>
          {/each}
        </div>
      {:else if signal === "off-air"}
        <!-- A card keyed in white on the static, in stop's red. -->
        <span data-slot="standby-card"><Stamp text="OFF AIR" tone="off-air" /></span>
      {/if}
      <i data-slot="standby-static"></i>
    </div>
    <div data-slot="standby-chin">
      <span data-slot="standby-channel">{channel}</span>
      <Stamp text="TV" />
      <span data-slot="standby-knobs"><i></i><i></i></span>
    </div>
  </div>
{/if}
