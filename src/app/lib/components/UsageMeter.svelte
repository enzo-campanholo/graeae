<script lang="ts">
  // Usage against the usage budget: a thin grey track that turns amber at 80% and red
  // at 95%, the points where the owner is warned. It sits in the owner navigation's Usage link,
  // which its line of text names ("Usage 12 GB of 100 GB"): the bar is drawn for the eye
  // alone, as a meter inside a link is not read as one.
  import { t } from "$lib/i18n/index.svelte.js";
  import { gigabytes } from "$lib/words.js";

  let { used, budget }: { used: number; budget: number } = $props();

  const fraction = $derived(budget > 0 ? used / budget : 1);
  const level = $derived(fraction >= 0.95 ? "stop" : fraction >= 0.8 ? "warn" : "ok");
</script>

<div class="grid gap-1.5">
  <div class="flex flex-wrap items-baseline justify-between gap-x-2 text-xs">
    <span class="text-muted-foreground">{t().owner.meter.title}</span>
    <span class="text-soft tabular-nums">{gigabytes(used)} <span class="text-dim">{t().owner.meter.of(gigabytes(budget))}</span></span>
  </div>
  <div class="bg-track h-1 overflow-hidden rounded-full" aria-hidden="true">
    <div
      class={["h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none", { ok: "bg-soft", warn: "bg-warn", stop: "bg-stop" }[level]]}
      style:width="{Math.min(fraction, 1) * 100}%"
    ></div>
  </div>
</div>
