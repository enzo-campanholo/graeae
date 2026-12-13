<script lang="ts">
  // Phase 10's variants (throwaway), the empty stage's choices: **Frames**. Each live share is
  // an unlit 16:9 frame, the letterbox a tile stands on with the share's kind faint in its
  // middle and the tile's caption under it (name, kind), so the stage shows what it will hold
  // once watched; under the pointer or the keyboard the kind gives way to the eye, as watching
  // it. Up to four to a row, then Watch everything. Alone, two frames: Share screen and Share
  // webcam. The following and used-up states are the real ones.
  import Eye from "@lucide/svelte/icons/eye";
  import Monitor from "@lucide/svelte/icons/monitor";
  import Video from "@lucide/svelte/icons/video";
  import type { ComponentProps } from "svelte";
  import StageEmpty from "$lib/components/room/StageEmpty.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { keyShortcuts } from "$lib/shortcuts.svelte.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { shareLabels } from "$lib/share.js";
  import Choice from "./Choice.svelte";
  import ChoicesHeading from "./ChoicesHeading.svelte";

  let props: ComponentProps<typeof StageEmpty> = $props();

  const labels = $derived(shareLabels(props.sharing));
</script>

{#if props.usedUp || props.following}
  <StageEmpty {...props} />
{:else}
  <div class="grid justify-items-center gap-6">
    <ChoicesHeading shares={props.shares.length} yoursLive={props.yoursLive} />
    {#if props.shares.length}
      <div class="frames flex max-w-[calc(4*15rem+3*12px)] flex-wrap justify-center gap-x-3 gap-y-2">
        {#each props.shares as share (`${share.member}:${share.kind}`)}
          <Choice class="frame-choice" edge={false} name={t().room.stage.empty.watchShareLabel(share.name, share.kind)} onclick={() => props.onwatch?.(share)}>
            <span class="frame picture-edge">
              {#if share.kind === "screen"}<Monitor class="kind" />{:else}<Video class="kind" />{/if}
              <Eye class="watch" />
            </span>
            <span class="caption">
              <bdi class="text-soft name truncate font-medium">{share.name}</bdi>
              <span class="text-dim shrink-0 text-xs">{t().room.shareKind(share.kind)}</span>
            </span>
          </Choice>
        {/each}
      </div>
      <Button variant="secondary" size="lg" onclick={props.oneverything}><Eye />{t().room.stage.empty.watchEverything}</Button>
    {:else}
      <div class="frames relative flex flex-wrap justify-center gap-x-3 gap-y-2">
        <Choice
          class="frame-choice"
          edge={false}
          key={labels.keyed && keyShortcuts.on ? "S" : undefined}
          keyLabel={labels.screen}
          disabled={!labels.keyed}
          starting={props.sharing.screenStarting}
          quiet={!!props.panel}
          onclick={props.onscreen}
        >
          <span class="frame picture-edge"><Monitor class="kind" /></span>
          <span class="caption"><span class="name font-medium">{labels.screen}</span></span>
        </Choice>
        <Choice
          class="frame-choice"
          edge={false}
          disabled={props.sharing.webcamLive || props.sharing.webcamStarting}
          starting={props.sharing.webcamStarting}
          onclick={props.onwebcam}
        >
          <span class="frame picture-edge"><Video class="kind" /></span>
          <span class="caption"><span class="name font-medium">{labels.webcam}</span></span>
        </Choice>
        {@render props.panel?.()}
      </div>
    {/if}
  </div>
{/if}

<style>
  .frames :global(.frame-choice) {
    --rest: transparent;
    --hover: transparent;
    display: grid;
    width: min(15rem, 100cqw);
    border-radius: 8px;
    text-align: start;
  }
  .frame {
    position: relative;
    display: grid;
    aspect-ratio: 16 / 9;
    place-items: center;
    overflow: hidden;
    border-radius: 8px;
    background: var(--letterbox);
    color: var(--letterbox-icon);
  }
  @media (forced-colors: active) {
    .frame {
      border: 1px solid;
    }
  }
  .frame :global(svg) {
    grid-area: 1 / 1;
    width: 28px;
    height: 28px;
  }
  .frame :global(.watch) {
    visibility: hidden;
  }
  /* The tile's caption: 32px with its gap, the name in soft body-strong, the kind dim. */
  .caption {
    display: flex;
    min-height: var(--caption);
    /* On one baseline, as the name and the kind are two sizes; the padding centres the line. */
    align-items: baseline;
    padding-block: 6px;
    gap: 6px;
    padding-inline: 2px;
  }
  @media (hover: hover) {
    .frames :global(.frame-choice:hover:not([aria-disabled="true"]) .name) {
      color: var(--fg);
    }
    .frames :global(.frame-choice:hover:not([aria-disabled="true"]) .kind) {
      visibility: hidden;
    }
    .frames :global(.frame-choice:hover:not([aria-disabled="true"]) .watch) {
      visibility: visible;
    }
  }
  .frames :global(.frame-choice:focus-visible .kind) {
    visibility: hidden;
  }
  .frames :global(.frame-choice:focus-visible .watch) {
    visibility: visible;
  }
  .frames :global(.frame-choice[aria-disabled="true"] .name) {
    color: var(--muted-text);
  }
</style>
