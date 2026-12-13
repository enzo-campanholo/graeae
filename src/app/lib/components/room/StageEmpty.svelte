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
  // it; the owner gets the way to Usage.
  import Eye from "@lucide/svelte/icons/eye";
  import Monitor from "@lucide/svelte/icons/monitor";
  import Video from "@lucide/svelte/icons/video";
  import type { Snippet } from "svelte";
  import BdiParts from "$lib/components/BdiParts.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { keyShortcuts } from "$lib/shortcuts.svelte.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { shareLabels } from "$lib/share.js";
  import StageChoice from "./StageChoice.svelte";

  let {
    shares,
    yoursLive = false,
    sharing,
    following = null,
    usedUp = false,
    owner = false,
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
</script>

{#if usedUp}
  <div class="grid justify-items-center gap-3 text-center">
    <div class="grid max-w-[46ch] gap-1">
      <h2 class="text-fg text-base font-medium text-balance">{t().room.stage.empty.budgetUsedUp}</h2>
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
  <div class="grid gap-1 text-center">
    <h2 class="text-fg text-base font-medium text-balance wrap-break-word"><BdiParts parts={t().room.stage.empty.followingIdle(following)} /></h2>
    <p class="text-muted-foreground text-pretty">{t().room.stage.empty.followingHint}</p>
  </div>
{:else}
  <div class="grid justify-items-center gap-6 text-center">
    <div class="grid gap-1">
      <h2 class="text-fg text-base font-medium text-balance">
        {shares.length ? t().room.stage.empty.notWatching : yoursLive ? t().room.stage.empty.onlyYouSharing : t().room.stage.empty.noOneSharing}
      </h2>
      <p class="text-muted-foreground text-balance">
        {shares.length ? t().room.stage.empty.pickShareHint : t().room.stage.empty.startSharingHint}
      </p>
    </div>
    {#if shares.length}
      <!-- Up to four to a row, a short last row centred under the others. -->
      <div class="flex max-w-[calc(4*var(--choice)+3*12px)] flex-wrap justify-center gap-3">
        {#each shares as share (`${share.member}:${share.kind}`)}
          <StageChoice
            label={share.name}
            kind={share.kind}
            who={share.name}
            icon={share.kind === "screen" ? Monitor : Video}
            name={t().room.stage.empty.watchShareLabel(share.name, share.kind)}
            onclick={() => onwatch?.(share)}
          />
        {/each}
      </div>
      <Button variant="secondary" size="lg" onclick={oneverything}><Eye />{t().room.stage.empty.watchEverything}</Button>
    {:else}
      <!-- Raised, not filled, so the bar's Share screen stays the room's one filled button. On a
           stage too narrow for both (the room at 200% zoom), the second goes under the first. -->
      <div class="relative flex flex-wrap justify-center gap-3">
        <StageChoice
          label={labels.screen}
          icon={Monitor}
          key={labels.keyed && keyShortcuts.on ? "S" : undefined}
          disabled={!labels.keyed}
          starting={sharing.screenStarting}
          quiet={!!panel}
          onclick={onscreen}
        />
        <StageChoice
          label={labels.webcam}
          icon={Video}
          disabled={sharing.webcamLive || sharing.webcamStarting}
          starting={sharing.webcamStarting}
          onclick={onwebcam}
        />
        {@render panel?.()}
      </div>
    {/if}
  </div>
{/if}
