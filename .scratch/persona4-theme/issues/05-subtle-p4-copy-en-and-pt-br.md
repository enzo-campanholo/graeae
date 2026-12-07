# 05: Subtle Persona 4 copy overrides in English and Brazilian Portuguese

**What to build:** Layer strongly typed Subtle P4-flavored UI copy overrides onto the English and Brazilian Portuguese message catalogs when Persona 4 is active — e.g., "Channels", "On Air" / "Off Air", "No signal yet.", "Broadcast screen", "Tuning signal…", "Party" and natural Brazilian Portuguese equivalents — paired with purely visual (`aria-hidden`) broadcast stamps (`ON AIR`, `CH-01`, `TV`, `SYSTEM`). Switching theme or language updates copy live in one step and restores baseline glossary copy cleanly outside Persona 4.

Spec: [Subtle P4-flavored copy and localization](../spec.md#subtle-p4-flavored-copy-and-localization), [Subtle P4-flavored copy and i18n](../spec.md#subtle-p4-flavored-copy-and-i18n-respecting-adr-0006).

Blocked by: 03

Status: resolved

- [x] Subtle P4-flavored copy overrides are implemented as strongly typed overlays over the existing English and Brazilian Portuguese catalogs with zero new i18n dependencies (respecting ADR 0006)
- [x] Switching to Persona 4 updates visible UI copy live in both English and Brazilian Portuguese, and switching language while Persona 4 is active updates to the matching locale's Persona 4 copy immediately
- [x] Switching back to Dark, Light, or Match system restores exact baseline copy with zero leakage into default modes
- [x] Purely decorative broadcast stamps (`ON AIR`, `CH-01`, `TV`, `SYSTEM`) are marked `aria-hidden` and appear only while Persona 4 is active
- [x] Server-stored room names and member display names remain untouched
- [x] Vitest unit tests cover parameterized and pluralized Persona 4 catalog formatting in both `en` and `pt-BR`, and Seam 2 browser tests verify bilingual live switching between default and Persona 4 copy; typecheck, lint, and all existing tests pass

## Comments

**What changed.**

- `src/app/lib/i18n/reword.ts`: `Rewording<T>`, a sparse, typed copy of `Messages` (each message keeps its own type: a string for a string, the same parameters for a function), and `reword(base, rewording)`, which lays it over a catalog. Plain TypeScript, no new dependency (ADR 0006).
- `src/app/lib/i18n/persona4/en.ts` and `pt-BR.ts`: Persona 4's copy. Rooms become Channels / Canais, with "N shares on air" / "N transmissões no ar"; the bar's Here becomes Party / Equipe; Share screen and Share webcam become Broadcast screen / Transmitir tela and Broadcast webcam / Transmitir webcam; Starting… becomes Tuning signal… / Sintonizando…; live shares are "on air" / "no ar"; the hand-over title, "No signal yet." / "Sem sinal ainda." and "is off air for now." / "está fora do ar agora." change too.
- `catalogs.ts`: `catalogFor(locale, { persona4 })` returns each locale with its rewording laid over it, built once at load. Outside Persona 4 it returns the baseline catalog object itself. `t()` derives from `language.locale` and `theme.persona4`, so changing the appearance or the language rewords the page in one step.
- `Stamp.svelte` and `themes/persona4/stamps.css`: an `aria-hidden` plate that renders nothing outside Persona 4. CH-01… numbers the room list, TV sits over the empty stage's heading, OFF AIR over the used-up budget, ON AIR leads your own share's caption until Stop, and SYSTEM sits beside the You heading.
- Room names and display names are data and never go through the catalog. They are untouched, and a unit test and the journey both check this.

**How it was checked.**

- `test/persona4-copy.test.ts` (Vitest) covers both locales: the reworded strings, one and many shares on air, names and share kinds filled into sentences, untouched messages and names, the baseline catalog itself outside Persona 4, and no exclamation marks.
- `test/browser/persona4-copy.spec.ts` (Seam 2) switches Dark → Persona 4 → pt-BR → Light and back live. It checks the copy in each step, that stamps are `aria-hidden` and present only under Persona 4, and that the default themes show the glossary's copy with no stamps. `persona4.spec.ts`'s reload check now looks for "Broadcast screen".
- `pnpm typecheck` and `pnpm lint` are clean. One full `pnpm test` gave 597/597 Vitest (41 files) and 88/88 Playwright, `moves.spec` included, so no failure remained to compare with the tip.
- Default themes: `pnpm capture` (samples and primitives projects, dark and light, both sizes, en and pt-BR) on the tip c6b6404 (`p4-05-tip2`) and on this branch (`p4-05-branch2`, against the tip). All 112 shots are byte-identical. Match system resolves to one of these two, so Dark, Light and Match system read and look exactly as before. The journeys project was left out; it stalls at `journeys.capture.ts:120` on the tip too.
- Persona 4 shots of the copy and stamps in en and pt-BR (rooms, the room with your own share, the empty stage, You): `~/.t3/persona4-work/05/`.

**Deploy.** This ticket is not deployed by itself: the deploy happens once, on the integration branch `feat/persona4-theme`, at the end of the Persona 4 work.

**For later tickets.**

- To add a Persona 4 copy override, add the key to both `persona4/en.ts` and `persona4/pt-BR.ts`, under the same path it has in `Messages`. `Rewording<Messages>` makes it fail to compile if the type differs. Add an assertion to `test/persona4-copy.test.ts`.
- To add a stamp, put `<Stamp text="…" tone?="on-air|off-air" class?="…" />` beside the words it decorates. It needs no Persona 4 guard and no `aria-hidden` of its own. New plate tones go in `stamps.css`.
- Nit for 10: the CH stamps vary by about 2px in width (CH-01 is narrower, because the mono "1" is narrower despite `tabular-nums`), so room names on the list sit about 2px out of line. Give the channel stamp a fixed width if 10's capture pass agrees.
