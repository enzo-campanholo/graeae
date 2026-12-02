<script lang="ts">
  // The one page for every address a visitor is not let into. It says the same thing
  // whatever the reason, so it reveals nothing.
  import Mark from "$lib/components/Mark.svelte";
  import PageTitle from "$lib/components/PageTitle.svelte";
  import { t } from "$lib/i18n/index.svelte.js";
</script>

<PageTitle title={t().common.pageTitle(t().nothingHere.title)} />

<main class="grid min-h-dvh place-items-center p-6">
  <div class="grid justify-items-center gap-5 text-center">
    <Mark size="lg" />
    <div class="grid justify-items-center gap-1.5">
      <h1 class="text-base font-medium">{t().nothingHere.title}</h1>
      <p class="text-muted-foreground max-w-[340px] text-balance">{t().nothingHere.body}</p>
    </div>
  </div>
</main>
