<script lang="ts">
  // The owner page's confirm: a modal with a title, what the action means, and Cancel
  // beside the action's own button, with no countdown and no undo.
  //
  // Under Persona 4 it is a dialogue box (Design Bible §7, Removal / raise confirm): no
  // scrim, an amber band behind it, a nameplate title, a khaki body and a choice bar.
  // Cancel holds the cursor when it opens, so Enter alone never confirms, and ←/→ move it
  // between the choices.
  import type { Snippet } from "svelte";
  import { AlertDialog } from "bits-ui";
  import { Button } from "$lib/components/ui/button/index.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { theme } from "$lib/theme.svelte.js";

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
    title: string;
    /** The action's button. */
    action: string;
    /** The action takes something away: its button is red. */
    destructive?: boolean;
    /** The action is under way: its button waits, and the modal stays until it is done. */
    busy?: boolean;
    onconfirm: () => void;
    /** What the action means, as the modal's description. */
    children: Snippet;
  } = $props();

  let cancel = $state<HTMLButtonElement | null>(null);
  // The choice that holds the cursor. It is drawn whether or not the focus is on it, as the
  // game's choice box never loses its cursor: a click on the box's words takes the focus to
  // the box but leaves the cursor where it was. It follows the focus between the choices.
  let cursor = $state<"cancel" | "action">("cancel");

  $effect.pre(() => {
    if (open) cursor = "cancel";
  });

  // Cancel takes the focus whenever the Persona 4 choices appear in an open confirm: as it
  // opens, and also when the appearance turns to Persona 4 under one already open, whose
  // grey buttons (and the focus with them) are gone.
  $effect(() => {
    if (!cancel || !open) return;
    const choices = cancel.parentElement;
    if (!choices?.contains(document.activeElement)) cancel.focus();
  });

  function onOpenAutoFocus(event: Event) {
    if (!theme.persona4) return;
    event.preventDefault();
    // Once the box is in place, as Bits UI's own focus waits a tick.
    setTimeout(() => cancel?.focus());
  }

  function onchoicesfocusin(event: FocusEvent) {
    const choice = (event.target as HTMLElement).dataset.choice;
    if (choice === "cancel" || choice === "action") cursor = choice;
  }

  // ←/→ walk the choices and stop at the ends, as the game's choice bar does.
  function onchoiceskeydown(event: KeyboardEvent) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const choices = [...(event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
    const at = choices.indexOf(document.activeElement as HTMLButtonElement);
    const next = choices[Math.min(Math.max(at + (event.key === "ArrowRight" ? 1 : -1), 0), choices.length - 1)];
    event.preventDefault();
    next?.focus();
  }
</script>

<AlertDialog.Root bind:open>
  <AlertDialog.Portal>
    <AlertDialog.Overlay
      data-slot="confirm-scrim"
      class="bg-letterbox/60 data-[state=open]:animate-in data-[state=open]:fade-in-0 fixed inset-0 z-50"
    />
    <AlertDialog.Content
      data-slot="confirm-dialog"
      {onOpenAutoFocus}
      class="bg-raised data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.985] fixed top-1/2 left-1/2 z-50 grid w-[min(440px,calc(100vw-48px))] -translate-x-1/2 -translate-y-1/2 gap-5 rounded-xl p-5 shadow-lift outline-none motion-reduce:animate-none"
    >
      {#if theme.persona4}
        <!-- The amber band behind the box, in from the window's left edge. -->
        <i data-slot="confirm-band" aria-hidden="true"></i>
      {/if}
      <div data-slot="confirm-text" class="grid gap-2">
        <AlertDialog.Title data-slot="confirm-title" class="text-fg text-base font-medium text-balance">{title}</AlertDialog.Title>
        <AlertDialog.Description data-slot="confirm-body" class="text-soft grid gap-1.5">
          {@render children()}
          {#if theme.persona4}<span data-slot="confirm-ring" aria-hidden="true"></span>{/if}
        </AlertDialog.Description>
      </div>
      {#if theme.persona4}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div data-slot="confirm-choices" onkeydown={onchoiceskeydown} onfocusin={onchoicesfocusin}>
          <AlertDialog.Cancel>
            {#snippet child({ props })}
              <button
                {...props}
                bind:this={cancel}
                type="button"
                data-slot="confirm-choice"
                data-choice="cancel"
                data-cursor={cursor === "cancel" || undefined}
                disabled={busy}
              >
                {t().common.cancel}
              </button>
            {/snippet}
          </AlertDialog.Cancel>
          <!-- The action is red whatever it does (§7: Remove and Raise alike, each costs something). -->
          <button
            type="button"
            data-slot="confirm-choice"
            data-choice="action"
            data-cursor={cursor === "action" || undefined}
            data-tone="danger"
            disabled={busy}
            onclick={onconfirm}
          >
            {action}
          </button>
        </div>
      {:else}
        <div class="flex justify-end gap-1.5">
          <AlertDialog.Cancel>
            {#snippet child({ props })}
              <Button {...props} variant="ghost" disabled={busy}>{t().common.cancel}</Button>
            {/snippet}
          </AlertDialog.Cancel>
          {#if destructive}
            <Button
              variant="destructive"
              class="bg-stop/14 text-stop hover:bg-stop/22 min-w-20"
              disabled={busy}
              onclick={onconfirm}
            >
              {action}
            </Button>
          {:else}
            <Button class="min-w-20" disabled={busy} onclick={onconfirm}>{action}</Button>
          {/if}
        </div>
      {/if}
    </AlertDialog.Content>
  </AlertDialog.Portal>
</AlertDialog.Root>
