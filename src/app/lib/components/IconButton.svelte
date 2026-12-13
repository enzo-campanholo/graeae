<script lang="ts">
  // An icon-only button or link, named by a tooltip and for screen readers alike. A label
  // with a typed name in it comes as parts: the button is named by the whole sentence and
  // the tooltip isolates the name in `<bdi>`. Disabled, a button stays in the tab order and
  // under the pointer (`aria-disabled`, its press ignored), so its tooltip still says what
  // it is and the focus is not dropped when it turns off under the keyboard.
  import type { Snippet } from "svelte";
  import { textOf, type Part } from "$lib/i18n/index.svelte.js";
  import BdiParts from "$lib/components/BdiParts.svelte";
  import { Button, type ButtonSize, type ButtonVariant } from "$lib/components/ui/button/index.js";
  import { Kbd } from "$lib/components/ui/kbd/index.js";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";

  let {
    label,
    key,
    href,
    onclick,
    variant = "ghost",
    size = "icon-sm",
    side = "bottom",
    pressed,
    disabled = false,
    quiet = false,
    id,
    describedby,
    ref = $bindable(null),
    class: className,
    children,
  }: {
    label: string | readonly Part[];
    /** The keyboard shortcut, shown in the tooltip and announced. */
    key?: string;
    href?: string;
    onclick?: (event: MouseEvent) => void;
    variant?: ButtonVariant;
    size?: ButtonSize;
    side?: "top" | "right" | "bottom" | "left";
    pressed?: boolean;
    disabled?: boolean;
    /** Holds its tooltip shut, as while a panel it opened sits where the tooltip would show. */
    quiet?: boolean;
    id?: string;
    /** The id of what describes the button beyond its name. */
    describedby?: string;
    ref?: HTMLElement | null;
    class?: string;
    children: Snippet;
  } = $props();

  const name = $derived(typeof label === "string" ? label : textOf(label));
  // Quiet while a panel it opened sits where the tooltip shows: one already open (on focus,
  // or on hover before a key opened the panel) is closed, since disabling it leaves it open
  // (bits-ui), and an open its pointer timer started meanwhile is refused. Its content goes at
  // once (`hidden`: `invisible` would wait out the 100ms transition) rather than fading out
  // over the panel; every other close fades.
  let tip = $state(false);
  $effect(() => {
    if (quiet && tip) tip = false;
  });
</script>

<Tooltip.Root bind:open={() => tip, (value) => (tip = value && !quiet)} disabled={quiet}>
  <Tooltip.Trigger {id}>
    {#snippet child({ props })}
      <Button
        {...props}
        bind:ref
        {href}
        onclick={(event: MouseEvent) => {
          if (!disabled) onclick?.(event);
        }}
        {variant}
        {size}
        class={className}
        aria-label={name}
        aria-keyshortcuts={key}
        aria-pressed={pressed}
        aria-describedby={[describedby, props["aria-describedby"]].filter(Boolean).join(" ") || undefined}
        disabled={href ? disabled : undefined}
        aria-disabled={!href && disabled ? "true" : undefined}
      >
        {@render children()}
      </Button>
    {/snippet}
  </Tooltip.Trigger>
  <Tooltip.Content {side} class={quiet ? "hidden" : undefined}>
    {#if typeof label === "string"}{label}{:else}<BdiParts parts={label} />{/if}
    {#if key}<Kbd>{key}</Kbd>{/if}
  </Tooltip.Content>
</Tooltip.Root>
