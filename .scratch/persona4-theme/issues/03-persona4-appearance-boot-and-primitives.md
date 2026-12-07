# 03: Persona 4 Appearance option, pre-paint boot, and themed UI primitives

**What to build:** Deliver the end-to-end walking skeleton for the Persona 4 theme so a member can switch into Persona 4 from either the "You" overlay or the avatar menu and immediately see the app shift into the Persona 4 token system, open-licensed font stack, and sharp/angled shadcn-svelte/Bits UI primitives — persisted per device with zero flash on reload, and leaving Dark, Light, and Match system completely untouched.

Spec: [Appearance selection and persistence](../spec.md#appearance-selection-and-persistence), [Theme state, boot, and CSS architecture](../spec.md#theme-state-boot-and-css-architecture), [Fonts and licensing compliance](../spec.md#fonts-and-licensing-compliance).

Blocked by: 01

Status: ready-for-agent

- [x] "Persona 4" appears as the fourth option under Appearance on both the "You" page segmented control and the avatar dropdown menu, with labels in both English and Brazilian Portuguese
- [x] Selecting "Persona 4" updates the document root immediately, persists on this device, and applies before first paint on reload with no flash of Dark or Light
- [x] Switching back to Dark, Light, or Match system immediately restores default colors, radii, fonts, and primitives with zero visual bleed
- [x] Radii and display typography are tokenized so Persona 4 overrides them in one dedicated theme module without modifying default Grey Ones rendering
- [x] Self-hosted SIL OFL Persona 4 fonts from the Design Bible are bundled and active under Persona 4 only
- [x] Core shadcn-svelte and Bits UI primitives (buttons across all variants/sizes, inputs, checkboxes, tooltips, keyboard hints) are skinned in authentic Persona 4 styling via semantic slot selectors without breaking focus rings, disabled states, or portal rendering
- [x] Seam 2 browser journey tests verify selecting Persona 4 from both the avatar menu and "You", reload persistence, and clean restoration to Dark/Light/Match system; all existing tests, typecheck, and lint pass
- [ ] Dual-judge visual gate passed: both GPT 6.2 Sol (high) and Opus 5.5 (high) review rendered Playwright screenshots of the themed primitives and Appearance controls alongside the P4G references and Design Bible and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`)

## Comments

**Build, round 1 (before the dual-judge gate).**

What changed:

- **Theme state and boot.** "Persona 4" is a fourth appearance (`theme.persona4` in `src/app/lib/theme.svelte.ts`). It is kept on the device. `index.html` sets `data-theme="persona4"`, without `.dark`, before first paint.
- **Persona 4 module.** All of it lives in `src/app/themes/persona4/`:
  - `index.css` is the entry. Its header lists the extension points.
  - `tokens.css` holds the tokens.
  - `fonts.css` and `fonts/` hold the self-hosted OFL faces, latin and latin-ext subsets, each with its licence text. They are fetched only under Persona 4.
  - `primitives.css` skins the primitives in `@layer persona4`, a layer that comes after Tailwind's utilities.
- **Tokens shared with the grey ones.** The radii, the faces and `--font-display` are now tokens in `app.css` (`--corner-*`, `--sans`, `--mono`, `--display`).
- **Tailwind variant.** `persona4:` is a custom variant for one-off utilities.
- **Slot hooks.** These shells carry a `data-slot`:
  - bar, bar-header, rail, person-row (with `data-person`);
  - stage, stage-tile, stage-choice;
  - overlay-panel (with `data-size`), avatar-menu, owner-nav, inspector;
  - usage-meter, confirm-dialog, foot-panel (with `data-place`), budget-strip;
  - segmented.

  Button also carries `data-variant` and `data-size`.
- **Fix: Button's slot.** `data-slot="button"` now comes after the props spread. A tooltip trigger's `data-slot="tooltip-trigger"` had been replacing it on every Button that has a tooltip.

How it was checked:

- **Browser journeys.** `test/browser/persona4.spec.ts` has 3 journeys:
  - avatar menu, then reload with no flash, then back to Dark;
  - "You" page by keyboard, then back to Light and to Match system;
  - pt-BR labels.
- **Dark and Light unchanged.** I ran `pnpm capture` against a capture of the integration tip. 51 of the 56 shared shots are pixel-identical. The other 5:
  - 4 are `you--sample`, which differ only by the new "Persona 4" choice;
  - 1 is `room--sample-rail.dark.1920x953`, where the rail tooltip's "[" key cap differs by 30px. The key cap's computed style is identical on both builds, and Geist Mono had not loaded when the shot was taken.
- **Screenshots.** The `primitives` capture project has 28 shots in Persona 4: the specimen in `src/app/sample/specimen/` (every variant, size and state, on the field and on ink), the You page's Appearance control, and the avatar menu opened by pointer and by keyboard. Run it with `GRAEAE_CAPTURE_THEMES=persona4`.

Fixes to existing problems, found on the integration tip:

- **Lint.** `eslint .` failed on the committed prototype, so `.scratch/` is now ignored.
- **Flaky language journey.** `language.spec.ts` failed 3 runs in 4 on the untouched tip: it found the screen notice's two buttons 1px apart vertically. It read their boxes in separate calls while the notice was still rising into place. It now waits for the notice's arrival and reads every box in one frame.

Left over:

- **Dual-judge gate.** Not run yet; the orchestrator runs it.
- **Journeys capture.** It still stalls when a member joins (`journeys.capture.ts:120`, "<name> · you" never appears). The same happens on the untouched tip, so it predates this ticket.
