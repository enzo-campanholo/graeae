import { describe, expect, it } from "vitest";
import css from "../src/app/app.css?raw";

// The watch toggles carry their state by lightness. A watched share icon's glyph (the eye's
// ink) and a lit shortcut's (the foreground) are 3:1 or more in luminance from a faint one,
// which WCAG 1.4.1's Understanding note counts as more than colour, and each glyph holds 3:1
// on what is behind it; the raised-2 pill under a watched or lit one is then only a second
// cue, with no edge. The margins are thin (about 0.13 over 3:1), so this reads the tokens in
// `app.css` and fails a change to a grey or the eye that would close them. Under
// `prefers-contrast: more` faint comes up to the words and the gap closes by design, so
// there the pill's edge carries the state, and it is measured instead.

type Tokens = Record<string, string>;

/** The declarations of the first block that `opening` (its selector and brace) begins, braces matched. */
function block(opening: string): Tokens {
  const start = css.indexOf(opening);
  if (start < 0) throw new Error(`${opening} is not in app.css`);
  const open = css.indexOf("{", start);
  let depth = 0;
  let end = open;
  for (; end < css.length; end++) {
    if (css[end] === "{") depth++;
    if (css[end] === "}" && --depth === 0) break;
  }
  const body = css.slice(open + 1, end).replace(/\/\*[\s\S]*?\*\//g, "");
  return Object.fromEntries([...body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map(([, name, value]) => [name!, value!.trim()]));
}

const light = block(":root,\n.light {");
const dark = { ...light, ...block(".dark {") };
const themes: Record<string, Tokens> = {
  light,
  dark,
  "light, more contrast": { ...light, ...block(":root:not(.dark, [data-theme]),\n  .light:not([data-theme]) {") },
  "dark, more contrast": { ...dark, ...block(".dark:not([data-theme]) {") },
};
// The root's own declarations that hold for every theme (`--edge`, `--ring`).
const shared = block(":root,\n.light,\n.dark {");
for (const tokens of Object.values(themes)) for (const [name, value] of Object.entries(shared)) tokens[name] ??= value;

type Rgb = [number, number, number];

/** A token as sRGB (0 to 255): a hex, a `var()`, or the `color-mix(in srgb, …)` of raised-2-hover. */
function rgb(value: string, tokens: Tokens): Rgb {
  const v = value.trim();
  const ref = v.match(/^var\(--([a-z0-9-]+)\)$/);
  if (ref) return rgb(tokens[ref[1]!]!, tokens);
  const hex = v.match(/^#([0-9a-f]{6})$/i);
  if (hex) return [0, 2, 4].map((at) => parseInt(hex[1]!.slice(at, at + 2), 16)) as Rgb;
  const mix = v.match(/^color-mix\(in srgb, (var\(--[a-z0-9-]+\)), (var\(--[a-z0-9-]+\)) (\d+)%\)$/);
  if (mix) {
    const [a, b, share] = [rgb(mix[1]!, tokens), rgb(mix[2]!, tokens), Number(mix[3]) / 100];
    return a.map((channel, at) => channel * (1 - share) + b[at]! * share) as Rgb;
  }
  throw new Error(`cannot read ${v}`);
}

function luminance([r, g, b]: Rgb): number {
  const linear = (channel: number) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function contrast(one: string, other: string, tokens: Tokens): number {
  const [a, b] = [luminance(rgb(tokens[one]!, tokens)), luminance(rgb(tokens[other]!, tokens))];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

describe("the watch toggles' colours", () => {
  for (const theme of ["dark", "light"]) {
    const tokens = themes[theme]!;
    it(`hold watched and lit apart from faint by lightness, each glyph at 3:1 on what is behind it (${theme})`, () => {
      // The gaps: what tells watched from not, and lit from not, without the eye's hue.
      expect(contrast("eye-ink", "faint", tokens), "watched vs unwatched glyph").toBeGreaterThanOrEqual(3);
      expect(contrast("fg", "faint", tokens), "lit vs unlit shortcut glyph").toBeGreaterThanOrEqual(3);
      // A watched glyph on its pill, at rest and hovered; a lit one the same.
      for (const pill of ["raised-2", "raised-2-hover"]) {
        expect(contrast("eye-ink", pill, tokens), `watched glyph on ${pill}`).toBeGreaterThanOrEqual(3);
        expect(contrast("fg", pill, tokens), `lit glyph on ${pill}`).toBeGreaterThanOrEqual(3);
      }
      // A faint glyph on a row at rest, on a hovered or followed row, and on its hovered pill.
      for (const behind of ["ground", "raised", "raised-2"])
        expect(contrast("faint", behind, tokens), `faint glyph on ${behind}`).toBeGreaterThanOrEqual(3);
    });
  }

  for (const theme of ["dark, more contrast", "light, more contrast"]) {
    const tokens = themes[theme]!;
    it(`give the pill an edge at 3:1 on it and on every row where the gap closes (${theme})`, () => {
      // Why the edges exist, each on its own: if a later change opens the watched gap to 3:1,
      // the `contrast-more:` edge in `PersonRow` may go, and its check with it; the same for the
      // lit gap and the edge in `Shortcuts`.
      expect(contrast("eye-ink", "faint", tokens), "the watched gap closes here, which is why PersonRow's edge comes back").toBeLessThan(3);
      expect(contrast("fg", "faint", tokens), "the lit gap closes here, which is why Shortcuts' edge comes back").toBeLessThan(3);
      // More contrast never lightens the light watched glyph: it keeps the default petrol,
      // already darker than the eye there.
      if (theme === "light, more contrast") expect(tokens["eye-ink"], "light's watched glyph under more contrast").toBe(themes.light!["eye-ink"]);
      for (const behind of ["raised-2", "raised-2-hover", "ground", "raised"])
        expect(contrast("edge", behind, tokens), `edge on ${behind}`).toBeGreaterThanOrEqual(3);
      for (const pill of ["raised-2", "raised-2-hover"]) {
        expect(contrast("eye-ink", pill, tokens), `watched glyph on ${pill}`).toBeGreaterThanOrEqual(3);
        expect(contrast("fg", pill, tokens), `lit glyph on ${pill}`).toBeGreaterThanOrEqual(3);
      }
      for (const behind of ["ground", "raised", "raised-2"])
        expect(contrast("faint", behind, tokens), `faint glyph on ${behind}`).toBeGreaterThanOrEqual(3);
    });
  }
});

describe("a drawn key's colours", () => {
  for (const [theme, tokens] of Object.entries(themes)) {
    it(`hold its word at 4.5:1 on its face, up and down (${theme})`, () => {
      expect(contrast("soft", "cap", tokens), "a key that is up").toBeGreaterThanOrEqual(4.5);
      expect(contrast("fg", "cap", tokens), "a key that is down").toBeGreaterThanOrEqual(4.5);
    });
  }
});
