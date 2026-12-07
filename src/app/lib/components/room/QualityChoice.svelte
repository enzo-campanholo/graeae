<script lang="ts">
  // The quality a viewer watches a two-quality share at: "Auto", "1080p" or "720p", as
  // a small segmented control in the watched share's pill of controls. One stop in the
  // tab order; the arrow keys move the choice, as in any group of radio buttons.
  //
  // `fold` also offers it folded, as one chip naming the quality that opens the three in a
  // menu: under Persona 4 a narrow tile shows the chip, so its controls keep one line, and a
  // wide one the segments (src/app/themes/persona4/stage.css shows one of the two).
  import { DropdownMenu } from "bits-ui";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import { t } from "$lib/i18n/index.svelte.js";
  import type { ShareKind } from "$lib/share.js";
  import type { QualityChoice } from "../../../../shared/socket/index.ts";

  let {
    name,
    kind,
    value,
    fold = false,
    onchoose,
  }: {
    name: string;
    kind: ShareKind;
    value: QualityChoice;
    /** Also offer the folded chip, for the theme to show on a narrow tile. */
    fold?: boolean;
    onchoose: (quality: QualityChoice) => void;
  } = $props();

  const options: readonly QualityChoice[] = ["auto", "1080p", "720p"];
  const labelOf = (option: QualityChoice) => (option === "auto" ? t().room.stage.quality.auto : option);

  let group = $state<HTMLDivElement | null>(null);

  const keys: Record<string, (at: number) => number> = {
    ArrowRight: (at) => (at + 1) % options.length,
    ArrowDown: (at) => (at + 1) % options.length,
    ArrowLeft: (at) => (at - 1 + options.length) % options.length,
    ArrowUp: (at) => (at - 1 + options.length) % options.length,
    Home: () => 0,
    End: () => options.length - 1,
  };

  function onkeydown(event: KeyboardEvent) {
    const move = keys[event.key];
    if (!move) return;
    event.preventDefault();
    const at = move(options.indexOf(value));
    onchoose(options[at]!);
    group?.querySelectorAll<HTMLButtonElement>("[role=radio]")[at]?.focus();
  }
</script>

<div
  bind:this={group}
  data-slot="quality-choice"
  class="flex gap-0.5"
  role="radiogroup"
  aria-label={t().room.stage.quality.groupLabel(name, kind)}
  tabindex="-1"
  {onkeydown}
>
  {#each options as option (option)}
    {@const checked = option === value}
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      tabindex={checked ? 0 : -1}
      class={[
        "h-control-sm rounded-sm px-2 text-xs font-medium tabular-nums transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
        checked ? "bg-raised-2 text-fg" : "text-muted-foreground hover:text-fg",
      ]}
      onclick={() => onchoose(option)}
    >
      {labelOf(option)}
    </button>
  {/each}
</div>

{#if fold}
  <DropdownMenu.Root>
    <Tooltip.Root>
      <Tooltip.Trigger>
        {#snippet child({ props })}
          <DropdownMenu.Trigger
            {...props}
            data-slot="quality-chip"
            class="h-control-sm text-fg rounded-sm px-2 text-xs font-medium tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t().room.stage.quality.chip(name, kind, labelOf(value))}
          >
            {labelOf(value)}<span data-slot="quality-caret" aria-hidden="true"></span>
          </DropdownMenu.Trigger>
        {/snippet}
      </Tooltip.Trigger>
      <Tooltip.Content side="bottom">{t().room.stage.quality.groupLabel(name, kind)}</Tooltip.Content>
    </Tooltip.Root>
    <DropdownMenu.Portal>
      <DropdownMenu.Content
        data-slot="quality-menu"
        side="bottom"
        align="end"
        sideOffset={6}
        class="bg-raised text-fg shadow-lift z-50 grid min-w-28 gap-0.5 rounded-xl p-1"
      >
        <DropdownMenu.RadioGroup {value} onValueChange={(chosen) => onchoose(chosen as QualityChoice)}>
          {#each options as option (option)}
            <DropdownMenu.RadioItem
              value={option}
              class="text-soft data-highlighted:bg-raised-2 data-highlighted:text-fg flex h-control-sm cursor-default items-center rounded-md px-2 text-sm tabular-nums outline-none select-none"
            >
              {labelOf(option)}
            </DropdownMenu.RadioItem>
          {/each}
        </DropdownMenu.RadioGroup>
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>
{/if}

<style>
  @media (prefers-reduced-motion: reduce) {
    button {
      transition: none;
    }
  }
</style>
