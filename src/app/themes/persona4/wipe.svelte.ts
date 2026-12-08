// Persona 4's CRT channel-switch wipe (Design Bible §5): nested chevrons sweep the screen
// left to right with a burst of Midnight Channel static behind them, as "You" or the
// owner page opens, an owner section changes, or a room comes in. It is a picture over
// the app and nothing more: one fixed layer that takes no pointer, mounted as the move
// starts and gone once its 240ms sweep ends. Nothing waits for it, the surface under it
// renders and takes the focus at once, and under reduced motion it never mounts.
//
// `channelSwitch` asks for one; `CrtWipe.svelte`, mounted once by the app, draws it.

import { theme } from "$lib/theme.svelte.js";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

/** "enter": a surface opens, and the overlay it opens in is revealed behind the chevrons. "swap": only the chevrons and static, over what stays. */
export type WipeKind = "enter" | "swap";

class Wipe {
  /** The wipe on screen, a new `id` for each, or none. */
  current = $state<{ id: number; kind: WipeKind } | null>(null);
  #made = 0;

  play(kind: WipeKind) {
    this.current = { id: ++this.#made, kind };
  }

  /** The wipe `id` is done; a later one stays. */
  end(id: number) {
    if (this.current?.id === id) this.current = null;
  }
}

export const wipe = new Wipe();

/** Plays the wipe, under Persona 4 and full motion only. Returns whether it plays, for a surface that reveals itself behind it. */
export function channelSwitch(kind: WipeKind): boolean {
  if (!theme.persona4 || reducedMotion.matches) return false;
  wipe.play(kind);
  return true;
}
