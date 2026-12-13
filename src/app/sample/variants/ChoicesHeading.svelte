<script lang="ts">
  // Phase 10's variants (throwaway): the empty stage's heading and line, as `StageEmpty` has them.
  import { t } from "$lib/i18n/index.svelte.js";

  let { shares, yoursLive = false }: { shares: number; yoursLive?: boolean } = $props();
</script>

<div class="grid gap-1 text-center">
  <h2 class="text-fg text-base font-medium text-balance">
    {shares ? t().room.stage.empty.notWatching : yoursLive ? t().room.stage.empty.onlyYouSharing : t().room.stage.empty.noOneSharing}
  </h2>
  <p class="text-muted-foreground text-balance">
    {shares ? t().room.stage.empty.pickShareHint : t().room.stage.empty.startSharingHint}
  </p>
</div>
