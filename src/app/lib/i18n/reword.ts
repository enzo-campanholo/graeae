// A theme's rewording of a catalog: a sparse copy of `Messages` naming only the messages
// it changes, each with the same type as the one it replaces (a string for a string, the
// same parameters for a function). Pure TypeScript, so tests import it directly.

/** Any message of `T` may be replaced, keeping its type; groups may be given in part. */
export type Rewording<T> = {
  readonly [K in keyof T]?: T[K] extends (...args: never[]) => unknown
    ? T[K]
    : T[K] extends object
      ? Rewording<T[K]>
      : T[K];
};

/** `base` with `rewording`'s messages in place of its own, everything else as it was. */
export function reword<T extends object>(base: T, rewording: Rewording<T>): T {
  const original = base as Record<string, unknown>;
  const result: Record<string, unknown> = { ...original };
  for (const [key, value] of Object.entries(rewording)) {
    const under = original[key];
    const group = typeof value === "object" && value !== null && typeof under === "object" && under !== null;
    result[key] = group ? reword(under, value as Rewording<object>) : value;
  }
  return result as T;
}
