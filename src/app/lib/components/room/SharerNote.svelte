<script lang="ts">
  // A note on your own live share that only you see, driven by its statistics. Inside a
  // share (`OwnShare`), every note is a label line: soft with a close button when it can be
  // dismissed, muted when quiet, like "Video only". On its own by the share buttons ("Now
  // sharing from your other device"), a dismissible note sits on a small raised panel with
  // its close button, lifted where it floats over the stage. Neither blocks anything; each
  // rises 4px as it comes, or settles 4px down under the stage's choices.
  import X from "@lucide/svelte/icons/x";
  import type { Snippet } from "svelte";
  import { t } from "$lib/i18n/index.svelte.js";
  import IconButton from "../IconButton.svelte";
  import Problem from "../Problem.svelte";

  let {
    label,
    ondismiss,
    inShare = false,
    floats = null,
    problem,
    children,
  }: {
    /** What the close button says it closes. */
    label?: string;
    /** The close button pressed: its click, whose `detail` is 0 from the keyboard. */
    ondismiss?: (event: MouseEvent) => void;
    /** It sits inside a share's raised unit, as a line, rather than on a panel of its own. */
    inShare?: boolean;
    /** On a panel of its own over the stage: beside the folded rail, or under the stage's choices. */
    floats?: "rail" | "stage" | null;
    /** It says what went wrong, this, as a problem's line does (`Problem`), rather than its children. */
    problem?: string;
    children?: Snippet;
  } = $props();

  // A line of label text is centred on the 28px close button. On its own panel the text
  // takes the room above and below it (`centred`, 4.5px a side). In a share, every note's box
  // is its text alone, dismissible or quiet, so the rules between them sit the same distance
  // from every line (`OwnShare`): there the close button takes the room instead, standing
  // out of the note by as much above and below (`overhang`), and its 2px ring is drawn half
  // inside its edge, so it keeps 1px of the 2px between the button and a rule (it would touch
  // the rule drawn wholly outside, as under forced colours, where both are drawn).
  const centred = "py-[max(0px,calc((var(--control-xs)-var(--label)*var(--label-lh))/2))]";
  const overhang = "-my-[max(0px,calc((var(--control-xs)-var(--label)*var(--label-lh))/2))] focus-visible:-outline-offset-1";
</script>

{#if ondismiss}
  <!-- The close button hovers to raised-2, whether on the share's unit or the panel, both raised. -->
  <div
    class={[
      "flex items-start gap-1",
      floats === "stage" ? "arrive-down" : "arrive-up",
      !inShare && "bg-raised rounded-lg py-1.5 ps-2.5 pe-1 forced-colors:border",
      !inShare && (floats ? "shadow-lift" : "mb-2"),
    ]}
  >
    {#if problem}
      <Problem class={["flex-1", !inShare && centred]} text={problem} />
    {:else}
      <p class={["text-soft flex-1 text-xs text-start text-pretty", !inShare && centred]}>{@render children?.()}</p>
    {/if}
    <IconButton label={label ?? t().common.dismiss} size="icon-xs" side="top" class={["hover:bg-raised-2 shrink-0", inShare && overhang].filter(Boolean).join(" ")} onclick={ondismiss}>
      <X />
    </IconButton>
  </div>
{:else}
  <p class="arrive-up text-muted-foreground text-xs text-pretty">{@render children?.()}</p>
{/if}
