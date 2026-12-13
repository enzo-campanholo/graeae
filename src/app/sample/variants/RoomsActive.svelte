<script lang="ts">
  // Phase 10's variants (throwaway), the list of rooms' rows: **Active first**. Rooms with
  // someone present come first, as full rows (name, who is there, the live count at the
  // end), in the list's own order; the quiet ones follow, 16px below, stepped down to one
  // 40px line each (the name in soft, "No one here" dim beside it), so the eye lands on
  // where people are and the empty rooms stay a click away without weighing the same.
  import BdiParts from "$lib/components/BdiParts.svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import { namesLine } from "$lib/words.js";
  import type { ListedRoom } from "../../../shared/socket/list.ts";

  let { rooms }: { rooms: ListedRoom[] } = $props();

  const active = $derived(rooms.filter((room) => room.present.length > 0 || room.live > 0));
  const quiet = $derived(rooms.filter((room) => room.present.length === 0 && room.live === 0));
</script>

<div class="-mx-3 grid gap-4">
  {#if active.length}
    <ul class="grid gap-0.5">
      {#each active as room (room.address)}
        <li>
          <a
            href="/r/{room.address}"
            class="hover:bg-raised flex min-h-list-row items-center gap-x-4 gap-y-0.5 rounded-md px-3 py-2.5 transition-colors duration-150 focus-visible:outline-offset-0 max-sm:flex-wrap"
          >
            <span class="grid min-w-0 flex-1 grid-cols-1 gap-0.5 max-sm:basis-48">
              <span class="font-medium wrap-break-word"><bdi>{room.name}</bdi></span>
              <span class="text-muted-foreground text-xs text-pretty tabular-nums wrap-break-word">
                {#if room.present.length}<BdiParts parts={namesLine(room.present)} />{:else}{t().rooms.noOneHere}{/if}
              </span>
            </span>
            {#if room.live > 0}
              <span class="text-muted-foreground shrink-0 text-xs tabular-nums">{t().rooms.sharesLive(room.live)}</span>
            {/if}
          </a>
        </li>
      {/each}
    </ul>
  {/if}
  {#if quiet.length}
    <ul class="grid gap-0.5">
      {#each quiet as room (room.address)}
        <li>
          <a
            href="/r/{room.address}"
            class="hover:bg-raised group flex min-h-row flex-wrap items-baseline gap-x-2 rounded-md px-3 py-2 transition-colors duration-150 focus-visible:outline-offset-0"
          >
            <span class="text-soft group-hover:text-fg min-w-0 font-medium wrap-break-word"><bdi>{room.name}</bdi></span>
            <span class="text-dim text-xs">{t().rooms.noOneHere}</span>
          </a>
        </li>
      {/each}
    </ul>
  {/if}
</div>
