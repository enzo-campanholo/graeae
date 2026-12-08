// `pnpm lint` runs this after ESLint. Persona 4 rewords some of the room's copy
// (`src/app/lib/i18n/persona4/`), and a test that names an element by the baseline's
// words ("Share screen") fails the day its page runs under Persona 4, which says
// "Broadcast screen". This fails first: it reads every file under `test/browser/` and
// `scripts/capture/` that turns Persona 4 on (stores the theme `graeae:theme`, or picks
// "Persona 4" in the menu; a capture only paints the theme, so its copy is the baseline)
// and finds the string literals given to a locator or a text assertion
// (`getByRole(role, { name })`, `getByText`, `getByLabel`, `getByPlaceholder`, `getByTitle`,
// `getByAltText`, `toHaveText`, `toContainText`, `toHaveAccessibleName`, `hasText`). It
// fails on one that equals a message Persona 4 overrides, in either language, as the
// baseline catalog words it. A message that is a function matches as a pattern, a `${…}`
// in a literal standing for any argument.
//
// Escape hatch: a locator that really runs on the baseline copy, because its page is
// still in Dark there (before the theme is chosen, or a member in another browser), says
// so with a `// base-copy` comment on a line of the call or the line before it. A locator
// for Persona 4's own words needs nothing: it names the override, not the baseline.
//
// Limits: it reads string literals written in the call, not a name held in a variable,
// and matches a whole message, ignoring case, not a part of one.
// matches a whole message, ignoring case, not a part of one.

import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { en } from "../src/app/lib/i18n/en.ts";
import { persona4En } from "../src/app/lib/i18n/persona4/en.ts";
import { persona4PtBR } from "../src/app/lib/i18n/persona4/pt-BR.ts";
import { ptBR } from "../src/app/lib/i18n/pt-BR.ts";

const ROOT = join(import.meta.dirname, "..");
const FOLDERS = ["test/browser", "scripts/capture"];
const MARKER = "base-copy";
/** Only a file that turns Persona 4 on (the stored theme, or its menu item) can run on its copy; the rest run on the baseline and name it freely. A capture only paints the theme on the page (shoot.ts), so its copy is the baseline too. */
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

/** The end of the balanced `(…)` that opens just before `from`, skipping strings. */
function closing(text: string, from: number): number {
  let depth = 1;
  for (let i = from; i < text.length; i++) {
    const c = text[i]!;
    if (c === '"' || c === "'" || c === "`") {
      for (i++; i < text.length && text[i] !== c; i++) if (text[i] === "\\") i++;
    } else if (c === "(") depth++;
    else if (c === ")" && --depth === 0) return i;
  }
  return text.length;
}

const LITERAL = /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g;
const lineOf = (text: string, index: number) => text.slice(0, index).split("\n").length;

const problems: string[] = [];
for (const file of FOLDERS.flatMap(files)) {
  const text = readFileSync(join(ROOT, file), "utf8");
  if (!PERSONA4.test(text)) continue;
  const lines = text.split("\n");
  for (const call of text.matchAll(CALLS)) {
    const start = call.index + call[0].length;
    // `hasText: "x"` runs to the end of its value, a call to its closing parenthesis.
    const end = call[2] ? text.slice(start).search(/[,}\n]/) + start : closing(text, start);
    const args = text.slice(start, end);
    const literals = [...args.matchAll(LITERAL)].slice(call[1] === "getByRole" ? 1 : 0);
    for (const literal of literals) {
      const raw = literal[1] ?? literal[2] ?? literal[3] ?? "";
      const wanted = raw.replace(/\$\{[^}]*\}/g, SENTINEL).trim();
      const hit = OVERRIDES.find((o) => (o.text !== undefined ? o.text === wanted.toLowerCase() : o.pattern!.test(wanted)));
      if (!hit) continue;
      const first = lineOf(text, call.index);
      const last = lineOf(text, end);
      const marked = lines.slice(Math.max(0, first - 2), last).some((line) => line.includes(`// ${MARKER}`));
      if (!marked)
        problems.push(
          `${relative(ROOT, join(ROOT, file))}:${lineOf(text, start + literal.index)}: "${raw}" is the baseline copy of \`${hit.path}\`, which Persona 4 rewords`,
        );
    }
  }
}

if (problems.length) {
  console.error(
    `${problems.join("\n")}\n\nName the element by a role or label Persona 4 leaves alone, by Persona 4's own word where the test is\nPersona 4's, or, where the page runs on the baseline copy, mark the call with \`// ${MARKER}\` (see scripts/check-locators.ts).`,
  );
  process.exit(1);
}
