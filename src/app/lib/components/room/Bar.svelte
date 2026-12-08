<script lang="ts">
  // The room's bar: header, the list of people, and the foot with your own shares and
  // the share buttons. Its width (`--bar` in app.css) holds the two share buttons side by
  // side and still leaves a single 16:9 share on a maximised 1080p window limited by height.
  import type { Snippet } from "svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import { theme } from "$lib/theme.svelte.js";

  let { header, children, foot }: { header: Snippet; children?: Snippet; foot?: Snippet } = $props();

  /**
   * Measures where the list's visible edges run through a row or heading, for Persona 4,
   * which cuts the list between whole rows rather than under a fade: how far in from the
   * top and the bottom the nearest whole row's edge is (`--people-cut-top`,
   * `--people-cut-bottom`), and whether a row or heading lies below the visible edge, wholly
   * or in part (`data-more`): the list's own bottom padding is not more. Attached only under
   * Persona 4; detached, it takes all three away.
   */
  function wholeRows(list: HTMLElement) {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const view = list.getBoundingClientRect();
      let top = 0;
      let bottom = 0;
      let more = false;
      for (const row of list.querySelectorAll<HTMLElement>('[data-slot="person-row"], h2')) {
        const box = row.getBoundingClientRect();
        // A heading's lettering paints past its box (Persona 4's outline and shadow on "Party"),
        // so a heading counts as reaching that much further.
        const ink = row.localName === "h2" ? 6 : 0;
        if (box.top - ink < view.top - 0.5 && box.bottom + ink > view.top + 0.5) top = Math.max(top, box.bottom + ink - view.top);
        if (box.top - ink < view.bottom - 0.5 && box.bottom + ink > view.bottom + 0.5) bottom = Math.max(bottom, view.bottom - box.top + ink);
        if (box.bottom > view.bottom + 0.5) more = true;
      }
      list.style.setProperty("--people-cut-top", `${Math.ceil(top)}px`);
      list.style.setProperty("--people-cut-bottom", `${Math.ceil(bottom)}px`);
      list.toggleAttribute("data-more", more);
    };
    const soon = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const resized = new ResizeObserver(soon);
    resized.observe(list);
    const changed = new MutationObserver(() => {
      for (const child of list.children) resized.observe(child);
      soon();
    });
    changed.observe(list, { childList: true, subtree: true });
    for (const child of list.children) resized.observe(child);
    list.addEventListener("scroll", soon, { passive: true });
    measure();
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      changed.disconnect();
      list.removeEventListener("scroll", soon);
      list.style.removeProperty("--people-cut-top");
      list.style.removeProperty("--people-cut-bottom");
      list.removeAttribute("data-more");
    };
  }
</script>

<aside data-slot="bar" class="flex w-bar shrink-0 flex-col px-2" aria-label={t().room.bar.peopleLabel}>
  {@render header()}
  <!-- When your own shares fill the foot, the people scroll under a soft fade, so a cut row
       reads as "more below" rather than as a sliver; the padding lets the last row scroll clear. -->
  <div data-slot="bar-people" class="people min-h-0 flex-1 overflow-y-auto pt-3 pb-4" {@attach theme.persona4 ? wholeRows : undefined}>
    {@render children?.()}
  </div>
  {#if foot}
    <div data-slot="bar-foot" class="grid gap-0 pt-2 pb-1">{@render foot()}</div>
  {/if}
</aside>

<style>
  .people {
    /* Persona 4 cuts the list between whole rows instead (--people-fade: none, and the
       edges wholeRows measures). */
    mask-image: var(--people-fade, linear-gradient(to bottom, #000 calc(100% - 16px), transparent));
  }
</style>
