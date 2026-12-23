<script lang="ts">
  // The room's bar: header, the list of people, and the foot with your own shares and
  // the share buttons. Its width (`--bar` in app.css) holds the two share buttons side by
  // side and still leaves a single 16:9 share on a maximised 1080p window limited by height.
  import type { Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { t } from "$lib/i18n/index.svelte.js";
  import { narrow } from "$lib/abilities.svelte.js";
  import { scrollEdges } from "$lib/scroll-edges.js";

  let {
    header,
    children,
    foot,
    actions,
    covers = 0,
  }: {
    header: Snippet;
    children?: Snippet;
    /** Your own shares and what you are told of them: they scroll when the bar runs short. */
    foot?: Snippet;
    /** The share buttons, and what is asked before them, which never scroll away. */
    actions?: Snippet;
    /** How much of the window's top the stage keeps while the page scrolls under it, in pixels. */
    covers?: number;
  } = $props();

  // A stage that grows (a first picture, another row of them) would cover the control the
  // keyboard is on: `scroll-margin-block`, below, acts only as the focus moves. So that control
  // is scrolled clear again, once `--covers` has its new value.
  let bar = $state<HTMLElement | null>(null);
  let covered = 0;
  $effect(() => {
    const grew = covers > covered;
    covered = covers;
    const focused = document.activeElement;
    if (grew && focused?.matches(":focus-visible") && bar?.contains(focused)) focused.scrollIntoView({ block: "nearest" });
  });

  // The foot and the people share what the header and the share buttons leave. The people
  // keep their heading and three rows (their `min-height`); if your shares at full width
  // would leave them fewer than five rows (or fewer than they have), the foot is marked
  // `data-compact` and each share steps down to a row (OwnShare). The first share's notes
  // scroll before the people give way; on a window so short that not even that share's row
  // fits beside the people's floor, the people give way, down to nothing, so Stop stays in view.
  // Under 40rem the bar takes its own height and the page scrolls, so nothing gives way.
  const fit: Attachment<HTMLElement> = (scroller) => {
    const inner = scroller.firstElementChild as HTMLElement;
    const people = scroller.previousElementSibling as HTMLElement;
    const aside = scroller.parentElement as HTMLElement;

    const size = () => {
      const first = inner.firstElementChild as HTMLElement | null;
      if (!first || narrow.current) {
        inner.removeAttribute("data-compact");
        people.style.removeProperty("--people-min");
        scroller.style.minHeight = "";
        return;
      }
      // The floor is read each time, without `--people-min`, so a new font size counts. The
      // people grow back to it meanwhile, which can clamp where they were scrolled to.
      const scrolled = people.scrollTop;
      people.style.removeProperty("--people-min");
      const floor = parseFloat(getComputedStyle(people).minHeight);
      const actions = scroller.nextElementSibling as HTMLElement | null;
      const room =
        aside.getBoundingClientRect().bottom -
        (actions?.offsetHeight ?? 0) -
        people.getBoundingClientRect().top -
        parseFloat(getComputedStyle(scroller).marginTop);
      // Full width only while it leaves the people all their rows, or five of them: at
      // 1366x768 two shares step down and the room stays in view, at 1080p they stay whole.
      const last = people.lastElementChild;
      const list = last
        ? last.getBoundingClientRect().bottom - people.getBoundingClientRect().top + people.scrollTop + parseFloat(getComputedStyle(people).paddingBottom)
        : 0;
      const want = Math.max(floor, Math.min(list, floor + 2 * parseFloat(getComputedStyle(people).getPropertyValue("--row"))));
      // Measured at full width each time, so a note that comes or goes counts at once.
      inner.removeAttribute("data-compact");
      if (inner.offsetHeight > room - want) inner.setAttribute("data-compact", "");
      // The people never take less than their own padding, even at a floor of nothing, so the
      // foot leaves them that much: else the share buttons are pushed past the window's foot.
      const { paddingTop, paddingBottom } = getComputedStyle(people);
      const padding = parseFloat(paddingTop) + parseFloat(paddingBottom);
      // The foot keeps the first share whole down to its notes (`data-notes`), which scroll
      // instead, so on a short window the notes go before the people's rows do.
      const notes = first.querySelector<HTMLElement>("[data-notes]");
      const share = first.offsetHeight - (notes?.offsetHeight ?? 0);
      const foot = Math.max(0, Math.min(share, room - padding));
      const min = `${Math.max(0, Math.min(floor, room - foot))}px`;
      if (room - foot < floor) people.style.setProperty("--people-min", min);
      if (people.scrollTop !== scrolled) people.scrollTop = scrolled;
      if (scroller.style.minHeight !== `${foot}px`) scroller.style.minHeight = `${foot}px`;
    };

    size();
    // Anything that moves the space (the window, a two-line name, a notice by the buttons)
    // or what the foot holds (a share, a note) resizes one of these. Sizing waits for the
    // next frame: done inside the observer, it would resize what is being observed.
    let frame = 0;
    const later = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        size();
      });
    };
    const observer = new ResizeObserver(later);
    for (const element of [aside, people, scroller, inner, scroller.nextElementSibling]) if (element) observer.observe(element);
    // Someone arriving or leaving adds or takes a row inside the people, whose own box
    // keeps its size, so no resize says so.
    const rows = new MutationObserver(later);
    rows.observe(people, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      rows.disconnect();
      people.style.removeProperty("--people-min");
    };
  };
</script>

<aside bind:this={bar} class="flex w-bar shrink-0 flex-col px-2 max-sm:w-auto" style:--covers="{covers}px" aria-label={t().room.bar.peopleLabel}>
  {@render header()}
  <!-- When there are more people than fit, they scroll under a soft fade at each edge with
       more beyond it, so a cut row reads as "more" rather than as a sliver; the padding lets
       the last row scroll clear, and the people reach into the bar's side padding as the foot
       does, so a row's focus ring is whole. -->
  <div class="people scroll-fade -mx-2 flex-1 overflow-y-auto overscroll-contain px-2 pt-3 pb-4 max-sm:flex-none max-sm:overflow-visible" {@attach scrollEdges}>
    {@render children?.()}
  </div>
  {#if foot}
    <!-- The foot reaches into the bar's side padding, so Stop's focus ring is not cut by
         its scroll edge; it fades only at an edge it can scroll past. -->
    <div class="foot scroll-fade -mx-2 mt-2 min-h-0 overflow-y-auto overscroll-contain px-2 max-sm:overflow-visible" {@attach fit} {@attach scrollEdges}>
      <div class="grid grid-cols-1 gap-2">{@render foot()}</div>
    </div>
  {/if}
  {#if actions}
    <div class="actions grid shrink-0 pb-1">{@render actions()}</div>
  {/if}
</aside>

<style>
  /* While the foot holds a share of yours, the people keep at least their heading and three
     rows, even with fewer people, unless the bar is so short that the share needs the room
     (`--people-min`, set by `fit`). With no share the floor is gone, so on a short window
     the people scroll and what is asked by the share buttons stays in view. */
  @media (width >= 40rem) {
    aside:has(> .foot > .grid > :global(*)) > .people {
      min-height: var(--people-min, calc(var(--control-sm) + 3 * var(--row) + 1.75rem));
    }
  }
  /* Under 40rem the page scrolls under the stage, which keeps `covers` of the window's top:
     what the keyboard reaches in the bar is scrolled clear of that, and of either edge by its
     focus ring and a little more. */
  @media (width < 40rem) {
    aside :global(:is(a, button, input, [tabindex])) {
      scroll-margin-block: calc(var(--covers) + 8px) 8px;
    }
  }
  /* Your shares sit 8px above the share buttons (or what is said by them). The space is the
     buttons' row's, not the foot's, so `fit` counts it with them and the foot never scrolls
     for it; with no share, or with both live and nothing by the buttons, there is none, and
     the last share's foot is the buttons' foot. */
  aside:has(> .foot > .grid > :global(*)) > .actions:has(> :global(:not(:empty))) {
    padding-top: 8px;
  }
</style>
