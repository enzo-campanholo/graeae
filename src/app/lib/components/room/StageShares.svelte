<script lang="ts" module>
  import type { ShareKind } from "$lib/share.js";

  /** A share someone else has live, which the empty stage offers to watch. */
  export interface LiveChoice {
    member: string;
    name: string;
    kind: ShareKind;
  }
</script>

<script lang="ts">
  // The shares others have live, as one panel of choices: each sharer's rows together, 8px
  // between sharers, and under a rule, Watch everything as its last row. On the empty stage,
  // and under the dino game once a run is over.
  import Eye from "@lucide/svelte/icons/eye";
  import Monitor from "@lucide/svelte/icons/monitor";
  import Video from "@lucide/svelte/icons/video";
  import { t } from "$lib/i18n/index.svelte.js";
  import StageChoice from "./StageChoice.svelte";
  import StageChoices from "./StageChoices.svelte";

  let {
    shares,
    oneverything,
    onwatch,
  }: {
    /** By name, a screen before a webcam. */
    shares: LiveChoice[];
    oneverything?: () => void;
    onwatch?: (share: LiveChoice) => void;
  } = $props();

  // A sharer's shares as one group, the sharers in the order their first share comes.
  const bySharer = $derived(
    [...new Set(shares.map((share) => share.member))].map((member) => shares.filter((share) => share.member === member)),
  );
</script>

<StageChoices>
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
  <StageChoice label={t().room.stage.empty.watchEverything} icon={Eye} onclick={() => oneverything?.()} />
</StageChoices>
