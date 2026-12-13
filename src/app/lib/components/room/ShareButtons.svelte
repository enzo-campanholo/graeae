<script lang="ts">
  // The two ways to start sharing, side by side at the foot of the bar, or stacked as
  // icons in the rail. Share screen is the one filled button in the room. Each reads
  // "Starting…" once pressed, and is disabled while this tab sends a share of its kind
  // (`aria-disabled`, so it keeps the focus and its tooltip as it turns off).
  // While yours is live from another tab or device it stays enabled: pressing it offers
  // to hand that share over to this tab. Each has an id (`share-screen`, `share-webcam`) for
  // the focus to go back to once a note about its share is dismissed.
  import Monitor from "@lucide/svelte/icons/monitor";
  import Video from "@lucide/svelte/icons/video";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Kbd } from "$lib/components/ui/kbd/index.js";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import { keyShortcuts } from "$lib/shortcuts.svelte.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { shareLabels } from "$lib/share.js";
  import IconButton from "../IconButton.svelte";

  let {
    compact = false,
    screenLive = false,
    screenStarting = false,
    webcamLive = false,
    webcamStarting = false,
    asking = false,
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
    /** A panel this press opened asks first, over the buttons: their tooltips stay shut so as not to cover it. */
    asking?: boolean;
    onscreen?: () => void;
    onwebcam?: () => void;
  } = $props();

  const labels = $derived(shareLabels({ screenLive, screenStarting, webcamLive, webcamStarting }));
  // An icon alone says which share is starting.
  const screenLabel = $derived(screenStarting ? t().room.shareButtons.startingScreen : labels.screen);
  const webcamLabel = $derived(webcamStarting ? t().room.shareButtons.startingWebcam : labels.webcam);
  // Its key is named only while the room's shortcuts are on (`lib/shortcuts.svelte.ts`).
  const keyed = $derived(labels.keyed && keyShortcuts.on);
  // Shut while a press is asking first, as `IconButton`'s `quiet` is: closed if already open,
  // and an open begun meanwhile refused, its content gone at once rather than fading over the notice.
  let screenTip = $state(false);
  $effect(() => {
    if (asking && screenTip) screenTip = false;
  });

  // Live, a share button states what is live rather than offering an action: no fill, muted,
  // and not dimmed as an action that is off (or starting) is, so the button still on offer is
  // the only one with a surface.
  const LIVE = "aria-disabled:text-muted-foreground [--off-dim:100%] [--off-fc:ButtonText]";
</script>

{#if compact}
  <div class="grid gap-1.5">
    <IconButton
      id="share-screen"
      label={screenLabel}
      key={keyed ? "S" : undefined}
      variant={screenLive ? "ghost" : "default"}
      size="icon"
      side="right"
      quiet={asking}
      disabled={screenLive || screenStarting}
      class={screenLive ? LIVE : undefined}
      onclick={onscreen}
    >
      <Monitor />
    </IconButton>
    <IconButton
      id="share-webcam"
      label={webcamLabel}
      variant={webcamLive ? "ghost" : "secondary"}
      size="icon"
      side="right"
      quiet={asking}
      disabled={webcamLive || webcamStarting}
      class={webcamLive ? LIVE : undefined}
      onclick={onwebcam}
    >
      <Video />
    </IconButton>
  </div>
{:else}
  <!-- Side by side when both fit in the bar (English), wrapping cleanly into two full-width rows in longer locales. -->
  <div class="flex flex-wrap gap-1.5">
    <!-- Live, it rests as "Webcam live" does: a state, not a dimmed action. Its key is in
         its tooltip, as the rail's is, so its label sits as "Share webcam"'s does. -->
    <Tooltip.Root bind:open={() => screenTip, (value) => (screenTip = value && !asking)} disabled={asking}>
      <Tooltip.Trigger id="share-screen">
        {#snippet child({ props })}
          <Button
            {...props}
            variant={screenLive ? "ghost" : "default"}
            class={["flex-1", screenLive && LIVE].filter(Boolean).join(" ")}
            aria-disabled={screenLive || screenStarting ? "true" : undefined}
            aria-keyshortcuts={keyed ? "S" : undefined}
            onclick={() => !(screenLive || screenStarting) && onscreen?.()}
          >
            <Monitor />{labels.screen}
          </Button>
        {/snippet}
      </Tooltip.Trigger>
      {#if keyed}<Tooltip.Content side="top" class={asking ? "hidden" : undefined}>{t().room.shareButtons.shareScreen} <Kbd>S</Kbd></Tooltip.Content>{/if}
    </Tooltip.Root>
    <Button
      id="share-webcam"
      variant={webcamLive ? "ghost" : "secondary"}
      class={["flex-1", webcamLive && LIVE].filter(Boolean).join(" ")}
      aria-disabled={webcamLive || webcamStarting ? "true" : undefined}
      onclick={() => !(webcamLive || webcamStarting) && onwebcam?.()}
    >
      <Video />{labels.webcam}
    </Button>
  </div>
{/if}
