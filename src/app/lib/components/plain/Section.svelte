<script lang="ts">
  // A titled group on "You": its heading, an optional line saying what it is
  // for, and its contents. A group that is one field names it with its heading (`for`, the
  // field's id): the heading's words are the field's label, and the line under it,
  // `<for>-description`, describes it.
  import type { Snippet } from "svelte";

  let {
    title,
    description,
    for: field,
    children,
  }: { title: string; description?: string; for?: string; children: Snippet } = $props();
</script>

<section class="grid gap-3">
  <div class="grid gap-0.5">
    <h2 class="text-sm font-medium">{#if field}<label for={field}>{title}</label>{:else}{title}{/if}</h2>
    {#if description}<p id={field && `${field}-description`} class="text-muted-foreground text-pretty">{description}</p>{/if}
  </div>
  {@render children()}
</section>
