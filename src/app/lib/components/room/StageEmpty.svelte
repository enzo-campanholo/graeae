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
  // The stage before you watch anything, which is how every tab opens: a heading, and under it
  // one raised panel of 40px rows (`StageChoice`). With nothing live from anyone else it offers
  // sharing: Share screen and Share webcam, which do what the bar's do, and under the panel
  // what a press asks first (the first-time notice, or the offer to hand a share over), so it
  // opens where the click was. With shares live it offers each of them by name, a sharer's
  // rows together, and under a rule, to watch them all. Following a member who shares
  // nothing, it says their shares will show here. Once the month's usage budget is used up it
  // says that, and that the owner can raise it; the owner gets the way to Usage.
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
  // A sharer's shares as one group, the sharers in the order their first share comes.
  const bySharer = $derived(
    [...new Set(shares.map((share) => share.member))].map((member) => shares.filter((share) => share.member === member)),
  );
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
      <!-- One panel: each sharer's rows together, 8px between sharers, and under a rule,
           Watch everything as its last row. -->
      <div class="choices">
        {#each bySharer as group (group[0]!.member)}
          <div class="grid gap-1">
            {#each group as share (share.kind)}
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
        {/each}
        <hr class="border-raised-2 mx-2.5" aria-hidden="true" />
        <StageChoice label={t().room.stage.empty.watchEverything} icon={Eye} onclick={oneverything} />
      </div>
    {:else}
      <!-- Raised rows, not filled buttons, so the bar's Share screen stays the room's one filled
           button. What a press asks first opens under the panel (`FootPanel`). `mt-3` gives
           Share screen's tooltip the room it needs above the panel: it opens upward, to keep
           clear of Share webcam, and takes about 34px (28px high and its 6px offset), more than
           the 24px gap alone, so 12px more keeps it clear of the hint too. -->
      <div class="relative mt-3 grid w-[min(22rem,100cqw)]">
        <div class="choices">
          <div class="grid gap-1">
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
          </div>
        </div>
        {@render panel?.()}
      </div>
    {/if}
  </div>
{/if}

<style>
  /* One raised panel, its 12px corners around the 8px rows 4px in; under forced colours, which
     drop its tone, an edge. Never wider than the empty stage's scroller (its container), as
     beside the rail at 320, where its scrollbar leaves 216px. */
  .choices {
    display: grid;
    width: min(22rem, 100cqw);
    gap: 8px;
    padding: 4px;
    border-radius: 12px;
    background: var(--raised);
  }
  @media (forced-colors: active) {
    .choices {
      border: 1px solid;
    }
  }
</style>
