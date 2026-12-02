<script lang="ts">
  // The confirm before the usage budget goes up: the one place the owner takes on more
  // possible cost, so it names the most the new budget can add to a month's Cloudflare
  // bill. Cancel holds the focus when it opens, so Enter alone never raises it.
  import { t } from "$lib/i18n/index.svelte.js";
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

  const added = $derived(budgetCost(to) - budgetCost(from));
  const amount = $derived(wholeNumber(to));
  const included = $derived(wholeNumber(INCLUDED_GIGABYTES));
  const perGb = $derived(dollars(DOLLARS_PER_GIGABYTE));
</script>

<ConfirmDialog
  bind:open
  title={t().owner.usage.raise.title(amount)}
  action={t().owner.usage.raise.action(amount)}
  busy={saving}
  {onconfirm}
>
  {#if added > 0}
    <span class="block">
      {t().owner.usage.raise.addsBefore}<span class="text-fg font-medium tabular-nums">{dollars(added)}</span>{t().owner.usage.raise.addsAfter}
    </span>
    <span class="text-muted-foreground block">
      {t().owner.usage.raise.addsDetail(included, perGb, budgetCost(from) > 0, amount, dollars(budgetCost(to)))}
    </span>
  {:else}
    <span class="block">
      {t().owner.usage.raise.addsZeroBefore}<span class="text-fg font-medium tabular-nums">{dollars(0)}</span>{t().owner.usage.raise.addsZeroAfter(included)}
    </span>
  {/if}
</ConfirmDialog>
