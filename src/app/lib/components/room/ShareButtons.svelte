<script lang="ts">
  // The two ways to start sharing, side by side at the foot of the bar, or stacked as
  // icons in the rail. Share screen is the one filled button in the room. Each reads
  // "Starting" once pressed, and is disabled while this tab sends a share of its kind.
  // While yours is live from another tab or device it stays enabled: pressing it offers
  // to hand that share over to this tab.
  import Icon from "$lib/components/Icon.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Kbd } from "$lib/components/ui/kbd/index.js";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { shareLabels } from "$lib/share.js";
  import IconButton from "../IconButton.svelte";
  import { theme } from "$lib/theme.svelte.js";
  import { outOnStage } from "./out-on-stage.js";

  let {
    compact = false,
    screenLive = false,
    screenStarting = false,
    webcamLive = false,
    webcamStarting = false,
    onscreen,
    onwebcam,
  }: {
    compact?: boolean;
    screenLive?: boolean;
    /** Pressed, and not live yet: the picker may be open. */
    screenStarting?: boolean;
    webcamLive?: boolean;
    /** Pressed, and not live yet. */
    webcamStarting?: boolean;
    onscreen?: () => void;
    onwebcam?: () => void;
  } = $props();

  const labels = $derived(shareLabels({ screenLive, screenStarting, webcamLive, webcamStarting }));
  // An icon alone says which share is starting.
  const screenLabel = $derived(screenStarting ? t().room.shareButtons.startingScreen : labels.screen);
  const webcamLabel = $derived(webcamStarting ? t().room.shareButtons.startingWebcam : labels.webcam);
  const keyed = $derived(labels.keyed);
  let screenButton = $state<HTMLElement | null>(null);
</script>

{#if compact}
  <div data-slot="share-buttons" data-compact class="grid gap-1.5" data-ring="inside">
    <IconButton
      label={screenLabel}
      key={keyed ? "S" : undefined}
      variant={screenLive ? "secondary" : "default"}
      size="icon"
      side="right"
      disabled={screenLive || screenStarting}
      class={screenLive ? "disabled:text-muted-foreground disabled:opacity-100" : undefined}
      onclick={onscreen}
    >
      <Icon name="monitor" />
    </IconButton>
    <IconButton
      label={webcamLabel}
      variant="secondary"
      size="icon"
      side="right"
      disabled={webcamLive || webcamStarting}
      class="disabled:text-muted-foreground disabled:opacity-100"
      onclick={onwebcam}
    >
      <Icon name="video" />
    </IconButton>
  </div>
{:else}
  <!-- Side by side when both fit in the bar (English), wrapping cleanly into two full-width rows in longer locales. -->
  <div data-slot="share-buttons" class="flex flex-wrap gap-1.5" data-ring="inside">
    <!-- Live, it rests as "Webcam live" does: a state, not a dimmed action. Its key is in
         its tooltip, as the rail's is, so its label sits as "Share webcam"'s does. Persona 4
         also prints the key on the button's face (Design Bible §7), hidden from the
         accessible name, which aria-keyshortcuts already carries. -->
    <Tooltip.Root>
      <Tooltip.Trigger>
        {#snippet child({ props })}
          <Button
            {...props}
            bind:ref={screenButton}
            variant={screenLive ? "secondary" : "default"}
            class={["flex-1", screenLive && "disabled:text-muted-foreground disabled:opacity-100"].filter(Boolean).join(" ")}
            disabled={screenLive || screenStarting}
            aria-keyshortcuts={keyed ? "S" : undefined}
            onclick={onscreen}
          >
            <Icon name="monitor" />{labels.screen}{#if keyed && theme.persona4}<Kbd aria-hidden="true">S</Kbd>{/if}
          </Button>
        {/snippet}
      </Tooltip.Trigger>
      {#if keyed}<Tooltip.Content {...outOnStage(() => screenButton, "top")}>{t().room.shareButtons.shareScreen} <Kbd>S</Kbd></Tooltip.Content>{/if}
    </Tooltip.Root>
    <Button
      variant="secondary"
      class="flex-1 disabled:text-muted-foreground disabled:opacity-100"
      disabled={webcamLive || webcamStarting}
      onclick={onwebcam}
    >
      <Icon name="video" />{labels.webcam}
    </Button>
  </div>
{/if}
