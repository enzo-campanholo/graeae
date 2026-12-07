// Registry of every locale's message catalog, and of each with Persona 4's copy over it.

import { en } from "./en.ts";
import type { Locale } from "./locale.ts";
import { persona4En } from "./persona4/en.ts";
import { persona4PtBR } from "./persona4/pt-BR.ts";
import { ptBR } from "./pt-BR.ts";
import { reword } from "./reword.ts";
import type { Messages } from "./types.ts";

export const catalogs: Record<Locale, Messages> = {
  en,
  "pt-BR": ptBR,
};

/** Each locale with Persona 4's rewording laid over it, made once. */
const persona4Catalogs: Record<Locale, Messages> = {
  en: reword(en, persona4En),
  "pt-BR": reword(ptBR, persona4PtBR),
};

/**
 * The catalog a page reads: the locale's own, or under Persona 4 that catalog with
 * Persona 4's copy over it. Outside Persona 4 it is the baseline catalog itself.
 */
export function catalogFor(locale: Locale, { persona4 }: { persona4: boolean }): Messages {
  return persona4 ? persona4Catalogs[locale] : catalogs[locale];
}
