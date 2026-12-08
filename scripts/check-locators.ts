// `pnpm lint` runs this after ESLint. Persona 4 rewords some of the room's copy
// (`src/app/lib/i18n/persona4/`), and a test that names an element by the baseline's
// words ("Share screen") fails the day its page runs under Persona 4, which says
// "Broadcast screen". This fails first. It reads every file under `scripts/capture/`
// (shoot.ts paints each theme on the page, and the copy follows the paint:
// `theme.persona4` watches `data-theme`) and every file under `test/browser/` that turns
// Persona 4 on (stores the theme `graeae:theme`, or picks "Persona 4" in the menu), and
// finds the string literals given to a locator or a text assertion
// (`getByRole(role, { name })`, `getByText`, `getByLabel`, `getByPlaceholder`, `getByTitle`,
// `getByAltText`, `toHaveText`, `toContainText`, `toHaveAccessibleName`, `hasText`). It
// fails on one that equals a message Persona 4 overrides, in either language, as the
// baseline catalog words it. A message that is a function matches as a pattern, a `${…}`
// in a literal standing for any argument.
//
// Escape hatch: a locator that really runs on the baseline copy, because its page is
// still in Dark there (before the theme is chosen, a member in another browser, a capture
// journey between shots), says so with a `// base-copy: <why>` comment on a line of the
// call, or alone on the line before it. A locator for Persona 4's own words needs
// nothing: it names the override, not the baseline.
//
// Limits, each a locator it lets through: a name held in a variable or built by a helper
// outside the call; a regex (`{ name: /^Share/ }`), which it skips; part of a message
// (`getByText("Share")` without `exact` matches "Share screen" in the page, but here only
// a whole message, ignoring case, counts); and a test file that turns Persona 4 on some
// other way than the two above.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { en } from "../src/app/lib/i18n/en.ts";
import { persona4En } from "../src/app/lib/i18n/persona4/en.ts";
import { persona4PtBR } from "../src/app/lib/i18n/persona4/pt-BR.ts";
import { ptBR } from "../src/app/lib/i18n/pt-BR.ts";

const ROOT = join(import.meta.dirname, "..");
const FOLDERS = ["test/browser", "scripts/capture"];
const MARKER = "base-copy";
/** How a test file turns Persona 4 on (the stored theme, or its menu item); a test file without either runs on the baseline copy and names it freely. Every capture is read: shoot.ts paints Persona 4 on its pages. */
const PERSONA4 = /graeae:theme|name: "Persona 4"/;
const CALLS = /\.(getByRole|getByText|getByLabel|getByPlaceholder|getByTitle|getByAltText|toHaveText|toContainText|toHaveAccessibleName)\(|\b(hasText|hasNotText)\s*:/g;

type Tree = { [key: string]: unknown };
const SENTINEL = "§";

/** Every message `rewording` replaces, as the baseline's own words: exact strings, and patterns for functions. */
function overridden(base: Tree, rewording: Tree, path = ""): { path: string; text?: string; pattern?: RegExp }[] {
  const found: { path: string; text?: string; pattern?: RegExp }[] = [];
  for (const [key, value] of Object.entries(rewording)) {
    const under = base[key];
    const here = path ? `${path}.${key}` : key;
    if (typeof value === "object" && value !== null && typeof under === "object" && under !== null)
      found.push(...overridden(under as Tree, value as Tree, here));
    else if (typeof under === "string") found.push({ path: here, text: under.trim().toLowerCase() });
    else if (typeof under === "function") {
      const pattern = patternOf(under as (...args: unknown[]) => unknown);
      if (pattern) found.push({ path: here, pattern });
    }
  }
  return found;
}

/** A function message as a regex: its output for a few arguments, the arguments made wildcards. */
function patternOf(message: (...args: unknown[]) => unknown): RegExp | undefined {
  const outputs = new Set<string>();
  for (const arg of [SENTINEL, 1, 2, "screen", "webcam"]) {
    try {
      const out = message(arg, arg, arg);
      if (typeof out === "string") outputs.add(out);
    } catch {
      // A message that cannot take this argument is probed with the next.
    }
  }
  const sources = [...outputs].map((out) =>
    out
      .split(new RegExp(`(${SENTINEL}|\\b[12]\\b)`))
      .map((part, i) => (i % 2 ? (part === SENTINEL ? ".+" : `(?:\\d+|${SENTINEL})`) : part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))
      .join(""),
  );
  return sources.length ? new RegExp(`^(?:${sources.join("|")})$`, "i") : undefined;
}

const OVERRIDES = [
  ...overridden(en as unknown as Tree, persona4En as Tree),
  ...overridden(ptBR as unknown as Tree, persona4PtBR as Tree),
];

function files(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(join(dir, entry.name)) : /\.ts$/.test(entry.name) ? [join(dir, entry.name)] : [],
  );
}

interface Literal {
  raw: string;
  /** Where its opening quote is in the file. */
  index: number;
}

/**
 * The string literals from `from` to the `)` that closes the call opened just before it,
 * and where that `)` is. Comments and regex literals are skipped whole: a quote inside one
 * (`/^Watch \w+'s/`) would otherwise open a string that runs on past the call.
 */
function argumentsOf(text: string, from: number): { end: number; literals: Literal[] } {
  const literals: Literal[] = [];
  let depth = 1;
  let previous = "(";
  for (let i = from; i < text.length; i++) {
    const c = text[i]!;
    if (/\s/.test(c)) continue;
    if (c === "/" && text[i + 1] === "/") {
      i = text.indexOf("\n", i);
      if (i < 0) break;
      continue;
    }
    if (c === "/" && text[i + 1] === "*") {
      i = text.indexOf("*/", i) + 1;
      if (i <= 0) break;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      const open = i;
      for (i++; i < text.length && text[i] !== c; i++) if (text[i] === "\\") i++;
      literals.push({ raw: text.slice(open + 1, i), index: open });
    } else if (c === "/" && "(,=:[!&|?{};".includes(previous)) {
      // A regex, where a division could not stand: to its closing slash, past any in a class.
      let inClass = false;
      for (i++; i < text.length && (inClass || text[i] !== "/"); i++) {
        if (text[i] === "\\") i++;
        else if (text[i] === "[") inClass = true;
        else if (text[i] === "]") inClass = false;
      }
    } else if (c === "(") depth++;
    else if (c === ")" && --depth === 0) return { end: i, literals };
    previous = c;
  }
  return { end: text.length, literals };
}

/** `hasText: "x"`'s value, when it is a string literal (a regex or a variable has none). */
const VALUE = /\s*(["'`])((?:(?!\1)[^\\]|\\.)*)\1/y;
function valueOf(text: string, from: number): { end: number; literals: Literal[] } {
  VALUE.lastIndex = from;
  const value = VALUE.exec(text);
  if (!value) return { end: from, literals: [] };
  return { end: VALUE.lastIndex, literals: [{ raw: value[2]!, index: VALUE.lastIndex - value[2]!.length - 2 }] };
}

const lineOf = (text: string, index: number) => text.slice(0, index).split("\n").length;

const problems = new Set<string>();
for (const file of FOLDERS.flatMap(files)) {
  const text = readFileSync(join(ROOT, file), "utf8");
  if (!file.startsWith("scripts/capture/") && !PERSONA4.test(text)) continue;
  const lines = text.split("\n");
  for (const call of text.matchAll(CALLS)) {
    const start = call.index + call[0].length;
    const { end, literals: all } = call[2] ? valueOf(text, start) : argumentsOf(text, start);
    // getByRole's first argument is the role, not a name.
    const literals = call[1] === "getByRole" ? all.slice(1) : all;
    for (const { raw, index } of literals) {
      const wanted = raw.replace(/\$\{[^}]*\}/g, SENTINEL).trim();
      const hit = OVERRIDES.find((o) => (o.text !== undefined ? o.text === wanted.toLowerCase() : o.pattern!.test(wanted)));
      if (!hit) continue;
      const first = lineOf(text, call.index);
      const last = lineOf(text, end);
      const before = lines[first - 2]?.trim() ?? "";
      const marked = before.startsWith(`// ${MARKER}`) || lines.slice(first - 1, last).some((line) => line.includes(`// ${MARKER}`));
      if (!marked) problems.add(`${file}:${lineOf(text, index)}: "${raw}" is the baseline copy of \`${hit.path}\`, which Persona 4 rewords`);
    }
  }
}

if (problems.size) {
  console.error(
    `${[...problems].join("\n")}\n\nName the element by a role or label Persona 4 leaves alone, by Persona 4's own word where the test is\nPersona 4's, or, where the page runs on the baseline copy, mark the call with \`// ${MARKER}: <why>\` (see scripts/check-locators.ts).`,
  );
  process.exit(1);
}
