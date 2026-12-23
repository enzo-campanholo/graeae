// What this window, its pointer and the browser can do, each asked of the browser itself.
// Nothing in graeae asks which device or system it is on: a phone is a narrow window, a
// pointer that cannot hover, and whatever its browser has or lacks.

import { MediaQuery } from "svelte/reactivity";

/** Under 40rem (Tailwind's `max-sm`): the stage goes above the bar, and there is no rail. */
export const narrow = new MediaQuery("(width < 40rem)");
