<script lang="ts">
  // The confirm before the usage budget goes up: the one place the owner takes on more
  // possible cost, so it names the most the new budget can add to a month's Cloudflare
  // bill. Cancel holds the focus when it opens, so Enter alone never raises it.
  import { t, type Part } from "$lib/i18n/index.svelte.js";
  import { budgetCost, DOLLARS_PER_GIGABYTE, INCLUDED_GIGABYTES } from "$lib/owner-usage.svelte.js";
  import { dollars, wholeNumber } from "$lib/words.js";
  import ConfirmDialog from "./ConfirmDialog.svelte";

  let {
    open = $bindable(false),
    from,
    to,
    saving = false,
    onconfirm,
  }: {
    open?: boolean;
    /** The budget now and the one asked for, in GB. */
    from: number;
    to: number;
    /** The new budget is being saved: Raise waits, and the modal stays until it is done. */
    saving?: boolean;
    onconfirm: () => void;
  } = $props();

  // From the press of Raise, and for the frame or two the dialog stays on screen once closed,
  // it keeps saying what it asked, as the budget it names is saved under it: a copy taken
  // while it is open and nothing is under way, before each update is drawn.
  let said = $state.raw({ from: 0, to: 0 });
  $effect.pre(() => {
    if (open && !saving) said = { from, to };
  });
  const added = $derived(budgetCost(said.to) - budgetCost(said.from));
  const amount = $derived(wholeNumber(said.to));
  const included = $derived(wholeNumber(INCLUDED_GIGABYTES));
  const perGb = $derived(dollars(DOLLARS_PER_GIGABYTE));
</script>

<!-- A sentence with its amount set apart, the words around it as the locale orders them. -->
{#snippet sentence(parts: Part[])}
  <span class="block">
    {#each parts as part, i (i)}{#if part.strong}<span class="text-fg font-medium tabular-nums">{part.text}</span>{:else}{part.text}{/if}{/each}
  </span>
{/snippet}

<ConfirmDialog
  bind:open
  title={t().owner.usage.raise.title(amount)}
  action={t().owner.usage.raise.action(amount)}
  busy={saving}
  {onconfirm}
>
  {#if added > 0}
    {@render sentence(t().owner.usage.raise.adds(dollars(added)))}
    <span class="text-muted-foreground block">
      {t().owner.usage.raise.addsDetail(included, perGb, budgetCost(said.from) > 0, amount, dollars(budgetCost(said.to)))}
    </span>
  {:else}
    {@render sentence(t().owner.usage.raise.addsZero(dollars(0), included))}
  {/if}
</ConfirmDialog>
