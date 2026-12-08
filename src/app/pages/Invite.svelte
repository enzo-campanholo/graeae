<script lang="ts">
  // The invite page: one button. Opening it uses nothing up; only the press does, and
  // the press remembers this browser and goes straight into the room.
  import { sample } from "$sample";
  import EntryPage from "$lib/components/plain/EntryPage.svelte";
  import Loading from "$lib/components/Loading.svelte";
  import Mark from "$lib/components/Mark.svelte";
  import PageTitle from "$lib/components/PageTitle.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { load, postJson, type Load } from "$lib/api.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { holdUntil } from "$lib/swap.svelte.js";
  import { theme } from "$lib/theme.svelte.js";
  import type { InviteAnswer, JoinAnswer } from "../../shared/api.ts";
  import { navigate, type Params } from "../router/router.svelte.ts";
  import NothingHere from "./NothingHere.svelte";

  let { params }: { params: Params } = $props();

  const path = $derived(`/api/invites/${encodeURIComponent(params.invite ?? "")}`);

  let known = $state<Load<InviteAnswer>>(sample ? { state: "loaded", data: sample.invite } : { state: "loading" });
  let joining = $state(false);
  holdUntil(() => known.state !== "loading");

  $effect(() => {
    if (sample) return;
    let current = true;
    load<InviteAnswer>(path, (value) => {
      if (current) known = value;
    });
    return () => {
      current = false;
    };
  });

  const joinAs = $derived(known.state === "loaded" ? t().invite.joinAs(known.data.name) : "");

  async function join() {
    if (sample) return;
    joining = true;
    const answer = await postJson<JoinAnswer>(path, {}).catch(() => null);
    // Refused at the press: used, cancelled or expired since the page was opened.
    if (answer === null) known = { state: "refused" };
    else navigate(answer.to, { replace: true });
  }
</script>

{#if known.state !== "refused"}<PageTitle title="graeae" />{/if}

{#if known.state === "refused"}
  <NothingHere />
{:else if known.state === "loading"}
  <EntryPage bare class="gap-6"><Loading /></EntryPage>
{:else}
  <EntryPage class="gap-6" stamps={[{ text: "TV" }, { text: "INVITE" }]}>
    <Mark size="lg" />
    <!-- Persona 4's title over the card: the name on the tab, drawn large; the button says the rest. -->
    {#if theme.persona4}<p data-slot="entry-title" aria-hidden="true">graeae</p>{/if}
    <div class="grid justify-items-center gap-3">
      <!-- `data-long`: a label past about 26 characters, which Persona 4's big slab sets on two lines. -->
      <Button size="lg" class="min-w-48" data-long={joinAs.length > 26 || undefined} disabled={joining} onclick={join}>{joinAs}</Button>
      <p class="text-muted-foreground max-w-72 text-xs">{t().invite.remember}</p>
    </div>
  </EntryPage>
{/if}
