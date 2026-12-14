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
  // Whether Cancel shows a focus ring once it has the focus, as it does when a key opened the
  // confirm; read in the same frame, so the panel comes at once with the ring already whole.
  let byKey = $state(false);

  // Cancel takes the focus as the confirm opens, rather than the panel itself. On a window too
  // short for the whole panel (400% zoom), the panel scrolls, and opens scrolled to its buttons,
  // so the focus is in view.
  function arrive(event: Event) {
    const cancel = content?.querySelector<HTMLElement>("[data-cancel]");
    byKey = false;
    if (!cancel || !content) return;
    event.preventDefault();
    cancel.focus({ preventScroll: true });
    if (content.scrollHeight > content.clientHeight) content.scrollTop = content.scrollHeight;
    byKey = cancel.matches(":focus-visible");
  }

  /** The lines of what the action means kept in view however short the window, or all of it if fewer. */
  const LINES_KEPT = 4;

  // What the action means, which scrolls between the title and the buttons when it is long:
  // a stop in the tab order while it has more than shows (it holds nothing else the keyboard
  // could reach, so the keyboard could not scroll it otherwise), and none once it all fits. It
  // keeps `LINES_KEPT` lines however short the window, the panel scrolling past that.
  const reach: Attachment<HTMLElement> = (element) => {
    const check = () => {
      const line = parseFloat(getComputedStyle(element).lineHeight) || 22;
      // All of it when what is left past those lines is less than a line, rather than a scroll of a few pixels.
      const kept = element.scrollHeight - LINES_KEPT * line < line ? element.scrollHeight : LINES_KEPT * line;
      element.style.minHeight = `${kept}px`;
      if (element.scrollHeight > element.clientHeight + 1) element.tabIndex = 0;
      // Held while it has the focus, so the focus is not left on something Tab skips.
      else if (element.ownerDocument.activeElement !== element) element.removeAttribute("tabindex");
    };
    const sizes = new ResizeObserver(check);
    sizes.observe(element);
    for (const child of element.children) sizes.observe(child);
    element.addEventListener("blur", check);
    check();
    return () => {
      sizes.disconnect();
      element.removeEventListener("blur", check);
    };
  };
</script>

<AlertDialog.Root bind:open>
  <AlertDialog.Portal>
    <AlertDialog.Overlay class="bg-letterbox/60 data-[state=open]:arrive-fade fixed inset-0 z-50" />
    <AlertDialog.Content
      bind:ref={content}
      onOpenAutoFocus={arrive}
      class="bg-raised fixed top-1/2 left-1/2 z-50 grid max-h-[calc(100dvh-48px)] w-[min(440px,calc(100%-48px))] grid-cols-1 grid-rows-[auto_minmax(auto,1fr)_auto] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-xl py-5 shadow-lift outline-none forced-colors:border {byKey
        ? ''
        : 'data-[state=open]:arrive-grow'}"
    >
      <!-- On a short window the panel stops 24px from its edges, as it does at the sides: the
           title and both buttons stay, and what the action means scrolls between them. On one
           too short to keep four lines of it as well, the whole panel scrolls. -->
      <AlertDialog.Title class="text-fg min-w-0 px-5 text-base font-medium text-balance wrap-break-word">
        {#if typeof title === "string"}{title}{:else}<BdiParts parts={title} />{/if}
      </AlertDialog.Title>
      <!-- Inset 12px with its text still 20px in, so the ring the keyboard draws around it (no
           fade under it then, as a mask would cut the ring) stays inside the panel. -->
      <AlertDialog.Description
        class="scroll-fade text-soft mx-3 mt-2 grid min-w-0 grid-cols-1 content-start gap-1.5 overflow-y-auto overscroll-contain rounded-md px-2 text-pretty wrap-break-word focus-visible:mask-none!"
        {@attach scrollEdges}
        {@attach reach}
      >
        {@render children()}
      </AlertDialog.Description>
      <div class="mt-5 flex min-w-0 justify-end gap-1.5 px-5">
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
    </AlertDialog.Content>
  </AlertDialog.Portal>
</AlertDialog.Root>
