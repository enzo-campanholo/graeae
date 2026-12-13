// A sentence with a value set apart, as parts. Each locale writes the whole sentence and
// puts its `{slots}` where its own word order wants them, so no page glues halves together.

import type { Part } from "./types.ts";

/**
 * `sentence` with each `{key}` replaced by its value: string values are set apart
 * (`strong: true`), `Part[]` values are spliced in as-is, and the words around them stay plain.
 */
export function fill(sentence: string, values: Readonly<Record<string, string | readonly Part[]>>): Part[] {
  const parts: Part[] = [];
  for (const piece of sentence.split(/(\{\w+\})/)) {
    if (piece === "") continue;
    const key = /^\{(\w+)\}$/.exec(piece)?.[1];
    const value = key !== undefined && Object.hasOwn(values, key) ? values[key] : undefined;
    if (value === undefined) parts.push({ text: piece, strong: false });
    else if (typeof value === "string") parts.push({ text: value, strong: true });
    else parts.push(...value);
  }
  return parts;
}

/** A plain, non-strong single-part value for splicing into `fill()`. */
export function plain(text: string): Part[] {
  return [{ text, strong: false }];
}

/** The sentence as plain text, for a name or a `title` that cannot hold `<bdi>`. */
export function textOf(parts: readonly Part[]): string {
  return parts.map((part) => part.text).join("");
}
