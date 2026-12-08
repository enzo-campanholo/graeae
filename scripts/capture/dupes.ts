// Byte-identical shots in a capture folder. Two shots of the same state may match across
// themes, but two shots of different states (`<surface>--<state>`) should not: one of them
// was taken before its state was reached. Used by the contact sheet, which fails the
// capture on them, and by `pnpm pixels dupes`. Pure node, no image library: equal bytes
// are equal pictures.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Known intentional pairs: states that are meant to look the same, each listed with why.
 * A group of identical shots passes when every state in it is in one of these sets.
 */
export const ALLOWED: readonly (readonly string[])[] = [
  // The same page, shot by two scripts: the "You" dialog at rest (samples and primitives).
  ["appearance--you-rest-en", "you--sample"],
  // The same page again: the room's busy sample, shot by samples and by the avatars' shot (marks).
  ["persona4-avatars--room", "room--sample-busy"],
  // Dark's ground and ink are the same colour, so the specimen looks the same on either
  // (Light and Persona 4 differ, and are not listed as a pair of states).
  ["primitives--field-en", "primitives--ink-en"],
  ["primitives--field-pt-BR", "primitives--ink-pt-BR"],
  // Add a set here only for a pair that is identical on purpose, with a comment saying why.
];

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

/** Every set of two or more byte-identical PNGs directly in `dir`, largest set first. */
export function duplicateGroups(dir: string, allowed = ALLOWED): Group[] {
  const byHash = new Map<string, string[]>();
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".png")).sort()) {
    const hash = createHash("sha256").update(readFileSync(join(dir, file))).digest("hex");
    byHash.set(hash, [...(byHash.get(hash) ?? []), file]);
  }
  return [...byHash]
    .filter(([, files]) => files.length > 1)
    .map(([hash, files]) => {
      const states = [...new Set(files.map(stateOf))];
      const expected = states.length === 1 || allowed.some((set) => states.every((state) => set.includes(state)));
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
