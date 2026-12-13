<script lang="ts">
  // The owner page's confirm: a modal with a title, what the action means, and Cancel
  // beside the action's own button, with no countdown and no undo. Cancel holds the focus
  // when it opens, so Enter alone never confirms. It comes in as the overlay's panel does
  // (the dim fades, the panel grows from 98.5%) and goes at once. Opened by a key, the panel is
  // there at once and only the dim fades, so the focus ring on Cancel does not fade in with it.
  import type { Snippet } from "svelte";
  import { AlertDialog } from "bits-ui";
  import BdiParts from "$lib/components/BdiParts.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { t, type Part } from "$lib/i18n/index.svelte.js";
  import { pressedByKey } from "$lib/last-press.js";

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

  // Read as it opens, from the press that opened it.
  const byKey = $derived(open && pressedByKey());
</script>

<AlertDialog.Root bind:open>
  <AlertDialog.Portal>
    <AlertDialog.Overlay class="bg-letterbox/60 data-[state=open]:arrive-fade fixed inset-0 z-50" />
    <AlertDialog.Content
      class="bg-raised fixed top-1/2 left-1/2 z-50 grid w-[min(440px,calc(100%-48px))] grid-cols-1 -translate-x-1/2 -translate-y-1/2 gap-5 rounded-xl p-5 shadow-lift outline-none forced-colors:border {byKey
        ? ''
        : 'data-[state=open]:arrive-grow'}"
    >
      <div class="grid min-w-0 grid-cols-1 gap-2">
        <AlertDialog.Title class="text-fg text-base font-medium text-balance wrap-break-word">
          {#if typeof title === "string"}{title}{:else}<BdiParts parts={title} />{/if}
        </AlertDialog.Title>
        <AlertDialog.Description class="text-soft grid min-w-0 grid-cols-1 gap-1.5 text-pretty wrap-break-word">
          {@render children()}
        </AlertDialog.Description>
      </div>
      <div class="flex min-w-0 justify-end gap-1.5">
        <AlertDialog.Cancel>
          {#snippet child({ props })}
            <Button {...props} variant="ghost" class="hover:bg-raised-2" disabled={busy}>{t().common.cancel}</Button>
          {/snippet}
        </AlertDialog.Cancel>
        {#if destructive}
          <Button
            variant="destructive"
            class="bg-stop/14 text-stop hover:bg-stop/22 min-w-20 max-w-full shrink"
            disabled={busy}
            onclick={onconfirm}
          >
            <span class="truncate">{#if typeof action === "string"}{action}{:else}<BdiParts parts={action} />{/if}</span>
          </Button>
        {:else}
          <Button class="min-w-20 max-w-full shrink" disabled={busy} onclick={onconfirm}>
            <span class="truncate">{#if typeof action === "string"}{action}{:else}<BdiParts parts={action} />{/if}</span>
          </Button>
        {/if}
      </div>
    </AlertDialog.Content>
  </AlertDialog.Portal>
</AlertDialog.Root>
