<script lang="ts">
  // The removal confirm: every removal, from one room or from the instance, asks here
  // first. It states the consequences and has Cancel and the named removal action, with no countdown and no
  // undo. Cancel holds the focus when it opens, so Enter alone never removes anyone.
  import BdiParts from "$lib/components/BdiParts.svelte";
  import ConfirmDialog from "./ConfirmDialog.svelte";
  import type { Removal } from "./removal.js";

  let {
    open = $bindable(false),
    removal,
    removing = false,
    onconfirm,
  }: {
    open?: boolean;
    /** What it asks: the title, the button ("Remove Bia") and the consequences, one sentence each. */
    removal: Removal | null;
    /** The removal is under way: Remove waits, and the modal stays until it is done. */
    removing?: boolean;
    onconfirm: () => void;
  } = $props();

  // From the press of Remove, and for the frame or two the dialog stays on screen once closed,
  // it keeps saying what it asked, as the removal it names is made and cleared under it: a
  // copy taken while it is open and nothing is under way, before each update is drawn.
  let said = $state.raw<Removal | null>(null);
  $effect.pre(() => {
    if (open && !removing) said = removal;
  });
</script>

<ConfirmDialog bind:open title={said?.title ?? []} action={said?.action ?? []} destructive busy={removing} {onconfirm}>
  {#each said?.lines ?? [] as line, i (i)}<span class="block"><BdiParts parts={line} /></span>{/each}
</ConfirmDialog>
