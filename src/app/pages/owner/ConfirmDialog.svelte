<script lang="ts">
  // The owner page's confirm: a modal with a title, what the action means, and Cancel
  // beside the action's own button, with no countdown and no undo. Cancel holds the focus
  // when it opens, so Enter alone never confirms. It comes in as the overlay's panel does
  // (the dim fades, the panel grows from 98.5%) and goes at once. When Cancel takes the focus
  // with a ring (a key opened it), the panel is there at once and only the dim fades, so the
  // ring does not fade in with it.
  import type { Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { AlertDialog } from "bits-ui";
  import BdiParts from "$lib/components/BdiParts.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { t, type Part } from "$lib/i18n/index.svelte.js";
  import { scrollEdges } from "$lib/scroll-edges.js";

  let {
    open = $bindable(false),
    title,
    action,
    destructive = false,
    busy = false,
    onconfirm,
    children,
  }: {
    open?: boolean;
    title: string | readonly Part[];
    /** The action's button. */
    action: string | readonly Part[];
    /** The action takes something away: its button is red. */
    destructive?: boolean;
    /** The action is under way: its button waits, and the modal stays until it is done. */
    busy?: boolean;
    onconfirm: () => void;
    /** What the action means, as the modal's description. */
    children: Snippet;
  } = $props();

  let content = $state<HTMLElement | null>(null);
  // What scrolls inside the panel on a window too short for all of it.
  let scroller = $state<HTMLElement | null>(null);
  // Whether Cancel shows a focus ring once it has the focus, as it does when a key opened the
  // confirm; read in the same frame, so the panel comes at once with the ring already whole.
  let byKey = $state(false);

  // Cancel takes the focus as the confirm opens, rather than the panel itself. On a window too
  // short for the whole panel (400% zoom), the panel scrolls, and opens scrolled just far
  // enough to show Cancel whole, its ring clear of the panel's fade.
  function arrive(event: Event) {
    // Found in the panel rather than through `scroller`, so this never waits on the binding.
    const cancel = content?.querySelector<HTMLElement>("[data-cancel]");
    const scrolls = content?.querySelector<HTMLElement>("[data-confirm-scroll]");
    byKey = false;
    if (!cancel || !scrolls) return;
    event.preventDefault();
    cancel.focus({ preventScroll: true });
    reveal(scrolls, cancel);
    byKey = cancel.matches(":focus-visible");
  }

  /**
   * Scrolls `scroller` as little as shows `control` whole inside its scroll padding, or its top
   * when it is taller than that. By layout offsets (the scroller is positioned, so they are its
   * own) rather than `scrollIntoView`, which would read the panel mid-way through growing in.
   */
  function reveal(scroller: HTMLElement, control: HTMLElement) {
    const style = getComputedStyle(scroller);
    const top = control.offsetTop - parseFloat(style.scrollPaddingTop);
    const bottom = control.offsetTop + control.offsetHeight + parseFloat(style.scrollPaddingBottom);
    if (top < scroller.scrollTop || bottom - top > scroller.clientHeight) scroller.scrollTop = top;
    else if (bottom > scroller.scrollTop + scroller.clientHeight) scroller.scrollTop = bottom - scroller.clientHeight;
  }

  // After a resize (the window's, or a zoom), the control with the focus comes back into view if
  // a resize cut it off; one scrolled away on purpose (Home, a wheel) stays away, through any
  // number of resizes, until it is scrolled back to or the focus moves. Checked in the observer's
  // own delivery, before the scroll event of a scroll the resize forced could pass for one on
  // purpose; it sets only the scroll, which no observer here sees.
  const keep: Attachment<HTMLElement> = (scroller) => {
    const focused = () => {
      const one = scroller.ownerDocument.activeElement;
      return one instanceof HTMLElement && one !== scroller && scroller.contains(one) ? one : null;
    };
    const shows = (one: HTMLElement) =>
      one.offsetTop >= scroller.scrollTop - 0.5 && one.offsetTop + one.offsetHeight <= scroller.scrollTop + scroller.clientHeight + 0.5;
    // The focused control was scrolled out of whole view.
    let away = false;
    const scrolled = () => {
      // Only while there is something to scroll: on a window tall enough for all of it, a scroll
      // the resize forces (the end of a smooth Home, a clamp to 0) is nobody's choice.
      if (scroller.scrollHeight <= scroller.clientHeight) return;
      const one = focused();
      away = one !== null && !shows(one);
    };
    const moved = () => {
      away = false;
    };
    const sizes = new ResizeObserver(() => {
      const one = focused();
      if (one && !away && !shows(one)) reveal(scroller, one);
    });
    sizes.observe(scroller);
    for (const child of scroller.children) sizes.observe(child);
    scroller.addEventListener("scroll", scrolled, { passive: true });
    scroller.addEventListener("focusin", moved);
    return () => {
      sizes.disconnect();
      scroller.removeEventListener("scroll", scrolled);
      scroller.removeEventListener("focusin", moved);
    };
  };

  /**
   * Runs `check` now and again whenever `element` or what is in it changes size, a frame later,
   * so what it sets is not seen by the observer in the same delivery (a "ResizeObserver loop").
   */
  function watchSize(element: HTMLElement, check: () => void) {
    let frame = 0;
    const sizes = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(check);
    });
    sizes.observe(element);
    for (const child of element.children) sizes.observe(child);
    check();
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
    };
  }

  /** The lines of what the action means kept in view however short the window, or all of it if fewer. */
  const LINES_KEPT = 4;

  // What the action means, which scrolls between the title and the buttons when it is long:
  // a stop in the tab order while it has more than shows (it holds nothing else the keyboard
  // could reach, so the keyboard could not scroll it otherwise), and none once it all fits. It
  // keeps `LINES_KEPT` lines however short the window, the panel scrolling past that. Its text's
  // height is read from its lines, not its own scroll height, which its floor would hold up.
  const reach: Attachment<HTMLElement> = (element) => {
    const check = () => {
      const first = element.firstElementChild as HTMLElement | null;
      const last = element.lastElementChild as HTMLElement | null;
      const text = first && last ? last.offsetTop + last.offsetHeight - first.offsetTop : 0;
      const line = parseFloat(getComputedStyle(element).lineHeight) || 22;
      // All of it when what is left past those lines is less than a line, rather than a scroll of a few pixels.
      element.style.minHeight = `${text - LINES_KEPT * line < line ? text : LINES_KEPT * line}px`;
      if (text > element.clientHeight + 1) element.tabIndex = 0;
      // Held while it has the focus, so the focus is not left on something Tab skips.
      else if (element.ownerDocument.activeElement !== element) element.removeAttribute("tabindex");
    };
    const stop = watchSize(element, check);
    element.addEventListener("blur", check);
    return () => {
      stop();
      element.removeEventListener("blur", check);
    };
  };

  // Cancel and the action side by side while the action's label fits on one line beside Cancel;
  // past that, one above the other the whole width, the label wrapping across it, rather than a
  // narrow column of it beside Cancel (a long name on a narrow window, Portuguese at 400%).
  const stack: Attachment<HTMLElement> = (row) =>
    watchSize(row, () => {
      const one = (button: Element) => {
        const element = button as HTMLElement;
        const was = element.style.cssText;
        element.style.cssText += ";flex:none;width:max-content;max-width:none;white-space:nowrap";
        const width = element.offsetWidth;
        element.style.cssText = was;
        return width;
      };
      const style = getComputedStyle(row);
      const room = row.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const [cancel, action] = row.children;
      if (cancel && action) row.toggleAttribute("data-stacked", one(cancel) + parseFloat(style.columnGap) + one(action) > room);
    });
</script>

<AlertDialog.Root bind:open>
  <AlertDialog.Portal>
    <AlertDialog.Overlay class="bg-letterbox/60 data-[state=open]:arrive-fade fixed inset-0 z-50" />
    <AlertDialog.Content
      bind:ref={content}
      onOpenAutoFocus={arrive}
      class="bg-raised fixed top-1/2 left-1/2 z-50 w-[min(440px,calc(100%-48px))] -translate-x-1/2 -translate-y-1/2 rounded-xl shadow-lift outline-none forced-colors:border {byKey
        ? ''
        : 'data-[state=open]:arrive-grow'}"
    >
      <!-- On a short window the panel stops 24px from its edges, as it does at the sides: the
           title and both buttons stay, and what the action means scrolls between them. On one
           too short to keep four lines of it as well, all of it scrolls inside the panel, which
           stays whole and opaque round it: what scrolls fades at an edge with more beyond it,
           and a control the keyboard reaches comes whole into view, ring and all, clear of the
           fade (`scroll-fade`'s scroll padding). The border under forced colours comes off the
           24px, as it did when it was this box's own. -->
      <div
        bind:this={scroller}
        data-confirm-scroll
        class="scroll-fade relative grid max-h-[calc(100dvh-48px)] grid-cols-1 grid-rows-[auto_minmax(auto,1fr)_auto] overflow-y-auto overscroll-contain rounded-[inherit] py-5 forced-colors:max-h-[calc(100dvh-50px)]"
        {@attach scrollEdges}
        {@attach keep}
      >
        <AlertDialog.Title class="text-fg min-w-0 px-5 text-base font-medium text-balance wrap-break-word">
          {#if typeof title === "string"}{title}{:else}<BdiParts parts={title} />{/if}
        </AlertDialog.Title>
        <!-- Inset 12px with its text still 20px in, so the ring the keyboard draws around it (no
             fade under it then, as a mask would cut the ring) stays inside the panel. -->
        <AlertDialog.Description
          class="scroll-fade text-soft mx-3 mt-2 grid min-w-0 grid-cols-1 content-start gap-1.5 overflow-y-auto rounded-md px-2 text-pretty wrap-break-word focus-visible:mask-none!"
          {@attach scrollEdges}
          {@attach reach}
        >
          {@render children()}
        </AlertDialog.Description>
        <div class="mt-5 flex min-w-0 justify-end gap-1.5 px-5 data-stacked:flex-col" {@attach stack}>
          <AlertDialog.Cancel>
            {#snippet child({ props })}
              <Button {...props} data-cancel variant="ghost" class="hover:bg-raised-2" disabled={busy}>{t().common.cancel}</Button>
            {/snippet}
          </AlertDialog.Cancel>
          <!-- A long name wraps the action's label onto more lines rather than cutting it. -->
          {#if destructive}
            <Button
              variant="destructive"
              class="bg-stop/14 text-stop hover:bg-stop/22 h-auto min-h-control min-w-20 max-w-full shrink py-1.5 text-start whitespace-normal forced-colors:border"
              disabled={busy}
              onclick={onconfirm}
            >
              <span class="min-w-0 wrap-anywhere">{#if typeof action === "string"}{action}{:else}<BdiParts parts={action} />{/if}</span>
            </Button>
          {:else}
            <Button class="h-auto min-h-control min-w-20 max-w-full shrink py-1.5 text-start whitespace-normal" disabled={busy} onclick={onconfirm}>
              <span class="min-w-0 wrap-anywhere">{#if typeof action === "string"}{action}{:else}<BdiParts parts={action} />{/if}</span>
            </Button>
          {/if}
        </div>
      </div>
    </AlertDialog.Content>
  </AlertDialog.Portal>
</AlertDialog.Root>
