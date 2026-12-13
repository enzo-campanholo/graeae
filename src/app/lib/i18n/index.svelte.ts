// Active UI language, detected from the browser by default and optionally pinned on the
// "You" page (kept on this device). index.html sets `<html lang>` before the first paint;
// this keeps it in sync afterwards and exposes reactive messages via `t()`.

import { readStored, writeStored } from "../stored.ts";
import { catalogs } from "./catalogs.ts";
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
export { textOf } from "./parts.ts";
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

  /** The active locale's message catalog. */
  readonly messages: Messages = $derived(catalogs[this.locale]);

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
