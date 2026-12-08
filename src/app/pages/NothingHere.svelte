<script lang="ts">
  // The one page for every address a visitor is not let into. It says the same thing
  // whatever the reason, so it reveals nothing. Under Persona 4 the channel has lost its
  // signal: a small standby set showing colour bars stands where the mark would.
  import EntryPage from "$lib/components/plain/EntryPage.svelte";
  import Mark from "$lib/components/Mark.svelte";
  import PageTitle from "$lib/components/PageTitle.svelte";
  import Standby from "$lib/components/room/Standby.svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import { theme } from "$lib/theme.svelte.js";
</script>

<PageTitle title={t().common.pageTitle(t().nothingHere.title)} />

<EntryPage class="gap-5" stamps={[{ text: "NO SIGNAL", tone: "on-air" }, { text: "CH-00" }]}>
  {#if theme.persona4}<Standby signal="bars" channel="CH-00" />{:else}<Mark size="lg" />{/if}
  <div class="grid justify-items-center gap-1.5">
    <h1 class="text-base font-medium">{t().nothingHere.title}</h1>
    <p class="text-muted-foreground max-w-[340px] text-balance">{t().nothingHere.body}</p>
  </div>
</EntryPage>
