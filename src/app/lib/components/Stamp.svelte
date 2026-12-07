<script lang="ts">
  // A broadcast stamp beside a heading or a state (ON AIR, OFF AIR, CH-01, TV, SYSTEM):
  // Persona 4's decoration, never read out, as the words beside it already say what it
  // means. Under any other appearance it renders nothing at all. Its look is
  // src/app/themes/persona4/stamps.css; `tone` picks the plate: white (the default), red
  // for a share on air, ink for one off air.
  import { theme } from "$lib/theme.svelte.js";

  let {
    text,
    tone,
    class: className,
  }: {
    /** What the stamp prints, in capitals. */
    text: string;
    tone?: "on-air" | "off-air";
    /** Where it sits in its row, for a call site whose layout needs it. */
    class?: string;
  } = $props();
</script>

{#if theme.persona4}<span data-slot="stamp" data-tone={tone} aria-hidden="true" class={className}>{text}</span>{/if}
