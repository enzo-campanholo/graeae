<script lang="ts">
  // The list of rooms, at the root address for a member with more than one (or none,
  // which it says): who is present in each, kept live over the list's own connection.
  // Looking does not make you present anywhere, and how many shares are live in each.
  import { sample, variants } from "$sample";
  import BdiParts from "$lib/components/BdiParts.svelte";
  import PlainPage from "$lib/components/plain/PlainPage.svelte";
  import { ListClient } from "$lib/list-client.svelte.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { namesLine } from "$lib/words.js";
  import { heldBack } from "$lib/hold-back.js";
  import { holdUntil } from "$lib/swap.svelte.js";
  import { redirect } from "../router/router.svelte.ts";
  import NothingHere from "./NothingHere.svelte";

  // The page's one connection to the list, for as long as it shows it.
  let client = $state<ListClient | null>(null);

  $effect(() => {
    if (sample) return;
    const opened = new ListClient();
    client = opened;
    return () => opened.close();
  });

  const list = $derived(client?.list ?? null);
  const refused = $derived(client?.refused ?? false);

  // A member with one room has nothing to choose, so they go straight into it, or, under
  // an overlay opened fresh, the room goes under it.
  $effect(() => {
    if (list?.rooms.length === 1) redirect(`/r/${list.rooms[0]!.address}`);
  });

  const rooms = $derived(
    sample?.rooms ??
      (list && list.rooms.length !== 1 ? list.rooms : null),
  );
  const gear = $derived(sample ? sample.you.owner : !!list?.you.owner);

  // A member with one room never sees this page: the move goes on into the room.
  holdUntil(() => !!sample || refused || (list !== null && list.rooms.length !== 1));
</script>

{#if refused}
  <NothingHere />
{:else}
  <PlainPage title={t().rooms.title} {gear} me={sample?.you.name ?? list?.you.name ?? null}>
    {#if rooms !== null && rooms.length === 0}
      <!-- A member whose last room was taken away: what would fill the list, and who can. -->
      <div class="grid gap-1">
        <h2 class="font-medium">{t().rooms.emptyTitle}</h2>
        <p class="text-muted-foreground max-w-lg text-pretty">{t().rooms.emptyBody}</p>
      </div>
    {:else if variants.RoomsList && rooms}
      <!-- Phase 10's variants of the rows, under `?sample=<state>:<variant>` only. -->
      <variants.RoomsList {rooms} />
    {:else}
      <ul class="-mx-3 grid gap-0.5">
        {#if rooms === null}
          {#each [0, 1, 2] as i (i)}
            <li class="flex h-list-row flex-col justify-center gap-2 px-3" aria-hidden="true" {@attach heldBack}>
              <span class="bg-raised h-3.5 w-32 rounded-sm"></span>
              <span class="bg-raised h-3 w-52 rounded-sm opacity-60"></span>
            </li>
          {/each}
        {:else}
          {#each rooms as room (room.address)}
            <li>
              <!-- Under 40rem, the live count goes under the name rather than squeeze it under 12rem. -->
              <a
                href="/r/{room.address}"
                class="hover:bg-raised flex min-h-list-row items-center gap-x-4 gap-y-0.5 rounded-md px-3 py-2.5 transition-colors duration-150 focus-visible:outline-offset-0 max-sm:flex-wrap"
              >
                <span class="grid min-w-0 flex-1 grid-cols-1 gap-0.5 max-sm:basis-48">
                  <span class="font-medium wrap-break-word"><bdi>{room.name}</bdi></span>
                  <span class={["text-xs text-pretty tabular-nums wrap-break-word", room.present.length ? "text-muted-foreground" : "text-dim"]}>
                    {#if room.present.length}
                      <BdiParts parts={namesLine(room.present)} />
                    {:else}
                      {t().rooms.noOneHere}
                    {/if}
                  </span>
                </span>
                {#if room.live > 0}
                  <span class="text-muted-foreground shrink-0 text-xs tabular-nums">
                    {t().rooms.sharesLive(room.live)}
                  </span>
                {/if}
              </a>
            </li>
          {/each}
        {/if}
      </ul>
    {/if}
  </PlainPage>
{/if}
