<script lang="ts">
  // The pages a member stands on alone, one centred column on the ground: Nothing here, the
  // invite and setup. Under Persona 4 they stand on the Midnight Channel's night (Backdrop)
  // as a yellow card on an ink offset, with a broadcast band of stamps across its top
  // (Design Bible §7, Pages and marks); `bare` (a page still loading) keeps the night but no
  // card. Under any other appearance it is the plain centred column it always was. Its look
  // is src/app/themes/persona4/pages.css.
  import type { Snippet } from "svelte";
  import { theme } from "$lib/theme.svelte.js";
  import { cn } from "$lib/utils.js";
  import Stamp from "../Stamp.svelte";
  import Backdrop from "./Backdrop.svelte";

  let {
    stamps = [],
    bare = false,
    class: className,
    children,
  }: {
    /** The band's stamps under Persona 4, left to right; the last one sits at the right. */
    stamps?: { text: string; tone?: "on-air" | "off-air" }[];
    bare?: boolean;
    class?: string;
    children: Snippet;
  } = $props();
</script>

<main class="grid min-h-dvh place-items-center p-6" data-slot="entry-page">
  <Backdrop />
  <div data-slot="entry-card" data-bare={bare || undefined} class={cn("grid justify-items-center text-center", className)}>
    {#if theme.persona4 && !bare && stamps.length}
      <div data-slot="entry-band" aria-hidden="true">
        {#each stamps as stamp, index (index)}<Stamp text={stamp.text} tone={stamp.tone} />{/each}
      </div>
    {/if}
    {@render children()}
  </div>
</main>
