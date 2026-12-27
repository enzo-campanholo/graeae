// Whether the member has been still for a while over a picture shown fullscreen: no movement of
// the pointer and no key. The tile then takes its controls and the pointer off the picture.

/** How long a picture's controls stay without a movement, a key or, under a touch, a press on one. */
export const STILL_MS = 3_000;

export class Stillness {
  still = $state(false);

  /** Counts from now, until the function it gives is called. */
  watch(): () => void {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stir = () => {
      this.still = false;
      clearTimeout(timer);
      timer = setTimeout(() => (this.still = true), STILL_MS);
    };
    // Only a move that goes somewhere: a browser may send one of a pointer that lies still, as
    // what is under it changes, and taking the pointer away is such a change.
    let at: string | null = null;
    const onpointermove = (event: PointerEvent) => {
      const to = `${event.screenX},${event.screenY}`;
      if (to === at) return;
      at = to;
      stir();
    };
    stir();
    // Captured, as a key the picture itself answers goes no further.
    const options = { capture: true };
    window.addEventListener("pointermove", onpointermove, options);
    for (const type of ["pointerdown", "pointerup", "keydown"]) window.addEventListener(type, stir, options);
    return () => {
      clearTimeout(timer);
      this.still = false;
      window.removeEventListener("pointermove", onpointermove, options);
      for (const type of ["pointerdown", "pointerup", "keydown"]) window.removeEventListener(type, stir, options);
    };
  }
}
