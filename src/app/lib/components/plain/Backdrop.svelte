<script lang="ts">
  // Persona 4's ambient backdrop (Design Bible §7, Pages and marks). Behind the pages a
  // member stands on alone (Nothing here, the invite, setup), the Midnight Channel's night:
  // deep blue, a few needle flares and the faintest interference (R31, R37). Behind the list
  // of rooms, on the yellow field, the equalizer's pale lozenges at the bottom right (R01,
  // R11). Decoration only: hidden from assistive technology and the pointer, and under any
  // other appearance not in the page at all. Its look is src/app/themes/persona4/pages.css.
  import { theme } from "$lib/theme.svelte.js";

  let { ground = "night" }: { ground?: "night" | "field" } = $props();

  // Where the flares sit, in % of the window, and how tall each is, in px (each is 0.9 as
  // wide): four sizes, clear of the centred card at both sizes, the two big ones in opposite
  // corners, as R31 and R37 have them.
  const GLINTS = [
    { x: 10, y: 22, size: 190 },
    { x: 20, y: 40, size: 26 },
    { x: 16, y: 80, size: 52 },
    { x: 4, y: 60, size: 22 },
    { x: 30, y: 10, size: 26 },
    { x: 84, y: 16, size: 96 },
    { x: 94, y: 36, size: 22 },
    { x: 88, y: 76, size: 180 },
    { x: 73, y: 92, size: 26 },
    { x: 70, y: 7, size: 22 },
  ];
</script>

{#if theme.persona4}
  <div data-slot="p4-backdrop" data-ground={ground} aria-hidden="true">
    {#if ground === "night"}
      {#each GLINTS as glint, index (index)}
        <svg viewBox="0 0 90 100" style:left="{glint.x}%" style:top="{glint.y}%" style:width="{glint.size * 0.9}px" style:height="{glint.size}px">
          <!-- A needle flare: four arms, the vertical one a little longer, each tapering to a hairline. -->
          <path d="M45 0C45.8 30 47.4 46.6 90 50C47.4 53.4 45.8 70 45 100C44.2 70 42.6 53.4 0 50C42.6 46.6 44.2 30 45 0Z" />
        </svg>
      {/each}
    {/if}
  </div>
{/if}
