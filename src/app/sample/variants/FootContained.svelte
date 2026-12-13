<script lang="ts">
  // Phase 10's variants (throwaway), the bar's foot: **Contained**. Each of your live shares is
  // one raised unit (12px corners around its 8px preview, 4px in) holding its preview, who is
  // watching with Stop, and its notes as label lines inside it, so what belongs to which share
  // is drawn, and the people list ends where the first unit starts. Where two units at full
  // width would leave the people too little (the bar's `data-compact`, as at 1366x768), each
  // steps down to a 128px thumbnail beside its words. The share buttons offer only what is not
  // live. The bar's header and people are the real ones.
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
    <figure class="unit" aria-label={t().room.ownShare.previewLabel(share.kind, true)}>
      <div class="preview picture-edge bg-letterbox relative aspect-video overflow-hidden rounded-lg">
        <SampleScene scene={share.scene} />
      </div>
      <figcaption class="caption">
        <div class="head">
          <FootWatchers id="{uid}-{share.kind}" class="watchers" watchers={share.watchers} lines={1} />
          <Button
            variant="destructive"
            size="xs"
            class="bg-raised-2 shrink-0 px-2"
            aria-label={t().room.ownShare.stopLabel(share.kind)}
            aria-describedby="{uid}-{share.kind}"
            bind:ref={stops[share.kind]}
          >
            {t().room.ownShare.stop}
          </Button>
        </div>
        <FootNotes class="notes" kind={share.kind} notes={share.notes} look="line" stop={() => stops[share.kind] ?? null} />
      </figcaption>
    </figure>
  {/each}
{/snippet}

{#snippet actions()}
  <FootButtons class="pt-2" screenLive={mine.some((share) => share.kind === "screen")} webcamLive={mine.some((share) => share.kind === "webcam")} />
{/snippet}

<style>
  .unit {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
    padding: 4px;
    border-radius: 12px;
    background: var(--raised);
  }
  .unit:not(:last-child) {
    margin-block-end: 8px;
  }
  @media (forced-colors: active) {
    .unit {
      border: 1px solid;
    }
  }
  .caption {
    display: grid;
    /* At the unit's width, not the watchers' unbroken line. */
    grid-template-columns: minmax(0, 1fr);
    gap: 2px;
    padding: 0 2px 2px 6px;
  }
  .head {
    display: flex;
    min-height: var(--control-sm);
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .caption :global(.notes:has(> *)) {
    padding-block-end: 4px;
  }
  /* Stepped down: the thumbnail beside who is watching (to three lines) and Stop under it at
     the end; the notes run the unit's width under both. */
  :global([data-compact] > .unit) {
    grid-template-columns: 128px minmax(0, 1fr);
    column-gap: 10px;
  }
  :global([data-compact] > .unit) .preview {
    align-self: start;
  }
  :global([data-compact] > .unit) .caption {
    display: contents;
  }
  :global([data-compact] > .unit) .head {
    flex-direction: column;
    align-items: stretch;
    justify-content: space-between;
    gap: 4px;
    padding-block-start: 2px;
  }
  :global([data-compact] > .unit) .head :global(.watchers) {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    white-space: normal;
    overflow-wrap: anywhere;
    text-wrap: pretty;
  }
  :global([data-compact] > .unit) .head :global(button) {
    align-self: flex-end;
  }
  :global([data-compact] > .unit) :global(.notes) {
    grid-column: 1 / -1;
    padding-inline: 6px 2px;
  }
</style>
