// Where a bar control's tooltip opens under Persona 4 (Design Bible §7, Tooltips): to the
// right, out on the stage, 24px past the bar's edge and level with its trigger. Above the
// trigger it would cover the own share's watchers line, and below the watch chips it would
// cover the first row's "YOU" tag. The other appearances keep their own side.

import { theme } from "$lib/theme.svelte.js";

type Side = "top" | "right" | "bottom" | "left";

/** The gap between the bar's edge and the tooltip. */
const PAST_THE_BAR = 24;

/**
 * A tooltip's placement props for `trigger`, a control in the bar: `side` as given, unless
 * Persona 4 is on, which anchors the tooltip to a point on the bar's right edge, level
 * with the trigger. Spread them on `Tooltip.Content`.
 */
export function outOnStage(trigger: () => HTMLElement | null | undefined, side: Side) {
  if (!theme.persona4) return { side, sideOffset: 6, customAnchor: null };
  return {
    side: "right" as const,
    sideOffset: PAST_THE_BAR,
    customAnchor: {
      // Floating UI watches the trigger's scrolling ancestors and clipping through it.
      get contextElement() {
        return trigger() ?? undefined;
      },
      getBoundingClientRect() {
        const element = trigger();
        const box = element?.getBoundingClientRect() ?? new DOMRect();
        const bar = element?.closest('[data-slot="bar"]')?.getBoundingClientRect();
        return new DOMRect(bar?.right ?? box.right, box.top, 0, box.height);
      },
    },
  };
}
