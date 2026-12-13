<script lang="ts">
  // The quality a viewer watches a two-quality share at: "Auto", "1080p" or "720p", as
  // a small segmented control in the watched share's pill of controls. One stop in the
  // tab order; the arrow keys move the choice, as in any group of radio buttons.
  import { t } from "$lib/i18n/index.svelte.js";
  import type { ShareKind } from "$lib/share.js";
  import type { QualityChoice } from "../../../../shared/socket/index.ts";

  let {
    name,
    kind,
    value,
    onchoose,
  }: {
    name: string;
    kind: ShareKind;
    value: QualityChoice;
    onchoose: (quality: QualityChoice) => void;
  } = $props();

  const options: readonly QualityChoice[] = ["auto", "1080p", "720p"];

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

<div bind:this={group} class="flex gap-0.5" role="radiogroup" aria-label={t().room.stage.quality.groupLabel(name, kind)} tabindex="-1" {onkeydown}>
  {#each options as option (option)}
    {@const checked = option === value}
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      tabindex={checked ? 0 : -1}
      class={[
        "h-control-sm rounded-sm px-2 text-xs font-medium tabular-nums transition-colors duration-150 focus-visible:outline-offset-0",
        checked ? "bg-raised-2 text-fg inset-ring inset-ring-edge forced-colors:outline forced-colors:-outline-offset-1" : "text-muted-foreground hover:text-fg",
      ]}
      onclick={() => onchoose(option)}
    >
      {option === "auto" ? t().room.stage.quality.auto : option}
    </button>
  {/each}
</div>

<style>
  @media (prefers-reduced-motion: reduce) {
    button {
      transition: none;
    }
  }
</style>
