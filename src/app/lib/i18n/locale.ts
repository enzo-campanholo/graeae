// Supported locales and how the browser's language preferences resolve to one.
// Pure TypeScript with no DOM dependency, so tests and tools can import it directly.

export const LOCALES = ["en", "pt-BR"] as const;
export type Locale = (typeof LOCALES)[number];

/** What the "You" page stores: follow the browser, or pin a supported locale. */
export type LanguageChoice = "system" | Locale;

export const DEFAULT_LOCALE: Locale = "en";

/** Endonyms for each locale, never translated so anyone can always find their own language. */
export const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  "pt-BR": "Português (Brasil)",
};

export const LANGUAGE_STORAGE_KEY = "graeae:language";

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "pt-BR";
}

export function isLanguageChoice(value: unknown): value is LanguageChoice {
  return value === "system" || isLocale(value);
}

/**
 * Picks the first supported locale from a browser's preference list (`navigator.languages`
 * or `[navigator.language]`), matching base language tags (e.g. `pt`, `pt-BR`, `pt-PT` -> `pt-BR`;
 * `en`, `en-US`, `en-GB` -> `en`). Falls back to English when none match.
 */
export function resolveLocale(preferred: readonly (string | null | undefined)[]): Locale {
  for (const raw of preferred) {
    if (!raw) continue;
    const tag = raw.trim().toLowerCase().replaceAll("_", "-");
    if (!tag) continue;
    const base = tag.split("-")[0];
    if (base === "pt") return "pt-BR";
    if (base === "en") return "en";
  }
  return DEFAULT_LOCALE;
}
