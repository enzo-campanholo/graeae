// Whether the latest press was a key rather than a pointer. A panel that takes the focus as it
// opens comes at once when a key opened it, so its first focus ring is whole from the first
// frame rather than fading in with it; under a pointer it arrives as usual.

let key = false;
window.addEventListener("keydown", () => (key = true), { capture: true });
window.addEventListener("pointerdown", () => (key = false), { capture: true });

/** Whether the latest press was a key. */
export function pressedByKey(): boolean {
  return key;
}
