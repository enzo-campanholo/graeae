// Active UI language, detected from the browser by default and optionally pinned on the
// "You" page (kept on this device). index.html sets `<html lang>` before the first paint;
// this keeps it in sync afterwards and exposes reactive messages via `t()`. Under the
// Persona 4 appearance those messages carry Persona 4's copy (`./persona4/`), so a
// change of appearance or of language rewords the page in one step.

import { readStored, writeStored } from "../stored.ts";
import { theme } from "../theme.svelte.ts";
import { catalogFor } from "./catalogs.ts";
import {
  isLanguageChoice,
  LANGUAGE_STORAGE_KEY,
  LOCALE_NAMES,
  LOCALES,
  resolveLocale,
  type LanguageChoice,
  type Locale,
} from "./locale.ts";
import type { Messages } from "./types.ts";

export { LOCALE_NAMES, LOCALES, type LanguageChoice, type Locale };
export type { Messages, Part, RemovalShareGroup } from "./types.ts";

function storedChoice(): LanguageChoice {
  const value = readStored(LANGUAGE_STORAGE_KEY);
  return isLanguageChoice(value) ? value : "system";
}

function browserLocale(): Locale {
  const list = navigator.languages?.length ? navigator.languages : [navigator.language];
  return resolveLocale(list);
}

function applyLang(locale: Locale) {
  document.documentElement.lang = locale;
}

class LanguageState {
  /** What is selected on the "You" page: follow the browser ("system"), or a pinned locale. */
  choice = $state<LanguageChoice>(storedChoice());
  private browser = $state<Locale>(browserLocale());

  /** The resolved locale currently displayed. */
  readonly locale: Locale = $derived(this.choice === "system" ? this.browser : this.choice);

  /** The active locale's message catalog, with Persona 4's copy over it under that appearance. */
  readonly messages: Messages = $derived(catalogFor(this.locale, { persona4: theme.persona4 }));

  constructor() {
    applyLang(this.locale);
    window.addEventListener("languagechange", () => {
      this.browser = browserLocale();
      if (this.choice === "system") applyLang(this.browser);
    });
  }

  set(choice: LanguageChoice) {
    this.choice = choice;
    writeStored(LANGUAGE_STORAGE_KEY, choice);
    applyLang(this.locale);
  }
}

export const language = new LanguageState();

/** The active locale's message catalog, tracked reactively by Svelte 5 runes. */
export function t(): Messages {
  return language.messages;
}

/** The choices offered on the "You" page: browser default first, then each locale in its own name. */
export const LANGUAGE_CHOICES: readonly LanguageChoice[] = ["system", ...LOCALES];
