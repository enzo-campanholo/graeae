<script lang="ts">
  // Renders a sentence whose user-typed names (`strong: true`) sit in `<bdi>`, so
  // mixed-direction names never disturb the punctuation or words around them. One inline
  // span holds the sentence, so a flex or grid parent (a button) cannot split it into items.
  import type { Part } from "$lib/i18n/index.svelte.js";

  let { parts }: { parts: readonly Part[] } = $props();
</script>

<span>{#each parts as part, i (i)}{#if part.strong}<bdi>{part.text}</bdi>{:else}{part.text}{/if}{/each}</span>
