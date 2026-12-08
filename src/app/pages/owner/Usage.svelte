<script lang="ts">
  // The owner page's Usage section: the month so far against the usage budget, read as a
  // statement line by line, with the meter over it marking how much of the month is gone;
  // and in the inspector, the usage budget and the day of the month usage resets on. The
  // figures are the owner page's, shared with the meter in its navigation.
  import Icon from "$lib/components/Icon.svelte";
  import Loading from "$lib/components/Loading.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import { theme } from "$lib/theme.svelte.js";
  import { budgetCost, DOLLARS_PER_GIGABYTE, INCLUDED_GIGABYTES, type OwnerUsage } from "$lib/owner-usage.svelte.js";
  import { day, dollars, gigabytes, wholeNumber } from "$lib/words.js";
  import { holdUntil } from "$lib/swap.svelte.js";
  import Inspector from "./Inspector.svelte";
  import RaiseConfirm from "./RaiseConfirm.svelte";

  let { usage }: { usage: OwnerUsage } = $props();

  const current = $derived(usage.current);
  const figures = $derived(usage.figures);
  holdUntil(() => figures !== null);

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
  type Problem = "invalid" | "failed" | null;
  let draft = $state<string | null>(null);
  let saving = $state(false);
  let problem = $state<Problem>(null);
  const shown = $derived(draft ?? String(current?.resetDay ?? ""));

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (draft === null || saving) return;
    const value = Number(draft);
    if (!Number.isInteger(value) || value < 1 || value > 31) {
      problem = "invalid";
      return;
    }
    saving = true;
    problem = null;
    const saved = await usage.setResetDay(value);
    saving = false;
    if (saved) draft = null;
    else problem = "failed";
  }

  // The usage budget, in whole GB, as typed until it is saved. Raising it asks first, in
  // a confirm that names the most it can add to the bill; lowering it saves at once.
  let budgetDraft = $state<string | null>(null);
  let budgetSaving = $state(false);
  let budgetProblem = $state<Problem>(null);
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

  function saveBudget(event: SubmitEvent) {
    event.preventDefault();
    if (budgetDraft === null || budgetSaving) return;
    if (budgetTyped === null) {
      budgetProblem = "invalid";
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
    if (saved) budgetDraft = null;
    else budgetProblem = "failed";
  }
</script>

{#snippet line(id: string, label: string, value: string, tone = "text-soft", strong = false)}
  <div class="border-raised-2 flex h-item-row items-center justify-between gap-6 border-b last:border-b-0">
    <dt id="usage-{id}" class={strong ? "font-medium" : "text-muted-foreground"}>{label}</dt>
    <dd aria-labelledby="usage-{id}" class={["tabular-nums", tone]}>{value}</dd>
  </div>
{/snippet}

{#if !current || !figures}
  <div class="grid h-40 place-items-center"><Loading /></div>
{:else}
  <div data-slot="owner-columns" class="owner-columns">
    <section data-slot="owner-list" data-list="statement" class="grid gap-3" aria-labelledby="usage-month">
      <h2 class="text-muted-foreground flex h-control-sm items-center justify-between text-xs font-normal">
        <span id="usage-month">{t().owner.usage.thisMonth}</span>
        <span class="text-dim tabular-nums">{t().owner.usage.period(day(current.since), day(current.until))}</span>
      </h2>

      {#if theme.persona4}
        <!-- Persona 4's big HUD bar (R42): solid is used so far, hatched the projection to the
             month's end, a Now pole where they meet, and flags on the 80% and 95% lines. Near a
             line, the Now flag rises a row so the two never cover each other. -->
        {@const nearLine = [0.8, 0.95].some((line) => Math.abs(usedShare - line) < 0.12)}
        <div data-slot="big-hud" class="grid">
          <div data-slot="big-hud-head">
            <b>{t().owner.meter.title}</b>
            <span>{t().owner.meter.valueText(gigabytes(figures.used), gigabytes(figures.budget))}</span>
          </div>
          <div
            data-slot="big-hud-track"
            data-near={nearLine || undefined}
            style:--v="{usedShare * 100}%"
            style:--p="{projectedShare * 100}%"
            role="meter"
            aria-label={t().owner.meter.ariaLabel}
            aria-valuemin={0}
            aria-valuemax={figures.budget}
            aria-valuenow={figures.used}
            aria-valuetext={t().owner.meter.valueText(gigabytes(figures.used), gigabytes(figures.budget))}
          >
            <span data-slot="big-hud-now" aria-hidden="true"><span>{t().owner.usage.now}</span></span>
            <span data-slot="big-hud-mark" data-at="80" aria-hidden="true"><span>{gigabytes(figures.budget * 0.8)}</span></span>
            <span data-slot="big-hud-mark" data-at="95" aria-hidden="true"><span>{gigabytes(figures.budget * 0.95)}</span></span>
            <div data-slot="big-hud-bar" data-level={level}><i></i><s></s></div>
          </div>
          <div data-slot="big-hud-scale" aria-hidden="true"><span>0</span><span>{gigabytes(figures.budget)}</span></div>
          <div data-slot="big-hud-legend" data-level={level} aria-hidden="true">
            <span data-key="used"><i></i>{t().owner.usage.legendUsed} {gigabytes(figures.used)}</span>
            <span data-key="projected"><i></i>{t().owner.usage.legendProjected} {gigabytes(figures.projected)}</span>
          </div>
        </div>
        <p data-slot="usage-note" class="text-muted-foreground text-xs tabular-nums">
          {t().owner.usage.progress(Math.round((figures.used / figures.budget) * 100), month.today, month.days)}
        </p>
      {:else}
        <div class="grid gap-2">
          <div class="relative">
            <!-- The fill is the month so far; the faint stretch beyond it, where the month is heading. -->
            <div
              class="bg-raised-2 relative h-1 overflow-hidden rounded-full"
              role="meter"
              aria-label={t().owner.meter.ariaLabel}
              aria-valuemin={0}
              aria-valuemax={figures.budget}
              aria-valuenow={figures.used}
              aria-valuetext={t().owner.meter.valueText(gigabytes(figures.used), gigabytes(figures.budget))}
            >
              <div
                class={["absolute inset-y-0 left-0 rounded-full opacity-30", runsOut ? "bg-warn" : "bg-soft"]}
                style:width="{projectedShare * 100}%"
              ></div>
              <div
                class={[
                  "absolute inset-y-0 left-0 rounded-full transition-[width] duration-300",
                  { ok: "bg-soft", warn: "bg-warn", stop: "bg-stop" }[level],
                ]}
                style:width="{usedShare * 100}%"
              ></div>
            </div>
            <!-- Today, as far along the track as the month is gone: a fill short of it is a budget that lasts. -->
            <span
              class="bg-fg absolute -top-1.5 h-4 w-0.5 rounded-full"
              style:left="calc({month.gone * 100}% - 1px)"
              aria-hidden="true"
            ></span>
          </div>
          <p class="text-muted-foreground text-xs tabular-nums">
            {t().owner.usage.progress(Math.round((figures.used / figures.budget) * 100), month.today, month.days)}
          </p>
        </div>
      {/if}

      <dl data-slot="statement" class="grid">
        {@render line("used", t().owner.usage.usedSoFar, gigabytes(figures.used), "text-fg text-base font-medium", true)}
        {@render line("projected", t().owner.usage.projected, gigabytes(figures.projected), runsOut ? "text-warn" : "text-soft")}
        {@render line("budget", t().owner.usage.usageBudget, gigabytes(figures.budget))}
        {@render line("included", t().owner.usage.included, gigabytes(INCLUDED_GIGABYTES), "text-muted-foreground")}
        {@render line("cost", t().owner.usage.costSoFar, dollars(budgetCost(figures.used)))}
        <!-- Capped at the usage budget, where watching stops. -->
        {@render line("projected-cost", t().owner.usage.projectedCost, dollars(budgetCost(Math.min(figures.projected, figures.budget))))}
        {@render line("reset", t().owner.usage.nextReset, t().owner.usage.resetAt(day(current.until)))}
      </dl>

      <div data-slot="usage-note" class="text-dim grid gap-1 text-xs">
        {#if runsOut}
          <p class="text-muted-foreground">{t().owner.usage.runsOut}</p>
        {/if}
        <p>
          {t().owner.usage.footnote}
        </p>
      </div>
    </section>

    <Inspector label={t().owner.usage.settingsLabel}>
      <form class="grid gap-3" aria-label={t().owner.usage.usageBudget} onsubmit={saveBudget} novalidate>
        <h2 data-slot="inspector-heading" class="flex h-control-sm items-center text-sm font-medium">{t().owner.usage.usageBudget}</h2>
        <div class="grid gap-1.5">
          <label for="usage-budget-gb" class="text-muted-foreground text-xs">{t().owner.usage.gbPerMonth}</label>
          <div class="flex items-center gap-1.5">
            <Input
              id="usage-budget-gb"
              type="number"
              inputmode="numeric"
              min={1}
              step={1}
              value={budgetShown}
              aria-invalid={budgetProblem === "invalid" ? true : undefined}
              aria-describedby="usage-budget-cost"
              class="bg-raised-2 w-28 [appearance:textfield] text-right tabular-nums [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              oninput={(event) => {
                budgetDraft = event.currentTarget.value;
                budgetProblem = null;
              }}
            />
            <Button type="submit" variant="secondary" class="bg-raised-2" disabled={budgetDraft === null || budgetSaving}>{t().common.save}</Button>
            <!-- The dollar equivalent of what is typed, beside it. -->
            <p id="usage-budget-cost" class="text-soft ml-3 text-xs tabular-nums" aria-live="polite">
              {#if budgetTyped === null}
                &nbsp;
              {:else}
                {@const cost = budgetCost(budgetTyped)}
                {t().owner.usage.costPerMonth(cost === 0, dollars(cost))}
              {/if}
            </p>
          </div>
        </div>
        <div class="grid gap-1 text-xs">
          {#if budgetProblem}
            <p class="text-muted-foreground" role="alert">
              {budgetProblem === "invalid" ? t().owner.usage.budgetInvalid : t().owner.usage.budgetFailed}
            </p>
          {:else if stopsWatching}
            <p class="text-warn flex items-center gap-2" role="status">
              <Icon name="circle-alert" class="size-icon-sm shrink-0" aria-hidden="true" />{t().owner.usage.stopsWatching}
            </p>
          {/if}
          <p class="text-dim">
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
        <h2 data-slot="inspector-heading" class="flex h-control-sm items-center text-sm font-medium">{t().owner.usage.resetDayHeading}</h2>
        <div class="grid gap-1.5">
          <label for="usage-reset-day" class="text-muted-foreground text-xs">{t().owner.usage.dayOfMonth}</label>
          <div class="flex items-center gap-1.5">
            <Input
              id="usage-reset-day"
              type="number"
              inputmode="numeric"
              min={1}
              max={31}
              step={1}
              value={shown}
              aria-invalid={problem === "invalid" ? true : undefined}
              class="bg-raised-2 w-16 [appearance:textfield] text-center tabular-nums [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              oninput={(event) => {
                draft = event.currentTarget.value;
                problem = null;
              }}
            />
            <Button type="submit" variant="secondary" class="bg-raised-2" disabled={draft === null || saving}>{t().common.save}</Button>
          </div>
        </div>
        <div class="grid gap-1 text-xs">
          {#if problem}
            <p class="text-muted-foreground" role="alert">
              {problem === "invalid" ? t().owner.usage.resetDayInvalid : t().owner.usage.resetDayFailed}
            </p>
          {:else}
            <p class="text-soft tabular-nums">{t().owner.usage.nextResetSentence(day(current.until))}</p>
          {/if}
          <p class="text-dim">
            {t().owner.usage.resetDayHint}
          </p>
        </div>
      </form>
    </Inspector>
  </div>
{/if}
