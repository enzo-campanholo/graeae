<script lang="ts">
  // An owner section's side column: the thing picked in the list beside it, in full, on a
  // raised panel. Every section has one, at the same place (`owner-columns`), so the
  // list is always on the left and what it holds is always on the right.
  //
  // Controls inside sit one step up, on raised-2: an input, a secondary button, a row's
  // hover.
  import type { Snippet } from "svelte";

  let { label, children }: { label: string; children: Snippet } = $props();
</script>

<!-- 8px down from the section's name line, level with the name's letters rather than its
     line box, and clear of the close button above its corner; it sticks where it rests. -->
<aside class="bg-raised sticky top-11 mt-2 grid min-w-0 grid-cols-1 gap-6 rounded-xl p-5 forced-colors:border" aria-label={label}>
  {@render children()}
</aside>
