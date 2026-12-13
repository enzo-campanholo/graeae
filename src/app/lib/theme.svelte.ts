// Dark or light, chosen on the "You" page and kept on this device. index.html applies
// the stored choice before the first paint; this keeps it applied afterwards.

import { readStored, writeStored } from "./stored.ts";

export type Theme = "dark" | "light" | "system";

const KEY = "graeae:theme";
const systemLight = matchMedia("(prefers-color-scheme: light)");

function stored(): Theme {
  const value = readStored(KEY);
  return value === "light" || value === "system" ? value : "dark";
}

class ThemeChoice {
  current = $state<Theme>(stored());

  set(theme: Theme) {
    this.current = theme;
    writeStored(KEY, theme);
    apply();
  }
}

export const theme = new ThemeChoice();

// With every transition held off (`switching-theme` in app.css): the new colours are
// worked out while it holds, and it lets go two frames later, once they are painted.
function apply() {
  const root = document.documentElement;
  const light = theme.current === "light" || (theme.current === "system" && systemLight.matches);
  root.classList.add("switching-theme");
  root.classList.toggle("dark", !light);
  void document.body.offsetHeight;
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("switching-theme")));
}

// The device's own scheme matters only to a choice that follows it.
systemLight.addEventListener("change", () => {
  if (theme.current === "system") apply();
});

/** The theme values, as the "You" page and the avatar menu offer them. Labels come from `t().you.appearance.options`. */
export const THEME_VALUES: readonly Theme[] = ["dark", "light", "system"];
