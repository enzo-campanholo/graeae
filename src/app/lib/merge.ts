import { extendTailwindMerge } from "tailwind-merge";

/**
 * tailwind-merge told the app's own theme tokens (the `@theme` block in `app.css`), so a class
 * given to a component replaces the component's own of the same kind: `h-auto` after the
 * Button's `h-control`, `text-sm` after `text-tag`. Without them it took `h-control` for an
 * unknown class and kept both, and took `text-tag` and `text-key` for colours, so they
 * removed a colour given before them. A token added to `@theme`, in any namespace, is added
 * here too unless tailwind-merge already takes its name (Tailwind's own, and any colour or font
 * family): `test/merge.test.ts` fails until it is.
 */
export const themeTokens = {
  spacing: [
    "row",
    "list-row",
    "item-row",
    "control",
    "control-sm",
    "control-xs",
    "control-lg",
    "note",
    "icon",
    "icon-sm",
    "icon-xs",
    "header",
    "bar",
    "rail",
    "owner-panel-h",
    "owner-nav",
  ],
  container: ["plain", "owner", "owner-panel", "you-panel"],
  text: ["tag", "key"],
  radius: ["menu"],
  shadow: ["lift"],
  ease: ["swap"],
};

export const merge = extendTailwindMerge({ extend: { theme: themeTokens } });
