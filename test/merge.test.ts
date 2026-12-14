import { describe, expect, it } from "vitest";
import css from "../src/app/app.css?raw";
import { merge as cn, themeTokens } from "../src/app/lib/merge.ts";

// `cn()` resolves a later class against an earlier one of the same kind only for the theme
// names tailwind-merge is told of, so every name `app.css` adds to `@theme` is listed in
// `themeTokens`. Tailwind's own names (`text-sm`, `rounded-md`, `ease-out`) it knows already.
const TAILWIND_OWN = new Set(["xs", "sm", "md", "base", "lg", "xl", "2xl", "3xl", "out", "in", "in-out"]);

describe("cn()", () => {
  it("knows every name the theme adds", () => {
    const theme = css.slice(css.indexOf("@theme"));
    const added = [...theme.matchAll(/^\s*--(spacing|container|text|radius|shadow|ease)-([a-z0-9-]+?):/gm)]
      .map(([, kind, name]) => [kind, name] as const)
      .filter(([, name]) => !TAILWIND_OWN.has(name!) && !name!.includes("--"));
    expect(css.length, "app.css read as text").toBeGreaterThan(1000);
    expect(added.length).toBeGreaterThan(0);
    for (const [kind, name] of added) expect(themeTokens[kind as keyof typeof themeTokens], `--${kind}-${name}`).toContain(name);
  });

  it("lets a later class replace the theme's token of the same kind", () => {
    expect(cn("h-control px-4", "h-auto")).toBe("px-4 h-auto");
    expect(cn("size-icon", "size-icon-sm")).toBe("size-icon-sm");
    expect(cn("text-sm", "text-tag")).toBe("text-tag");
    expect(cn("rounded-md", "rounded-menu")).toBe("rounded-menu");
    // A size is not a colour: a muted key hint stays muted.
    expect(cn("text-muted-foreground", "text-key")).toBe("text-muted-foreground text-key");
    expect(cn("shadow-md", "shadow-lift")).toBe("shadow-lift");
  });
});
