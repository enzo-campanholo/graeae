<script lang="ts">
  // An icon-only button or link, named by a tooltip and for screen readers alike.
  import type { Snippet } from "svelte";
  import { Button, type ButtonSize, type ButtonVariant } from "$lib/components/ui/button/index.js";
  import { Kbd } from "$lib/components/ui/kbd/index.js";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import { outOnStage } from "./room/out-on-stage.js";

  let {
    label,
    key,
    href,
    onclick,
    variant = "ghost",
    size = "icon-sm",
    side = "bottom",
    align = "center",
    onStage = false,
    pressed,
    signal,
    disabled = false,
    class: className,
    children,
  }: {
    label: string;
    /** The keyboard shortcut, shown in the tooltip and announced. */
    key?: string;
    href?: string;
    onclick?: (event: MouseEvent) => void;
    variant?: ButtonVariant;
    size?: ButtonSize;
    side?: "top" | "right" | "bottom" | "left";
    /** Where along the trigger the tooltip lines up. */
    align?: "start" | "center" | "end";
    /** In the bar: under Persona 4 the tooltip opens out on the stage instead (out-on-stage.ts). */
    onStage?: boolean;
    pressed?: boolean;
    /** A share in trouble: under Persona 4 its glyph blinks red (themes/persona4/icons.css). */
    signal?: "reconnecting";
    disabled?: boolean;
    class?: string;
    children: Snippet;
  } = $props();

  let button = $state<HTMLElement | null>(null);
</script>

<Tooltip.Root>
  <Tooltip.Trigger>
    {#snippet child({ props })}
      <Button
        {...props}
        bind:ref={button}
        {href}
        {onclick}
        {variant}
        {size}
        class={className}
        aria-label={label}
        aria-keyshortcuts={key}
        aria-pressed={pressed}
        data-signal={signal}
        {disabled}
      >
        {@render children()}
      </Button>
    {/snippet}
  </Tooltip.Trigger>
  <Tooltip.Content {...onStage ? outOnStage(() => button, side) : { side, align }}>
    {label}
    {#if key}<Kbd>{key}</Kbd>{/if}
  </Tooltip.Content>
</Tooltip.Root>
