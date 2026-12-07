<script lang="ts">
  // A large choice on the empty stage: a raised card with a 28px icon over its label, or,
  // for a live share, the sharer's avatar and the share's icon over the name and kind. A
  // keyed choice names its key in its tooltip, as the bar's buttons do, never inside.
  import { t } from "$lib/i18n/index.svelte.js";
  import { theme } from "$lib/theme.svelte.js";
  import type { ShareKind } from "$lib/share.js";
  import { Kbd } from "$lib/components/ui/kbd/index.js";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import type { IconName } from "$lib/icons.js";
  import Avatar from "../Avatar.svelte";
  import Icon from "../Icon.svelte";

  let {
    label,
    icon,
    who,
    whoId,
    kind,
    detail,
    key,
    name,
    primary = false,
    disabled = false,
    onclick,
  }: {
    /** What it says: an action, or for a share its sharer's name. */
    label: string;
    icon: IconName;
    /** A live share's sharer, whose avatar leads the icon. */
    who?: string;
    /** The sharer's member id, for their avatar's colour under Persona 4. */
    whoId?: string;
    /** A live share's kind, in dim under the name. */
    kind?: ShareKind;
    /** A small line in place of the kind, as how many shares Watch everything brings. */
    detail?: string;
    /** The keyboard shortcut, shown in the tooltip and announced. */
    key?: string;
    /** The accessible name, where the label alone does not say what it does. */
    name?: string;
    /** The stage's main action (Watch everything): under Persona 4 an ink card, apart from the picks. */
    primary?: boolean;
    disabled?: boolean;
    onclick?: () => void;
  } = $props();
</script>

{#snippet choice(props: Record<string, unknown> = {})}
  <!-- Under Persona 4 a slanted yellow card (src/app/themes/persona4/stage.css): a skill tile
       and the kind on top, the name large beneath; none of the raised card's own styles. -->
  <button
    {...props}
    type="button"
    data-slot="stage-choice"
    data-primary={primary || undefined}
    class={theme.persona4 ? undefined : "choice"}
    {disabled}
    aria-label={name}
    aria-keyshortcuts={key}
    {onclick}
  >
    {#if theme.persona4}
      <span data-slot="stage-choice-head">
        <span data-slot="stage-choice-tile"><Icon name={icon} /></span>
        {#if kind || detail}<span data-slot="stage-choice-kind">{kind ? t().room.shareKind(kind) : detail}</span>{/if}
      </span>
      <span data-slot="stage-choice-label">{label}</span>
    {:else}
      {#if who}
        <span class="flex items-center gap-2"><Avatar name={who} id={whoId} ring="var(--raised)" /><Icon name={icon} class="size-icon" /></span>
      {:else}
        <Icon name={icon} class="size-7" />
      {/if}
      <span class="grid gap-0.5">
        <span class="font-medium">{label}</span>
        {#if kind}<span class="text-dim text-xs">{t().room.shareKind(kind)}</span>{/if}
      </span>
    {/if}
  </button>
{/snippet}

{#if key}
  <Tooltip.Root>
    <Tooltip.Trigger>
      {#snippet child({ props })}{@render choice(props)}{/snippet}
    </Tooltip.Trigger>
    <Tooltip.Content side="bottom">{label} <Kbd>{key}</Kbd></Tooltip.Content>
  </Tooltip.Root>
{:else}
  {@render choice()}
{/if}

<style>
  .choice {
    display: grid;
    width: var(--choice);
    height: var(--choice-h);
    place-content: center;
    justify-items: center;
    gap: 12px;
    border-radius: var(--corner-lg);
    background: var(--raised);
    color: var(--soft);
    text-align: center;
    transition:
      background-color 150ms,
      color 150ms;
  }
  .choice :global(svg) {
    stroke-width: 1.75;
  }
  .choice:hover:not(:disabled) {
    background: var(--raised-2);
    color: var(--fg);
  }
  /* The avatar is raised-2 too, so under the pointer it steps back to raised to stay a circle. */
  .choice:hover:not(:disabled) :global(.avatar) {
    background: var(--raised);
  }
  /* Live, a choice to share rests as "Webcam live" does in the bar: a state, not dimmed. */
  .choice:disabled {
    color: var(--muted-text);
  }
  .choice:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 2px;
  }
</style>
