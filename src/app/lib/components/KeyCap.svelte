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

<kbd translate="no" class={["cap font-mono text-key leading-none font-medium", size, { down }]}>{@render children()}</kbd>

<style>
  .cap {
    display: inline-grid;
    min-width: 24px;
    height: 22px;
    flex-shrink: 0;
    place-items: center;
    padding: 0 7px;
    /* The side, inside its box, so the face and the side together are centred on a line. */
    margin-bottom: 2px;
    border-radius: 6px;
    background: var(--cap);
    box-shadow: 0 2px 0 var(--cap-side);
    color: var(--soft);
    user-select: none;
    transition:
      translate 80ms,
      box-shadow 80ms,
      background-color var(--cap-fade, 0s) cubic-bezier(0.65, 0.05, 0.36, 1),
      color var(--cap-fade, 0s) cubic-bezier(0.65, 0.05, 0.36, 1);
  }
  .lg {
    width: 100%;
    height: 34px;
    border-radius: 8px;
    font-size: var(--tag);
  }
  .down {
    --cap-fade: 0s;
    color: var(--fg);
  }
  /* Under reduced motion nothing moves: a key held only brightens. */
  @media (prefers-reduced-motion: no-preference) {
    .down {
      translate: 0 2px;
      box-shadow: 0 0 0 var(--cap-side);
    }
  }
  .cap :global(svg) {
    width: 14px;
    height: 14px;
    stroke-width: 2;
  }
  @media (forced-colors: active) {
    .cap {
      border: 1px solid;
    }
  }
</style>
