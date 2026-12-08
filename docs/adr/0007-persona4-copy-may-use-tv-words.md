# Persona 4's copy may use the television words its spec names

Status: accepted (2026-12-08).

`PRODUCT.md` holds the app's words to `GLOSSARY.md` and never lets it say channel. The Persona 4 appearance is a television, and its spec asks for copy in that voice (`.scratch/persona4-theme/spec.md`, §Solution and story 43): "Channels", "On Air" / "Off Air", "No signal yet.", "Broadcast screen", "Tuning signal…" and "Party", with their Brazilian Portuguese counterparts. These words may appear in the Persona 4 rewordings and nowhere else: `src/app/lib/i18n/persona4/en.ts` and `pt-BR.ts`, which `reword.ts` lays over the catalogs while Persona 4 is the appearance.

They are presentation, not domain terms. A room stays a room in the code, the API, the logs, the glossary and every other appearance; Dark, Light and Follow system read the glossary's words exactly. A rewording may only reword a message the base catalog already has, and where meaning matters (a share, a room, access) it keeps the glossary's word.

## Considered options

- **Hold Persona 4 to the glossary too.** Rejected: the spec's acceptance asks for the broadcast voice, and without it the theme is only a palette.
- **Add the television words to `GLOSSARY.md` as synonyms.** Rejected: the glossary names the domain once, and a second name for a room would leak into code and other appearances.

## Consequences

- `GLOSSARY.md` is unchanged: no term is added, and its _Avoid_ lists still bind the code and every other appearance.
- A television word outside `src/app/lib/i18n/persona4/` is a bug, as before.
- The Persona 4 journeys check both sides: the broadcast words under Persona 4, the glossary's under every other appearance (`test/browser/persona4-copy.spec.ts`).
