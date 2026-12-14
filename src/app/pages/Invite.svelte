<script lang="ts">
  // The invite page: one button. Opening it uses nothing up; only the press does, and
  // the press remembers this browser and goes straight into the room.
  import { sample } from "$sample";
  import BdiParts from "$lib/components/BdiParts.svelte";
  import Loading from "$lib/components/Loading.svelte";
  import Mark from "$lib/components/Mark.svelte";
  import PageTitle from "$lib/components/PageTitle.svelte";
  import Problem from "$lib/components/Problem.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { ask } from "$lib/api.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { holdUntil } from "$lib/swap.svelte.js";
  import { tick } from "svelte";
  import type { InviteAnswer, JoinAnswer } from "../../shared/api.ts";
  import { navigate, type Params } from "../router/router.svelte.ts";
  import NothingHere from "./NothingHere.svelte";

  let { params }: { params: Params } = $props();

  const path = $derived(`/api/invites/${encodeURIComponent(params.invite ?? "")}`);

  // Only the instance's refusal ("nothing here") turns the page to "Nothing here". No answer at
  // all, or an error on the way (a 502), may leave the invite good: the page says it could not
  // reach graeae and offers the press again.
  type Known =
    | { state: "loading" }
    | { state: "refused" }
    | { state: "unreached" }
    | { state: "loaded"; data: InviteAnswer };

  let known = $state<Known>(sample ? { state: "loaded", data: sample.invite } : { state: "loading" });
  // Bumped by "Try again" on a page whose invite never loaded, which loads it again.
  let attempt = $state(0);
  // "Try again" pressed and not yet answered: the page stays as it is, the button off.
  let retrying = $state(false);
  let joining = $state(false);
  // The press got no answer, not even a refusal: the invite may still be good.
  let unreached = $state(false);
  // Join has failed once: its line keeps its place from then on (`line` below).
  let joinFailed = $state(false);
  let joinButton = $state<HTMLElement | null>(null);
  holdUntil(() => known.state !== "loading");

  $effect(() => {
    if (sample) return;
    const again = attempt > 0;
    let current = true;
    if (again) retrying = true;
    else known = { state: "loading" };
    ask<InviteAnswer>(path).then(async (reply) => {
      if (!current) return;
      // "Try again" hands the focus it holds to Join, which takes its place.
      const handOver = again && document.activeElement?.hasAttribute("data-try-again");
      retrying = false;
      known = reply.state === "answered" ? { state: "loaded", data: reply.data } : reply;
      if (handOver && known.state === "loaded") {
        await tick();
        joinButton?.focus();
      }
    });
    return () => {
      current = false;
    };
  });

  async function join() {
    if (sample || joining) return;
    joining = true;
    unreached = false;
    const reply = await ask<JoinAnswer>(path, {});
    // Refused at the press: used, cancelled or expired since the page was opened.
    if (reply.state === "refused") known = { state: "refused" };
    else if (reply.state === "answered") navigate(reply.data.to, { replace: true });
    else {
      // Nothing was used up, so Join stays, with a line saying why the press did nothing.
      joining = false;
      unreached = true;
      joinFailed = true;
    }
  }
</script>

{#if known.state !== "refused"}<PageTitle title={t().common.pageTitle(t().invite.title)} />{/if}

<!-- The line saying graeae couldn't be reached, under the button that asks again. It empties
     while the page asks again, so a second failure is said again as it comes back. Once `held`,
     it lies over a hidden copy of itself that keeps its place, so emptying it moves nothing
     (the button above it most of all, which has the focus). -->
{#snippet line(said: boolean, held: boolean)}
  <div class={held ? "grid max-w-72" : "contents"}>
    {#if held}<Problem class="invisible col-start-1 row-start-1 text-start" text={t().invite.unreached} />{/if}
    <Problem live="alert" class="col-start-1 row-start-1 max-w-72 text-start empty:sr-only" text={said && t().invite.unreached} />
  </div>
{/snippet}

{#if known.state === "refused"}
  <NothingHere />
{:else}
  <main class="grid min-h-dvh place-items-center p-6">
    <div class="grid w-full max-w-sm min-w-0 justify-items-center gap-6 text-center">
      {#if known.state === "loading"}
        <Loading />
      {:else}
        <Mark size="lg" />
        <div class="grid w-full min-w-0 justify-items-center gap-3">
          <!-- Says what the link is to someone who has just opened it, above its one button. -->
          <h1 class="mb-2 text-base font-medium text-balance">{t().invite.heading}</h1>
          {#if known.state === "unreached"}
            <!-- The invite never loaded: try loading it again. -->
            <Button
              size="lg"
              class="min-w-48"
              data-try-again
              aria-disabled={retrying ? "true" : undefined}
              onclick={() => {
                if (!retrying) attempt++;
              }}>{t().invite.tryAgain}</Button
            >
            {@render line(!retrying, true)}
          {:else}
            <!-- One block of words, the name in it isolated, wrapping inside the column (anywhere, for a name with no spaces). -->
            <Button size="lg" class="h-auto min-h-control-lg max-w-full min-w-48 py-2 whitespace-normal" bind:ref={joinButton} aria-disabled={joining ? "true" : undefined} onclick={join}>
              <span class="min-w-0 wrap-anywhere"><BdiParts parts={t().invite.joinAs(known.data.name)} /></span>
            </Button>
            {@render line(unreached, joinFailed)}
            <p class="text-muted-foreground max-w-72 text-xs text-pretty">{t().invite.remember}</p>
          {/if}
        </div>
      {/if}
    </div>
  </main>
{/if}
