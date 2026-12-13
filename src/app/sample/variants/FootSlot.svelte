<script lang="ts">
  // Phase 10's variants (throwaway), the bar's foot: **One slot**. However many of your shares
  // are live, the foot shows one preview at the bar's width with who is watching it, its Stop
  // and its notes; with both live, a segmented switch over it ("Screen", "Webcam") picks which,
  // and the share not shown says "with notes" beside its name while it has some. So the foot is
  // one height whether you share one thing or two, and the people keep the rest. The share
  // buttons offer only what is not live. The bar's header and people are the real ones.
  import type { ComponentProps } from "svelte";
  import Bar from "$lib/components/room/Bar.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import type { ShareKind } from "$lib/share.js";
  import { sample } from "../index.ts";
  import SampleScene from "../SampleScene.svelte";
  import { copy } from "./copy.ts";
  import FootButtons from "./FootButtons.svelte";
  import FootNotes from "./FootNotes.svelte";
  import FootWatchers from "./FootWatchers.svelte";

  let { header, children }: ComponentProps<typeof Bar> = $props();

  const mine = sample?.room.mine ?? [];
  const uid = $props.id();
  let shown = $state<ShareKind>(mine[0]?.kind ?? "screen");
  const share = $derived(mine.find((candidate) => candidate.kind === shown) ?? mine[0]);
  let stop = $state<HTMLElement | null>(null);
  let group = $state<HTMLElement | null>(null);

  // A share has notes to read: those it can be told of, or a screen with no sound.
  const hasNotes = (kind: ShareKind) => {
    const notes = mine.find((candidate) => candidate.kind === kind)?.notes;
    return kind === "screen" || !!(notes?.at48 || notes?.upload || notes?.software);
  };

  function onkeydown(event: KeyboardEvent) {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const at = mine.findIndex((candidate) => candidate.kind === shown);
    const next = event.key === "Home" ? 0 : event.key === "End" ? mine.length - 1 : (at + (event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1) + mine.length) % mine.length;
    shown = mine[next]!.kind;
    group?.querySelectorAll<HTMLButtonElement>("[role=radio]")[next]?.focus();
  }
</script>

<Bar {header} {children} foot={share ? foot : undefined} {actions} />

{#snippet foot()}
  {#if share}
    <figure class="slot grid grid-cols-1 gap-1.5">
      {#if mine.length > 1}
        <div bind:this={group} class="switch bg-raised flex gap-0.5 rounded-md p-0.5" role="radiogroup" aria-label={copy().yourShares} tabindex="-1" {onkeydown}>
          {#each mine as option (option.kind)}
            {@const checked = option.kind === shown}
            <button
              type="button"
              role="radio"
              aria-checked={checked}
              tabindex={checked ? 0 : -1}
              class={[
                "flex h-control-sm min-w-0 flex-1 items-center justify-center gap-1.5 rounded-sm px-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-offset-0",
                checked ? "bg-raised-2 text-fg inset-ring inset-ring-edge chosen-edge" : "text-muted-foreground hover:text-fg",
              ]}
              onclick={() => (shown = option.kind)}
            >
              <span class="truncate first-letter:uppercase">{t().room.shareKind(option.kind)}</span>
              {#if !checked && hasNotes(option.kind)}
                <span class="bg-soft size-1.5 shrink-0 rounded-full forced-colors:bg-[CanvasText]" aria-hidden="true"></span><span class="sr-only">, {copy().withNotes}</span>
              {/if}
            </button>
          {/each}
        </div>
      {/if}
      <div class="preview picture-edge bg-letterbox relative aspect-video overflow-hidden rounded-lg">
        {#key share.kind}<SampleScene scene={share.scene} />{/key}
      </div>
      <figcaption class="grid grid-cols-1 px-0.5">
        <div class="head flex min-h-control-sm items-center justify-between gap-2">
          <FootWatchers id="{uid}-watchers" class="watchers" watchers={share.watchers} />
          <Button
            variant="destructive"
            size="xs"
            class="bg-raised shrink-0 px-2"
            aria-label={t().room.ownShare.stopLabel(share.kind)}
            aria-describedby="{uid}-watchers"
            bind:ref={stop}
          >
            {t().room.ownShare.stop}
          </Button>
        </div>
        {#key share.kind}
          <FootNotes class="notes pt-1" kind={share.kind} notes={share.notes} look="panel" stop={() => stop} />
        {/key}
      </figcaption>
    </figure>
  {/if}
{/snippet}

{#snippet actions()}
  <FootButtons class="pt-2" screenLive={mine.some((candidate) => candidate.kind === "screen")} webcamLive={mine.some((candidate) => candidate.kind === "webcam")} />
{/snippet}

<style>
  /* Where the preview at full width would leave the people too little (the bar's
     `data-compact`, as at 683x384), it steps down to a 128px thumbnail beside who is watching
     (to three lines) and Stop; the switch and the notes run the foot's width. */
  :global([data-compact] > .slot) {
    grid-template-columns: 128px minmax(0, 1fr);
    column-gap: 10px;
  }
  :global([data-compact] > .slot) .switch {
    grid-column: 1 / -1;
  }
  :global([data-compact] > .slot) .preview {
    align-self: start;
  }
  :global([data-compact] > .slot) figcaption {
    display: contents;
  }
  :global([data-compact] > .slot) .head {
    flex-direction: column;
    align-items: stretch;
    gap: 4px;
    padding-block-start: 2px;
  }
  :global([data-compact] > .slot) .head :global(.watchers) {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    white-space: normal;
    overflow-wrap: anywhere;
    text-wrap: pretty;
  }
  :global([data-compact] > .slot) .head :global(button) {
    align-self: flex-end;
  }
  :global([data-compact] > .slot) :global(.notes) {
    grid-column: 1 / -1;
  }
</style>
