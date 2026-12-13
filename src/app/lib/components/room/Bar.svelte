<script lang="ts">
  // The room's bar: header, the list of people, and the foot with your own shares and
  // the share buttons. Its width (`--bar` in app.css) holds the two share buttons side by
  // side and still leaves a single 16:9 share on a maximised 1080p window limited by height.
  import type { Snippet } from "svelte";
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
  const edges: Attachment<HTMLElement> = (scroller) => {
    const measure = () => {
      const above = scroller.scrollTop > 0;
      const below = scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1;
      if (above !== more.above || below !== more.below) more = { above, below };
    };
    // The scroller resizes with the bar, and what it holds with the shares and their notes.
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    if (scroller.firstElementChild) observer.observe(scroller.firstElementChild);
    scroller.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      scroller.removeEventListener("scroll", measure);
    };
  };
</script>

<aside class="flex w-bar shrink-0 flex-col px-2" aria-label={t().room.bar.peopleLabel}>
  {@render header()}
  <!-- When your own shares fill the foot, the people scroll under a soft fade, so a cut row
       reads as "more below" rather than as a sliver; the padding lets the last row scroll clear.
       They keep at least the heading and three rows (`min-h`), and past that the foot gives way. -->
  <div class="people min-h-[calc(var(--control-sm)+3*var(--row)+1.75rem)] flex-1 overflow-y-auto overscroll-contain pt-3 pb-4">
    {@render children?.()}
  </div>
  {#if foot}
    <div class={["foot mt-2 min-h-0 overflow-y-auto overscroll-contain", more.above && "above", more.below && "below"]} {@attach edges}>
      <div class="grid">{@render foot()}</div>
    </div>
  {/if}
  {#if actions}
    <div class="grid pb-1">{@render actions()}</div>
  {/if}
</aside>

<style>
  .people {
    mask-image: linear-gradient(to bottom, #000 calc(100% - 16px), transparent);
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
