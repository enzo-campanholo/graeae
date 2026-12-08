<script lang="ts">
  // A titled group on "You": its heading, an optional line saying what it is
  // for, and its contents. Under Persona 4 it is a row of the config screen, its label
  // column beside its contents, and `id` is where its tab jumps to (`tabindex="-1"`, so the
  // jump can take the focus there too). Other appearances have no tabs, so it carries neither.
  import type { Snippet } from "svelte";
  import { theme } from "$lib/theme.svelte.js";

  let {
    title,
    description,
    id,
    children,
  }: { title: string; description?: string; id?: string; children: Snippet } = $props();

  const jumpTo = $derived(theme.persona4 ? id : undefined);
</script>

<!-- A row You's tabs jump to takes focus by script (-1), never by Tab. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<section id={jumpTo} data-slot="you-row" tabindex={jumpTo ? -1 : undefined} class="grid gap-3 outline-none">
  <div data-slot="you-row-label" class="grid gap-0.5">
    <h2 class="text-sm font-medium">{title}</h2>
    {#if description}<p class="text-muted-foreground">{description}</p>{/if}
  </div>
  <div data-slot="you-row-value" class="contents">{@render children()}</div>
</section>
