// Whether the room's one-key shortcuts ("[" folds the bar, "S" shares a screen, Space opens the
// dino game) are on, chosen on the "You" page and kept on this device. On unless turned off: a
// speech-input user whose words can land as single letters, or anyone who presses keys by
// accident, turns them off (WCAG 2.1.4), and then no key does anything and none is named.

import { readStored, writeStored } from "./stored.ts";

const KEY = "graeae:shortcuts";

class ShortcutsChoice {
  on = $state(readStored(KEY) !== "off");

  set(on: boolean) {
    this.on = on;
    writeStored(KEY, on ? "on" : "off");
  }
}

export const keyShortcuts = new ShortcutsChoice();
