// A sentence with a value set apart, as parts. Each locale writes the whole sentence and
// puts its `{slots}` where its own word order wants them, so no page glues halves together.

import type { Part } from "./types.ts";

/** `sentence` with each `{key}` replaced by its value: the values set apart, the words around them not. */
export function fill(sentence: string, values: Readonly<Record<string, string>>): Part[] {
  return sentence
    .split(/(\{\w+\})/)
    .filter((piece) => piece !== "")
    .map((piece) => {
      const key = /^\{(\w+)\}$/.exec(piece)?.[1];
      const value = key !== undefined && Object.hasOwn(values, key) ? values[key] : undefined;
      return value === undefined ? { text: piece, strong: false } : { text: value, strong: true };
    });
}
