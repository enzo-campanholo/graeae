<script lang="ts">
  // The two ways to start sharing, side by side at the foot of the bar, or stacked as
  // icons in the rail. Share screen is the one filled button in the room; where the browser
  // cannot capture a screen it is not there, and Share webcam is filled in its place. Each reads
  // "Starting…" once pressed, off while it starts (`aria-disabled`, so it keeps the focus
  // and its tooltip as it turns off). Once this tab sends a share of its kind, the bar's
  // button leaves, its share in the foot saying what is live, and the keyboard's focus on it
  // goes on to that share's Stop; the rail's stays, as an icon that states what is live.
  // While yours is live from another tab or device it stays enabled: pressing it offers
  // to hand that share over to this tab. Each has an id (`share-screen`, `share-webcam`) for
  // the focus to go back to once a note about its share is dismissed, or once Stop pressed
  // from the keyboard has ended it.
  import Monitor from "@lucide/svelte/icons/monitor";
  import Video from "@lucide/svelte/icons/video";
  import { tick } from "svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Kbd } from "$lib/components/ui/kbd/index.js";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import { keyShortcuts } from "$lib/shortcuts.svelte.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { shareLabels } from "$lib/share.js";
  import IconButton from "../IconButton.svelte";

  let {
    compact = false,
    capturesScreens,
    screenLive = false,
    screenStarting = false,
    webcamLive = false,
    webcamStarting = false,
    asking = false,
    onscreen,
    onwebcam,
  }: {
    compact?: boolean;
    /** This browser can capture a screen. */
    capturesScreens: boolean;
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

  const labels = $derived(shareLabels({ capturesScreens, screenLive, screenStarting, webcamLive, webcamStarting }));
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

  // In the bar, a button that leaves as its share goes live, holding the keyboard's focus,
  // hands it to that share's Stop (`OwnShare`), mounted in the same update, rather than
  // dropping it to the page. Only while the member is on the keyboard: the last input of any
  // kind in the page was a key (the button's own Enter, S, the notice's Enter, or a Tab back
  // to the button while it started) or a screen reader's click (`detail` 0, with no key
  // before it), not a pointer, even on a button Tab had reached (its `pointerdown` comes last).
  // After a click the focus is let go, as a click anywhere lets it go, never parked on Stop.
  let byKey = false;
  $effect(() => {
    // A pointer's click needs nothing: its `pointerdown` came first. A modifier alone (the Alt
    // of an Alt+Tab to the screen picker) is not the keyboard taking over.
    const modifiers = ["Shift", "Control", "Alt", "Meta"];
    const input = (event: Event) => {
      if (event.type === "pointerdown") byKey = false;
      else if (event instanceof KeyboardEvent) {
        if (!modifiers.includes(event.key)) byKey = true;
      } else if (event instanceof MouseEvent && event.detail === 0) byKey = true;
    };
    const types = ["keydown", "pointerdown", "click"];
    for (const type of types) document.addEventListener(type, input, { capture: true });
    return () => {
      for (const type of types) document.removeEventListener(type, input, { capture: true });
    };
  });
  // Read before the update, while the button is still there and may still hold the focus.
  $effect.pre(() => {
    if (compact) return;
    const leaving = [screenLive && "screen", webcamLive && "webcam"].filter((kind) => kind !== false);
    for (const kind of leaving) {
      if (!byKey || document.activeElement?.id !== `share-${kind}`) continue;
      void tick().then(() => {
        const now = document.activeElement;
        if (now === null || now === document.body) document.getElementById(`stop-${kind}`)?.focus();
      });
    }
  });

  // Live, the rail's button states what is live rather than offering an action: no fill,
  // muted, and not dimmed as an action that is off (or starting) is, so the button still on
  // offer is the only one with a surface.
  const LIVE = "aria-disabled:text-muted-foreground [--off-dim:100%] [--off-fc:ButtonText]";
</script>

{#if compact}
  <div class="grid gap-1.5">
    {#if capturesScreens}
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
    {/if}
    <IconButton
      id="share-webcam"
      label={webcamLabel}
      variant={webcamLive ? "ghost" : capturesScreens ? "secondary" : "default"}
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
{:else if (capturesScreens && !screenLive) || !webcamLive}
  <!-- Side by side when both fit in the bar (English), wrapping cleanly into two full-width rows
       in longer locales. A live kind's button leaves: its share, just above in the foot, says
       what is live. Its key is in its tooltip, as the rail's is, so its label sits as "Share
       webcam"'s does. -->
  <div class="flex flex-wrap gap-1.5">
    {#if capturesScreens && !screenLive}
      <Tooltip.Root bind:open={() => screenTip, (value) => (screenTip = value && !asking)} disabled={asking}>
        <Tooltip.Trigger id="share-screen">
          {#snippet child({ props })}
            <Button
              {...props}
              class="flex-1"
              aria-disabled={screenStarting ? "true" : undefined}
              aria-keyshortcuts={keyed ? "S" : undefined}
              onclick={() => !screenStarting && onscreen?.()}
            >
              <Monitor />{labels.screen}
            </Button>
          {/snippet}
        </Tooltip.Trigger>
        {#if keyed}<Tooltip.Content side="top" class={asking ? "hidden" : undefined}>{t().room.shareButtons.shareScreen} <Kbd>S</Kbd></Tooltip.Content>{/if}
      </Tooltip.Root>
    {/if}
    {#if !webcamLive}
      <Button
        id="share-webcam"
        variant={capturesScreens ? "secondary" : "default"}
        class="flex-1"
        aria-disabled={webcamStarting ? "true" : undefined}
        onclick={() => !webcamStarting && onwebcam?.()}
      >
        <Video />{labels.webcam}
      </Button>
    {/if}
  </div>
{/if}
