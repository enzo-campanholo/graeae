# 05: Subtle Persona 4 copy overrides in English and Brazilian Portuguese

**What to build:** Layer strongly typed Subtle P4-flavored UI copy overrides onto the English and Brazilian Portuguese message catalogs when Persona 4 is active — e.g., "Channels", "On Air" / "Off Air", "No signal yet.", "Broadcast screen", "Tuning signal…", "Party" and natural Brazilian Portuguese equivalents — paired with purely visual (`aria-hidden`) broadcast stamps (`ON AIR`, `CH-01`, `TV`, `SYSTEM`). Switching theme or language updates copy live in one step and restores baseline glossary copy cleanly outside Persona 4.

Spec: [Subtle P4-flavored copy and localization](../spec.md#subtle-p4-flavored-copy-and-localization), [Subtle P4-flavored copy and i18n](../spec.md#subtle-p4-flavored-copy-and-i18n-respecting-adr-0006).

Blocked by: 03

Status: ready-for-agent

- [ ] Subtle P4-flavored copy overrides are implemented as strongly typed overlays over the existing English and Brazilian Portuguese catalogs with zero new i18n dependencies (respecting ADR 0006)
- [ ] Switching to Persona 4 updates visible UI copy live in both English and Brazilian Portuguese, and switching language while Persona 4 is active updates to the matching locale's Persona 4 copy immediately
- [ ] Switching back to Dark, Light, or Match system restores exact baseline copy with zero leakage into default modes
- [ ] Purely decorative broadcast stamps (`ON AIR`, `CH-01`, `TV`, `SYSTEM`) are marked `aria-hidden` and appear only while Persona 4 is active
- [ ] Server-stored room names and member display names remain untouched
- [ ] Vitest unit tests cover parameterized and pluralized Persona 4 catalog formatting in both `en` and `pt-BR`, and Seam 2 browser tests verify bilingual live switching between default and Persona 4 copy; typecheck, lint, and all existing tests pass
