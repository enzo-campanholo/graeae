<script lang="ts">
  // Phase 10's variants (throwaway): one choice on the empty stage, as the variants draw it.
  // It behaves as `StageChoice` does (a keyed choice names its key in its tooltip; off, it stays
  // focusable with its press ignored; starting, its fill and what it holds dim to 40%, and
  // under forced colours it goes GrayText), so the variants differ only in how they are laid
  // out. Its tones come from its parent: `--rest` and `--hover` (fills), `--focus-offset`.
  import type { Snippet } from "svelte";
  import { Kbd } from "$lib/components/ui/kbd/index.js";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";

  let {
    class: className,
    name,
    key,
    keyLabel,
    disabled = false,
    starting = false,
    quiet = false,
    edge = true,
    onclick,
    children,
  }: {
    class?: string;
    /** The accessible name, where what it shows alone does not say what it does. */
    name?: string;
    /** The keyboard shortcut, shown in the tooltip and announced. */
    key?: string;
    /** What the tooltip says before the key. */
    keyLabel?: string;
    disabled?: boolean;
    starting?: boolean;
    /** Holds its tooltip shut while the panel it opened sits where the tooltip would show. */
    quiet?: boolean;
    /** Draws a 1px edge under forced colours, which drop its fill. */
    edge?: boolean;
    onclick?: () => void;
    children: Snippet;
  } = $props();

  let open = $state(false);
  $effect(() => {
    if ((!key || quiet) && open) open = false;
  });
</script>

{#snippet choice(props: Record<string, unknown>)}
  <button
    {...props}
    type="button"
    class={["v-choice", className, { starting: disabled && starting, edge }]}
    aria-disabled={disabled ? "true" : undefined}
    aria-label={name}
    aria-keyshortcuts={key}
    onclick={() => !disabled && onclick?.()}
  >
    {@render children()}
  </button>
{/snippet}

<Tooltip.Root bind:open={() => open, (value) => (open = value && !quiet)} disabled={!key || quiet}>
  <Tooltip.Trigger>
    {#snippet child({ props })}{@render choice(props)}{/snippet}
  </Tooltip.Trigger>
  {#if key}<Tooltip.Content side="bottom" class={quiet ? "hidden" : undefined}>{keyLabel} <Kbd>{key}</Kbd></Tooltip.Content>{/if}
</Tooltip.Root>

<style>
  .v-choice {
    background: var(--rest, transparent);
    color: var(--soft);
    transition:
      background-color 150ms,
      color 150ms;
  }
  /* Its label is medium, so its icon takes the 2px stroke. */
  .v-choice :global(svg) {
    stroke-width: 2;
  }
  @media (forced-colors: active) {
    .v-choice.edge {
      border: 1px solid;
    }
  }
  @media (hover: hover) {
    .v-choice:hover:not([aria-disabled="true"]) {
      background: var(--hover, var(--raised));
      color: var(--fg);
    }
    .v-choice:hover:not([aria-disabled="true"]) :global(.avatar) {
      background: var(--avatar-hover, var(--raised));
    }
  }
  .v-choice[aria-disabled="true"] {
    color: var(--muted-text);
  }
  .v-choice.starting {
    background: color-mix(in oklab, var(--rest, transparent) 40%, transparent);
  }
  .v-choice.starting > :global(*) {
    opacity: 0.4;
  }
  @media (forced-colors: active) {
    .v-choice.starting {
      color: GrayText;
      border-color: GrayText;
      -webkit-text-fill-color: GrayText;
    }
    .v-choice.starting > :global(*) {
      opacity: 1;
    }
  }
  .v-choice:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: var(--focus-offset, 2px);
  }
</style>
