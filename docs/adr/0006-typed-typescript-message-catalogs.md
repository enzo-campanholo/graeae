# Typed TypeScript message catalogs for UI translations

Status: accepted (2026-12-02).

graeae translates its front end with one typed TypeScript catalog per locale under `src/app/lib/i18n/` (`en.ts`, `pt-BR.ts`) implementing a shared `Messages` interface (`types.ts`), paired with a small Svelte 5 `$state` store (`index.svelte.ts`). The active locale is resolved from `navigator.languages` (falling back to `navigator.language` and then English) by default, and can be pinned per device on the "You" page (`localStorage` key `graeae:language`), mirroring how appearance works in `theme.svelte.ts`. `index.html` sets `<html lang>` before first paint.

All UI copy lives in `src/app/` (~200–250 messages). Server-created defaults (`"First room"`, `"Owner"` in `src/instance/people.ts`) are editable instance data stored in SQLite, not UI chrome, and stay untouched.

## Considered options

- **Paraglide JS (`@inlang/paraglide-js`) with JSON catalogs.** Standard JSON files compiled at build time into tree-shakeable functions. Rejected for now because it adds a Vite plugin and generated code directory alongside the Cloudflare Vite plugin, Vitest, and `svelte-check`; several of graeae's messages require structured parts (`watchersLine` returning `Part[]`) or multi-clause grammatical agreement (`removal.ts`, Portuguese contractions across `ShareKind`) that would still have to live in custom TypeScript helpers outside JSON; and live switching in Svelte 5 needs extra reactive plumbing.
- **Runtime i18n library (`svelte-i18n`, `i18next`).** Rejected because it adds runtime overhead and string-keyed lookups with weaker refactoring, and `svelte-i18n` targets Svelte 3/4 stores rather than Svelte 5 runes.

## Consequences

- **Zero new dependencies and zero build plugins.** Adding or changing a key is checked across every locale by `pnpm typecheck` (`tsc` and `svelte-check`), and IDE rename / find-references works across `.svelte` and `.ts` files.
- **One place per locale for grammar and formatting.** Shared helpers (`words.ts`, `share.ts`, `removal.ts`) delegate to the active catalog rather than branching on locale codes, so adding another language means adding one catalog file that satisfies `Messages` and registering it in `locale.ts`, `catalogs.ts`, and `index.html`.
- **Both catalogs bundle together** (~3 KB gzipped for two languages), avoiding any flash of untranslated text on load.
- **Playwright and capture configs pin `locale: "en-US"`** so existing journeys remain host-independent; dedicated tests cover `pt-BR` detection, formatting, and live switching.
- **Worth revisiting** if graeae grows to many languages (at which point dynamic `import()` per locale can split the bundle without changing the `Messages` shape) or brings in non-developer translators who need a JSON/PO workflow.
