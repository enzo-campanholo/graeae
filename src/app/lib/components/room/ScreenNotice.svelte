<script lang="ts">
  // The first-time notice before the browser's picker, shown once per device: what each
  // thing the picker offers sends. On Firefox it says instead that a screen share is
  // video only.
  import { t } from "$lib/i18n/index.svelte.js";
  import type { BrowserFamily } from "$lib/media/capture.js";
  import FootPanel, { type PanelPlace } from "./FootPanel.svelte";

  let {
    browser,
    place = "foot",
    oncontinue,
    oncancel,
  }: {
    browser: BrowserFamily;
    /** Where it opens: the bar's foot, beside the folded rail, or the empty stage. */
    place?: PanelPlace;
    oncontinue: () => void;
    oncancel: () => void;
  } = $props();
</script>

<FootPanel id="screen-notice-title" title={t().room.screenNotice.title} action={t().room.screenNotice.action} {place} {oncontinue} {oncancel}>
  {#if browser === "firefox"}
    {t().room.screenNotice.firefox}
  {:else}
    {t().room.screenNotice.chromium}
  {/if}
</FootPanel>
