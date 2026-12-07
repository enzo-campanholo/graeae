// The appearance, chosen on the "You" page or the avatar menu and kept on this device:
// dark, light, following the system, or Persona 4. index.html applies the stored choice
// before the first paint; this keeps it applied afterwards.
//
// Dark, light and the system's choice are the grey ones, switched by the `.dark` class
// on the root. Persona 4 is a theme of its own: `data-theme="persona4"` on the root and
// no `.dark` (it sets its own `color-scheme`). Its styles live in `src/app/themes/persona4/`
// and key off that attribute; a component that must render differently reads
// `theme.persona4`.

import { readStored, writeStored } from "./stored.ts";

export type Theme = "dark" | "light" | "system" | "persona4";

const KEY = "graeae:theme";
const systemLight = matchMedia("(prefers-color-scheme: light)");

function stored(): Theme {
  const value = readStored(KEY);
  return value === "light" || value === "system" || value === "persona4" ? value : "dark";
}

class ThemeChoice {
  current = $state<Theme>(stored());

  /** Whether Persona 4 is the appearance, for the few components that change their markup with it. */
  get persona4() {
    return this.current === "persona4";
  }

  set(theme: Theme) {
    this.current = theme;
    writeStored(KEY, theme);
    apply();
  }
}

export const theme = new ThemeChoice();

function apply() {
  const root = document.documentElement;
  const persona4 = theme.current === "persona4";
  const light = theme.current === "light" || (theme.current === "system" && systemLight.matches);
  if (persona4) root.dataset.theme = "persona4";
  else delete root.dataset.theme;
  root.classList.toggle("dark", !persona4 && !light);
}

systemLight.addEventListener("change", apply);

/** The theme values, as the "You" page and the avatar menu offer them. Labels come from `t().you.appearance.options`. */
export const THEME_VALUES: readonly Theme[] = ["dark", "light", "system", "persona4"];
