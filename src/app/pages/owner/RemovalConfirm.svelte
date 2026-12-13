<script lang="ts">
  // The removal confirm: every removal, from one room or from the instance, asks here
  // first. It states the consequences and has Cancel and the named removal action, with no countdown and no
  // undo. Cancel holds the focus when it opens, so Enter alone never removes anyone.
  import BdiParts from "$lib/components/BdiParts.svelte";
  import type { Part } from "$lib/i18n/index.svelte.js";
  import ConfirmDialog from "./ConfirmDialog.svelte";

  let {
    open = $bindable(false),
    title,
    action,
    lines,
    removing = false,
    onconfirm,
  }: {
    open?: boolean;
    title: readonly Part[];
    /** The button: the action and who it is done to ("Remove Bia"). */
    action: readonly Part[];
    /** The consequences, one sentence each. */
    lines: readonly (readonly Part[])[];
    /** The removal is under way: Remove waits, and the modal stays until it is done. */
    removing?: boolean;
    onconfirm: () => void;
  } = $props();
</script>

<ConfirmDialog bind:open {title} {action} destructive busy={removing} {onconfirm}>
  {#each lines as line, i (i)}<span class="block"><BdiParts parts={line} /></span>{/each}
</ConfirmDialog>
