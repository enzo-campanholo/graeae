<script lang="ts">
  // The one page for every address a visitor is not let into. It says the same thing
  // whatever the reason, so it reveals nothing. That goes for its link to `/` too, which a
  // member who opened their used invite needs: only the instance, asked for `/`, knows whether
  // this browser has a room to go to. So it loads the page (`target` keeps the router off it),
  // and a stranger is refused there before anything of the app's is drawn.
  import Mark from "$lib/components/Mark.svelte";
  import PageTitle from "$lib/components/PageTitle.svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import { location } from "../router/router.svelte.ts";
</script>

<PageTitle title={t().common.pageTitle(t().nothingHere.title)} />

<main class="grid min-h-dvh place-items-center p-6">
  <div class="grid justify-items-center gap-5 text-center">
    <Mark size="lg" />
    <div class="grid justify-items-center gap-1.5">
      <h1 class="text-base font-medium">{t().nothingHere.title}</h1>
      <p class="text-muted-foreground max-w-[340px] text-balance">{t().nothingHere.body}</p>
    </div>
    {#if location.pathname !== "/"}
      <p class="text-muted-foreground text-xs">
        {t().nothingHere.before}
        <a class="text-soft hover:text-fg rounded-sm font-medium underline underline-offset-4 transition-colors duration-150" href="/" target="_self">{t().nothingHere.goToGraeae}</a>
      </p>
    {/if}
  </div>
</main>
