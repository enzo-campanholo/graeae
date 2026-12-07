<script lang="ts">
  // The usage budget's warning, a strip across the top of the stage: the owner's from
  // 80% of the month's usage budget, with the way to Usage; everyone's from 95%. It says
  // only how far the month has gone and what happens at the limit. It holds no control
  // but the owner's link, and nothing in the room changes because of it.
  import Icon from "$lib/components/Icon.svelte";
  import Stamp from "../Stamp.svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import type { BudgetLevel } from "../../../../shared/socket/index.ts";

  let { level, owner = false }: { level: Exclude<BudgetLevel, "used up">; owner?: boolean } = $props();
</script>

<div data-slot="budget-strip" data-level={level} class="strip bg-warn/8 flex h-control shrink-0 items-center gap-2 rounded-lg pr-1 pl-3 text-xs">
  <!-- Persona 4 leads with a broadcast stamp: caution at 80%, warning at 95%. -->
  <Stamp text={level === "80%" ? "CAUTION · 80%" : "WARNING · 95%"} />
  <Icon name="circle-alert" class="text-warn size-icon-sm shrink-0" aria-hidden="true" />
  <p class="text-soft min-w-0 flex-1 truncate">
    {t().room.stage.budgetStrip.past(level)}
    {#if level === "95%"}<span class="text-muted-foreground">{t().room.stage.budgetStrip.stopsWhenOut}</span>{/if}
  </p>
  {#if owner}
    <!-- Over the room, which carries on under it: its shares, watching and sound. -->
    <a
      href="/owner/usage"
      class="text-muted-foreground hover:bg-raised hover:text-fg focus-visible:ring-ring inline-flex h-control-xs shrink-0 items-center rounded-md px-1.5 font-medium transition-colors duration-150 outline-none focus-visible:ring-2"
    >
      {t().room.stage.budgetStrip.usageLink}
    </a>
  {/if}
</div>

<style>
  /* Arrives as the screen notice does: 180ms, rising 4px. */
  .strip {
    animation: arrive 180ms var(--ease-out);
  }
  @keyframes arrive {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .strip {
      animation: none;
    }
  }
</style>
