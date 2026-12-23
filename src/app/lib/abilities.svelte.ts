// What this window, its pointer and the browser can do, each asked of the browser itself.
// Nothing in graeae asks which device or system it is on: a phone is a narrow window, a
// pointer that cannot hover, and whatever its browser has or lacks.

import { MediaQuery } from "svelte/reactivity";

/** Under 40rem (Tailwind's `max-sm`): the stage goes above the bar, and there is no rail. */
export const narrow = new MediaQuery("(width < 40rem)");

/** The pointer cannot hover, as on a touch screen: a tap brings up what a mouse's hover does. */
export const noHover = new MediaQuery("(hover: none)");

/** Whether the browser can capture a screen. No Android browser can, nor an iPhone's before iOS 27. */
export const capturesScreens = typeof (navigator.mediaDevices as MediaDevices | undefined)?.getDisplayMedia === "function";

/**
 * How a picture is shown alone: on the whole screen, or, where the browser has no fullscreen for
 * elements (an iPhone's), filling the window as a popover, which nothing on the page can clip.
 * Null in a browser with neither, where nothing is offered.
 */
export const fullscreenBy: "screen" | "window" | null =
  document.fullscreenEnabled === true && "requestFullscreen" in Element.prototype
    ? "screen"
    : "showPopover" in HTMLElement.prototype
      ? "window"
      : null;

/**
 * Whether a page can set a video's volume: an iPhone's browser keeps it at 1. Found out by
 * setting one on a spare video and reading it back, at once and again a moment later, since
 * from iOS 15 it reads back as set until the next tick.
 */
class VolumeAbility {
  settable = $state(true);

  constructor() {
    const spare = document.createElement("video");
    spare.volume = 0.5;
    const read = () => (this.settable = spare.volume === 0.5);
    if (read()) setTimeout(read);
  }
}
export const videoVolume = new VolumeAbility();
