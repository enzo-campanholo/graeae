<script lang="ts">
  // The stage before you watch anything, which is how every tab opens: a heading, and under it
  // one raised panel of 40px rows (`StageChoice`). With nothing live from anyone else it offers
  // sharing: Share screen (where the browser can) and Share webcam, which do what the bar's do, and under the panel
  // what a press asks first (the first-time notice, or the offer to hand a share over), and what
  // came of it when the share did not start, so each opens where the click was. Under a rule, its last row opens the dino game (`StageGame`),
  // the one choice here with its key drawn in the row, as it is a game's key, not a shortcut
  // to a button. With shares live it offers each of them (`StageShares`). Following a member
  // who shares nothing, it says their shares will show here. Once the month's usage budget is
  // used up it says that, and that the owner can raise it; the owner gets the way to Usage.
  import Gift from "@lucide/svelte/icons/gift";
  import Monitor from "@lucide/svelte/icons/monitor";
  import Video from "@lucide/svelte/icons/video";
  import type { Snippet } from "svelte";
  import BdiParts from "$lib/components/BdiParts.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { keyShortcuts } from "$lib/shortcuts.svelte.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import Problem from "$lib/components/Problem.svelte";
  import { shareLabels, type Sharing } from "$lib/share.js";
  import StageChoice from "./StageChoice.svelte";
  import StageChoices from "./StageChoices.svelte";

  let {
    shares,
    yoursLive = false,
    sharing,
    following = null,
    usedUp = false,
    owner = false,
    onscreen,
    onwebcam,
    panel,
    news,
    onsurprise,
    surpriseFailed = false,
  }: {
    /** The shares others have live, to watch (`StageShares`). */
    shares?: Snippet;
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
    onscreen?: () => void;
    onwebcam?: () => void;
    /** What a press of the share buttons asks first, under them. */
    panel?: Snippet;
    /** What happened to a share started from here, under them. */
    news?: Snippet;
    /** "Surprise me" was pressed: the dino game. */
    onsurprise?: (event: MouseEvent) => void;
    /** The game's code did not load. */
    surpriseFailed?: boolean;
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
        {shares ? t().room.stage.empty.notWatching : yoursLive ? t().room.stage.empty.onlyYouSharing : t().room.stage.empty.noOneSharing}
      </h2>
      <p class="text-muted-foreground text-balance">
        {shares ? t().room.stage.empty.pickShareHint : sharing.capturesScreens ? t().room.stage.empty.startSharingHint : t().room.stage.empty.startSharingWebcamHint}
      </p>
    </div>
    {#if shares}
      {@render shares()}
    {:else}
      <!-- Raised rows, not filled buttons, so the bar's Share screen stays the room's one filled
           button. What a press asks first opens under the panel (`FootPanel`). `mt-3` gives
           Share screen's tooltip the room it needs above the panel: it opens upward, to keep
           clear of Share webcam, and takes about 34px (28px high and its 6px offset), more than
           the 24px gap alone, so 12px more keeps it clear of the hint too. -->
      <div class="relative mt-3 grid w-[min(22rem,100cqw)]">
        <StageChoices>
          <div class="grid gap-1">
            {#if sharing.capturesScreens}
              <StageChoice
                id="stage-share-screen"
                label={labels.screen}
                icon={Monitor}
                key={labels.keyed && keyShortcuts.on ? "S" : undefined}
                disabled={!labels.keyed}
                starting={sharing.screenStarting}
                quiet={!!panel}
                onclick={onscreen}
              />
            {/if}
            <StageChoice
              id="stage-share-webcam"
              label={labels.webcam}
              icon={Video}
              disabled={sharing.webcamLive || sharing.webcamStarting}
              starting={sharing.webcamStarting}
              onclick={onwebcam}
            />
          </div>
          <hr class="border-raised-2 mx-2.5" aria-hidden="true" />
          <StageChoice
            id="stage-surprise"
            label={t().room.stage.dino.open}
            icon={Gift}
            cap={keyShortcuts.on ? { code: "Space", label: t().room.stage.dino.space } : undefined}
            onclick={onsurprise}
          />
        </StageChoices>
        {@render panel?.()}
        <!-- Under the panel without moving it, as what a press asks is; under 40rem the stage is as
             tall as its choices, so there it takes its own room. -->
        {#if news}<div class="grid gap-2 pt-3 text-start sm:absolute sm:inset-x-0 sm:top-full">{@render news()}</div>{/if}
        <Problem live="status" class="px-2.5 pt-3 text-start empty:sr-only" text={surpriseFailed && t().room.stage.dino.failed} />
      </div>
    {/if}
  </div>
{/if}
