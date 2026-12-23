<script lang="ts">
  // Renders a sentence whose set-apart pieces (`strong: true`) are literal: a secret's name, a
  // file. Each is mono and never translated, where `BdiParts` isolates a name someone typed.
  import type { Part } from "$lib/i18n/index.svelte.js";

  let { parts }: { parts: readonly Part[] } = $props();
</script>

<span>{#each parts as part, i (i)}{#if part.strong}<code class="text-soft font-mono text-xs" translate="no">{part.text}</code>{:else}{part.text}{/if}{/each}</span>
