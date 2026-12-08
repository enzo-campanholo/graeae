// Byte-identical shots in a capture folder. Two shots of the same state may match across
// themes, but two shots of different states (`<surface>--<state>`) should not: one of them
// was taken before its state was reached. Used by the contact sheet, which fails the
// capture on them, and by `pnpm pixels dupes`. Pure node, no image library: equal bytes
// are equal pictures.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * Known intentional pairs: states that are meant to look the same, each listed with why.
 * A group of identical shots passes when every state in it is in one of these sets.
 */
export const ALLOWED: readonly (readonly string[])[] = [
  // The "You" page at rest, shot by two scripts: as one of the plain pages (samples, the
  // name .impeccable/reference/craft/lens.md and earlier sets know it by) and as the rest
  // state of the Appearance controls (primitives, which stores the first theme). They match
  // when that theme is Dark, the plain page's default.
  ["appearance--you-rest-en", "you--sample"],
  // The followed row under the pointer (bar.capture.ts) and the same room at rest
  // (samples.capture.ts): in Dark the followed row already wears the hover's background.
  ["room--sample-one", "bar--hover-followed"],
  // An invite the instance refuses shows Nothing here, as a stranger's address does: shot
  // on its own so the invite's failure is in the evidence. They match where the two
  // servers draw the same pixels (Dark).
  ["invite--refused", "nothing-here--stranger"],
  // Two frames of the bar a second apart under reduced motion (bar.capture.ts): nothing
  // moves, the first phase of each blink held, which is also what the room at rest
  // (samples.capture.ts, animations frozen at their start) shows.
  ["bar--reduced-motion", "bar--reduced-motion-1s", "room--sample-three"],
  // A frame of the blink in real time (bar.capture.ts) may land on the phase the room at
  // rest is frozen in; each alone may, but never both, since they are half a blink apart.
  ["room--sample-three", "bar--blink-now"],
  ["room--sample-three", "bar--blink-600ms"],
  // The reconnecting pill under reduced motion (journeys.capture.ts), two frames 450ms
  // apart: nothing moves, so they match each other and the pill shot with its animations
  // frozen at their start.
  ["room--reconnecting-pill", "room--reconnecting-pill-reduced-motion", "room--reconnecting-pill-reduced-motion-450ms"],
  // 30% into the CRT wipe (overlays.capture.ts) the chevrons have revealed nothing of the
  // overlay yet: opening the owner page and opening You both show the same room under the
  // same chevrons, the menu and its tooltip already gone.
  ["wipe--owner-opens-start", "wipe--you-opens-start"],
  // Add a set here only for a pair that is identical on purpose, with a comment saying why;
  // where one script's shot adds nothing, drop it instead.
];

/**
 * Pairs identical on purpose in one theme only, keyed by the theme. A group passes when
 * every shot in it is of a theme whose list has a set holding all its states.
 */
export const ALLOWED_IN_THEME: Readonly<Record<string, readonly (readonly string[])[]>> = {
  // Persona 4's owner page and "You" fill the window, opaque (Design Bible §7, Overlays),
  // so the page they were opened over never shows: over the rooms list or over a room,
  // they are the same picture.
  persona4: [
    ["owner--people", "owner--people-over-list"],
    ["you--owner", "you--over-list"],
    // Under reduced motion no wipe plays, so the owner page is at once what it settles to
    // with one (overlays.capture.ts).
    ["wipe--owner-opens-settled", "wipe--reduced-motion"],
    // And People's rows, reached from Invites under reduced motion, arrive at once, with
    // the band's labels already in their places: the same page as opened there.
    ["owner--p4-stagger-reduced-motion", "wipe--reduced-motion"],
    // The same for "You": settled after its wipe, opened under reduced motion, and at rest.
    ["wipe--you-opens-settled", "wipe--you-opens-reduced-motion", "you--p4"],
  ],
};

/** The theme a shot is in: the `<theme>` of `.<theme>.<width>x<height>.png`. */
export function themeOf(file: string): string | undefined {
  return /\.([a-z0-9-]+)\.\d+x\d+\.png$/.exec(file)?.[1];
}

/** The state a shot shows: its name without `.<theme>.<width>x<height>.png`. */
export function stateOf(file: string): string {
  return file.replace(/\.(?:[a-z0-9-]+)\.\d+x\d+\.png$/, "").replace(/\.png$/, "");
}

export interface Group {
  hash: string;
  files: string[];
  /** The distinct states among `files`. */
  states: string[];
  /** Whether those states are one the allowlist (or being one state alone) accepts. */
  expected: boolean;
}

/**
 * Every set of two or more byte-identical PNGs directly in `dir`, largest set first. With
 * `since` (ms since the epoch), only the PNGs written from then on: a capture writes into
 * a folder that may still hold an earlier run's shots, of states it no longer takes.
 */
export function duplicateGroups(dir: string, since = 0): Group[] {
  const byHash = new Map<string, string[]>();
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".png")).sort()) {
    if (since && statSync(join(dir, file)).mtimeMs < since) continue;
    const hash = createHash("sha256").update(readFileSync(join(dir, file))).digest("hex");
    byHash.set(hash, [...(byHash.get(hash) ?? []), file]);
  }
  return [...byHash]
    .filter(([, files]) => files.length > 1)
    .map(([hash, files]) => {
      const states = [...new Set(files.map(stateOf))];
      const allowedIn = (sets: readonly (readonly string[])[] = []) => sets.some((set) => states.every((state) => set.includes(state)));
      const expected =
        states.length === 1 || allowedIn(ALLOWED) || files.every((file) => allowedIn(ALLOWED_IN_THEME[themeOf(file) ?? ""]));
      return { hash, files, states, expected };
    })
    .sort((a, b) => b.files.length - a.files.length);
}

/** The groups that should not exist, as lines for a failure message. */
export function describe(groups: readonly Group[]): string {
  return groups
    .map((group) => `  ${group.hash.slice(0, 10)}: ${group.states.join(" = ")}\n${group.files.map((file) => `    ${file}`).join("\n")}`)
    .join("\n");
}
