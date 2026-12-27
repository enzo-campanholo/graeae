<script lang="ts">
  // The whole of a text that is cut short (a truncated name, a line clamped to three), in a
  // tooltip that opens on hover and on keyboard focus, and only while the text is cut. The
  // text stays whole in the page, so a screen reader reads all of it; the tooltip is for
  // the eye alone and is not added to the trigger's description.
  //
  // The trigger is given its props and `measure`, for the element whose text may be cut.
  // A trigger that is not focusable by itself (a span) becomes so while the text is cut.
  import type { Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { noHover } from "$lib/abilities.svelte.js";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";

  let {
    side = "right",
    anchor = null,
    cut,
    taps = false,
    content,
    trigger,
  }: {
    side?: "top" | "right" | "bottom" | "left";
    /** What the tooltip sits beside, when not the trigger: the row around it. */
    anchor?: HTMLElement | null;
    /** Whether the text is cut, where it is drawn rather than laid out: `measure` cannot tell there. */
    cut?: boolean;
    /** A tap opens it where the pointer cannot hover, for a trigger that does nothing else when pressed. */
    taps?: boolean;
    content: Snippet;
    trigger: Snippet<[props: Record<string, unknown>, measure: Attachment<HTMLElement>]>;
  } = $props();

  let clipped = $state(false);
  const off = $derived(!(cut ?? clipped));
  let open = $state(false);
  /** After the tooltip's own, which closes it. */
  const tapped = (props: Record<string, unknown>) => (event: MouseEvent) => {
    (props.onclick as ((event: MouseEvent) => void) | undefined)?.(event);
    if (noHover.current && !off) open = true;
  };

  const measure: Attachment<HTMLElement> = (element) => {
    const check = () => {
      clipped = element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight;
    };
    check();
    // A new width, or new text in the same box (a name changed, a watcher arrived).
    const resized = new ResizeObserver(check);
    resized.observe(element);
    const changed = new MutationObserver(check);
    changed.observe(element, { childList: true, subtree: true, characterData: true });
    return () => {
      resized.disconnect();
      changed.disconnect();
    };
  };
</script>

<Tooltip.Root bind:open disabled={off}>
  <Tooltip.Trigger>
    {#snippet child({ props })}
      <!-- Not described by the tooltip (it is for the eye alone), and with no `type`: the
           trigger is a span or a link as often as a button. -->
      {@render trigger({ ...props, "aria-describedby": undefined, type: undefined, ...(taps && { onclick: tapped(props) }) }, measure)}
    {/snippet}
  </Tooltip.Trigger>
  <Tooltip.Content {side} customAnchor={anchor}>{@render content()}</Tooltip.Content>
</Tooltip.Root>
