<script lang="ts">
  // A key drawn as a key: a face over a 2px side, which goes down onto the surface while the
  // real key is held. For what is played or pressed there and then (the dino game's keys and
  // its row on the empty stage); a key a tooltip mentions stays plain (`ui/kbd`). Tone only,
  // no border; under forced colours, which drop its tones, an edge.
  import type { Snippet } from "svelte";

  let {
    codes,
    size = "sm",
    children,
  }: {
    /** The real keys it stands for, by `KeyboardEvent.code`. */
    codes: readonly string[];
    /** `sm` sits in a line or a row; `lg`, as wide as its place, is part of a keyboard. */
    size?: "sm" | "lg";
    children: Snippet;
  } = $props();

  let down = $state(false);
</script>

<svelte:window
  onkeydown={(event) => {
    if (codes.includes(event.code)) down = true;
  }}
  onkeyup={(event) => {
    if (codes.includes(event.code)) down = false;
  }}
  onblur={() => (down = false)}
/>

<kbd translate="no" class={["cap font-mono text-key leading-none font-medium", size, { down }]}><span class="face">{@render children()}</span></kbd>

<style>
  /* The side: it stays where it is, and the face goes down onto it. It and the name at rest go
     over to the dino game's night with the ground under them (`--cap-fade`); a press does not
     wait for that. */
  .cap {
    display: inline-grid;
    flex-shrink: 0;
    /* The side, inside its box, so the face and the side together are centred on a line. */
    margin-bottom: 2px;
    border-radius: 6px;
    box-shadow: 0 2px 0 var(--cap-side);
    color: var(--soft);
    user-select: none;
    transition:
      box-shadow var(--cap-fade, 0s),
      color var(--cap-fade, 0s);
  }
  .face {
    display: grid;
    min-width: 24px;
    height: 22px;
    place-items: center;
    padding: 0 7px;
    border-radius: inherit;
    background: var(--cap);
    /* A button it is part of lights it under the pointer (`StageGame.svelte`). */
    color: var(--cap-name, inherit);
    transition:
      translate 80ms,
      background-color var(--cap-fade, 0s);
  }
  .lg {
    width: 100%;
    border-radius: 8px;
    font-size: var(--tag);
  }
  .lg .face {
    height: 34px;
  }
  .down .face {
    color: var(--fg);
  }
  /* Under reduced motion nothing moves: a key held only brightens. */
  @media (prefers-reduced-motion: no-preference) {
    .down .face {
      translate: 0 2px;
    }
  }
  @media (forced-colors: active) {
    .face {
      border: 1px solid;
    }
  }
</style>
