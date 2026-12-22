<script lang="ts">
  // The empty stage's one raised panel of 40px rows (`StageChoice`).
  import type { Snippet } from "svelte";

  let { children }: { children: Snippet } = $props();
</script>

<div class="choices">{@render children()}</div>

<style>
  /* One raised panel, its 12px corners around the 8px rows 4px in; under forced colours, which
     drop its tone, an edge. Never wider than the empty stage's scroller (its container), as
     beside the rail at 320, where its scrollbar leaves 216px. */
  .choices {
    display: grid;
    width: min(22rem, 100cqw);
    gap: 8px;
    padding: 4px;
    border-radius: 12px;
    background: var(--raised);
  }
  @media (forced-colors: active) {
    .choices {
      border: 1px solid;
    }
  }
</style>
