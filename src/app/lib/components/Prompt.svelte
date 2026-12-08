<script lang="ts">
  // Persona 4's rotated button prompt (Design Bible §4, R43): a round key cap and an
  // outlined label, the game's "× Back", at the foot of a full-screen surface. It is a
  // real button, named as the close button it stands for, with Escape as its key; only
  // one is ever in sight (a confirm open over the surface hides it).
  let { label, onclick }: { label: string; onclick: () => void } = $props();
</script>

<button type="button" data-slot="prompt" aria-label={label} aria-keyshortcuts="Escape" {onclick}>
  <span data-slot="prompt-key" aria-hidden="true">Esc</span><span data-slot="prompt-label" aria-hidden="true">{label}</span>
</button>
