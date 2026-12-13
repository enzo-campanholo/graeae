<script lang="ts">
  // Phase 10's variants (throwaway), the list of rooms' rows: **Paired**. The live count sits
  // with the room's name, on its line, as a small raised tag, and who is present runs under
  // both, so a room with shares live is told at the name the eye reads first, and nothing
  // waits at the far end of the row. A long name wraps and its tag follows it.
  import BdiParts from "$lib/components/BdiParts.svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import { namesLine } from "$lib/words.js";
  import type { ListedRoom } from "../../../shared/socket/list.ts";

  let { rooms }: { rooms: ListedRoom[] } = $props();
</script>

<ul class="-mx-3 grid gap-0.5">
  {#each rooms as room (room.address)}
    <li>
      <a
        href="/r/{room.address}"
        class="group hover:bg-raised grid min-h-list-row content-center gap-0.5 rounded-md px-3 py-2.5 transition-colors duration-150 focus-visible:outline-offset-0"
      >
        <span class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span class="min-w-0 font-medium wrap-break-word"><bdi>{room.name}</bdi></span>
          {#if room.live > 0}
            <span class="bg-raised text-soft group-hover:bg-raised-2 rounded-sm px-1.5 text-xs tabular-nums transition-colors duration-150 forced-colors:border">
              {t().rooms.sharesLive(room.live)}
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
</ul>
