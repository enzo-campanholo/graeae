// Registry of every locale's message catalog.

import { en } from "./en.ts";
import type { Locale } from "./locale.ts";
import { ptBR } from "./pt-BR.ts";
import type { Messages } from "./types.ts";

export const catalogs: Record<Locale, Messages> = {
  en,
  "pt-BR": ptBR,
};
