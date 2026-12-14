# UI skills pass

Status: ready-for-agent

Raise every surface of graeae's finished UI (the Svelte app under `src/app/`, every shared
component in `src/app/lib/components/`, including the ones only rare states reach, and every page
or response the Worker serves: error and fallback bodies, document titles, meta tags, favicon)
with the interface skills from github.com/jakubkrehel/skills (commit `f8457b0`, installed under
`~/.claude/skills/<name>/`). This is separate from the Persona 4 theme on `feat/persona4-theme`.

## Owner's decisions (12 December 2026)

- The direction may evolve. A skill may propose changes to the identity itself (palette, type,
  shape language), not only craft within it. Each change of that kind is written under
  "Direction changes" below with the reason and before/after captures, so the owner can see it.
  Craft that stays inside DESIGN.md needs no such entry.
- Scope: every shared component and the Worker-served pages, besides the app's pages.
- Landing: each phase that passes every gate merges into `main` and is deployed to `graeae-test`.
- Reviewers: Gemini 4 Neon (high) and GPT-6.2 Sol (high). GPT-6.3 Astra is not offered on this
  machine. Workers are Opus 5.5 (high) or Neon. Sol never writes code. Neon is being withdrawn:
  when a Neon review errors, the same review runs on Opus 5.5 (high), from the same brief.
- Before any merge, an Opus 5.5 general code review checks that nothing broke.

## Skills and order

0. `better-interface`, read-only, over the whole UI as it is: the ranked map of what to beat,
   from two reviewers (Opus and Neon) on their own. Each later phase's ticket carries the map's
   findings in its domain.
1. `better-colors`: palette, tokens, contrast in both themes.
2. `better-writing`: every label, error, empty state and confirmation, in en and pt-BR together.
   Before typography, so wrapping and truncation are tuned on the final strings.
3. `better-typography`: type scale, spacing, wrapping, truncation, numerals.
4. `better-layout`: grouping, alignment, reading order, room for pt-BR.
5. `better-accessibility`: keyboard, focus, names, forms, announcements, motion and zoom (WCAG
   2.2), on the settled palette, copy and layout, so its contrast and focus rulings are final.
6. `better-ui`: radius, optical alignment, surfaces, icon states.
7. `better-motion`: what moves, with exact values; reduced motion.
8. `state-machine`, then `break`: every state, then every stress scenario, of each component.
9. `viewport-audit`: every width the app supports.
10. `variant`: only on surfaces the reviewers still rate weakest; the reviewers pick.
11. `better-interface` over the whole UI, then `interface-review` over the whole effort's diff.

Not used: `afk` and `upskill` (the orchestrator is the loop), `explain-interface` (explains, changes
nothing), `build-design` (no new design to build from). `setup-design-system` and
`better-design-system` are listed on interfaces.dev but sold to magazine readers only, and are not
in the repo; they run here only if the owner supplies them.

Foundations first, because every later skill measures against the tokens, scale and grid they
set. Accessibility before writing, because accessible names are copy too. Polish and motion
on a settled layout. Stress tests and widths once the surfaces stop moving. Variants only for what
is still weakest, and the cross-discipline review last, to catch what one domain did to another.
A later phase that contradicts an earlier one reruns the earlier skill's review on what it touched.

Base: `main` at `85cfe11` (the effort's diff for ticket 11 is from here). Baseline captures:
`p0-baseline`.

## The quality bar (every phase, before it merges)

A phase merges only when all of these hold. It is fixed or reverted otherwise; nothing regresses.

1. `pnpm typecheck`, `pnpm lint` and `pnpm test` pass, with the same counts as before the phase
   or more.
2. `pnpm perf` passes: no move flashes a loading state.
3. `pnpm capture` with `GRAEAE_CAPTURE=pN-<skill>` and `GRAEAE_CAPTURE_AGAINST=` the last merged
   phase's label: every surface and state, both themes, both sizes.
4. Neon and Sol review on their own, from the diff (`scripts/review-diff.sh`), the skill's rules
   and the before/after captures. Each returns, per surface, `better`, `same` or `worse`, and
   findings ranked by severity. Any `worse`, or any blocking finding, sends the phase back.
5. An Opus 5.5 general code review of the diff against `main` (the repo's Standards and Spec
   review, plus correctness) finds nothing blocking.
6. Then merge into `main`, deploy with `pnpm run deploy --name graeae-test --wait`, and write the
   handoff under the ticket's `## Comments`.

## Direction changes

Accepted by the orchestrator from the map's proposals (`map/map.md`, "Direction proposals"),
under the owner's leave for the direction to evolve. The identity holds: greys for every surface
and word, one eye colour that means watching.

- D1 (phase 01, also 06): watched share icons get a second, non-colour cue, the lit shortcut's
  raised-2 pill; the eye stays on the glyph alone.
  **Made in 01.** `room/PersonRow.svelte`: a watched icon rests `bg-raised-2 text-eye`, hovering
  to `raised-2-hover`. Why: in light, eye and faint were 1.39:1 apart by luminance (1.11:1 once
  faint darkened for M3), so colour alone could not carry watching (WCAG 1.4.1). With it, the
  light eye moves from `#0a7f8b` to `#00717d` (same hue, OKLCH L .50), so it holds 3:1 on the
  pill (4.19:1; 3.71:1 hovered) and keeps the luminance gap it had from faint (1.35:1). The
  favicon and README icon take the same value. Surfaces: the room's bar, the mark, the favicon.
  Compare `room--sample-busy.*`, `room--everything.*` in `p1-colors` against `p0-baseline`.
  **Amended in 01, round 2** (the gate: the pill alone is 1.13:1 against a followed or hovered
  row, 1.26:1 against ground): the pill sits inside a 1px `--edge` (`inset-ring inset-ring-edge`),
  3.94:1 or more against the pill inside and the row around it in every state; the lit shortcut
  takes the same edge, so the two read as one pill. A reconnecting share keeps its icon whole and
  breathes a 5px soft dot in its corner instead of fading the button. Compare
  `room--sample-mixed.*`, `room--sample-mixed-hover.*`, `room--sample-one.*` in `p1-colors-r2`.
  **Amended in 14** (the owner's request: down every row the edge read as a grid of outlined
  boxes): the pill has no edge in the default themes, and the state is carried by the glyph's
  lightness instead, which WCAG 1.4.1's Understanding note counts as more than colour at 3:1
  (research: `.impeccable/review/watch-toggles/report.md`, candidate 1). Dark `--eye` moves from
  `#62d2de` to `#72e1ed`; a new glyph role `--eye-ink` is `#01353b` in light (under more contrast
  too) and the eye in dark (and dark under more contrast), so a watched glyph is 3.16:1 (dark)
  and 3.13:1 (light) from faint, and the lit shortcut's fg 4.11:1 and 4.62:1. A not-lit icon or
  shortcut hovers to the pill and stays faint. Under `prefers-contrast: more`, which closes the gaps, the edge comes back
  (`contrast-more:inset-ring`); forced colours keep the border. `test/colours.test.ts` holds the
  gaps. Surfaces: the room's bar (share icons, shortcuts), and the dark eye wherever it shows
  (avatar dot, mark, favicon, README icon). Compare `room--*` in `p14-watch-toggles` against
  `p13-note-rules-r3`.
- D2 (01): inputs get a 1px ring and unchecked checkboxes a 1.5px ring, in `--dim`, so a field is
  visible (WCAG 1.4.11). "Tone Not Lines" in DESIGN.md is amended to allow control edges.
  **Made in 01**, through a role token `--edge` (pointing at `--dim`): `inset-ring inset-ring-edge`
  on `ui/input`, `inset-ring-[1.5px] inset-ring-edge` on `ui/checkbox` (fg when ticked).
  Placeholders move from dim to muted-text, which holds 4.5:1 on every fill an input takes.
  Why: a field was 1.06:1 (dark) to 1.21:1 (light) against what holds it, and an unticked box
  1.00:1 on a hovered inspector row. Edge on every surface: 3.94:1 or more. Surfaces: You (name),
  owner Invites, Rooms, People, Usage. Compare `you--*`, `owner--*` in `p1-colors` against
  `p0-baseline`. Round 2: under forced colours, which drop the shadow, a border of the same width,
  set only there, draws the edge (`forced-colors:border`), and invalid adds the stop inset ring.
- D3 (01): controls on raised-2 get a hover step, a mix of raised-2 toward fg, not a fourth
  named surface grey.
  **Made in 01**: `--raised-2-hover: color-mix(in srgb, var(--raised-2), var(--fg) 6%)` per theme
  (resolves to #2f2f32 dark, #cfcfd2 light: the same 1.13 to 1.18:1 step as raised to raised-2).
  Used by the lit shortcuts, a watched share icon, "Hear only" while on, the inspector's inputs
  and secondary buttons, the foot panel's action and You's Copy. Ghost buttons on a raised
  surface (a confirm, the tile's pill) hover to raised-2 instead of raised, which showed nothing.
  Surfaces: room bar, tile pill, owner inspector, You. Hover states are not in the captures; the
  computed pairs are in ticket 01's handoff.
- D4 (06): `--lift` per theme (softer in light), lift on the tile pill, a transparent border for
  forced colours; a dark-theme ring (≤8% white) only where captures show an edge lost.
  **Made in 06** (M49, and the items carried from 01 and 05). `--lift` is set per theme in `app.css`:
  light `0 1px 2px rgb(0 0 0 / 0.06), 0 4px 16px -4px rgb(0 0 0 / 0.16)` (the shared 40% drop
  smudged on white); dark `0 0 0 1px rgb(255 255 255 / 0.08), 0 4px 16px -4px rgb(0 0 0 / 0.5)`.
  The ring is on every dark float, as the p5 captures lost an edge in each place a float sits on
  a near tone: the owner panel's ground over the dimmed room, the You Menu over the stage, the
  floating foot panel beside the rail, and the tile's pill over grey footage. The tile's pill,
  "Click for sound" and "Reconnecting…" go from raised at 90% to opaque raised, the pill with the
  lift, so its raised-2 hover and "Hear only" hold over any picture (01's carried item), and the
  volume track gains a 1px `--edge` (it was about 1.5:1 on the pill). Under forced colours,
  which drop shadows and fills, every float and inset panel and every filled button draws a 1px
  border there only (`forced-colors:border`): the stage, the owner content panel and its outer
  panel, an inspector, "You", confirms, tooltips, the You Menu, the foot panel, a sharer's note,
  the usage strip, the skip link, the tile's pill and its two picture pills, the empty stage's
  choices (05's carried item), primary and secondary buttons; the volume control draws in system
  colours (`Highlight` fill, `CanvasText` knob and edge). Surfaces: every float, the room's
  stage, the owner page, You. Compare `owner--people-member.*`, `you--owner.*`,
  `room--sample-hover.*`, `room--hover-sound.*`, `room--handover-offer.*` in `p6-ui` against
  `p5-accessibility-r5`; forced colours and the pill over light, grey and dark footage are in
  the phase's scratch screenshots (`.impeccable/review/p6-ui/`, untracked).
- D5 (06): concentric nested radii (owner panel 20px outside a 12px inside, and so on); a 10%
  inset outline on pictures and previews in both themes.
  **Made in 06** (M50). Two radius tokens join: `--radius-2xl` 20px (the owner page's panel,
  12px content panel 8px in) and `--radius-menu` 10px (the You Menu, 6px items 4px in); the
  tile's pill goes from 6px to 8px (6px buttons 2px in). The segmented tracks were concentric
  already (6px around 4px, 2px in). Where the inset is over 8px (the stage around its pictures)
  or uneven (the foot panel, a confirm, a sharer's note) the tokens hold. A `picture-edge`
  utility (a 1px inset edge in `--picture-edge`, black at 10% in light, white at 10% in dark,
  drawn on a layer over the picture, so a mirrored webcam does not cover it, and under the
  strip's picture button and the pill, so neither's focus or edge is painted over)
  goes on stage pictures and own-share previews, so a white page or a black frame keeps its
  corners; fullscreen drops it. Surfaces: owner page, You Menu, stage tiles, own share. Compare
  `owner--*.*`, `room--sample-busy.*`, `room--sample-sharing.*` in `p6-ui` against
  `p5-accessibility-r5`.
- D6 (06): errors carry an fg `circle-alert` icon and soft text, so they differ from hints by
  shape, not by spending red.
  **Made in 06** (M51). A `Problem.svelte` line (14px circle-alert in foreground, soft label text,
  a failure's line mounted all along under its `alert` or `status` role so a screen reader hears it
  arrive, a missing field's tied to it as its description) now
  says every failure and every missing field: You (name not saved, device not added), owner
  Invites (name, rooms, not created), Rooms (name, rename, not created, not renamed), People
  (invite not made), Usage (budget and reset day), and the room's share failure. The invalid
  field keeps its stop-red edge (D9); warnings that something will happen keep amber. Surfaces:
  You, owner Invites, Rooms, People, Usage, the room's foot. No capture shows a problem line; the
  scratch screenshots do (`problem-*.png`).
- D12 (06): icon strokes are drawn at a fixed width, replacing DESIGN.md's "1.75 stroke".
  **Made in 06** (M55, M56). Every Lucide icon draws its stroke in CSS pixels whatever its size,
  zoom or screen density (`vector-effect: non-scaling-stroke` on its shapes, measured 2 device
  px at 1x and 4 at 2x and at 200% zoom): 1.5px by regular text and alone in an icon button,
  2px by a medium label (labelled buttons, navigation rows, the empty stage's choices, the usage
  strip's link, the checkbox's tick, down from 2.5). Why: 1.75 on a 24-unit grid
  scales with the icon, so it painted about 1.0px at 14px, 1.2px at 16px and 1.3px at 18px
  beside text, and 2px on the empty stage's 28px choices: one stroke width became four, and the
  icons by a medium label were lighter than its words while the large choices were heavier
  (better-ui: stroke tracks the text's weight). Fixed widths make icon buttons slightly heavier
  than before (1.5px) and give labelled ones the medium label's 2px. With it, a labelled
  button with a leading icon keeps 2px less padding on that side (optical alignment), and the
  usage strip's "Usage" link gains a trailing chevron, its side 2px tighter. Surfaces: every
  icon. Compare `room--choices.*`, `room--sample-busy.*`, `owner--people.*` in `p6-ui` against
  `p5-accessibility-r5`; `strokes-*.png` in the scratch folder compares the three ways.
- M53 (06, within DESIGN's intent, recorded here as it changes a described state): a live share
  button ("Screen live", "Webcam live") rests with no fill instead of raised, so the share
  button still on offer is the only one with a surface; dimming applies only while starting.
  (D16: in the bar a live share button now leaves; this holds on the rail and the empty stage.)
- Rejected: D7, a 0.96 press scale on every button. Press states stay tonal.
- D8 (03): Geist Mono extends from keyboard hints alone to literal code and addresses (`.secrets`,
  missing secret names, invite and device links, room addresses), always with `translate="no"`;
  numbers and prose stay in Geist with tabular figures. Amends "The Mono Is For Keys Rule" in
  DESIGN.md.
  **Made in 03** (M28): `.secrets` and `TURN_KEY_ID` on Setup were Geist sans in raised pills that
  looked like buttons above the primary, and invite/device links and room addresses sat in prose
  sans. Setting them in Geist Mono (already loaded) makes literal technical values scan apart from
  prose and removes the false button pills on Setup. Surfaces: Setup (missing secrets), You (device
  link), owner Invites (invite link), owner People (let-back-in link), owner Rooms (room address
  and rename hint). Compare `setup--secrets-missing.*`, `owner--invites.*`, `owner--rooms.*`,
  `you--*` in `p3-typography` against `p2-writing-r3`.
- D9 (05): forms say what they need instead of holding their button off, and every state of the
  empty stage leads with the same heading.
  **Made in 05** (M40, M46, M42). (a) The owner page's Create room and Create and copy link stay
  pressable while their form is incomplete (they sat at 40% until it was whole, with nothing
  saying why); a press says what is missing in a muted line under the field ("Give the room a
  name.", "Type their name.", "Pick at least one room."), tied to it as its description, draws
  the field's invalid state DESIGN.md already had (the edge and a 2px outline in stop red) and puts
  the focus in the first field it names. Why: a disabled button gives a keyboard or screen-reader
  user no reason and drops the focus (WCAG 3.3.1, 3.3.2). (b) The empty stage's used-up and
  following states lead with an `h2` in the default state's style (foreground, title step) instead
  of a soft body-strong `p`, so each state has a heading to find (1.3.1). (c) "Skip to the
  stage", unseen until the keyboard reaches it, then a raised label with the soft drop at the
  top start corner (2.4.1). (d) At 200% zoom (a 683px-wide window at 1366x768) the owner page's
  side column overlapped the list and the empty stage's two choices ran off its edge. An owner
  section whose content is under 640px wide (150% zoom and up) now puts its side column under the
  list, in reading order; the empty stage's choices wrap, the second under the first, and scroll
  inside the stage from its top when it is too short (1.4.4, 1.4.10). Nothing moves at 100% or
  125%. The focus ring moves from a box-shadow ring to an outline of the same 2px dim grey and
  offset, which looks the same and survives forced colours. Surfaces: owner Rooms and Invites,
  the empty stage, the room's first Tab, the owner page and the empty stage when zoomed. Compare
  `room--budget-used-up-*` in `p5-accessibility` against `p4-layout-r3` for (b). No capture shows
  an empty form's Create, the following state, a focused skip link or a zoomed page; the phase's
  scratch screenshots (`.impeccable/review/p5-accessibility/`, untracked) show (a), (c) and (d).
- D10 (05, round 2; the orchestrator's call with the owner away): the room's one-key shortcuts
  can be turned off.
  **Made in 05, round 2** (M45). "You" gains a fourth choice under Language, "Keyboard shortcuts",
  On or Off, in the segmented control Appearance and Language use, with a line saying what the
  keys do ("In a room, single keys hide or show the bar and share your screen."). On by default;
  kept on this device (`graeae:shortcuts`, and on when the browser keeps nothing). Off, `[` and
  `S` do nothing in the room, and neither is named: no key hint in a tooltip or on the empty
  stage's Share screen, no `aria-keyshortcuts`. Why: a single-character shortcut must be possible
  to turn off or remap (WCAG 2.1.4), since speech input sends letters as it hears words and a
  stray "s" opened the screen picker. Surfaces: You, the room's bar and rail, the empty stage.
  Compare `you--*` in `p5-accessibility-r2` against `p4-layout-r3`; the room with them off is in
  the round's scratch screenshots (`.impeccable/review/p5-accessibility-r2/`, untracked).
- D11 (05, round 2): the chosen option in a segmented control, and the focus on a strip tile,
  hold 3:1.
  **Made in 05, round 2** (M41). (a) The chosen segment (Appearance, Language, Keyboard
  shortcuts on You; a watched share's quality on its tile) rested raised-2 on raised, 1.13:1,
  with nothing else saying which was chosen. It now also takes the 1px `--edge` inputs have
  (D2, `inset-ring inset-ring-edge`), 3.94:1 or more against both, and under forced colours, which
  drop the ring, a 1px edge drawn just inside it on a pseudo-element (`chosen-edge`). It takes no
  room, so the options keep their widths as the choice moves (a transparent border on every
  option would be drawn in the system colour on all of them), and it leaves the outline to the
  focus, which under forced colours too stays the 2px ring (round 4: an inner outline there beat
  the focus ring, and the chosen option is its group's one tab stop). (b) A strip tile's focus
  outline (2px dim, inset) sat on the picture, which can be any colour; a 2px letterbox band
  inside it now makes it two tones, so one of them holds against any picture, and under forced
  colours the outline is `Highlight`. Why: WCAG 1.4.11 and 2.4.7. (c) At 200% zoom two watched
  tiles side by side are 162px wide, and their controls ran off the picture's start and below its foot. They now wrap
  from the end, and on a picture under 240px the volume and the quality choice go, as in the
  strip (Focus brings them back), so mute, Focus, Fullscreen and Stop stay whole (1.4.10).
  Surfaces: You, the tile's quality choice, the focus strip, a small tile. Compare `you--*` in
  `p5-accessibility-r2` against `p4-layout-r3` for (a); the strip focus, forced colours and the
  zoomed tiles are in the round's scratch screenshots.
- D13 (07): under reduced motion nothing moves, grows or loops, but what arrives keeps its fade,
  replacing DESIGN.md's "every animation stops under reduced motion".
  **Made in 07** (M57–M59, and better-motion's reduced-motion advice). Each arrival (tile, float,
  note, dialog, menu, the 720p mark, the eye) keeps its opacity fade over its own time and drops
  its translate or scale; the hold-back's fade on a loading state runs too (it was cut to 1ms);
  colour and opacity transitions that were switched off under it (the quality choice, "Click for
  sound", the tile's controls) run as anywhere else; the icon swap only cross-fades; the meters
  jump; the loops (the mark, a reconnecting avatar) hold still as before. Why: an element that
  pops in over a frame is the harsher change, and a fade moves nothing, so it is what reduced
  motion keeps (WCAG 2.3.3 concerns motion, not opacity). With it, DESIGN.md gains "The Arrival
  Rule": arrivals come from five utilities (`arrive-fade`, `-down`, `-up`, `-grow`, `-pop` in
  `app.css`), exits are instant so the focus moves at the press, the theme changes in one frame,
  and an icon swap and a meter's slide are named. Surfaces: every float, the overlay and the
  confirms, the You Menu, stage tiles, the eye, the owner's Copy and Copy link, the usage
  meters. Captures disable animations, so `p7-motion` against `p6-ui-r4` shows only that nothing
  else moved; each motion, plain and reduced, is in the phase's frame strips
  (`.impeccable/review/p7-motion/*.png`, listed in its `notes.md`, untracked).
- D14 (08): a panel that takes the focus as it opens (the owner page's confirms, the screen
  notice and the hand-over offer) is there at once when what takes the focus shows a ring (a
  key opened it), and only the dim fades; under a pointer it arrives as before. Amends
  DESIGN.md's Arrival Rule.
  **Made in 08** (carried from 07, Sol's suggestion). Why: the first focus ring faded in with
  the panel (past 60% within about 30ms), so for the one user who needs it, it began faint.
  Read from whether what took the focus (Cancel in a confirm, the way on in the panel) matches
  `:focus-visible` once it has it, in the frame the panel opens (round 2; round 1 read the
  latest `keydown` or `pointerdown`).
  Captures disable animations, so they show no difference.
- M52 (08, within DESIGN's intent, recorded here as it changes a described behaviour): Forget on
  any device, not only this one, asks first in its row (Keep, and Forget in the stop tint, with
  "Using it again takes a new invite." under "Last used" or "This device", which stay), on You
  and in the owner's People inspector. The second press of a double-click is not an answer; if
  forgetting fails, the row keeps asking with a Problem line under it ("Couldn't forget the
  device. Try again."), heard as it appears, and its Forget keeps the focus (round 2).
- 08, also within DESIGN's intent: the bar's people, its foot, the rail and the empty stage fade
  only at an edge with more beyond it (the people faded at the bottom always and never at the
  top); a stage tile's caption keeps its kind and truncates the name instead; under forced
  colours a starting empty-stage card turns GrayText. DESIGN.md says each. Compare
  `room--sample-crowd*` (new) and `room--*` in `p8-states` against `p7-motion-r2`. Round 2: a
  keyboard Tab or Shift+Tab scrolls a control 20px clear of a fading edge (`scroll-padding`);
  an owner section whose data does not load says "Couldn't load this section. Reload the page
  to try again." as a Problem line where it would be, rather than staying blank or spinning;
  the stage's Share screen tooltip stays shut while its notice is open. Compare
  `room--sample-crowd*` in `p8-states-r2` (the foot now holds its shares' notes and scrolls at
  1366x768) against `p8-states`. Round 3: the strip under a focused share fades only at an end
  with more beyond it (it faded at both always), and a control the keyboard reaches in any
  fading list comes whole into view, 20px clear, even when part of it showed; Usage's failure
  line says it is trying again ("Couldn't load usage. Trying again…"), as it asks every 15
  seconds. At rest the strip's start sits on its padding, so `p8-states-r3` matches
  `p8-states-r2` there; the strip scrolled is in `.impeccable/review/p8-states/r3/`.
  Round 4: a tooltip a panel shuts (Share screen's, as its notice opens) goes at once instead of
  fading over the panel, and Keep is off with Forget while a device is being forgotten. No
  capture changes.
- D15 (09): narrow widths reflow instead of squeezing. Under 40rem (Tailwind's `sm`, the one
  breakpoint the app already uses; a window that narrow, or 400% zoom) the room's open bar goes
  above the stage, each a window tall, and the owner page's navigation above its section, the
  close button in the navigation's empty top row; "You" keeps 16px gutters and the overlay 8px
  of dimmed page. The stage's grid takes fewer columns than its table where a tile would be
  under 160px (10rem), and scrolls with its tiles filling their columns where even those rows
  are too short; the panel under the empty stage's share buttons keeps within the stage.
  Desktop first stays: at 1024 and up, at 100% zoom, the default font size and colours, with 20
  shares or fewer, nothing changes in the room (more shares at 1024x768 scroll the grid too;
  the owner page, from 640 to 1031 wide, keeps 16px more at the end of its content, clear of
  its close button, which round 3 adds). Amends
  DESIGN.md's room, stage, "You", owner page and Overlay.
  **Made in 09** (carried from 04). Why: at 320 (WCAG 1.4.10) the 316px bar left the stage 0px
  and the 240px owner navigation left its form about 8px, and at 200% zoom (640x400, 683x384)
  the grid's 64 to 104px pictures cut their own Focus, Fullscreen and Stop, which still took the
  focus (2.4.7, 2.4.11). Captures at 1920x953 and 1366x768 show no difference (`p9-viewport`
  against `p8-states-r4`); the narrow and zoomed widths are in `.impeccable/review/p9-viewport/`
  (`evidence/`, `notes.md`).
  **Round 2** (Sol, Neon, the code review): the owner page under 40rem gets its 8px start inset
  (main was flush on the panel's start edge); above it, the close button sits on a 40px square
  of the content's tone that the rows pass under, and a row the keyboard reaches stops 44px down
  (`scroll-pt-11`, was 9), so between 640 and 1032 nothing scrolls under the button; while
  "Reconnecting…" shows, the empty stage keeps 40px above and below and a scrolling grid starts
  40px down, so the note covers nothing until the grid is scrolled; the bar's foot leaves the people their padding, so the
  share buttons stay in the window (the crowd at 683x384); under 40rem a room's live count on
  the list of rooms goes under its name; an empty stage's choice is never wider than its
  scroller (216px beside the rail at 320, where it scrolled 8px sideways); a grid that scrolls
  keeps its scrollbar's room (`scrollbar-gutter: stable`), so at 683x384 the crowd takes one
  column of 160px or more rather than two narrower. Compare `p9-viewport-r2` against `p8-states-r4`;
  `.impeccable/review/p9-viewport/r2/`.
  **Round 3** (Neon, the code review): the close button's square goes (it notched a hovered row
  scrolled under it and touched three corner pixels at 1366 and 1920); instead, where the content
  is under 40rem beside the navigation (640 to 1032), the section keeps 16px more at its end, so
  its rows end 4px short of the button, and the keyboard's stop is `scroll-pt-9` again. The grid's
  size is read from its border box, so zooming into a scrolling grid raises no ResizeObserver
  loop error. Compare `p9-viewport-r3` against `p8-states-r4`, where the owner page matches;
  `.impeccable/review/p9-viewport/r3/`.
- D16 (10): three pieces change shape, picked from three variants each (`?sample=` fixtures,
  `.impeccable/review/p10-variants/variants/`, by Sol and Neon). The empty stage's choices go
  from 224x136 cards to 40px rows on one raised panel (12px corners, 4px in), in the bar's row
  grammar: a live share's row is its sharer's avatar, the name with " · screen" after it and the
  share's icon at the end, a sharer's rows together with 8px between sharers, and "Watch
  everything" the panel's last row under a rule, no longer a separate button; alone, Share
  screen and Share webcam are two rows, the S tooltip above them. The list of rooms sits on one
  inset panel on the stage's tone, ruled between rows, its loading rows in it, and a room's live
  count is a quiet tag on its name's line rather than an end column (under forced colours plain
  text). Each of your shares at the bar's foot is one raised unit holding its preview, "Your
  screen" / "Your webcam", who is watching, Stop and its notes, now label lines inside it;
  stepped down it is a 112x63 thumbnail (was 160x90) with the label and Stop on one line. The
  foot keeps the first share whole down to its notes, which scroll before the people lose their
  floor. The bar's share button leaves once its share is live (M53's "Screen live" stays on the
  rail and the empty stage), and the focus it held goes to that share's Stop. Amends DESIGN.md's
  room, plain pages, shapes, elevation, buttons, empty stage, own share and screen notice.
  **Made in 10.** Why: the cards showed two of four live shares and lost "Watch everything" at
  683x384, and drew a sharer's two shares as strangers; the rooms' live count sat at the far end
  of the row, read with nothing; the foot's previews, notes and Stop floated loose on the bar, so
  which note or Stop went with which share was guessed, and under forced colours nothing named a
  preview. Compare `p10-variants-final` against `p9-viewport-r3`; the narrow, zoomed, focus,
  forced and pt-BR shots of the three pieces are in `.impeccable/review/p10-variants/final/`.

Each phase that makes one of these records the capture labels to compare here, beside it.

## Side findings

- `pnpm capture` on `main` (85cfe11) failed once in `journeys.capture.ts:120`: Caio's `· you`
  link was not visible within 5 s after joining (Bia's was). The rerun passed. A flake under
  load, in the capture script's join helper, not in the app as far as the run shows.
