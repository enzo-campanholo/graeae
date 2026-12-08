<script lang="ts">
  // The list of rooms, at the root address for a member with more than one: who is
  // present in each, kept live over the list's own connection. Looking does not make
  // you present anywhere, and how many shares are live in each.
  // Under Persona 4 each room is a channel, numbered down the list on its tile.
  import { sample } from "$sample";
  import PlainPage from "$lib/components/plain/PlainPage.svelte";
  import { theme } from "$lib/theme.svelte.js";
  import { ListClient } from "$lib/list-client.svelte.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { andList } from "$lib/words.js";
  import { heldBack } from "$lib/hold-back.js";
  import { holdUntil } from "$lib/swap.svelte.js";
  import { redirect } from "../router/router.svelte.ts";
  import NothingHere from "./NothingHere.svelte";
  import { channelNumber } from "../themes/persona4/channel.js";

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
  const gear = $derived(!!sample || !!list?.you.owner);

  /**
   * Under Persona 4 a crowd longer than its line says how many it leaves out: the names not
   * wholly in view before the ellipsis are counted into `data-hidden` ("+3"), which the theme
   * prints after the cut line (pages.css). Re-measured as the row's width changes.
   */
  function countHiddenNames(names: readonly string[]) {
    return (element: HTMLElement) => {
      const line = element.querySelector<HTMLElement>('[data-slot="channel-names"]');
      const text = line?.firstChild;
      if (!line || !(text instanceof Text)) return;
      const measure = () => {
        if (line.scrollWidth <= line.clientWidth + 1) return element.removeAttribute("data-hidden");
        // The ellipsis takes the line's last em or so: a name reaching into it is cut too.
        const edge = line.getBoundingClientRect().left + line.clientWidth - 14;
        const range = document.createRange();
        let from = 0;
        let hidden = 0;
        for (const name of names) {
          const at = text.data.indexOf(name, from);
          if (at < 0) continue;
          from = at + name.length;
          range.setStart(text, at);
          range.setEnd(text, from);
          if (range.getBoundingClientRect().right > edge) hidden++;
        }
        if (hidden) element.dataset.hidden = `+${hidden}`;
        else element.removeAttribute("data-hidden");
      };
      const sized = new ResizeObserver(measure);
      sized.observe(line);
      measure();
      return () => sized.disconnect();
    };
  }

  // A member with one room never sees this page: the move goes on into the room.
  holdUntil(() => !!sample || refused || (list !== null && list.rooms.length !== 1));
</script>

{#if refused}
  <NothingHere />
{:else}
  <PlainPage title={t().rooms.title} stamp="TV" {gear} me={sample?.you.name ?? list?.you.name ?? null} meId={sample?.you.id ?? list?.you.id}>
    <ul class="-mx-3 grid gap-0.5" data-slot="channels">
      {#if rooms === null}
        {#each [0, 1, 2] as i (i)}
          <li class="flex h-list-row flex-col justify-center gap-2 px-3" aria-hidden="true" {@attach heldBack}>
            <span class="bg-raised h-3.5 w-32 rounded-sm"></span>
            <span class="bg-raised h-3 w-52 rounded-sm opacity-60"></span>
          </li>
        {/each}
      {:else}
        {#if rooms.length === 0 && theme.persona4}
          <!-- Persona 4's empty directory: one dead channel where the list would be. -->
          <li data-slot="channels-none">
            <span data-slot="channel-tile" aria-hidden="true"><small>CH</small>--</span>
            <span data-slot="channel-name">{t().rooms.none}</span>
          </li>
        {/if}
        {#each rooms as room, i (room.address)}
          <li>
            <a
              href="/r/{room.address}"
              data-slot="channel"
              class="hover:bg-raised flex h-list-row items-center gap-4 rounded-md px-3 transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {#if theme.persona4}
                <!-- The channel's tile: its number down the list, a fixed width so every name lines up. -->
                <span data-slot="channel-tile" aria-hidden="true"><small>CH</small>{channelNumber(i + 1)}</span>
              {/if}
              <span class="grid min-w-0 flex-1 gap-0.5" data-slot="channel-text">
                <span class="truncate font-medium" data-slot="channel-name">{room.name}</span>
                <span class={["truncate text-xs", room.present.length ? "text-muted-foreground" : "text-dim"]} data-slot="channel-present" data-empty={room.present.length ? undefined : ""} {@attach theme.persona4 && room.present.length ? countHiddenNames(room.present) : undefined}>
                  {#if theme.persona4 && room.present.length}<span data-slot="channel-names">{andList(room.present)}</span>{:else}{room.present.length ? andList(room.present) : t().rooms.noOneHere}{/if}
                </span>
              </span>
              {#if room.live > 0}
                <span class="text-muted-foreground shrink-0 text-xs tabular-nums" data-slot="live-tag">
                  {t().rooms.sharesLive(room.live)}
                </span>
              {/if}
            </a>
          </li>
        {/each}
      {/if}
    </ul>
  </PlainPage>
{/if}
