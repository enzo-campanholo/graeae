<script lang="ts" module>
  /** Where the panel opens: the bar's foot, beside the folded rail, or the empty stage. */
  export type PanelPlace = "foot" | "rail" | "stage";
</script>

<script lang="ts">
  // A small panel that asks one thing before a share starts: the first-time notice before
  // the browser's picker, or the offer to hand a share over from another tab or device.
  // It is not a modal: it sits above the share buttons in the bar, beside the folded rail,
  // or on the empty stage under its share buttons when one of those was pressed, so it
  // opens where the click was. The rest of the room stays usable. Its way on takes the
  // keyboard's focus, so Enter goes on; Escape and Cancel close it, and the focus goes back
  // to the button that opened it.
  import type { Snippet } from "svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { t } from "$lib/i18n/index.svelte.js";

  let {
    id,
    title,
    action,
    place = "foot",
    oncontinue,
    oncancel,
    children,
  }: {
    /** Names the panel's title for the dialog's label. */
    id: string;
    title: string;
    /** The way on, which says what happens next. */
    action: string;
    place?: PanelPlace;
    oncontinue: () => void;
    oncancel: () => void;
    /** The one line it says. */
    children: Snippet;
  } = $props();

  let go = $state<HTMLButtonElement | null>(null);
  // Whether its way on shows a focus ring once it has the focus, as it does when a key opened
  // the panel; read in the same frame, so the panel comes at once with the ring already whole.
  let byKey = $state(false);

  $effect(() => {
    if (!go) return;
    go.focus();
    byKey = go.matches(":focus-visible");
  });

  // The button that opened it has the focus back when it closes, whichever way it closes,
  // so the focus is not left on nothing. Not when a shortcut opened it. Read as it is made,
  // before the way on takes the focus.
  const opener = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;

  function giveBack(panel: HTMLElement) {
    return () => {
      const now = document.activeElement;
      if ((now === null || now === document.body || panel.contains(now)) && opener?.isConnected) opener.focus();
    };
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.stopPropagation();
      oncancel();
    }
  }
</script>

<div
  {@attach giveBack}
  role="dialog"
  aria-modal="false"
  aria-labelledby={id}
  tabindex="-1"
  class={[
    "bg-raised grid gap-3 rounded-lg p-3 text-start forced-colors:border",
    // It arrives moving away from the button that opened it: up from the foot and beside the
    // rail, down under the stage's share buttons. When its way on takes the focus with a ring
    // (opened by a key), it is there at once, so the ring does not fade in with it.
    !byKey && (place === "stage" ? "arrive-down" : "arrive-up"),
    place === "foot" && "mb-2",
    // Beside the rail, or under the stage's share buttons without moving them: the bar's width,
    // or less where the window (under 380px) or the empty stage (at 200% zoom) is narrower.
    place === "rail" && "floating absolute bottom-1 inset-s-[calc(var(--rail)+0.5rem)] z-20 w-[calc(var(--bar)-1rem)] max-w-[calc(100vw-var(--rail)-1rem)]",
    place === "stage" && "floating absolute top-[calc(100%+12px)] left-1/2 z-20 w-[calc(var(--bar)-1rem)] max-w-[calc(100cqw-0.5rem)] -translate-x-1/2",
    // Under 40rem the stage is as tall as its choices, so there it takes its own room under them.
    place === "stage" && "max-sm:static max-sm:mx-auto max-sm:mt-3 max-sm:translate-x-0",
  ]}
  {onkeydown}
>
  <div class="grid gap-1">
    <h2 {id} class="text-fg text-sm font-medium">{title}</h2>
    <p class="text-soft text-sm text-pretty">{@render children()}</p>
  </div>
  <div class="flex flex-wrap items-center justify-end gap-1.5">
    <Button variant="ghost" size="sm" class="hover:bg-raised-2" onclick={oncancel}>{t().common.cancel}</Button>
    <Button bind:ref={go} variant="secondary" size="sm" class="bg-raised-2 text-fg hover:bg-raised-2-hover" onclick={oncontinue}>
      {action}
    </Button>
  </div>
</div>

<style>
  /* A floating panel is lifted off the stage with the tooltip's soft drop, the system's one shadow. */
  .floating {
    box-shadow: var(--lift);
  }
</style>
