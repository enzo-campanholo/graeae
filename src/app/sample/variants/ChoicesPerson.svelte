<script lang="ts">
  // Phase 10's variants (throwaway), the empty stage's choices: **By person**. One card per
  // sharer, their avatar and name at its head and a button for each share they have live
  // inside it, so one person sharing a screen and a webcam is one thing on the stage, as on
  // their row in the bar. Alone, the one card is yours, holding Share screen and Share
  // webcam. The following and used-up states are the real ones.
  import Eye from "@lucide/svelte/icons/eye";
  import Monitor from "@lucide/svelte/icons/monitor";
  import Video from "@lucide/svelte/icons/video";
  import type { ComponentProps } from "svelte";
  import Avatar from "$lib/components/Avatar.svelte";
  import StageEmpty from "$lib/components/room/StageEmpty.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { keyShortcuts } from "$lib/shortcuts.svelte.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { shareLabels } from "$lib/share.js";
  import { sample } from "../index.ts";
  import Choice from "./Choice.svelte";
  import ChoicesHeading from "./ChoicesHeading.svelte";
  import { bySharer } from "./people.ts";

  let props: ComponentProps<typeof StageEmpty> = $props();

  const sharers = $derived(bySharer(props.shares));
  const labels = $derived(shareLabels(props.sharing));
  const me = sample?.room.me ?? "";
</script>

{#if props.usedUp || props.following}
  <StageEmpty {...props} />
{:else}
  <div class="grid justify-items-center gap-6">
    <ChoicesHeading shares={props.shares.length} yoursLive={props.yoursLive} />
    {#if sharers.length}
      <!-- Up to three to a row, a short last row centred under the others. -->
      <div class="flex max-w-[calc(3*16rem+2*12px)] flex-wrap justify-center gap-3">
        {#each sharers as sharer (sharer.member)}
          <div class="person" role="group" aria-label={sharer.name}>
            <div class="flex min-h-row items-center gap-2.5 px-2.5 py-1.5">
              <Avatar name={sharer.name} ring="var(--raised)" />
              <span class="text-soft min-w-0 font-medium wrap-break-word"><bdi>{sharer.name}</bdi></span>
            </div>
            <div class={["grid gap-1", sharer.shares.length > 1 && "grid-cols-2"]}>
              {#each sharer.shares as share (share.kind)}
                <Choice
                  class="part"
                  name={t().room.stage.empty.watchShareLabel(share.name, share.kind)}
                  onclick={() => props.onwatch?.(share)}
                >
                  {#if share.kind === "screen"}<Monitor class="size-icon" />{:else}<Video class="size-icon" />{/if}
                  <span class="first-letter:uppercase">{t().room.shareKind(share.kind)}</span>
                </Choice>
              {/each}
            </div>
          </div>
        {/each}
      </div>
      <Button variant="secondary" size="lg" onclick={props.oneverything}><Eye />{t().room.stage.empty.watchEverything}</Button>
    {:else}
      <div class="relative grid justify-items-center">
        <div class="person mine" role="group" aria-label={me}>
          <div class="flex min-h-row items-center gap-2.5 px-2.5 py-1.5">
            <Avatar name={me} ring="var(--raised)" />
            <span class="text-soft min-w-0 font-medium wrap-break-word"><bdi>{me}</bdi> <span class="text-dim font-normal">· {t().room.bar.youTag}</span></span>
          </div>
          <div class="grid grid-cols-2 gap-1">
            <Choice
              class="part"
              key={labels.keyed && keyShortcuts.on ? "S" : undefined}
              keyLabel={labels.screen}
              disabled={!labels.keyed}
              starting={props.sharing.screenStarting}
              quiet={!!props.panel}
              onclick={props.onscreen}
            >
              <Monitor class="size-icon" /><span>{labels.screen}</span>
            </Choice>
            <Choice
              class="part"
              disabled={props.sharing.webcamLive || props.sharing.webcamStarting}
              starting={props.sharing.webcamStarting}
              onclick={props.onwebcam}
            >
              <Video class="size-icon" /><span>{labels.webcam}</span>
            </Choice>
          </div>
        </div>
        {@render props.panel?.()}
      </div>
    {/if}
  </div>
{/if}

<style>
  /* A card: the stage's 12px corners around buttons with 8px, 4px in. */
  .person {
    --person: 16rem;
    display: grid;
    gap: 4px;
    width: min(var(--person), 100cqw);
    padding: 4px;
    border-radius: 12px;
    background: var(--raised);
    align-content: start;
  }
  .person.mine {
    --person: 18rem;
  }
  @media (forced-colors: active) {
    .person {
      border: 1px solid;
    }
  }
  /* Each share a button on the card, raised-2 as a secondary button is inside the inspector. */
  .person :global(.part) {
    --rest: var(--raised-2);
    --hover: var(--raised-2-hover);
    display: grid;
    min-height: 4.5rem;
    padding: 8px;
    place-content: center;
    justify-items: center;
    gap: 6px;
    border-radius: 8px;
    font-weight: 500;
    text-align: center;
    text-wrap: balance;
  }
</style>
