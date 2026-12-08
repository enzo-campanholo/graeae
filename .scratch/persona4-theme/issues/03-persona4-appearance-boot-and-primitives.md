# 03: Persona 4 Appearance option, pre-paint boot, and themed UI primitives

**What to build:** Deliver the end-to-end walking skeleton for the Persona 4 theme so a member can switch into Persona 4 from either the "You" overlay or the avatar menu and immediately see the app shift into the Persona 4 token system, open-licensed font stack, and sharp/angled shadcn-svelte/Bits UI primitives — persisted per device with zero flash on reload, and leaving Dark, Light, and Match system completely untouched.

Spec: [Appearance selection and persistence](../spec.md#appearance-selection-and-persistence), [Theme state, boot, and CSS architecture](../spec.md#theme-state-boot-and-css-architecture), [Fonts and licensing compliance](../spec.md#fonts-and-licensing-compliance).

Blocked by: 01

Status: resolved

- [x] "Persona 4" appears as the fourth option under Appearance on both the "You" page segmented control and the avatar dropdown menu, with labels in both English and Brazilian Portuguese
- [x] Selecting "Persona 4" updates the document root immediately, persists on this device, and applies before first paint on reload with no flash of Dark or Light
- [x] Switching back to Dark, Light, or Match system immediately restores default colors, radii, fonts, and primitives with zero visual bleed
- [x] Radii and display typography are tokenized so Persona 4 overrides them in one dedicated theme module without modifying default Grey Ones rendering
- [x] Self-hosted SIL OFL Persona 4 fonts from the Design Bible are bundled and active under Persona 4 only
- [x] Core shadcn-svelte and Bits UI primitives (buttons across all variants/sizes, inputs, checkboxes, tooltips, keyboard hints) are skinned in authentic Persona 4 styling via semantic slot selectors without breaking focus rings, disabled states, or portal rendering
- [x] Seam 2 browser journey tests verify selecting Persona 4 from both the avatar menu and "You", reload persistence, and clean restoration to Dark/Light/Match system; all existing tests, typecheck, and lint pass
- [x] Dual-judge visual gate passed: both GPT 6.2 Sol (high) and Opus 5.5 (high) review rendered Playwright screenshots of the themed primitives and Appearance controls alongside the P4G references and Design Bible and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`)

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

**Judge fixes, round 1 (both judges 8.5 authenticity, 8 craft).** Shots in `persona4-work/03/round-2/`, with the contact sheet `index.html`.

- **Focus rings.** A slab's ring sits 7px out for every variant, clearing the plate and its offset by 3px. The focused slab rises over its neighbours. The specimen's rows now really are 24px apart: Tailwind's table collapse had been dropping the spacing. A tight group (`data-ring="inside"`, now on the share buttons in the bar and the rail) draws the ring inside the slab, following the slant: a ring, a gap in the ground's colour, then the face. The new shots `primitives--*` (cluster row) and `appearance--bar-focus-*` show it under a real keyboard focus.
- **Share tooltip.** Under Persona 4 it opens to the right, out on the stage, 24px past the bar and level with its trigger. The watch chips' tooltips do the same. `out-on-stage.ts` does this. The other appearances keep their side.
- **Avatar menu.** The yellow slash marks the keyboard cursor only (`:focus-visible`). Pointer hover is yellow lettering, underlined. On the slash, the hollow diamond turns ink. The chosen diamond stays filled wherever the cursor is. A new shot, `menu-keyboard-checked`, has the cursor on the chosen item. The keyboard shots now step to a radio item instead of pressing a fixed number of keys.
- **Ghost button.** Hover is a white plate with ink on it. Pressed, or holding a menu open, it is ink with yellow (yellow with ink on ink), as the watch chips are. The orange plate is gone.
- **Disabled.** One recipe for every control: olive on a pale wash, with no offset and no fading (`--p4-off*` in tokens.css). The filled button is an olive plate. A button marked `disabled:opacity-100` (a state, as "Webcam live") keeps its look.
- **"You" states shot.** The two rings were a capture artifact: it forced focus on the chosen radio in both groups. It now gives Appearance one real keyboard focus. While the keyboard is in the group, the chosen segment inverts to chartreuse with ink (R14).
- **Smaller fixes.**
  - At xs and sm, the slant run is added to the side padding.
  - Forget (`data-action="forget"`) is the ink text slab.
  - A link's hover thickens its underline to 4px, in orange.
  - The specimen shows the icon sizes as secondary slabs, plus a ghost icon in each state.
- **Not changed: the 8px yellow frame around the dark stage.** The frame is `Room.svelte`'s `py-2 pr-2` gutter, which predates this ticket and shows the page's ground. This ticket only made that ground yellow. A full-bleed stage is ticket 05's ([Bible §7, Stage](../design-bible/07-stage.md)).
- **Checks.** Dark and Light are unchanged against `p4-03-before`. The same 5 shots differ as in round 1, and they are byte-identical to round 1's. `pnpm typecheck`, `pnpm lint` and `pnpm test` pass: 590 Vitest tests and 87 Playwright tests.

**Judge fixes, round 2 (both judges 9 authenticity, 8.5 craft).** Shots in `persona4-work/03/round-3/`, with the contact sheet `index.html`.

- **Share screen's key cap.** Under Persona 4 the bar's Share screen prints its `S` cap on the button face, as the Bible's share buttons do. The cap is `aria-hidden`, so the accessible name stays "Share screen"; `aria-keyshortcuts` still carries the key. In English the pair now stacks, as pt-BR already did. The cap clears the inside ring at rest and under keyboard focus in both locales.
- **Tooltip edge.** The chip has a 2px ink rim outside its yellow keyline, so the cut reads on the yellow field. On the dark stage the rim melts in and the yellow keyline shows as before. The rim is four chained 2px drop-shadows; the chip still has no clip-path.
- **Disabled on paper.** A disabled control is never more colourful than its ground. On paper and white panels (the "You" panel, the confirm dialog, the inspector: the new paper list in `tokens.css`), the wash is the paper itself and the filled button is outlined like the rest. On the yellow field and on ink nothing changes.
- **Outer focus ring.** It is now a parallelogram with the slab's own slant, 7px out, 3px wide, with an even gap all round. Ghost and icon slabs get it too. It is the button's box-shadow, cut by its clip-path to the ring and the plate with its offset; no transform on any ancestor.
- **Inside ring.** The focused slab in a tight cluster keeps its hard offset, now drawn as the button's box-shadow, so focus no longer reads as pressed.
- **Segment hover.** A hovered block lifts 2px over an ink step and shows a 4px orange foot above its keyline, so hover reads on the paper panel.
- **Capture.** The tooltip shot drops the focus the avatar menu hands back on Escape, so the frame shows a single indicator.
- **Checks.** Dark and Light are unchanged against `p4-03-before`: of the 40 shared shots, only the 4 `you--sample` ones differ (the new choice), and they are byte-identical to round 2's. `pnpm typecheck`, `pnpm lint` and `pnpm test` pass.

**Dual-judge gate: passed in round 3.** Both judges reviewed every shot at 1920×953 and 1366×768, in en and pt-BR.

| Round | GPT 6.2 Sol (authenticity / craft) | Opus 5.5 (authenticity / craft) | Fixes | Shots |
|---|---|---|---|---|
| 1 | 8.5 / 8 | 8.5 / 8 | e0c122b | `persona4-work/03/round-1/` |
| 2 | 9 / 8.5 | 9 / 8.5 | 8a731cf | `persona4-work/03/round-2/` |
| 3 | 9 / 9 | 9 / 9 | this commit (non-blocking notes) | `persona4-work/03/round-3/` |

Each round's folder holds its contact sheet (`index.html`). The round-3 verdicts are `round-3/judge-gpt.md` and `round-3/judge-opus.md`.

Round 3's non-blocking notes, and what was done with each:

- **xs slab lettering** (Opus thought it was about 11px). Chromium computes xs at 14px and sm at 15px, so both are above the Bible's 12px floor ([§3](../design-bible/03-type.md)). The size is unchanged. A comment in `primitives.css` records the floor.
- **Disabled input on ink.** It now has olive lettering and an olive keyline on the ink, with no wash, matching the disabled buttons' lettering (5.3:1). This is `--p4-off-input` in `tokens.css`. The yellow field and paper are unchanged.
- **Disabled link.** It loses its underline, so its state is not carried by colour alone.
- **Avatar menu offset over "Not here".** Carried to ticket 08's comments.
- **Specimen focus rings nearly touching between rows.** Not changed. This happens only because the specimen focuses every row at once.

The design Bible now records every rule the judge rounds changed:

- the slanted outer focus ring, and the inside ring that keeps its offset (§2.2);
- the slab variants and sizes, and the single disabled recipe, on paper and on ink (§4);
- segment hover;
- the avatar menu's keyboard cursor, its pointer hover and its diamonds;
- the tooltip's 2px ink rim;
- the `S` cap on the bar's Share screen (§7).

**Final checks:**

- **Dark and Light against the integration tip** (`p4-03-before`, still the tip of `feat/persona4-theme`): 36 of the 40 shared shots are byte-identical. The other 4 are `you--sample`, which differ only by the new choice and are byte-identical to round 3's.
- **Persona 4 shots:** in `persona4-work/03/final/`.
- **Typecheck, lint and tests:** `pnpm typecheck`, `pnpm lint` and `pnpm test` pass, with 590 Vitest tests and 87 Playwright tests.

**Extension points for tickets 04–09.** The header of `src/app/themes/persona4/index.css` lists these too.

- **One file per surface.** Add a file beside the others (`room.css`, `stage.css`, `overlays.css`, `pages.css`…) and import it in `index.css`, so parallel tracks never edit the same file.
- **Rules.** Write them as `[data-theme="persona4"] [data-slot="…"]` inside `@layer persona4 { }`. That layer comes after Tailwind's utilities. The primitives' base rules weigh (0,1,0), so a surface rule beats them.
- **Hooks.** The `data-slot` shells are listed above. The primitives add their own: button (with `data-variant` and `data-size`), input, checkbox, kbd and tooltip-content. Add a slot where a surface needs one.
- **Tight groups.** `data-ring="inside"` on a group whose slabs are closer than 14px draws a focused slab's ring inside it.
- **Forget.** `data-action="forget"` makes a destructive button the ink-keyed text slab.
- **Tooltips out on the stage.** A bar control's tooltip opens there when you spread `outOnStage()` (`src/app/lib/components/room/out-on-stage.ts`) on its `Tooltip.Content`, or pass `onStage` to IconButton.
- **Grounds.**
  - Read the semantic tokens (`--fg`, `--raised`, `--primary-fill`, `--ring`…), so a rule holds on both grounds.
  - To put a slot on ink, add it to the ink list in `tokens.css`.
  - A slot that paints paper or white goes on the paper list there, which outlines its disabled controls on the paper.
- **`persona4:`** is a Tailwind variant for a one-off utility. It loses to this layer's rules for the same property.
- **Markup that differs** (icons, marks, stamps): `theme.persona4` (`src/app/lib/theme.svelte.ts`) says whether Persona 4 is on. Styles belong in the theme folder.
- **No transforms.** Never transform, filter or contain a video's box, or an ancestor of a portal or a fixed layer. Slants go on pseudo-elements or `clip-path`.

**Deploy:** not done here. The deploy to graeae-test happens once, on the integration branch, when the spec is done.
