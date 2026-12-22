<script lang="ts">
  // A choice on the empty stage: a 40px row of its panel, in the bar's row grammar. A live
  // share leads with its sharer's avatar, then the name and the kind after it, and ends with
  // the share's icon; a choice to share, or to watch everything, leads with its icon in the
  // avatar's place. A keyed choice names its key in its tooltip, as the bar's buttons do,
  // never inside; the dino game's alone has it drawn at the row's end (`cap`), where it moves
  // no label. Off, it stays focusable (`aria-disabled`, its press ignored), as the bar's
  // share buttons do, so starting a share from it does not drop the focus.
  import type { Component } from "svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import type { ShareKind } from "$lib/share.js";
  import { Kbd } from "$lib/components/ui/kbd/index.js";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import Avatar from "../Avatar.svelte";
  import KeyCap from "../KeyCap.svelte";

  let {
    id,
    label,
    icon: Icon,
    who,
    kind,
    key,
    cap,
    name,
    disabled = false,
    starting = false,
    quiet = false,
    onclick,
  }: {
    id?: string;
    /** What it says: an action, or for a share its sharer's name. */
    label: string;
    icon: Component;
    /** A live share's sharer, whose avatar leads the row. */
    who?: string;
    /** A live share's kind, in muted text after the name. */
    kind?: ShareKind;
    /** The keyboard shortcut, shown in the tooltip and announced. */
    key?: string;
    /** A key drawn at the row's end instead, by its `KeyboardEvent.code` and its name, and announced. */
    cap?: { code: string; label: string };
    /** The accessible name, where the label alone does not say what it does. */
    name?: string;
    disabled?: boolean;
    /** Off while its share starts: dimmed, as the bar's button is then. */
    starting?: boolean;
    /** Holds its tooltip shut while the panel it opened sits where the tooltip would show. */
    quiet?: boolean;
    onclick?: (event: MouseEvent) => void;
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
  <button {...props} type="button" class={["choice", { starting: disabled && starting }]} aria-disabled={disabled ? "true" : undefined} aria-label={name} aria-keyshortcuts={key ?? cap?.code} onclick={(event) => !disabled && onclick?.(event)}>
    {#if who}
      <Avatar name={who} ring="var(--raised)" />
      <span class="min-w-0 flex-1 wrap-break-word">
        <bdi class="font-medium">{label}</bdi>
        {#if kind}<span class="text-muted-foreground text-xs">· {t().room.shareKind(kind)}</span>{/if}
      </span>
      <Icon class="text-muted-foreground size-icon-sm" />
    {:else}
      <span class="grid size-(--avatar) shrink-0 place-items-center"><Icon class="size-icon" /></span>
      <span class="min-w-0 flex-1 font-medium wrap-break-word">{label}</span>
      {#if cap}<span aria-hidden="true" class="flex"><KeyCap codes={[cap.code]}>{cap.label}</KeyCap></span>{/if}
    {/if}
  </button>
{/snippet}

<!-- One button, mounted whether or not it has a key: the key goes when the press it starts
     makes the choice live, and a button made anew there would drop the keyboard's focus (and
     leave the panel it opened giving the focus back to one no longer on the page). Its tooltip
     opens above it, clear of the row under it. -->
<Tooltip.Root bind:open={() => open, (value) => (open = value && !quiet)} disabled={!key || quiet}>
  <Tooltip.Trigger {id}>
    {#snippet child({ props })}{@render choice(props)}{/snippet}
  </Tooltip.Trigger>
  {#if key}<Tooltip.Content side="top" class={quiet ? "hidden" : undefined}>{label} <Kbd>{key}</Kbd></Tooltip.Content>{/if}
</Tooltip.Root>

<style>
  /* No fill at rest: the panel is the surface, and a row takes raised-2 under the pointer. */
  .choice {
    display: flex;
    min-height: var(--row);
    align-items: center;
    gap: 10px;
    padding: 6px 10px;
    border-radius: 8px;
    color: var(--soft);
    text-align: start;
    transition:
      background-color 150ms,
      color 150ms;
  }
  /* Its label is medium, so its icons take the 2px stroke. */
  .choice :global(svg) {
    stroke-width: 2;
  }
  /* Under forced colours, which drop the panel's tone and the row's under the pointer, each row
     keeps a 1px edge of its own, inside the 2px focus ring, which draws outside it. */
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
  /* Live, a choice to share rests as it did, with no fill, and states what is live in muted
     text, not dimmed; while it starts what it says dims to 40%, as the bar's button does
     then. The row keeps the focus, so it is never dimmed whole: that would take its focus
     ring to 40% too. */
  .choice[aria-disabled="true"] {
    color: var(--muted-text);
  }
  .choice.starting > :global(*) {
    opacity: 0.4;
  }
  /* Forced colours drop the dimming, so there it goes GrayText whole, as an off button does (`dim-off`). */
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
  /* At its edge, as the bar's rows draw it; the 4px between rows keeps it clear of the next. */
  .choice:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 0;
  }
</style>
