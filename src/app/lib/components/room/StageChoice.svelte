<script lang="ts">
  // A large choice on the empty stage: a raised card with a 28px icon over its label, or,
  // for a live share, the sharer's avatar and the share's icon over the name and kind. A
  // keyed choice names its key in its tooltip, as the bar's buttons do, never inside. Off, it
  // stays focusable (`aria-disabled`, its press ignored), as the bar's share buttons do, so
  // starting a share from it does not drop the focus.
  import type { Component } from "svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import type { ShareKind } from "$lib/share.js";
  import { Kbd } from "$lib/components/ui/kbd/index.js";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import Avatar from "../Avatar.svelte";

  let {
    label,
    icon: Icon,
    who,
    kind,
    key,
    name,
    disabled = false,
    starting = false,
    quiet = false,
    onclick,
  }: {
    /** What it says: an action, or for a share its sharer's name. */
    label: string;
    icon: Component;
    /** A live share's sharer, whose avatar leads the icon. */
    who?: string;
    /** A live share's kind, in dim under the name. */
    kind?: ShareKind;
    /** The keyboard shortcut, shown in the tooltip and announced. */
    key?: string;
    /** The accessible name, where the label alone does not say what it does. */
    name?: string;
    disabled?: boolean;
    /** Off while its share starts: dimmed, as the bar's button is then. */
    starting?: boolean;
    /** Holds its tooltip shut while the panel it opened sits where the tooltip would show. */
    quiet?: boolean;
    onclick?: () => void;
  } = $props();

  // Disabling an open tooltip leaves it open (bits-ui), and a hover begun before the key went
  // can still open it after: with no key, or while quiet, it is closed whenever it opens, and
  // one already open (on focus or hover before the panel came) is closed, so it does not come
  // back stale. Quiet, its content goes at once rather than fading out over the panel.
  let open = $state(false);
  $effect(() => {
    if ((!key || quiet) && open) open = false;
  });
</script>

{#snippet choice(props: Record<string, unknown>)}
  <button {...props} type="button" class={["choice", { starting: disabled && starting }]} aria-disabled={disabled ? "true" : undefined} aria-label={name} aria-keyshortcuts={key} onclick={() => !disabled && onclick?.()}>
    {#if who}
      <span class="flex items-center gap-2"><Avatar name={who} ring="var(--raised)" /><Icon class="size-icon" /></span>
    {:else}
      <Icon class="size-7" />
    {/if}
    <span class="grid min-w-0 max-w-full grid-cols-1 gap-0.5">
      <span class="font-medium wrap-break-word">{#if who}<bdi>{label}</bdi>{:else}{label}{/if}</span>
      {#if kind}<span class="text-dim text-xs">{t().room.shareKind(kind)}</span>{/if}
    </span>
  </button>
{/snippet}

<!-- One button, mounted whether or not it has a key: the key goes when the press it starts
     makes the choice live, and a button made anew there would drop the keyboard's focus (and
     leave the panel it opened giving the focus back to one no longer on the page). -->
<Tooltip.Root bind:open={() => open, (value) => (open = value && !quiet)} disabled={!key || quiet}>
  <Tooltip.Trigger>
    {#snippet child({ props })}{@render choice(props)}{/snippet}
  </Tooltip.Trigger>
  {#if key}<Tooltip.Content side="bottom" class={quiet ? "hidden" : undefined}>{label} <Kbd>{key}</Kbd></Tooltip.Content>{/if}
</Tooltip.Root>

<style>
  /* Never wider than the empty stage's scroller (its container), as beside the rail at 320,
     where its scrollbar leaves 216px. */
  .choice {
    display: grid;
    width: min(var(--choice), 100cqw);
    min-height: var(--choice-h);
    padding: 12px;
    place-content: center;
    justify-items: center;
    gap: 12px;
    border-radius: 8px;
    background: var(--raised);
    color: var(--soft);
    text-align: center;
    transition:
      background-color 150ms,
      color 150ms;
  }
  /* Its label is medium, so its icon takes the 2px stroke. */
  .choice :global(svg) {
    stroke-width: 2;
  }
  /* Under forced colours, which drop its tone, a card keeps an edge. */
  @media (forced-colors: active) {
    .choice {
      border: 1px solid;
    }
  }
  /* Only for a pointer that hovers: a tap would leave it latched. */
  @media (hover: hover) {
    .choice:hover:not([aria-disabled="true"]) {
      background: var(--raised-2);
      color: var(--fg);
    }
    /* The avatar is raised-2 too, so under the pointer it steps back to raised to stay a circle. */
    .choice:hover:not([aria-disabled="true"]) :global(.avatar) {
      background: var(--raised);
    }
  }
  /* Live, a choice to share keeps its raised fill (a card with none would float loose on the
     stage) and states what is live in muted text, not dimmed; while it starts its fill and
     what it says dim to 40%, as the bar's button does then. The card keeps the focus, so it
     is never dimmed whole: that would take its focus ring to 40% too. */
  .choice[aria-disabled="true"] {
    color: var(--muted-text);
  }
  .choice.starting {
    background: color-mix(in oklab, var(--raised) 40%, transparent);
  }
  .choice.starting > :global(*) {
    opacity: 0.4;
  }
  /* Forced colours drop the dimmed fill, so there it goes GrayText whole, as an off button does (`dim-off`). */
  @media (forced-colors: active) {
    .choice.starting {
      color: GrayText;
      border-color: GrayText;
      -webkit-text-fill-color: GrayText;
    }
    .choice.starting > :global(*) {
      opacity: 1;
    }
  }
  .choice:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 2px;
  }
</style>
