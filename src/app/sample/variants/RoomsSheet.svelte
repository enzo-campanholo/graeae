<script lang="ts">
  // Phase 10's variants (throwaway), the list of rooms' rows: **Sheet**. The rooms sit in one
  // inset panel on the stage's tone, as the owner's sections hold their lists, each row ruled
  // off from the next in raised-2 inside it; the live count keeps the row's end, now a column
  // inside a surface, with the share icon before it. The panel reaches 16px past the column,
  // so the names stay on the heading's line.
  import Monitor from "@lucide/svelte/icons/monitor";
  import BdiParts from "$lib/components/BdiParts.svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import { namesLine } from "$lib/words.js";
  import type { ListedRoom } from "../../../shared/socket/list.ts";

  let { rooms }: { rooms: ListedRoom[] } = $props();
</script>

<ul class="bg-stage -mx-4 grid rounded-xl p-1 forced-colors:border">
  {#each rooms as room, i (room.address)}
    <li class={i > 0 ? "sheet-rule" : undefined}>
      <a
        href="/r/{room.address}"
        class="hover:bg-raised flex min-h-list-row items-center gap-x-4 gap-y-0.5 rounded-lg px-3 py-2.5 transition-colors duration-150 focus-visible:outline-offset-0 max-sm:flex-wrap"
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
          <span class="text-soft flex shrink-0 items-center gap-1.5 text-xs tabular-nums">
            <Monitor class="size-icon-xs" aria-hidden="true" />{t().rooms.sharesLive(room.live)}
          </span>
        {/if}
      </a>
    </li>
  {/each}
</ul>

<style>
  /* A 1px raised-2 rule between rows, inset to the text, inside the one surface. */
  .sheet-rule {
    position: relative;
  }
  .sheet-rule::before {
    content: "";
    position: absolute;
    inset-inline: 12px;
    top: -0.5px;
    height: 1px;
    background: var(--raised-2);
  }
  /* A row under the pointer hides the rules at its edges, so its fill is not cut. */
  .sheet-rule:has(> a:hover)::before,
  li:has(> a:hover) + .sheet-rule::before {
    background: transparent;
  }
</style>
