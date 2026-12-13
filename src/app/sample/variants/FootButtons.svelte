<script lang="ts">
  // Phase 10's variants (throwaway): the share buttons for the kinds you are not sharing,
  // side by side, or one the bar's width; a kind that is live is said by its share above,
  // so "Screen live" and "Webcam live" do not sit under it. Share screen keeps its fill, its
  // key in its tooltip and its id (`share-screen`, `share-webcam`, where the focus goes back).
  import Monitor from "@lucide/svelte/icons/monitor";
  import Video from "@lucide/svelte/icons/video";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Kbd } from "$lib/components/ui/kbd/index.js";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import { keyShortcuts } from "$lib/shortcuts.svelte.js";
  import { t } from "$lib/i18n/index.svelte.js";

  let { screenLive = false, webcamLive = false, class: className }: { screenLive?: boolean; webcamLive?: boolean; class?: string } = $props();
</script>

{#if !screenLive || !webcamLive}
  <div class={["flex flex-wrap gap-1.5", className]}>
    {#if !screenLive}
      <Tooltip.Root disabled={!keyShortcuts.on}>
        <Tooltip.Trigger id="share-screen">
          {#snippet child({ props })}
            <Button {...props} class="flex-1" aria-keyshortcuts={keyShortcuts.on ? "S" : undefined}><Monitor />{t().room.shareButtons.shareScreen}</Button>
          {/snippet}
        </Tooltip.Trigger>
        {#if keyShortcuts.on}<Tooltip.Content side="top">{t().room.shareButtons.shareScreen} <Kbd>S</Kbd></Tooltip.Content>{/if}
      </Tooltip.Root>
    {/if}
    {#if !webcamLive}
      <Button id="share-webcam" variant="secondary" class="flex-1"><Video />{t().room.shareButtons.shareWebcam}</Button>
    {/if}
  </div>
{/if}
