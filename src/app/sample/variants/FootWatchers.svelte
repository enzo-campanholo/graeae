<script lang="ts">
  // Phase 10's variants (throwaway): who is watching one of your shares, cut to `lines` lines
  // and whole in a tooltip while cut, as `OwnShare` has it; `id` is what Stop is described by.
  import BdiParts from "$lib/components/BdiParts.svelte";
  import ClippedTip from "$lib/components/ClippedTip.svelte";
  import { watchersLine } from "$lib/words.js";

  let { id, watchers, lines = 1, class: className }: { id: string; watchers: readonly string[]; lines?: number; class?: string } = $props();

  const line = $derived(watchersLine(watchers));
</script>

<ClippedTip side="top">
  {#snippet trigger(props, measure)}
    <span
      {...props}
      {id}
      class={["text-muted-foreground text-xs tabular-nums", lines === 1 ? "truncate" : "clamp", className]}
      style:--lines={lines}
      {@attach measure}
    >
      {#each line as part, i (i)}{#if part.strong}<bdi class="text-soft font-medium">{part.text}</bdi>{:else}{part.text}{/if}{/each}
    </span>
  {/snippet}
  {#snippet content()}<BdiParts parts={line} />{/snippet}
</ClippedTip>

<style>
  .clamp {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: var(--lines);
    line-clamp: var(--lines);
    overflow: hidden;
    overflow-wrap: anywhere;
    text-wrap: pretty;
  }
</style>
