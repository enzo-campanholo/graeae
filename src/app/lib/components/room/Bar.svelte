<script lang="ts">
  // The room's bar: header, the list of people, and the foot with your own shares and
  // the share buttons. Its width (`--bar` in app.css) holds the two share buttons side by
  // side and still leaves a single 16:9 share on a maximised 1080p window limited by height.
  import { untrack, type Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { t } from "$lib/i18n/index.svelte.js";

  let {
    header,
    children,
    foot,
    actions,
  }: {
    header: Snippet;
    children?: Snippet;
    /** Your own shares and what you are told of them: they scroll when the bar runs short. */
    foot?: Snippet;
    /** The share buttons, and what is asked before them, which never scroll away. */
    actions?: Snippet;
  } = $props();

  /** Whether the foot has more above or below what shows, each edge fading only then. */
  let more = $state({ above: false, below: false });

  // The foot and the people share what the header and the share buttons leave. The people
  // keep their heading and three rows (their `min-height`); if your shares at full width
  // would leave them fewer than five rows (or fewer than they have), the foot is marked
  // `data-compact` and each share steps down to a row (OwnShare). On a window so short that
  // not even one share's row fits beside the people's floor, the people give way, down to
  // nothing, so Stop stays in view.
  const fit: Attachment<HTMLElement> = (scroller) => {
    const inner = scroller.firstElementChild as HTMLElement;
    const people = scroller.previousElementSibling as HTMLElement;
    const aside = scroller.parentElement as HTMLElement;

    const edges = () => {
      const above = scroller.scrollTop > 0;
      const below = scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1;
      if (above !== more.above || below !== more.below) more = { above, below };
    };
    const size = () => {
      const first = inner.firstElementChild as HTMLElement | null;
      if (!first) {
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
      const foot = Math.max(0, Math.min(first.offsetHeight, room));
      const min = `${Math.max(0, Math.min(floor, room - foot))}px`;
      if (room - foot < floor) people.style.setProperty("--people-min", min);
      if (people.scrollTop !== scrolled) people.scrollTop = scrolled;
      if (scroller.style.minHeight !== `${foot}px`) scroller.style.minHeight = `${foot}px`;
    };

    // Untracked, so that reading `more` does not tie the attachment to it.
    untrack(() => {
      size();
      edges();
    });
    // Anything that moves the space (the window, a two-line name, a notice by the buttons)
    // or what the foot holds (a share, a note) resizes one of these. Sizing waits for the
    // next frame: done inside the observer, it would resize what is being observed.
    let frame = 0;
    const later = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        size();
        edges();
      });
    };
    const observer = new ResizeObserver(() => {
      edges();
      later();
    });
    for (const element of [aside, people, scroller, inner, scroller.nextElementSibling]) if (element) observer.observe(element);
    // Someone arriving or leaving adds or takes a row inside the people, whose own box
    // keeps its size, so no resize says so.
    const rows = new MutationObserver(later);
    rows.observe(people, { childList: true, subtree: true });
    scroller.addEventListener("scroll", edges, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      rows.disconnect();
      scroller.removeEventListener("scroll", edges);
      people.style.removeProperty("--people-min");
    };
  };
</script>

<aside class="flex w-bar shrink-0 flex-col px-2" aria-label={t().room.bar.peopleLabel}>
  {@render header()}
  <!-- When your own shares fill the foot, the people scroll under a soft fade, so a cut row
       reads as "more below" rather than as a sliver; the padding lets the last row scroll clear,
       and the people reach into the bar's side padding as the foot does, so a row's focus ring is whole. -->
  <div class="people -mx-2 flex-1 overflow-y-auto overscroll-contain px-2 pt-3 pb-4">
    {@render children?.()}
  </div>
  {#if foot}
    <!-- The foot reaches into the bar's side padding, so Stop's focus ring is not cut by
         its scroll edge. -->
    <div class={["foot -mx-2 mt-2 min-h-0 overflow-y-auto overscroll-contain px-2", more.above && "above", more.below && "below"]} {@attach fit}>
      <div class="grid grid-cols-1">{@render foot()}</div>
    </div>
  {/if}
  {#if actions}
    <div class="grid shrink-0 pb-1">{@render actions()}</div>
  {/if}
</aside>

<style>
  .people {
    mask-image: linear-gradient(to bottom, #000 calc(100% - 16px), transparent);
  }
  /* While the foot holds a share of yours, the people keep at least their heading and three
     rows, even with fewer people, unless the bar is so short that the share needs the room
     (`--people-min`, set by `fit`). With no share the floor is gone, so on a short window
     the people scroll and what is asked by the share buttons stays in view. */
  aside:has(> .foot > .grid > :global(*)) > .people {
    min-height: var(--people-min, calc(var(--control-sm) + 3 * var(--row) + 1.75rem));
  }

  /* The foot fades only at an edge it can scroll past. */
  .foot.above {
    mask-image: linear-gradient(to bottom, transparent, #000 16px);
  }
  .foot.below {
    mask-image: linear-gradient(to bottom, #000 calc(100% - 16px), transparent);
  }
  .foot.above.below {
    mask-image: linear-gradient(to bottom, transparent, #000 16px, #000 calc(100% - 16px), transparent);
  }
</style>
