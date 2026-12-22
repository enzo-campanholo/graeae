<script lang="ts">
  // The empty stage's one raised panel of 40px rows (`StageChoice`), its 12px corners around the
  // 8px rows 4px in; under forced colours, which drop its tone, an edge. Never wider than the
  // empty stage's scroller (its container), as beside the rail at 320, where its scrollbar
  // leaves 216px.
  import type { Snippet } from "svelte";

  let { children }: { children: Snippet } = $props();
</script>

<div class="bg-raised grid w-[min(22rem,100cqw)] gap-2 rounded-xl p-1 forced-colors:border">{@render children()}</div>
