<script lang="ts">
  // The owner page's Usage section: the month so far against the usage budget, read as a
  // statement line by line, with the meter over it marking how much of the month is gone;
  // and in the inspector, the usage budget and the day of the month usage resets on. The
  // figures are the owner page's, shared with the meter in its navigation.
  import Loading from "$lib/components/Loading.svelte";
  import Problem from "$lib/components/Problem.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import CircleAlert from "@lucide/svelte/icons/circle-alert";
  import { Announcer } from "$lib/announce.svelte.js";
  import { focusInvalid } from "$lib/focus.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { budgetCost, DOLLARS_PER_GIGABYTE, INCLUDED_GIGABYTES, type OwnerUsage } from "$lib/owner-usage.svelte.js";
  import { day, dollars, gigabytes, wholeNumber } from "$lib/words.js";
  import { holdUntil } from "$lib/swap.svelte.js";
  import Inspector from "./Inspector.svelte";
  import RaiseConfirm from "./RaiseConfirm.svelte";

  let { usage }: { usage: OwnerUsage } = $props();

  const current = $derived(usage.current);
  const figures = $derived(usage.figures);
  holdUntil(() => figures !== null || usage.failed);

  const fraction = (value: number) => (figures && figures.budget > 0 ? Math.min(value / figures.budget, 1) : 1);
  const usedShare = $derived(figures ? fraction(figures.used) : 0);
  const projectedShare = $derived(figures ? fraction(figures.projected) : 0);
  const level = $derived(usedShare >= 0.95 ? "stop" : usedShare >= 0.8 ? "warn" : "ok");
  const runsOut = $derived(!!figures && figures.projected > figures.budget);

  // How far into the month today is, to set beside how much of the budget is used. Worked
  // out again each time the figures arrive, every 15 seconds.
  const DAY_MS = 86_400_000;
  const month = $derived.by(() => {
    if (!current) return { gone: 0, today: 0, days: 0 };
    const elapsed = Date.now() - current.since;
    const span = current.until - current.since;
    const days = Math.round(span / DAY_MS);
    return {
      gone: Math.min(Math.max(elapsed / span, 0), 1),
      today: Math.min(Math.floor(elapsed / DAY_MS) + 1, days),
      days,
    };
  });

  // The reset day, as typed until it is saved.
  type FieldProblem = "invalid" | "failed" | null;
  let draft = $state<string | null>(null);
  let saving = $state(false);
  let problem = $state<FieldProblem>(null);
  let resetInput = $state<HTMLInputElement | null>(null);
  // "Saved", for a screen reader: the Save button only turns off. And a problem pressed again.
  const said = new Announcer();
  const shown = $derived(draft ?? String(current?.resetDay ?? ""));

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (draft === null || saving) return;
    const value = Number(draft);
    if (!Number.isInteger(value) || value < 1 || value > 31) {
      // The alert under the field says the problem as it appears; pressed again, it is
      // unchanged and silent, so the Announcer says it, if the focus is there already.
      const again = problem === "invalid";
      problem = "invalid";
      await focusInvalid(resetInput, (text) => again && said.say(text), t().owner.usage.resetDayInvalid);
      return;
    }
    saving = true;
    problem = null;
    const saved = await usage.setResetDay(value);
    saving = false;
    if (saved) {
      draft = null;
      said.say(t().common.saved);
    } else problem = "failed";
  }

  // The usage budget, in whole GB, as typed until it is saved. Raising it asks first, in
  // a confirm that names the most it can add to the bill; lowering it saves at once.
  let budgetDraft = $state<string | null>(null);
  let budgetSaving = $state(false);
  let budgetProblem = $state<FieldProblem>(null);
  let budgetInput = $state<HTMLInputElement | null>(null);
  let confirming = $state(false);
  const budgetNow = $derived(figures ? Math.round(figures.budget) : 0);
  const budgetShown = $derived(budgetDraft ?? String(budgetNow || ""));
  const budgetTyped = $derived.by(() => {
    const value = Number(budgetShown);
    return budgetShown.trim() !== "" && Number.isSafeInteger(value) && value >= 1 ? value : null;
  });
  // Below what is used already, a new budget stops watching the moment it is saved.
  const stopsWatching = $derived(
    budgetDraft !== null && budgetTyped !== null && !!figures && budgetTyped <= figures.used && budgetTyped !== budgetNow,
  );

  async function saveBudget(event: SubmitEvent) {
    event.preventDefault();
    if (budgetDraft === null || budgetSaving) return;
    if (budgetTyped === null) {
      // As for the reset day, below.
      const again = budgetProblem === "invalid";
      budgetProblem = "invalid";
      await focusInvalid(budgetInput, (text) => again && said.say(text), t().owner.usage.budgetInvalid);
      return;
    }
    budgetProblem = null;
    if (budgetTyped > budgetNow) confirming = true;
    else void storeBudget(budgetTyped);
  }

  async function storeBudget(value: number) {
    budgetSaving = true;
    const saved = await usage.setBudget(value);
    budgetSaving = false;
    confirming = false;
    if (saved) {
      budgetDraft = null;
      said.say(t().common.saved);
    } else budgetProblem = "failed";
  }
</script>

{#snippet line(id: string, label: string, value: string, tone = "text-soft", strong = false)}
  <div class="border-raised-2 flex min-h-item-row items-center justify-between gap-6 border-b py-2 last:border-b-0">
    <dt id="usage-{id}" class={strong ? "font-medium" : "text-muted-foreground"}>{label}</dt>
    <dd aria-labelledby="usage-{id}" class={["tabular-nums", tone]}>{value}</dd>
  </div>
{/snippet}

{#if (!current || !figures) && usage.failed}
  <div class="col-span-full grid h-40 place-items-center"><Problem live="alert" text={t().owner.usage.loadFailed} /></div>
{:else if !current || !figures}
  <div class="col-span-full grid h-40 place-items-center"><Loading /></div>
{:else}
  <p class="sr-only" role="status">{said.text}</p>
  <div class="owner-columns">
    <section class="grid gap-3" aria-labelledby="usage-month">
      <h2 class="text-muted-foreground flex min-h-control-sm items-center justify-between text-xs font-normal">
        <span id="usage-month">{t().owner.usage.thisMonth}</span>
        <span class="text-dim tabular-nums">{t().owner.usage.period(day(current.since), day(current.until))}</span>
      </h2>

      <div class="grid gap-2">
        <div class="relative">
          <!--
            The solid fill is the month so far. Past a 2px gap of track, where it ends, a dashed
            stretch runs on to where the month is heading, in soft, or amber when it heads past the
            budget: actual, projected and empty differ by shape, each in full colour against the
            track. The stretch moves with the fill, so the gap holds while the figures change.
          -->
          <div
            class="bg-track meter-track relative h-1 overflow-hidden rounded-full"
            role="meter"
            aria-label={t().owner.meter.ariaLabel}
            aria-valuemin={0}
            aria-valuemax={figures.budget}
            aria-valuenow={figures.used}
            aria-valuetext={t().owner.meter.valueText(gigabytes(figures.used), gigabytes(figures.budget))}
          >
            <div
              class={["projected absolute inset-0", runsOut ? "text-warn" : "text-soft"]}
              style:--from="calc({usedShare * 100}% + 2px)"
              style:--to="{projectedShare * 100}%"
            ></div>
            <div class={["meter-fill absolute inset-0", { ok: "bg-soft", warn: "bg-warn", stop: "bg-stop" }[level]]} style:--share="{usedShare * 100}%"></div>
          </div>
          <!-- Today, as far along the track as the month is gone: a fill short of it is a budget that lasts. -->
          <span
            class="today bg-fg absolute -top-1.5 h-4 w-0.5 rounded-full"
            style:inset-inline-start="calc({month.gone * 100}% - 1px)"
            aria-hidden="true"
          ></span>
        </div>
        <p class="text-muted-foreground text-xs text-pretty tabular-nums">
          {t().owner.usage.progress(Math.round((figures.used / figures.budget) * 100), month.today, month.days)}
        </p>
      </div>

      <dl class="grid">
        {@render line("used", t().owner.usage.usedSoFar, gigabytes(figures.used), "text-fg text-base font-medium", true)}
        {@render line("projected", t().owner.usage.projected, gigabytes(figures.projected), runsOut ? "text-warn" : "text-soft")}
        {@render line("budget", t().owner.usage.usageBudget, gigabytes(figures.budget))}
        {@render line("included", t().owner.usage.included, gigabytes(INCLUDED_GIGABYTES), "text-muted-foreground")}
        {@render line("cost", t().owner.usage.costSoFar, dollars(budgetCost(figures.used)))}
        <!-- Capped at the usage budget, where watching stops. -->
        {@render line("projected-cost", t().owner.usage.projectedCost, dollars(budgetCost(Math.min(figures.projected, figures.budget))))}
        {@render line("reset", t().owner.usage.nextReset, t().owner.usage.resetAt(day(current.until)))}
      </dl>

      <div class="text-dim grid max-w-md gap-1 text-xs">
        {#if runsOut}
          <p class="text-muted-foreground text-pretty">{t().owner.usage.runsOut}</p>
        {/if}
        <p class="text-pretty">
          {t().owner.usage.footnote}
        </p>
      </div>
    </section>

    <Inspector label={t().owner.usage.settingsLabel}>
      <form class="grid gap-3" aria-label={t().owner.usage.usageBudget} onsubmit={saveBudget} novalidate>
        <h2 class="flex min-h-control-sm items-center text-sm font-medium">{t().owner.usage.usageBudget}</h2>
        <div class="grid gap-1.5">
          <label for="usage-budget-gb" class="text-muted-foreground text-xs">{t().owner.usage.gbPerMonth}</label>
          <div class="flex items-center gap-1.5">
            <Input
              id="usage-budget-gb"
              bind:ref={budgetInput}
              type="number"
              inputmode="numeric"
              min={1}
              step={1}
              value={budgetShown}
              aria-invalid={budgetProblem === "invalid" ? true : undefined}
              aria-describedby="usage-budget-cost usage-budget-problem"
              class="bg-raised-2 hover:bg-raised-2-hover focus-visible:bg-raised-2-hover w-28 [appearance:textfield] text-end tabular-nums [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              oninput={(event) => {
                budgetDraft = event.currentTarget.value;
                budgetProblem = null;
              }}
            />
            <Button type="submit" variant="secondary" class="bg-raised-2 hover:bg-raised-2-hover aria-disabled:bg-raised-2/40" aria-disabled={budgetDraft === null || budgetSaving ? "true" : undefined}>{t().common.save}</Button>
          </div>
        </div>
        <div class="grid gap-1 text-xs">
          <!-- The dollar equivalent of what is typed, first under the field, as the reset day's
               next reset is under its own: beside the field, a longer sum or pt-BR's wording
               ran out of room and broke the line in two. -->
          <p id="usage-budget-cost" class="text-soft text-pretty tabular-nums" aria-live="polite">
            {#if budgetTyped === null}
              &nbsp;
            {:else}
              {const cost = $derived(budgetCost(budgetTyped))}
              {t().owner.usage.costPerMonth(cost === 0, dollars(cost))}
            {/if}
          </p>
          <!-- Mounted all along, so what lands in them is read out. -->
          <Problem id="usage-budget-problem" live="alert" class="empty:sr-only" text={budgetProblem && (budgetProblem === "invalid" ? t().owner.usage.budgetInvalid : t().owner.usage.budgetFailed)} />
          <p class="text-warn flex items-center gap-2 text-pretty empty:sr-only" role="status">{#if !budgetProblem && stopsWatching}<CircleAlert class="size-icon-xs shrink-0" aria-hidden="true" />{t().owner.usage.stopsWatching}{/if}</p>
          <p class="text-dim text-pretty">
            {t().owner.usage.pricingNote(wholeNumber(INCLUDED_GIGABYTES), dollars(DOLLARS_PER_GIGABYTE))}
          </p>
        </div>
      </form>

      <RaiseConfirm
        bind:open={confirming}
        from={budgetNow}
        to={budgetTyped ?? budgetNow}
        saving={budgetSaving}
        onconfirm={() => budgetTyped !== null && storeBudget(budgetTyped)}
      />

      <form class="grid gap-3" aria-label={t().owner.usage.resetDayHeading} onsubmit={save} novalidate>
        <h2 class="flex min-h-control-sm items-center text-sm font-medium">{t().owner.usage.resetDayHeading}</h2>
        <div class="grid gap-1.5">
          <label for="usage-reset-day" class="text-muted-foreground text-xs">{t().owner.usage.dayOfMonth}</label>
          <div class="flex items-center gap-1.5">
            <Input
              id="usage-reset-day"
              bind:ref={resetInput}
              type="number"
              inputmode="numeric"
              min={1}
              max={31}
              step={1}
              value={shown}
              aria-invalid={problem === "invalid" ? true : undefined}
              aria-describedby={problem ? "usage-reset-problem" : "usage-reset-next"}
              class="bg-raised-2 hover:bg-raised-2-hover focus-visible:bg-raised-2-hover w-16 [appearance:textfield] text-center tabular-nums [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              oninput={(event) => {
                draft = event.currentTarget.value;
                problem = null;
              }}
            />
            <Button type="submit" variant="secondary" class="bg-raised-2 hover:bg-raised-2-hover aria-disabled:bg-raised-2/40" aria-disabled={draft === null || saving ? "true" : undefined}>{t().common.save}</Button>
          </div>
        </div>
        <div class="grid gap-1 text-xs">
          <Problem id="usage-reset-problem" live="alert" class="empty:sr-only" text={problem && (problem === "invalid" ? t().owner.usage.resetDayInvalid : t().owner.usage.resetDayFailed)} />
          {#if !problem}
            <p id="usage-reset-next" class="text-soft text-pretty tabular-nums">{t().owner.usage.nextResetSentence(day(current.until))}</p>
          {/if}
          <p class="text-dim text-pretty">
            {t().owner.usage.resetDayHint}
          </p>
        </div>
      </form>
    </Inspector>
  </div>
{/if}

<style>
  /*
   * Where the month is heading: 4px dashes (soft, or amber past the budget) with 3px of track
   * between, from 2px past the fill (`--from`) to the projection (`--to`). The whole track's
   * width of dashes is moved along to start there and clipped where it ends, so as the figures
   * change it slides and is cut over 300ms, as the fill is, and nothing is laid out again.
   * Like the fill's (`meter-fill`), its clip reaches 1px past the track above and below, so
   * the track's snapped edges cut it there, and it is mirrored from `dir`.
   */
  .projected {
    background: repeating-linear-gradient(90deg, currentColor 0 4px, transparent 4px 7px);
    translate: var(--from) 0;
    clip-path: inset(-1px calc(100% - var(--to) + var(--from)) -1px 0);
    transition:
      translate 300ms var(--ease-out),
      clip-path 300ms var(--ease-out);
  }
  .projected:global(:where(:dir(rtl), [dir="rtl"], [dir="rtl"] *)) {
    background: repeating-linear-gradient(270deg, currentColor 0 4px, transparent 4px 7px);
    translate: calc(-1 * var(--from)) 0;
    clip-path: inset(-1px 0 -1px calc(100% - var(--to) + var(--from)));
  }
  @media (prefers-reduced-motion: reduce) {
    .projected {
      transition: none;
    }
  }
  /* Under forced colours (see `meter-track`) the dashes are in the text colour, and today's
     tick keeps its fill, cut out of the canvas where it crosses the fill. */
  @media (forced-colors: active) {
    .projected {
      color: CanvasText;
    }
    .today {
      forced-color-adjust: none;
      background: CanvasText;
      box-shadow: 0 0 0 1px Canvas;
    }
  }
</style>
