<script lang="ts">
  // Every icon in the app, by name. In Dark, Light and Match system it is the Lucide icon
  // of that name, given exactly these props, so those appearances draw as they always did.
  // Under Persona 4 it is Persona 4's own glyph (src/app/themes/persona4/icons.ts): filled
  // shapes in `currentColor` in the same 24px box, with the same classes, so sizes and
  // colours set on it or on its control carry over.
  import type { SVGAttributes } from "svelte/elements";
  import { LUCIDE, type IconName } from "$lib/icons.js";
  import { theme } from "$lib/theme.svelte.js";
  import { GLYPHS } from "../../themes/persona4/icons.js";

  let {
    name,
    size,
    class: className,
    ...rest
  }: { name: IconName; size?: number; class?: string } & Omit<SVGAttributes<SVGSVGElement>, "class" | "children" | "color"> = $props();

  const Lucide = $derived(LUCIDE[name]);
  const glyph = $derived(GLYPHS[name]);
  // A glyph with a gap knocked through it (eye-off) masks it by an id of its own.
  const uid = $props.id();
  const cut = `p4-cut-${uid}`;
  // As Lucide: hidden from screen readers unless given a name or a role.
  const labelled = $derived(Object.keys(rest).some((key) => key.startsWith("aria-") || key === "role" || key === "title"));
</script>

{#if theme.persona4}
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size ?? 24}
    height={size ?? 24}
    viewBox="0 0 24 24"
    fill="currentColor"
    stroke="none"
    aria-hidden={labelled ? undefined : "true"}
    {...rest}
    class={["p4-icon", className]}
    data-icon={name}
  >
    {#if glyph.cut}
      <defs>
        <mask id={cut}>
          <rect width="24" height="24" fill="#fff" />
          <path d={glyph.cut.d} stroke="#000" stroke-width={glyph.cut.width} fill="none" />
        </mask>
      </defs>
    {/if}
    {#each glyph.parts as part, i (i)}
      {#if part.stroke}
        <path d={part.d} fill="none" stroke="currentColor" stroke-width={part.stroke} />
      {:else}
        <path d={part.d} fill-rule={part.evenodd ? "evenodd" : undefined} mask={part.cut ? `url(#${cut})` : undefined} />
      {/if}
    {/each}
  </svg>
{:else}
  <Lucide {...rest} {size} class={className} />
{/if}
