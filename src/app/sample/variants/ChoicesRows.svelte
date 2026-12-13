<script lang="ts">
  // Phase 10's variants (throwaway), the empty stage's choices: **Rows**. One raised panel in
  // the middle of the stage holding a 40px row per live share, in the bar's row grammar (avatar,
  // name, the kind after it, the share's icon at the end), and under a rule, Watch everything
  // as the panel's last row, so it is part of the list rather than drifting under it. Alone,
  // the panel holds Share screen and Share webcam as two rows. The following and used-up
  // states are the real ones.
  import Eye from "@lucide/svelte/icons/eye";
  import Monitor from "@lucide/svelte/icons/monitor";
  import Video from "@lucide/svelte/icons/video";
  import type { ComponentProps } from "svelte";
  import Avatar from "$lib/components/Avatar.svelte";
  import StageEmpty from "$lib/components/room/StageEmpty.svelte";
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
    <div class="relative grid w-[min(22rem,100cqw)]">
      <div class="rows">
        {#if props.shares.length}
          {#each props.shares as share (`${share.member}:${share.kind}`)}
            <Choice class="row" edge={false} name={t().room.stage.empty.watchShareLabel(share.name, share.kind)} onclick={() => props.onwatch?.(share)}>
              <Avatar name={share.name} ring="var(--raised)" />
              <span class="min-w-0 flex-1 wrap-break-word">
                <bdi class="font-medium">{share.name}</bdi>
                <span class="text-muted-foreground text-xs">· {t().room.shareKind(share.kind)}</span>
              </span>
              {#if share.kind === "screen"}<Monitor class="text-muted-foreground size-icon-sm" />{:else}<Video class="text-muted-foreground size-icon-sm" />{/if}
            </Choice>
          {/each}
          <hr class="border-raised-2 mx-2.5 my-1" />
          <Choice class="row" edge={false} onclick={props.oneverything}>
            <span class="grid size-(--avatar) place-items-center"><Eye class="size-icon" /></span>
            <span class="flex-1 font-medium">{t().room.stage.empty.watchEverything}</span>
          </Choice>
        {:else}
          <Choice
            class="row"
            edge={false}
            key={labels.keyed && keyShortcuts.on ? "S" : undefined}
            keyLabel={labels.screen}
            disabled={!labels.keyed}
            starting={props.sharing.screenStarting}
            quiet={!!props.panel}
            onclick={props.onscreen}
          >
            <span class="grid size-(--avatar) place-items-center"><Monitor class="size-icon" /></span>
            <span class="flex-1 font-medium">{labels.screen}</span>
          </Choice>
          <Choice
            class="row"
            edge={false}
            disabled={props.sharing.webcamLive || props.sharing.webcamStarting}
            starting={props.sharing.webcamStarting}
            onclick={props.onwebcam}
          >
            <span class="grid size-(--avatar) place-items-center"><Video class="size-icon" /></span>
            <span class="flex-1 font-medium">{labels.webcam}</span>
          </Choice>
        {/if}
      </div>
      {#if !props.shares.length}{@render props.panel?.()}{/if}
    </div>
  </div>
{/if}

<style>
  /* One panel, the stage's 12px corners around 8px rows 4px in. */
  .rows {
    display: grid;
    gap: 2px;
    padding: 4px;
    border-radius: 12px;
    background: var(--raised);
  }
  @media (forced-colors: active) {
    .rows {
      border: 1px solid;
    }
  }
  .rows :global(.row) {
    --hover: var(--raised-2);
    --focus-offset: 0;
    display: flex;
    min-height: var(--row);
    align-items: center;
    gap: 10px;
    padding: 6px 10px;
    border-radius: 8px;
    text-align: start;
  }
</style>
