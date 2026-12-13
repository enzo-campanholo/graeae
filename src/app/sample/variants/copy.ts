// Phase 10's variants (throwaway): the few words a variant says that the app does not yet,
// in both languages. The one promoted moves its words into `$lib/i18n/en.ts` and `pt-BR.ts`.

import { language } from "$lib/i18n/index.svelte.js";

const words = {
  en: {
    /** The one slot's switcher, between your two live shares. */
    yourShares: "Your shares",
    /** After a share's name in the switcher, while the share not shown has notes. */
    withNotes: "with notes",
  },
  "pt-BR": {
    yourShares: "Seus compartilhamentos",
    withNotes: "com avisos",
  },
} as const;

export const copy = () => words[language.locale];
