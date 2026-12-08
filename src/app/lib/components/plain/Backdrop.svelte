<script lang="ts">
  // Persona 4's ambient backdrop (Design Bible §7, Pages and marks). Behind the pages a
  // member stands on alone (Nothing here, the invite, setup), the Midnight Channel's night:
  // deep blue, a few four-pointed glints and faint interference (R31, R37). Behind the list
  // of rooms, on the yellow field, the equalizer's pale lozenges at the bottom right (R01,
  // R11). Decoration only: hidden from assistive technology and the pointer, and under any
  // other appearance not in the page at all. Its look is src/app/themes/persona4/pages.css.
  import { theme } from "$lib/theme.svelte.js";

  let { ground = "night" }: { ground?: "night" | "field" } = $props();

  // Where the glints sit, in % of the window, and how big each is, in px: clear of the
  // centred card at both sizes, the big ones in opposite corners, as R37 has them.
  const GLINTS = [
    { x: 9, y: 16, size: 84 },
    { x: 19, y: 34, size: 18 },
    { x: 15, y: 78, size: 34 },
    { x: 4, y: 58, size: 14 },
    { x: 31, y: 9, size: 16 },
    { x: 84, y: 14, size: 40 },
    { x: 94, y: 33, size: 16 },
    { x: 88, y: 80, size: 96 },
    { x: 74, y: 92, size: 20 },
    { x: 69, y: 6, size: 13 },
  ];
</script>

{#if theme.persona4}
  <div data-slot="p4-backdrop" data-ground={ground} aria-hidden="true">
    {#if ground === "night"}
      {#each GLINTS as glint, index (index)}
        <svg viewBox="0 0 24 24" style:left="{glint.x}%" style:top="{glint.y}%" style:width="{glint.size}px" style:height="{glint.size}px">
          <path d="M12 0C12.7 7.6 16.4 11.3 24 12C16.4 12.7 12.7 16.4 12 24C11.3 16.4 7.6 12.7 0 12C7.6 11.3 11.3 7.6 12 0Z" />
        </svg>
      {/each}
    {/if}
  </div>
{/if}
