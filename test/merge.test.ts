import { getDefaultConfig } from "tailwind-merge";
import { describe, expect, it } from "vitest";
import css from "../src/app/app.css?raw";
import { merge as cn, themeTokens } from "../src/app/lib/merge.ts";

// `cn()` resolves a later class against an earlier one of the same kind only for theme names
// tailwind-merge knows. It knows Tailwind's own (`text-sm`, `rounded-md`, `ease-out`), and it
// takes any name at all for two namespaces: a colour (`bg-raised`, `text-soft`) and a font
// family (`font-sans`). Every other name `app.css` adds to `@theme`, in any namespace, is
// listed in `themeTokens`.
const defaults = getDefaultConfig().theme as Record<string, readonly unknown[]>;

/** Tailwind's namespaces, the longer first, so `--font-weight-x` is not read as `--font-*`. */
const namespaces = Object.keys(defaults).sort((a, b) => b.length - a.length);

/** The `@theme` block of `app.css`, braces matched. */
function themeBlock(): string {
  const start = css.indexOf("@theme");
  const open = css.indexOf("{", start);
  let depth = 0;
  for (let at = open; at < css.length; at++) {
    if (css[at] === "{") depth++;
    if (css[at] === "}" && --depth === 0) return css.slice(open + 1, at);
  }
  throw new Error("@theme is not closed");
}

/** Names tailwind-merge takes in its class groups rather than its theme: `text-base` is a size. */
const knownBeside: Record<string, readonly string[]> = { text: ["base"] };

/** Whether tailwind-merge's own theme already takes `name` in `namespace`. */
function knownByDefault(namespace: string, name: string): boolean {
  if (knownBeside[namespace]?.includes(name)) return true;
  return (defaults[namespace] ?? []).some((entry) => (typeof entry === "function" ? (entry as (value: string) => boolean)(name) : entry === name));
}

describe("cn()", () => {
  it("knows every name the theme adds, in every namespace", () => {
    expect(css.length, "app.css read as text").toBeGreaterThan(1000);
    // `--text-tag--line-height` and the like belong to a name and are not names themselves.
    const variables = [...themeBlock().matchAll(/^\s*--([a-z0-9-]+?):/gm)].map(([, variable]) => variable!).filter((variable) => !variable.includes("--"));
    expect(variables.length).toBeGreaterThan(40);
    const listed = themeTokens as Record<string, readonly string[]>;
    for (const variable of variables) {
      const namespace = namespaces.find((one) => variable.startsWith(`${one}-`));
      expect(namespace, `--${variable} is in no namespace Tailwind has`).toBeDefined();
      const name = variable.slice(namespace!.length + 1);
      if (knownByDefault(namespace!, name)) continue;
      expect(listed[namespace!] ?? [], `--${variable}`).toContain(name);
    }
  });

  it("takes any colour and font family by itself, so neither namespace is listed", () => {
    expect(knownByDefault("color", "raised-2")).toBe(true);
    expect(knownByDefault("font", "sans")).toBe(true);
    expect(knownByDefault("text", "tag")).toBe(false);
    expect(knownByDefault("spacing", "control")).toBe(false);
  });

  it("lets a later class replace the theme's token of the same kind", () => {
    expect(cn("h-control px-4", "h-auto")).toBe("px-4 h-auto");
    expect(cn("size-icon", "size-icon-sm")).toBe("size-icon-sm");
    expect(cn("text-sm", "text-tag")).toBe("text-tag");
    expect(cn("rounded-md", "rounded-menu")).toBe("rounded-menu");
    // A size is not a colour: a muted key hint stays muted.
    expect(cn("text-muted-foreground", "text-key")).toBe("text-muted-foreground text-key");
    expect(cn("shadow-md", "shadow-lift")).toBe("shadow-lift");
    expect(cn("ease-out", "ease-swap")).toBe("ease-swap");
    expect(cn("max-w-plain", "max-w-owner")).toBe("max-w-owner");
    expect(cn("bg-raised", "bg-raised-2")).toBe("bg-raised-2");
    // A watched share icon's glyph and an unwatched one's hover replace the ghost's own.
    expect(cn("text-muted-foreground hover:text-fg", "text-eye-ink hover:text-eye-ink")).toBe("text-eye-ink hover:text-eye-ink");
    expect(cn("hover:bg-raised hover:text-fg", "text-faint hover:bg-raised-2 hover:text-faint")).toBe("text-faint hover:bg-raised-2 hover:text-faint");
  });
});
