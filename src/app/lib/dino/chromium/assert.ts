// Stands in for ./assert.js.
export function assert(value: unknown): asserts value {
  if (!value) throw new Error("The dino game reached a state it should not.");
}
