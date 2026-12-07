<script lang="ts">
  // Every shared primitive in every variant, size and state, on one ground, for `pnpm
  // capture` to shoot (scripts/capture/primitives.capture.ts). States a pointer or the
  // keyboard would make are marked `data-force`, and the capture forces them through the
  // DevTools protocol, so hovered, focused and pressed controls sit side by side. Labels
  // are the app's own, in the page's language, so their lengths are real. Only `pnpm dev`
  // can load it: nothing in the app imports it.
  import { onMount } from "svelte";
  import Eye from "@lucide/svelte/icons/eye";
  import Monitor from "@lucide/svelte/icons/monitor";
  import Settings from "@lucide/svelte/icons/settings";
  import Video from "@lucide/svelte/icons/video";
  import X from "@lucide/svelte/icons/x";
  import { Button, type ButtonSize, type ButtonVariant } from "$lib/components/ui/button/index.js";
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Kbd } from "$lib/components/ui/kbd/index.js";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import { t } from "$lib/i18n/index.svelte.ts";

  let { ground }: { ground: "field" | "ink" } = $props();

  let tipOpen = $state(false);
  onMount(() => requestAnimationFrame(() => (tipOpen = true)));

  const STATES = ["rest", "hover", "focus-visible", "active", "disabled"] as const;
  const variants: { variant: ButtonVariant; label: () => string }[] = [
    { variant: "default", label: () => t().room.shareButtons.shareScreen },
    { variant: "secondary", label: () => t().room.shareButtons.shareWebcam },
    { variant: "ghost", label: () => t().room.shortcuts.everything },
    { variant: "destructive", label: () => t().common.remove },
    { variant: "link", label: () => t().common.ownerPage },
  ];
  const sizes: ButtonSize[] = ["xs", "sm", "default", "lg"];
  const iconSizes: ButtonSize[] = ["icon-xs", "icon-sm", "icon", "icon-lg"];
  const ICON_STATES = ["rest", "hover", "focus-visible", "active", "pressed", "expanded", "disabled"] as const;
  const force = (state: (typeof ICON_STATES)[number]) =>
    state === "hover" || state === "focus-visible" || state === "active" ? state : undefined;
</script>

<Tooltip.Provider>
<div class="specimen" data-slot={ground === "ink" ? "stage" : undefined} data-ground={ground}>
  <table>
    <thead>
      <tr>
        <th></th>
        {#each STATES as state (state)}<th>{state}</th>{/each}
      </tr>
    </thead>
    <tbody>
      {#each variants as { variant, label } (variant)}
        <tr>
          <th>{variant}</th>
          {#each STATES as state (state)}
            <td>
              <Button {variant} data-force={force(state)} disabled={state === "disabled"}>
                {#if variant === "default"}<Monitor />{:else if variant === "secondary"}<Video />{:else if variant === "ghost"}<Eye />{/if}
                {label()}
                {#if variant === "default"}<Kbd>S</Kbd>{/if}
              </Button>
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>

  <div class="row">
    <span class="caption">sizes</span>
    {#each sizes as size (size)}
      <Button {size}>{t().common.copyLink}</Button>
      <Button {size} variant="secondary">{t().common.cancel}</Button>
    {/each}
    {#each iconSizes as size (size)}
      <Button {size} variant="secondary" aria-label={t().common.close}><X /></Button>
    {/each}
  </div>

  <div class="row">
    <span class="caption">icon</span>
    {#each ICON_STATES as state (state)}
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={t().common.ownerPage}
        data-force={force(state)}
        aria-pressed={state === "pressed" ? true : undefined}
        aria-expanded={state === "expanded" ? true : undefined}
        disabled={state === "disabled"}
      >
        <Settings />
      </Button>
    {/each}
    <!-- A tight cluster, as the bar's share buttons (6px apart): the ring is drawn inside
         the focused slab. The capture gives the first a real keyboard focus. -->
    <span class="caption">cluster</span>
    <div class="cluster" data-ring="inside" data-cluster="real">
      <Button class="flex-1"><Monitor />{t().room.shareButtons.shareScreen}<Kbd>S</Kbd></Button>
      <Button class="flex-1" variant="secondary"><Video />{t().room.shareButtons.shareWebcam}</Button>
    </div>
    <div class="cluster" data-ring="inside">
      <Button class="flex-1"><Monitor />{t().room.shareButtons.shareScreen}<Kbd>S</Kbd></Button>
      <Button class="flex-1" variant="secondary" data-force="focus-visible"><Video />{t().room.shareButtons.shareWebcam}</Button>
    </div>
  </div>

  <div class="row">
    <span class="caption">input</span>
    <Input class="field" placeholder={t().common.you} />
    <Input class="field" value="Nina" data-force="hover" />
    <Input class="field" value="Nina" data-force="focus-visible" />
    <Input class="field" value="" aria-invalid="true" placeholder={t().common.you} />
    <Input class="field" value="Nina" disabled />
  </div>

  <div class="row">
    <span class="caption">checkbox</span>
    <Checkbox aria-label="1" />
    <Checkbox aria-label="2" checked />
    <Checkbox aria-label="3" data-force="hover" />
    <Checkbox aria-label="4" checked data-force="focus-visible" />
    <Checkbox aria-label="5" disabled />
    <Checkbox aria-label="6" checked disabled />
    <span class="caption">kbd</span>
    <Kbd>S</Kbd>
    <Kbd>W</Kbd>
    <Kbd>Esc</Kbd>
    <span class="caption">tooltip</span>
    <!-- Opened once its trigger is laid out, so it can be placed, and held open whatever
         the pointer and the resizes between shots do. -->
    <Tooltip.Root bind:open={() => tipOpen, () => {}}>
      <Tooltip.Trigger>
        {#snippet child({ props })}
          <Button {...props} variant="secondary" size="sm"><Video />{t().room.shareButtons.shareWebcam}</Button>
        {/snippet}
      </Tooltip.Trigger>
      <Tooltip.Content side="right">{t().room.shareButtons.shareWebcam} <Kbd>W</Kbd></Tooltip.Content>
    </Tooltip.Root>
  </div>
</div>
</Tooltip.Provider>

<style>
  .specimen {
    display: flex;
    flex-direction: column;
    gap: 22px;
    min-height: 100dvh;
    padding: 28px 32px;
  }
  .specimen[data-ground="ink"] {
    background: var(--ground);
    color: var(--fg);
  }
  table {
    /* Tailwind collapses table borders, which drops the spacing. Rows sit 24px apart, so even
       the forced rings of a whole column keep 3px between them (primitives.css). */
    border-collapse: separate;
    border-spacing: 24px 24px;
    margin: -24px;
  }
  th {
    color: var(--muted-text);
    font-family: var(--mono);
    font-size: 12px;
    font-weight: 600;
    text-align: left;
    text-transform: uppercase;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 18px;
  }
  .caption {
    min-width: 72px;
    color: var(--muted-text);
    font-family: var(--mono);
    font-size: 12px;
    font-weight: 600;
    text-transform: uppercase;
  }
  .cluster {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    width: 300px;
  }
  .row :global(.field) {
    width: 190px;
  }
</style>
