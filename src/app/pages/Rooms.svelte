<script lang="ts">
  // The list of rooms, at the root address for a member with more than one (or none,
  // which it says): who is present in each, kept live over the list's own connection.
  // Looking does not make you present anywhere, and how many shares are live in each.
  import { sample } from "$sample";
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
    {:else}
      <!-- One inset panel on the stage's tone, as the owner's sections hold their lists, reaching
           16px past the column so the names stay on the heading's line. The loading rows sit in
           it too, so nothing moves when the list arrives. -->
      <ul class="bg-stage -mx-4 grid gap-0.5 rounded-xl p-1 forced-colors:border">
        {#if rooms === null}
          {#each [0, 1, 2] as i (i)}
            <li class={["flex h-list-row flex-col justify-center gap-2 px-3", { rule: i > 0 }]} aria-hidden="true" {@attach heldBack}>
              <span class="bg-raised h-3.5 w-32 rounded-sm"></span>
              <span class="bg-raised h-3 w-52 rounded-sm opacity-60"></span>
            </li>
          {/each}
        {:else}
          {#each rooms as room, i (room.address)}
            <li class={{ rule: i > 0 }}>
              <!-- The live count is the room's, so it sits on the name's line as a quiet tag, and
                   follows a long name onto its next line. -->
              <a
                href="/r/{room.address}"
                class="group hover:bg-raised grid min-h-list-row grid-cols-1 content-center gap-0.5 rounded-lg px-3 py-2.5 transition-colors duration-150 focus-visible:outline-offset-0"
              >
                <span class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span class="min-w-0 max-w-full font-medium wrap-break-word"><bdi>{room.name}</bdi></span>
                  {#if room.live > 0}
                    <!-- Status, not a control: under forced colours, which drop its tone, it reads
                         as text after a dot rather than an outlined badge. -->
                    <span class="bg-raised text-soft group-hover:bg-raised-2 rounded-sm px-1.5 text-xs tabular-nums transition-colors duration-150 forced-colors:px-0">
                      <span class="me-1 hidden forced-colors:inline" aria-hidden="true">·</span>{t().rooms.sharesLive(room.live)}
                    </span>
                  {/if}
                </span>
                <span class={["text-xs text-pretty tabular-nums wrap-break-word", room.present.length ? "text-muted-foreground" : "text-dim"]}>
                  {#if room.present.length}
                    <BdiParts parts={namesLine(room.present)} />
                  {:else}
                    {t().rooms.noOneHere}
                  {/if}
                </span>
              </a>
            </li>
          {/each}
        {/if}
      </ul>
    {/if}
  </PlainPage>
{/if}

<style>
  /* A 1px raised-2 rule between rows, in the 2px between them and inset to the text, inside
     the one surface. */
  .rule {
    position: relative;
  }
  .rule::before {
    content: "";
    position: absolute;
    inset-inline: 12px;
    top: -1.5px;
    height: 1px;
    background: var(--raised-2);
  }
  /* A row under the pointer (where there is one, as with the row's own fill), or holding the
     keyboard's focus, hides the rules at its edges, so its fill and its ring are not cut. */
  @media (hover: hover) {
    .rule:has(> a:hover)::before,
    li:has(> a:hover) + .rule::before {
      background: transparent;
    }
  }
  .rule:has(> a:focus-visible)::before,
  li:has(> a:focus-visible) + .rule::before {
    background: transparent;
  }
</style>
