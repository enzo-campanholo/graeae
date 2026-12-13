<script lang="ts">
  // Phase 10's variants (throwaway), the bar's foot: **Compact**. Each of your live shares is
  // one status row (a 64px thumbnail, "Your screen" over who is watching on one line, Stop at
  // its end) with its notes as label lines under its words, so two shares and their notes
  // take about what one preview does and the people keep their height at any window. The
  // share buttons offer only what is not live. The bar's header and people are the real ones.
  import type { ComponentProps } from "svelte";
  import Bar from "$lib/components/room/Bar.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { sample } from "../index.ts";
  import SampleScene from "../SampleScene.svelte";
  import FootButtons from "./FootButtons.svelte";
  import FootNotes from "./FootNotes.svelte";
  import FootWatchers from "./FootWatchers.svelte";

  let { header, children }: ComponentProps<typeof Bar> = $props();

  const mine = sample?.room.mine ?? [];
  const uid = $props.id();
  // Each starts at null: `bind:ref` to a prop with a fallback may not start undefined.
  const stops: Record<string, HTMLElement | null> = $state({ screen: null, webcam: null });
</script>

<Bar {header} {children} foot={mine.length ? foot : undefined} {actions} />

{#snippet foot()}
  {#each mine as share (share.kind)}
    <figure class="share">
      <div class="thumb picture-edge bg-letterbox relative aspect-video overflow-hidden rounded-md">
        <SampleScene scene={share.scene} />
      </div>
      <div class="grid min-w-0 gap-0.5">
        <span class="text-soft text-sm font-medium">{t().room.ownShare.previewLabel(share.kind, true)}</span>
        <FootWatchers id="{uid}-{share.kind}" watchers={share.watchers} />
      </div>
      <Button
        variant="destructive"
        size="xs"
        class="bg-raised px-2"
        aria-label={t().room.ownShare.stopLabel(share.kind)}
        aria-describedby="{uid}-{share.kind}"
        bind:ref={stops[share.kind]}
      >
        {t().room.ownShare.stop}
      </Button>
      <FootNotes class="notes" kind={share.kind} notes={share.notes} look="line" stop={() => stops[share.kind] ?? null} />
    </figure>
  {/each}
{/snippet}

{#snippet actions()}
  <FootButtons class="pt-2" screenLive={mine.some((share) => share.kind === "screen")} webcamLive={mine.some((share) => share.kind === "webcam")} />
{/snippet}

<style>
  /* A row: thumbnail, words, Stop; its notes under the words. Rows 4px apart. */
  .share {
    display: grid;
    grid-template-columns: 64px minmax(0, 1fr) auto;
    align-items: center;
    column-gap: 10px;
    padding-block: 4px;
  }
  .thumb {
    width: 64px;
  }
  .share :global(.notes) {
    grid-column: 2 / -1;
  }
  .share :global(.notes:has(> *)) {
    padding-block: 6px 2px;
  }
</style>
