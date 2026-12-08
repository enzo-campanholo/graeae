<script lang="ts" module>
  import type { ShareKind, Sharing } from "$lib/share.js";

  /** A share someone else has live, which the empty stage offers to watch. */
  export interface LiveChoice {
    member: string;
    name: string;
    kind: ShareKind;
  }
</script>

<script lang="ts">
  // The stage before you watch anything, which is how every tab opens, as large choices
  // under a heading. With nothing live from anyone else it offers sharing: Share screen
  // and Share webcam, which do what the bar's do, and under them the panel a press asks
  // first (the first-time notice, or the offer to hand a share over), so it opens where
  // the click was. With shares live it offers each of them by name, and to watch them
  // all. Following a member who shares nothing, it says their shares will show here.
  // Once the month's usage budget is used up it says that, and that the owner can raise
  // it; the owner gets the way to Usage. Under Persona 4 each state stands under a
  // standby television (Standby.svelte), the heading counts the shares on air, and
  // Watch everything is its main action, an ink card in their row (a slab under them once
  // the row is full), saying how many it brings: the same shares.
  import Icon from "$lib/components/Icon.svelte";
  import type { Snippet } from "svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { shareLabels } from "$lib/share.js";
  import { theme } from "$lib/theme.svelte.js";
  import StageChoice from "./StageChoice.svelte";
  import Standby from "./Standby.svelte";
  import { channelNumber } from "../../../themes/persona4/channel.js";

  let {
    shares,
    yoursLive = false,
    sharing,
    following = null,
    usedUp = false,
    owner = false,
    channel = null,
    oneverything,
    onwatch,
    onscreen,
    onwebcam,
    panel,
  }: {
    /** The shares others have live, by name, a screen before a webcam. */
    shares: LiveChoice[];
    /** A share of yours is live, from this tab or another. */
    yoursLive?: boolean;
    /** Your shares from this tab, as the bar's share buttons have them. */
    sharing: Sharing;
    /** The name of the member followed, if any. */
    following?: string | null;
    /** The month's usage budget is used up: watching has stopped. */
    usedUp?: boolean;
    /** The room's 1-based place in your list of rooms, which the standby set's chin reads (CH-01 until it is known). */
    channel?: number | null;
    /** You are the owner, who can raise the usage budget. */
    owner?: boolean;
    oneverything?: () => void;
    onwatch?: (share: LiveChoice) => void;
    onscreen?: () => void;
    onwebcam?: () => void;
    /** What a press of the share buttons asks first, under them. */
    panel?: Snippet;
  } = $props();

  const labels = $derived(shareLabels(sharing));
  const stamp = $derived(`CH-${channelNumber(channel ?? 1)}`);

  // The panel a share button opens hangs under the buttons, out of the flow, its height its
  // words' (the browser's notice, the hand-over offer, each locale). Persona 4's standby set
  // makes room for it as it does for the cards, from this measure, so the panel's buttons
  // stay above the window's bottom. Other appearances hang the panel as it comes, so only
  // Persona 4 measures it.
  let choices = $state<HTMLElement | null>(null);
  let note = $state(0);

  $effect(() => {
    const host = choices;
    if (!host || !theme.persona4) return;
    const panel = () => host.querySelector<HTMLElement>(':scope > [data-slot="foot-panel"]');
    const sized = new ResizeObserver(() => (note = panel()?.offsetHeight ?? 0));
    // A panel opened, closed or swapped: watch the one there is.
    const watch = () => {
      sized.disconnect();
      const box = panel();
      note = box?.offsetHeight ?? 0;
      if (box) sized.observe(box);
    };
    const added = new MutationObserver(watch);
    added.observe(host, { childList: true });
    watch();
    return () => {
      added.disconnect();
      sized.disconnect();
      note = 0;
    };
  });
</script>

{#if usedUp}
  <div data-slot="standby" class="grid justify-items-center gap-3 text-center">
    <Standby signal="off-air" channel={stamp} />
    <div class="grid max-w-[46ch] gap-1">
      <p data-slot="standby-title" class="text-soft font-medium text-balance">{t().room.stage.empty.budgetUsedUp}</p>
      <p class="text-muted-foreground text-balance">
        {#if owner}
          {t().room.stage.empty.budgetUsedUpOwner}
        {:else}
          {t().room.stage.empty.budgetUsedUpMember}
        {/if}
      </p>
    </div>
    <!-- Over the room, which carries on under it with its shares. -->
    {#if owner}<Button variant="secondary" href="/owner/usage">{t().room.stage.empty.raiseInUsage}</Button>{/if}
  </div>
{:else if following}
  <div data-slot="standby" class="grid gap-1 text-center">
    <Standby signal="static" channel={stamp} />
    <p data-slot="standby-title" class="text-soft font-medium">{t().room.stage.empty.followingIdle(following)}</p>
    <p class="text-muted-foreground">{t().room.stage.empty.followingHint}</p>
  </div>
{:else}
  <!-- Persona 4 sizes the set from what stands under it: the rows of picks at five to a row on
       a monitor and four on a laptop, with and without Watch everything among them. -->
  <div
    data-slot="standby"
    class="grid justify-items-center gap-6 text-center"
    style:--rows={Math.max(1, Math.ceil((shares.length + 1) / 5))}
    style:--rows-short={Math.max(1, Math.ceil((shares.length + 1) / 4))}
    style:--pick-rows={Math.max(1, Math.ceil(shares.length / 5))}
    style:--pick-rows-short={Math.max(1, Math.ceil(shares.length / 4))}
    style:--p4-note={note ? `${note}px` : undefined}
    data-notice={note ? "" : undefined}
  >
    <Standby signal="bars" channel={stamp} />
    <div class="grid gap-1">
      <h2 data-slot="standby-title" class="text-fg text-base font-medium text-balance">
        {#if shares.length}
          {theme.persona4 ? t().rooms.sharesLive(shares.length) : t().room.stage.empty.notWatching}
        {:else}
          {yoursLive ? t().room.stage.empty.onlyYouSharing : t().room.stage.empty.noOneSharing}
        {/if}
      </h2>
      <p class="text-muted-foreground text-balance">
        {shares.length ? t().room.stage.empty.pickShareHint : t().room.stage.empty.startSharingHint}
      </p>
    </div>
    {#if shares.length}
      <!-- Up to four to a row, a short last row centred under the others. -->
      <div data-slot="stage-choices" class="flex max-w-[calc(4*var(--choice)+3*12px)] flex-wrap justify-center gap-3">
        {#each shares as share (`${share.member}:${share.kind}`)}
          <StageChoice
            label={share.name}
            kind={share.kind}
            who={share.name}
            whoId={share.member}
            icon={share.kind === "screen" ? "monitor" : "video"}
            name={t().room.stage.empty.watchShareLabel(share.name, share.kind)}
            onclick={() => onwatch?.(share)}
          />
        {/each}
        {#if theme.persona4}
          <StageChoice
            label={t().room.stage.empty.watchEverything}
            icon="eye"
            detail={t().room.stage.empty.everythingCount(shares.length)}
            primary
            name={t().room.stage.empty.watchEverything}
            onclick={oneverything}
          />
        {/if}
      </div>
      {#if !theme.persona4}
        <Button variant="secondary" size="lg" onclick={oneverything}><Icon name="eye" />{t().room.stage.empty.watchEverything}</Button>
      {/if}
    {:else}
      <!-- Raised, not filled, so the bar's Share screen stays the room's one filled button. -->
      <div bind:this={choices} data-slot="stage-choices" class="relative flex gap-3">
        <StageChoice
          label={labels.screen}
          icon="monitor"
          key={labels.keyed ? "S" : undefined}
          disabled={!labels.keyed}
          onclick={onscreen}
        />
        <StageChoice
          label={labels.webcam}
          icon="video"
          disabled={sharing.webcamLive || sharing.webcamStarting}
          onclick={onwebcam}
        />
        {@render panel?.()}
      </div>
    {/if}
  </div>
{/if}
