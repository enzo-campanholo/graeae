// One element shown fullscreen, a share's picture on the stage: over the whole screen, or, in a
// browser with no fullscreen for elements, filling the window (`fullscreenBy`). Which of the
// two it is stays in here; the tile asks only whether it is on, and draws `fillsWindow`.

import type { Attachment } from "svelte/attachments";
import { fullscreenBy } from "./abilities.svelte.ts";

/** The element shown fullscreen, if any: the screen and the window each have room for one. */
let shown = $state.raw<HTMLElement | null>(null);

/** Whether a picture is fullscreen, over the rest of the page. */
export const pictureFullscreen = () => shown !== null;

/** `element` is fullscreen, or no more: another that came on meanwhile stays so. */
function show(element: HTMLElement, on: boolean) {
  if (on) shown = element;
  else if (shown === element) shown = null;
}

export class Fullscreen {
  /** Whether this browser has either. */
  readonly offered = fullscreenBy !== null;
  readonly on = $derived.by(() => shown !== null && shown === this.#element);
  /** On, by filling the window. */
  readonly fillsWindow = $derived(this.on && fullscreenBy === "window");

  #element = $state.raw<HTMLElement | null>(null);

  /** Goes on the element shown. */
  readonly target: Attachment<HTMLElement> = (element) => {
    this.#element = element;
    const stop = fullscreenBy === "window" ? this.#leaveAsScreenDoes(element) : this.#followScreen(element);
    return () => {
      stop();
      show(element, false);
      this.#element = null;
    };
  };

  /** Fills the screen or the window with the element, or gives it back if the element already has it. */
  readonly toggle = () => {
    if (!this.#element) return;
    if (fullscreenBy === "window") this.#fillWindow(this.#element, !this.on);
    else if (fullscreenBy === "screen") {
      const change = this.on ? document.exitFullscreen() : this.#element.requestFullscreen();
      // A browser that refuses (no user gesture, or not allowed) leaves the picture as it was.
      change.catch(() => {});
    }
  };

  /** `on` as the browser has it, however fullscreen was left. */
  #followScreen(element: HTMLElement): () => void {
    const onchange = () => show(element, document.fullscreenElement === element);
    document.addEventListener("fullscreenchange", onchange);
    return () => document.removeEventListener("fullscreenchange", onchange);
  }

  /**
   * What the browser does for a real fullscreen: Escape leaves it, before anything else hears
   * the key, and so does the focus going to anything it covers.
   */
  #leaveAsScreenDoes(element: HTMLElement): () => void {
    const onkeydown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !this.on) return;
      event.preventDefault();
      event.stopPropagation();
      this.#fillWindow(element, false);
    };
    const onfocusin = (event: FocusEvent) => {
      if (!this.on || !(event.target instanceof Node)) return;
      // A tap on the picture itself puts the focus on the stage around it.
      if (!element.contains(event.target) && !event.target.contains(element)) this.#fillWindow(element, false);
    };
    window.addEventListener("keydown", onkeydown, { capture: true });
    document.addEventListener("focusin", onfocusin);
    return () => {
      window.removeEventListener("keydown", onkeydown, { capture: true });
      document.removeEventListener("focusin", onfocusin);
    };
  }

  /**
   * Fills the window with the element as a manual popover, or puts it back. A popover is drawn
   * over the page and measured from the window, whatever holds it (the grid's scroll, its fade
   * and its container among them), without moving in the document, so its video plays on. It is
   * one only while it fills the window: an element with the attribute is hidden until shown.
   */
  #fillWindow(element: HTMLElement, fill: boolean) {
    if (fill) {
      element.popover = "manual";
      element.showPopover();
    } else {
      element.hidePopover();
      element.popover = null;
    }
    show(element, fill);
  }
}
