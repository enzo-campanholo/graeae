# 04: Swappable Persona 4 icons, broadcast mark, loading slot, and party-accent avatars

**What to build:** Replace all 30 app icons through a single typed icon wrapper that keeps the exact existing Lucide icons in default modes and renders a cohesive custom Persona 4 SVG icon set when Persona 4 is active. Alongside the icon set, deliver the Persona 4 television/broadcast brand mark and loading animation (preserving hold-back timing), dynamic Persona 4 favicon, and Persona 4 party-badge member avatars carrying deterministic colors from the Design Bible's 8-color Investigation Team palette for present members (desaturated for absent members).

Spec: [Aesthetic, typography, and icons](../spec.md#aesthetic-typography-and-icons), [Swappable icon, mark, and avatar layer](../spec.md#swappable-icon-mark-and-avatar-layer).

Blocked by: 01, 03

Status: ready-for-agent

- [x] All 30 unique UI icons across the app render through a single typed icon wrapper, preserving existing Lucide icons identically in Dark, Light, and Match system
- [x] In Persona 4 mode, all 30 icons render custom Persona 4–styled SVG graphics that follow `currentColor` and clearly express hover, pressed, watching, reconnecting, warning, destructive, and disabled states
- [x] The brand mark and loading slot render a Persona 4 television/broadcast motif in Persona 4 mode while keeping loading hold-back timing, `role="status"`, and reduced-motion compliance intact
- [x] The browser tab favicon updates to reflect the Persona 4 motif while Persona 4 is active and restores cleanly outside Persona 4
- [x] Member avatars in Persona 4 mode render as Persona 4 party badges with a deterministic accent color from the curated 8-color Investigation Team palette for present members, a clear watching/follow indicator, and desaturated static-grey styling for absent members
- [x] Vitest unit tests verify deterministic per-member accent assignment across member identifiers/names; typecheck, lint, and existing tests pass
- [ ] Dual-judge visual gate passed: both GPT 6.2 Sol (high) and Opus 5.5 (high) review a rendered contact sheet of all 30 custom P4 icons, mark/loading states, and present/followed/reconnecting/absent avatars alongside the P4G references and Design Bible and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`)

## Comments

**Build, round 1 (before the dual-judge gate).**

What changed:

- **Icons.** One wrapper, `<Icon name="…" />` (`src/app/lib/components/Icon.svelte`), draws all 30 icons. The names are `IconName` and `ICON_NAMES` in `src/app/lib/icons.ts`, which also holds the Lucide component for each name. In Dark, Light and Match system it renders that Lucide component with the same props as before. Under Persona 4 it renders the glyph from `src/app/themes/persona4/icons.ts` instead: filled shapes in `currentColor` on the same 24px grid, as `svg.p4-icon[data-icon]`, with the caller's classes and size. These glyphs are ported from the approved prototype's sprite. Every file that imported Lucide now imports `Icon`.
- **States are colour only (Bible §6).** A control's colour carries its state. `data-signal="reconnecting"` on a control makes its glyph blink red and ink, 1.2s in two steps, and hold red under reduced motion (`icons.css`).
- **Mark and loading.** Under Persona 4, `Mark.svelte` draws the TV set (`data-slot="mark"`, styled in `marks.css`). As the loader, its screen shows three fixed frames of static and then a red flash, 120ms each. Loading's 300ms hold-back and `role="status"` are unchanged. Under reduced motion the set is still.
- **Tab icon.** `src/app/themes/persona4/favicon.svg` is the TV mark. index.html links it as `rel="persona4-icon"` and swaps it in before first paint. `theme.svelte.ts` swaps it in and out when the appearance changes.
- **Party avatars.** `partyAccent(id)` and `PARTY` live in `src/app/lib/party.ts`. The accent is `PARTY[fnv1a32(utf8(id)) % 8]`, from the Bible's eight colours. Avatar takes a new `id` prop and, under Persona 4, renders `data-slot="avatar"` with `data-party`. `avatars.css` then sets `--party`, and draws the badge from it:
  - the ring;
  - followed: the yellow ring and cyan pip;
  - live: the red on-air dot;
  - reconnecting: a red ring, blinking;
  - absent: `grayscale(1)` with opacity .6.

  Member ids now reach the avatar from PersonRow, Rail, YouMenu (through BarHeader), StageChoice and the owner's People page.
- **`theme.persona4` follows the root's `data-theme`.** It used to follow only the stored choice. The capture harness switches themes by setting the attribute, so the stored choice alone gave Lucide icons in its Persona 4 shots.

How it was checked:

- **Unit tests.** `test/party.test.ts` has 5 tests: the palette order, FNV-1a test vectors (empty, ASCII, UTF-8), a stable result for a uuid, and all eight accents reached over 64 ids.
- **Browser journey.** `test/browser/persona4.spec.ts` gained one journey. The tab icon becomes the TV mark when Persona 4 is picked from the avatar menu, is the TV mark from the first load after a reload, and goes back to the grey icon under Dark.
- **Full suite.** `pnpm typecheck` and `pnpm lint` are clean. `pnpm test` passes: 595 Vitest tests and 88 Playwright tests.
- **Dark and Light unchanged.** I ran `pnpm capture` (samples, primitives, journeys) on this branch against a capture of the integration tip, c6b6404. 223 of the 233 shared shots are byte-identical. The other 10 differ by run-to-run noise only:
  - `owner--invites` and `owner--rooms`: random invite links, room ids and ports;
  - `room--focus-strip-hover.dark.1920x953`: 9 anti-aliased pixels;
  - `room--sample-rail.dark.1920x953`: the "Show the bar" tooltip had opened in one run and not yet in the other. The icon's pixels are identical.

  On both builds the journeys run stops at the same place: the usage budget step, which reads "1,000 GB" where it expects "10 GB". That failure is already on the tip, and this ticket does not touch it.
- **Screenshots.** The new `marks` capture project shoots a review sheet, `src/app/sample/specimen/Sheet.svelte`, plus the sample room. The sheet covers:
  - all 30 icons at 36, 20 and 16px, each in base, skill tile, hover, pressed, watching, reconnecting (both phases), warning, destructive and disabled;
  - the mark at three sizes on both grounds;
  - the loading slot, with its four frames held still side by side, and the reduced-motion still;
  - the tab icon at four sizes, in mock tabs beside the grey one;
  - the badges in every state on both grounds, the eight accents, a 2× close-up, and real rows.

  This round's set is in `~/.t3/persona4-work/04/round-1/`, both sizes, with an `index.html` contact sheet. To shoot it again: `GRAEAE_CAPTURE_THEMES=persona4 GRAEAE_CAPTURE_DIR=<folder> pnpm capture --project marks`.

Known limits:

- **Plain pages key the avatar by name.** The "You" page and the other plain pages have no member id: `Me` carries none. On those pages a member's colour can differ from their colour in the room. The fix is to add the id to `Me`, which is a server change and outside this ticket.
- **Two Bible rules belong to later tickets.** The present row's 4px orange ring on the avatar and the party plate are styled by the room ticket (06), not here.
