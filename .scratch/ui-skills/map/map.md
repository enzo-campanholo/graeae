# The map: merged

Ticket 00's result: `opus.md` (36 findings) and `neon.md` (34 findings, several of them bundles)
merged into one list, deduplicated, and checked against the code on `feat/ui-skills` (UI code
equal to `main` at 85cfe11). Each later ticket takes the findings in its own section and cites
them by number.

- **Tags.** `[both]` both reviewers found it; `[opus]` or `[neon]` one did. Severity is the
  higher of the two where both rated it, corrected where the code says otherwise (noted).
- **Placement.** Each finding sits in the one phase best placed to fix it; "also: NN" names a
  second phase that has to touch it. Contrast failures are 01, accessible-name wording 02,
  truncation fixed by wrapping 03, truncation that needs a tooltip or keyboard path 05,
  behaviour that needs a state to see 08.
- **Contrast numbers** were recomputed with WCAG relative luminance from the hex tokens in
  `src/app/app.css` (gawk), alpha-composited where a tint is involved. All the reviewers'
  numbers held except the two corrected in M2 and M10.
- **Captures** are in `.impeccable/review/captures/p0-baseline/` (English only).

Counts: 01: 11 · 02: 12 · 03: 7 · 04: 4 · 05: 14 · 06: 8 · 07: 4 · 08: 5 · 09: 2. Total 67.

---

## 01 better-colors

- **M1** `[both]` HIGH · direction (D1) · also: 06 · Room bar, a row's share icons ·
  `room/PersonRow.svelte:105`; `room--sample-busy.*` vs `room--sample-none.*`.
  Watched and not watched differ only by colour: `text-eye` vs `text-faint`. By luminance
  they are 2.97:1 apart in dark and **1.39:1 in light**, so in light they are nearly the same
  lightness, and colour-blind members cannot tell them apart (WCAG 1.4.1). This is the app's
  core state: am I watching this?
  Fix: give "watched" a second cue that is not colour, using the lit watch shortcut's existing
  treatment (`room/Shortcuts.svelte:32`): the icon on a `bg-raised-2` 28px pill while watched,
  with the eye colour kept on the glyph. Eye-light on raised-2 is 3.47:1. `aria-pressed` stays.
  06 checks the pill's shape against the shortcuts.

- **M2** `[both]` HIGH · direction (D2) · Owner inspector (People rooms, Rooms access, Invites
  rooms), every input (You, Usage, Invites, Rooms) · `ui/checkbox/checkbox.svelte:20`,
  `ui/input/input.svelte:28,41`, row hover `owner/Invites.svelte:182`;
  `owner--rooms.dark.1920x953` ("Bia" row), `you--owner.dark.*`, `owner--usage.dark.*`.
  An unchecked checkbox is `bg-raised-2` with no edge: 1.13:1 on the raised inspector, and
  **1.00:1 on a hovered row** (`hover:bg-raised-2`), where it disappears. Inputs are
  `bg-raised` on stage: 1.06:1 dark, 1.21:1 light. The `bg-raised-2` inputs in the inspector
  are 1.13:1 on raised. All of them fail WCAG 1.4.11, which needs 3:1 for a control's boundary.
  Fix: a 1px inset ring on inputs, and 1.5px on an unchecked checkbox, in `--dim` (dark/light:
  4.52/4.77 on raised, 4.81/5.78 on stage, 4.00/4.23 on raised-2, all ≥3:1). Checked stays
  `bg-fg`; the focus ring stays. **Corrected:** neon's proposed `--control-border` values do
  not reach 3:1: `#52525b` is 2.29:1 on dark raised, and `#8e8e95` is 2.68:1 on light raised.

- **M3** `[both]` MEDIUM · Room bar share icons on a followed or hovered row, the watch
  shortcuts at rest · `room/PersonRow.svelte:105`, `room/Shortcuts.svelte:32`.
  `--faint` in light is **2.83:1** on raised and **2.51:1** on raised-2; in dark it is
  **2.96:1** on raised-2. The control that starts watching falls under 3:1 (WCAG 1.4.11).
  Fix: lift `--faint` so it reaches ≥3:1 on raised-2 in both themes (for example `#78787f`
  light gives 3.20:1, `#7a7a81` dark gives 3.68:1), or draw unwatched icons in `text-dim` on
  raised rows. Keep faint visibly below dim. M1's cue keeps watched and unwatched apart once
  faint moves.

- **M4** `[both]` MEDIUM · Placeholders, the kind label on a hovered empty-stage choice, the
  "here" tags, anything dim on raised-2 · `ui/input/input.svelte:28,41`
  (`placeholder:text-dim`, `hover/focus-visible:bg-raised-2`), `room/StageChoice.svelte:47,82`.
  dim on raised-2 is **4.00:1** dark and **4.23:1** light. Every hovered or focused input, and
  every inspector input, sits on raised-2, so its placeholder fails WCAG 1.4.3.
  Fix: lift `--dim` until it holds 4.5:1 on raised-2 in both themes, or use
  `text-muted-foreground` for placeholders (4.82:1 dark, 5.40:1 light).

- **M5** `[neon]` MEDIUM · Owner, Usage inspector, "Saving it stops watching for everyone" ·
  `owner/Usage.svelte:219`.
  `--warn` in light on raised (the inspector) is **4.28:1**, under the 4.5:1 that WCAG 1.4.3
  needs for text. The other uses of warn pass: 5.19:1 on stage, and 4.66:1 on the budget
  strip's 8% tint over stage.
  Fix: darken light `--warn` (`#8a4f00` gives 5.41:1 on raised and 6.56:1 on stage).

- **M6** `[neon]` LOW · The confirm's destructive button on hover, a destructive button while
  pressed · `owner/ConfirmDialog.svelte:54`, `ui/button/button.svelte:15`.
  stop text on `stop/22` over raised is **4.33:1** dark and **4.36:1** light. At 14% it passes
  (4.98:1 and 4.97:1).
  Fix: an 18% hover tint, or a small change to stop's lightness. Record it in DESIGN.md's
  Stop Red line, which names 22%.

- **M7** `[neon]` MEDIUM · Tile controls pill over a bright picture · `room/QualityChoice.svelte:53`
  (unchosen options `text-muted-foreground` on `bg-raised/90`, `room/StageTile.svelte:107`).
  Over a white frame, dark muted on the composited pill is **4.10:1** (light theme: 4.90:1
  over black).
  Fix: unchosen options in `text-soft` (6.83:1), or the pill at 95%.

- **M8** `[both]` LOW · Usage meters and the volume track · `UsageMeter.svelte:19`,
  `owner/Usage.svelte:127,136`, `room/ShareAudio.svelte:108,126`; `owner--usage.dark.*`.
  The track is raised-2 on stage (1.20:1 dark, 1.37:1 light) and on raised (1.13:1). At 0%
  the meter is invisible apart from the tick. The `opacity-30` projected stretch can barely be
  seen.
  Fix: a `--track` token (or `bg-faint/40`) that shows the scale at 0%, and a stronger
  projected stretch.

- **M9** `[neon]` LOW · direction (D3) · Secondary buttons and inputs that sit on raised-2
  inside the inspector, You and the foot panel · `ui/button/button.svelte:13` with
  `class="bg-raised-2"` sites (`owner/People.svelte`, `You.svelte`, `room/FootPanel.svelte:70`),
  `owner/Usage.svelte:195`.
  A control that already rests on raised-2 hovers and focuses to raised-2, so its hover and
  focus show no change.
  Fix: a hover step above raised-2 (see D3).

- **M10** `[neon]` LOW · Browser tab · `src/app/favicon.svg`.
  The middle (eye) dot is the dark theme's `#62d2de`. On a light tab it is **1.78:1** on white
  and 1.62:1 on `#f4f4f5`; neon's 1.84:1 is slightly off. The outer dots are 3.25:1 on white.
  Fix: a `@media (prefers-color-scheme: light)` block in the SVG that switches the middle dot
  to the light eye `#0a7f8b`.

- **M11** `[neon]` LOW · Every surface · `src/app/app.css:15-55`.
  There is no `@media (prefers-contrast: more)` override, so a member who asks for more
  contrast gets none.
  Fix: one override block per theme that lifts faint, dim and muted and strengthens M2's
  control ring.

## 02 better-writing

- **M12** `[neon]` HIGH · The list of rooms with no room · `pages/Rooms.svelte:48-78`; reachable
  through `removal.onlyRoom` (`en.ts:404`: "They stay a member with no room until you tick
  one").
  A member with zero rooms gets the "Rooms" heading over an empty `<ul>`, with no word and no
  way on.
  Fix: an empty state in en and pt-BR, for example "No rooms yet" / "Ask the owner to add you
  to a room." The owner cannot reach this page with zero rooms.

- **M13** `[both]` MEDIUM · Invite page · `pages/Invite.svelte:45` (title "graeae"), no `h1`;
  `invite--fresh.*`, `invite--sample.*`.
  A screen reader lands on a page with no name, and a friend who opens the link sees the mark,
  "Join as Fê" and one line, with no word of what this is.
  Fix: `PageTitle` "Invite · graeae" and an `h1` ("You're invited to graeae", visible or
  visually hidden) above Join.

- **M14** `[neon]` MEDIUM · Tile control "Back to the grid" · `en.ts:194`, `pt-BR.ts:216`.
  "Grid" is on GLOSSARY.md:73's _Avoid_ list for Stage. DESIGN.md's tile paragraph quotes the
  same string.
  Fix: a glossary-clean label. Neon's "Back to the stage" is ambiguous, since the focused share
  is on the stage too; something like "Show every share" / "Mostrar todos" fits better. Update
  DESIGN.md's quote with it.

- **M15** `[both]` MEDIUM · You and owner device lists · `pages/You.svelte:256-263`,
  `owner/People.svelte:352,361`.
  Every device's button is named "Forget". The device's name is on the `<li aria-label>`,
  which does not reach the button, and two devices can share a label ("Chrome on Windows").
  The owner's current-device confirm says "Forget" (`People.svelte:352`) where You says
  "Forget this device" (`You.svelte:253`).
  Fix: `aria-label` "Forget Chrome on Windows" (it starts with the visible label, so Label in
  Name holds), with `aria-describedby` pointing to the "Last used …" line. Use "Forget this
  device" in People too.

- **M16** `[opus]` MEDIUM · Owner, People list heading · `owner/People.svelte:230-233`,
  `en.ts:252`; `owner--people.*`.
  The heading reads "5 here now" with the total at its right, every row says "Here now", and
  the inspector says "5 members, 5 here now". Two different counts sit under one label.
  Fix: heading "Members" with the total at its right, the pattern Invites and Rooms use.

- **M17** `[opus]` MEDIUM · The list of rooms, who is here · `pages/Rooms.svelte:64-65`.
  The whole `andList` line is truncated.
  Fix: cap it at three names plus "and N others" (the `watchersLine` pattern in
  `en.ts:352-366`), so it never needs to truncate.

- **M18** `[opus]` LOW · Empty-stage watch choices · `room/StageChoice.svelte:39`.
  The `aria-label` is "Watch Bia's screen" while the visible text is "Bia / screen", which
  breaks Label in Name (2.5.3): voice-control users say what they see.
  Fix: build the name from the visible text plus a visually hidden "Watch".

- **M19** `[neon]` LOW · New invite and New room names · `en.ts:284,298` (and pt-BR).
  The placeholders are instructions ("The name everyone will see"); visible labels already
  exist.
  Fix: a short example ("Bia", "Movie night"), or no placeholder.

- **M20** `[neon]` LOW · Small consistency · `en.ts:131` `starting: "Starting"` (pt-BR:146)
  next to "Reconnecting…"; `en.ts:91` "Press Add a device" where pt-BR says "Clique em".
  Fix: "Starting…" / "Iniciando…" wherever it is a state; one verb in both languages. Neon's
  "Remove Bia" for the removal button is optional, since the title already names the object.

- **M21** `[neon]` LOW · Setup and Raise strings in pieces · `pages/Setup.svelte:62`
  (`missingBodyBefore/After`), `owner/RaiseConfirm.svelte:41,48` (`addsBefore/After`).
  Each locale owns its own halves, so word order works for one inserted value. Fix only if 02
  rewrites them: return `Part[]` as `watchersLine` does.

- **M22** `[opus]` LOW · Usage footnote · `en.ts:323`.
  "much more for watching through the relay": "relay" is not a glossary word and is not
  explained.
  Fix: name it ("…when watching goes through Cloudflare's relay") or drop the clause.

- **M23** `[both]` LOW · Index with JavaScript off · `index.html`.
  There is no `<noscript>`, so the page is blank.
  Fix: a `<noscript>` with "graeae needs JavaScript to run." in the centred style, in both
  themes.

## 03 better-typography

- **M24** `[both]` HIGH · Stage, budget strip · `room/BudgetStrip.svelte:13-15`;
  `room--budget-95-member.*`, `room--budget-80-owner.*`.
  The strip is a fixed `h-control` and its `<p>` is `truncate`d, so the warning is cut with no
  way to read the rest. At 1366 with the bar open, English at 95% only just fits. In pt-BR (94
  characters, plus the owner's link), or in a half-width window, the half that says watching
  stops is cut.
  Fix: `min-h-control py-2` on the strip, drop `truncate`, let the text wrap with
  `text-pretty`, and keep the owner's link `self-center shrink-0`.

- **M25** `[both]` MEDIUM · Owner inspector headings and the room address ·
  `owner/People.svelte:286-287`, `owner/Rooms.svelte:316,322-323`.
  Names of up to 40 characters, and room addresses, are truncated in the one place that shows
  the thing in full.
  Fix: `wrap-break-word` (the room's `h1` in `BarHeader.svelte:53` already does this).

- **M26** `[neon]` MEDIUM · Sharer notes, Usage, anything with a value and a unit ·
  `en.ts:149,152`, `pt-BR.ts:169,172`, the gigabyte and dollar formatters.
  "120" and "Hz" break across two lines in `room--sharer-notes.dark.1366x768` (checked).
  Fix: a non-breaking space between number and unit (`120 Hz`, `60 fps`, `48 fps`, the GB
  values) in both catalogs.

- **M27** `[both]` LOW · Copy in both catalogs · e.g. `en.ts:267,268,401,407`, and the
  apostrophes throughout ("Fê's", "You're").
  The copy uses straight quotes and apostrophes.
  Fix: “Nothing here”, “Let back in”, ’ (pt-BR “Nada por aqui”). Update every test that
  matches these strings in the same change.

- **M28** `[both]` LOW · Setup's missing secrets, invite and device links ·
  `pages/Setup.svelte:62-69`, `owner/People.svelte:382`, the You device link, `owner/Invites.*`;
  `setup--secrets-missing.*`, `owner--invites.*`.
  `.secrets`, `TURN_KEY_ID` and URLs are set in Geist sans, and the secret names sit in
  `bg-raised rounded-md` pills that look like the buttons above the primary.
  Fix: `font-mono` (Geist Mono is loaded) with `translate="no"`; the secret names as a plain
  code list, not pills; URLs `break-all`.

- **M29** `[neon]` LOW · The type scale · `app.css:69-81`.
  Font sizes and line heights are in px, so a member's browser font-size setting is ignored.
  `--label-lh` (18/13 = 1.385) is tight for notes that wrap to three or four lines
  (`SharerNote`, the Usage footnotes).
  Fix: sizes in rem and line heights unitless, within the one scale block (DESIGN's One Scale
  Rule; spacing stays on the rem). Label leading ≥1.4 where it wraps. Weigh it on captures;
  page zoom already scales px.

- **M30** `[neon]` LOW · Names next to punctuation, multi-line hints ·
  `room/PersonRow.svelte:63,87` ("· you"), `room/StageTile.svelte:135`,
  `owner/Usage.svelte:174,223,268`.
  Names are not isolated for direction, and multi-line hints have no `text-pretty`.
  Fix: wrap names typed by people in `<bdi>`; `text-pretty` on multi-line hints and footnotes.

## 04 better-layout

- **M31** `[opus]` MEDIUM · Room bar with two own shares at 1366×768 · `room/OwnShare.svelte`,
  `room/Bar.svelte`; `room--sharer.dark.1366x768`, `room--sharer-notes.dark.1366x768`
  (checked: the list keeps about three rows, and "Owner" scrolls under the fade).
  Both previews shrink to about 200px, sit flush left with about 100px empty beside them, and
  push the people list off.
  Fix: put two own shares side by side at half width (or collapse the second to a one-line row
  with its Stop), give the people list a floor of three rows, and let notes collapse.

- **M32** `[both]` LOW · Scroll regions and the owner page's close button ·
  `components/Overlay.svelte:94`, `pages/Owner.svelte:117-120`, `room/Bar.svelte:15`,
  `room/Rail.svelte:42`, `room/Stage.svelte:69`; `owner--usage-past-80.light.1366x768`.
  None of the five scrollers sets `overscroll-behavior`, so scrolling past the You panel
  scrolls the room beneath. The owner page's sticky Close has no backing and `<main>` has no
  scroll padding, so content slides under the bare X.
  Fix: `overscroll-contain` on all five; `scroll-pt-12` on the owner `<main>`, and a backing
  behind the close button (or room kept clear for it).

- **M33** `[neon]` LOW · Owner, Usage budget row · `owner/Usage.svelte:185-211`;
  `owner--raise-confirm.dark.1920x953`.
  `w-28` input + Save + `ml-3` leaves "Up to $50.00 a month" about 110px, so "month" breaks onto
  its own line; pt-BR is longer.
  Fix: move the cost line under the input and Save row, as "Next reset" sits under Reset day.

- **M34** `[neon]` LOW · Rail · `room/Rail.svelte:42`.
  The rail's list scrolls without the 16px bottom fade the bar's list has.
  Fix: the same mask on the rail's `<ul>`.

## 05 better-accessibility

- **M35** `[both]` HIGH · Focus everywhere · `outline-none` with `focus-visible:ring-*` in 18
  files: `ui/button/button.svelte:7`, `ui/input/input.svelte:28,41`,
  `ui/checkbox/checkbox.svelte:20`, `YouMenu.svelte:40`, `room/PersonRow.svelte:60,82`,
  `room/Rail.svelte:52`, `room/StageTile.svelte:102`, `room/QualityChoice.svelte:53`, the
  owner pages and others.
  Tailwind 4's `outline-none` is `outline-style: none` with no forced-colors fallback (unlike
  `outline-hidden`; checked in `node_modules/tailwindcss`). Forced colours removes the
  box-shadow ring, so Windows High Contrast, on the product's own platform, shows no focus at
  all. The rings also differ in other ways: `ring-offset-background` paints a ground-coloured
  2px seam on stage, raised and the inspector (opus #30), and a row's ring is clipped at
  `.people`'s overflow edge (`room--budget-80-owner.dark.1920x953`).
  Fix: drop the ring utilities and let the global `:focus-visible` outline (`app.css:251-254`)
  draw focus; use `-outline-offset-2` on full-bleed rows inside scrollers.

- **M36** `[neon]` HIGH · Owner, Rooms, renaming a room · `components/Overlay.svelte:70-79`,
  `owner/Rooms.svelte:158-163`.
  The Overlay's Escape handler listens on `window` in the capture phase, so it runs before the
  rename input's own handler: Escape while renaming closes the whole owner page instead of
  cancelling the rename (checked; no test covers it). A tooltip's Escape is caught the same
  way.
  Fix: let a focused field handle Escape first (bubble phase, or skip when the event's target
  is an input with its own handling). Keep what the capture phase was for: a confirm or menu
  inside still closes first (`test/browser/screen.spec.ts:244-250`).

- **M37** `[both]` HIGH · Names truncated with no way to the full value ·
  `room/PersonRow.svelte:53,63,87`, `room/StageTile.svelte:135`, `YouMenu.svelte:61`,
  `room/OwnShare.svelte:64` (a `title` only, which hover shows but the keyboard cannot reach),
  `owner/People.svelte:249`, `owner/Rooms.svelte:251`, `owner/Invites.svelte:148`.
  Display names run to 40 characters in a 316px bar or a 170px strip caption. Two long names
  that share a prefix ("Fernanda S…") cannot be told apart.
  Fix: on focusable rows, the Tooltip the rail already uses (`room/Rail.svelte:45-70`), which
  opens on focus too; `title` where nothing is focusable. M25 handles the inspector by
  wrapping.

- **M38** `[both]` MEDIUM · Focus dropped to `<body>` · `room/FootPanel.svelte:38-48` (cancel and
  close; Escape only works while focus is in the panel), `room/StageTile.svelte` (Focus, Back
  and Stop watching remount when a tile moves or is stopped), `pages/You.svelte:244-263` and
  `owner/People.svelte:340-362` (Forget swaps to Keep / Forget and back).
  Fix: FootPanel returns focus to the button that opened it; a moved tile focuses its own
  Focus or Back control; a stopped tile focuses the row's share icon; the Forget swap focuses
  Keep when it opens, and Forget when Keep is pressed.

- **M39** `[both]` MEDIUM · Status messages · `pages/Room.svelte:426-435` (handed over, failed
  to share), `pages/You.svelte:204-208,273-275,280,299`,
  `owner/People.svelte:266-267,375,403-405`, `owner/Invites.svelte:196-200`,
  `owner/Rooms.svelte:279-280,313-314`, `owner/Usage.svelte:214-222,261-265`.
  `role="alert"`, `role="status"` and `aria-live` regions are mounted inside `{#if}` together
  with their text, which is often not announced. "Saved" and "Copied" are label swaps on the
  focused button and announce nothing.
  Fix: keep each region always mounted and render the text into it, as `room/Stage.svelte:46-58`,
  `room/OwnShare.svelte:85` and `owner/People.svelte:256` already do. For "Copied", keep the
  button's name and write "Link copied" into a region that is always there.

- **M40** `[both]` MEDIUM · Forms · `pages/You.svelte:189-207`, `owner/Invites.svelte:166,195`,
  `owner/Rooms.svelte:267,278,292,307`, `owner/Usage.svelte:186,201,242,257`,
  `pages/Invite.svelte:57`.
  - Error `<p>`s are not tied to their inputs: the description and the error have no
    `aria-describedby` (only Usage does it, at `:194`).
  - Invites and Rooms set no `aria-invalid`, and a failed submit does not move focus to the
    field.
  - The display name has an `aria-label` but no `<label>`, and `autocomplete="off"` on the
    member's own name (1.3.5).
  - The create buttons stay disabled until the form is valid, with nothing saying what is
    missing.
  - A pending submit natively disables the focused button, which drops focus.

  Fix: `aria-describedby` and `aria-invalid` on every field. Keep the create buttons enabled,
  and on submit focus the first missing field and say what it needs ("Pick at least one room",
  "Give it a name", in 02's voice). Give the name a real `<label>` and
  `autocomplete="nickname"`. While a submit is pending, use `aria-disabled` with a guard in
  the handler, and a busy label ("Saving…").

- **M41** `[both]` MEDIUM · Room in rail mode · `room/Rail.svelte`, `room/BarHeader.svelte:53`;
  `room--rail.*`.
  Folding the bar removes the page's only `h1` (the room's name).
  Fix: a visually hidden `h1` with the room's name while the bar is folded. The rail's other
  cues are M54.

- **M42** `[both]` MEDIUM · Every move between pages · `router/Router.svelte:44-49`,
  `pages/Room.svelte:314-340`, `pages/Owner.svelte:122-135`.
  Focus does not move and nothing is announced on Rooms → Room, Room → Rooms or between owner
  sections, so focus is left on a removed node. There is no way past the bar to the stage.
  Fix: after a swap, focus the new page's `h1` (`tabindex="-1"`, no ring on programmatic
  focus); `PageTitle` already times the title. Add a visually hidden "Skip to the stage" link
  before the bar.

- **M43** `[neon]` MEDIUM · Rail share buttons while live or starting ·
  `room/ShareButtons.svelte:45-67`, `ui/button/button.svelte:7`.
  The rail's icon-only buttons are natively `disabled`, and the button sets
  `disabled:pointer-events-none`, so their tooltip ("Screen live", "Starting screen share")
  never opens and they leave the tab order. Corrected from neon: the `aria-label` remains, so
  screen readers still have the name; sighted pointer and keyboard users lose it.
  Fix: `aria-disabled` with a guard in the handler for the rail's buttons, and no
  `pointer-events-none` on `aria-disabled`.

- **M44** `[both]` MEDIUM · also: 07 · Motion that ignores reduced motion ·
  `owner/ConfirmDialog.svelte:35`, `UsageMeter.svelte:28`, `owner/Usage.svelte:141`.
  The confirm's dim fades in with no `motion-reduce:animate-none` (its content has one, at
  `:37`). The meter fills animate `width` with no guard. These are the only ungated motion in
  the app.
  Fix: gate all three here. 07 then moves the fills to `transform: scaleX()` from the start.

- **M45** `[neon]` MEDIUM · Room keyboard shortcuts · `pages/Room.svelte:263-272`.
  `s` (share screen) and `[` (fold) are single-character shortcuts that are always on outside
  fields, and nothing turns them off (WCAG 2.1.4, Level A).
  Fix: a "Keyboard shortcuts" setting on You, on by default and kept per device.

- **M46** `[both]` LOW · Empty stage · `room/StageEmpty.svelte:69,83` vs `:89`.
  The used-up and following states lead with a `<p>`; only the default state leads with an
  `<h2>`.
  Fix: an `<h2>` in every state, styled as `:89` is.

- **M47** `[both]` LOW · `aria-label` on elements that cannot take one · `pages/You.svelte:230`,
  `owner/*` `<li aria-label>`, `owner/People.svelte:382`, `owner/Rooms.svelte:323` (`<p>`).
  The labels are prohibited or ignored, so they suggest a name that is never read.
  Fix: remove them; where the name matters, use visible text, or `aria-describedby` from the
  control.

- **M48** `[neon]` LOW · Small ones:
  - "Click for sound" in the strip is icon-only with no tooltip
    (`room/WatchedPicture.svelte:111`).
  - Setup's "Go to the room" is a button that navigates (`pages/Setup.svelte:70`); use
    `href`.
  - The owner nav's `role="meter"` sits inside a link (`pages/Owner.svelte:102-114`); give the
    link a plain name and hide the meter from the accessibility tree.

## 06 better-ui

- **M49** `[neon]` MEDIUM · direction (D4) · Everything that floats · `app.css:136`,
  `components/Overlay.svelte:92`, `owner/ConfirmDialog.svelte:37`, `room/FootPanel.svelte:81`,
  `room/StageTile.svelte:107`; `you--owner.dark.*`, `owner--removal-modal.dark.*`,
  `room--sample-rail.light.*`, `room--sample-hover.light.1366x768`.
  One `--lift` (`rgb(0 0 0 / 0.4)`) serves both themes: it is lost against dark grounds and
  heavy around light tooltips. The tile controls pill has no lift and blends into bright
  pictures; DESIGN does not list it among what floats. Panels have no edge in forced colours.
  Fix: see D4.

- **M50** `[neon]` MEDIUM · direction (D5) · Nested corners and picture edges ·
  `components/Overlay.svelte:92` with `pages/Owner.svelte:78,117` (12px outside, 8px inset,
  12px inside: pinched in `owner--people-member.light.1366x768`), `room/StageTile.svelte:107`
  (pill 6px, 2px padding, 6px buttons), `YouMenu.svelte:56` (12px, 4px, 6px),
  `room/StageTile.svelte:92` and `room/OwnShare.svelte:59`.
  A bright 16:9 share fills its frame edge to edge and melts into the white light stage
  (`room--sample-hover.light.1366x768`).
  Fix: see D5.

- **M51** `[opus]` MEDIUM · direction (D6) · Form and action errors · `pages/You.svelte:205,274`,
  `owner/Invites.svelte:197`, `owner/Rooms.svelte:280,314`, `owner/Usage.svelte:215,262`,
  `pages/Room.svelte:432`.
  Errors are `text-muted-foreground text-xs`, the same as hints; only a field's ring differs,
  and some errors have no field.
  Fix: errors in `text-soft` with a 16px `circle-alert` in `fg` at the start: a shape, not
  colour, so red stays for removing.

- **M52** `[opus]` MEDIUM · Forgetting another device · `pages/You.svelte:256-263`,
  `owner/People.svelte:149`.
  One click forgets the device at once, with no confirm or undo, and the button is grey until
  hovered. The friend then needs a new device link.
  Fix: the inline swap already built for this device ("Forget" → Keep / "Forget Chrome on
  Windows") for every device, or a five-second "Forgotten · Undo" in the row. Its focus
  handling is M38.

- **M53** `[both]` LOW · Share buttons, live and starting · `room/ShareButtons.svelte:48-63,79-80,93`;
  `room--sharer.*`, `room--budget-95-member.*`.
  "Screen live" (disabled) and "Share webcam" (enabled) are the same raised button with a
  slightly different grey text (opus). The webcam button's `disabled:opacity-100` is
  unconditional, so "Starting" on the webcam stays at full opacity while the screen's dims to
  40% (neon).
  Fix: the live state as a ghost with no fill, so the action still available is the only
  filled control; apply the opacity override only while live.

- **M54** `[both]` LOW · Rail · `room/Rail.svelte:55-72`, `Avatar.svelte` `.sharing`;
  `room--rail.dark.1920x953`.
  Whether a member shares shows only as the initial's brightness (fg vs soft), and the tooltip
  does not say it. The follow dot and the reconnecting breathing are already drawn in the rail
  (opus's claim that they are lost is wrong; see Dropped).
  Fix: a small grey share badge on a sharing avatar, and "sharing" in its tooltip.

- **M55** `[neon]` LOW · Icons and hover · `room/BudgetStrip.svelte:14`,
  `owner/People.svelte:261`, `owner/Usage.svelte:220`, `room/StageChoice.svelte:82`,
  `room/ShareAudio.svelte:119-122`, `room/StageTile.svelte:172`.
  Standalone `CircleAlert`s keep Lucide's stroke of 2, against DESIGN's 1.75. Raw `:hover`
  rules are not inside `@media (hover: hover)`, so they stay latched after a tap on a touch
  laptop.
  Fix: `stroke-[1.75]` on those icons; gate the raw hovers. Non-scaling strokes are optional,
  judged on captures.

- **M56** `[neon]` LOW · Small polish:
  - The budget strip's "Usage" link rests as muted text on the amber tint and reads as static
    (`room/BudgetStrip.svelte:21-26`).
  - The watch shortcuts are 2px apart (`room/Shortcuts.svelte:25`).
  - Buttons with a leading icon have no optical padding on the icon side.
  - Firefox's range thumb has no hover (`room/ShareAudio.svelte:133-139`).

## 07 better-motion

- **M57** `[neon]` MEDIUM · Switching theme · `lib/theme.svelte.ts:28-31`.
  Toggling `.dark` runs every `transition-colors duration-150` at once, so the whole page
  smears from one theme to the other.
  Fix: suppress transitions for one frame around the toggle (the `better-motion` theme-switch
  recipe).

- **M58** `[neon]` LOW · Confirm vs overlay entry · `owner/ConfirmDialog.svelte:35-38`,
  `components/Overlay.svelte:105-108`.
  The confirm uses tw-animate's defaults; the overlay uses 180/220ms with `--ease-out`.
  Fix: one timing and easing for both.

- **M59** `[neon]` LOW · Small swaps · Copy → Check (`pages/You.svelte:201,299`,
  `owner/People.svelte:387`, `owner/Invites.svelte:229`, `owner/Rooms.svelte:330`) and
  `YouMenu.svelte:52-57`.
  Copy swaps to Check abruptly, and the menu has no transform origin and no exit.
  Fix: a short cross-fade on the icon swap; the menu's origin from
  `--bits-dropdown-menu-content-transform-origin` and a brief close, or leave both instant if
  07 judges that calmer.

- **M60** `[neon]` LOW · direction (D7, rejected) · Button press · `ui/button/button.svelte:7`.
  Neon proposes a 0.96 active scale on every button.
  Not to be done unless the owner overrides D7.

## 08 states and break

- **M61** `[opus]` HIGH · Invite and Setup, and every page loaded through `load()` ·
  `pages/Invite.svelte:38`, `pages/Setup.svelte:34`, `lib/api.ts:41,55`.
  Any failure becomes "refused": a network error is caught as refused, and `answer()` returns
  null (refused) for every non-ok status, 5xx included. A friend with a good invite on a flaky
  connection is told "Nothing here. … ask them for a new one". The owner's setup reads as a
  wrong secret.
  Fix: tell a refusal (403/404) apart from a failure (no answer, 5xx). On failure, show in the
  same centred stack "Couldn't reach graeae." / "Check your connection, then try again." with
  a secondary Try again that runs the request again.

- **M62** `[opus]` HIGH · Owner, People, Cancel invite · `owner/People.svelte:201-202`.
  `fetch(DELETE).catch(() => null)` never checks the answer, and the invite is removed from
  the screen anyway. A failure reads as success: the owner believes a live link is dead.
  Fix: check `response.ok`. On failure keep the invite and say "Couldn't cancel the invite. Try
  again." in a region that is always there (M39).

- **M63** `[both]` HIGH · Any address when the instance throws · `src/worker/index.ts:32-35`.
  `catch { log; throw }` serves Cloudflare's default error page: unbranded, English only, with
  no way forward.
  Fix: for navigations, answer 500/503 with a small HTML page in graeae's voice, in both themes
  ("Something went wrong on graeae's side." / "Reload in a minute." with a Reload link). For
  `/api/`, answer JSON. Keep it distinct from the refused 404 (`REFUSED_MARK`). The copy
  follows 02's rules.

- **M64** `[opus]` MEDIUM · Owner, People: tick a room, forget a device, remove ·
  `owner/People.svelte:93-104,124-139,149-161`.
  A failed request only calls `refresh()`: the tick snaps back or the device stays, with no
  word.
  Fix: one always-mounted status line under the inspector: "Couldn't change Bia's rooms. Try
  again." / "Couldn't forget that device. …" / "Couldn't remove Bia. …".

- **M65** `[opus, corrected]` MEDIUM · Room, watch controls once the usage budget is used up ·
  `pages/Room.svelte:459`, `lib/room-client.svelte.ts:457-461,523-524`.
  Only `StageEmpty` learns `usedUp`. The row share icons and the watch shortcuts stay live. A
  click on a share icon does nothing: `watch()` returns before asking, so the eye does not
  light, contrary to opus's reading. It first clears `following`, so it also unfollows,
  silently.
  Fix: while used up, make share icons and shortcuts `aria-disabled` with the tooltip
  "Watching is stopped: the usage budget is used up", and do not let the click change
  following. Confirm the shortcuts' behaviour in a browser.

## 09 viewport

- **M66** `[neon]` HIGH · 200% zoom on 1366×768 (683×384 CSS px) and narrow windows ·
  `room/StageEmpty.svelte:113` (`flex gap-3`, no wrap), `room/StageChoice.svelte:66-67`
  (fixed 224×136), `app.css:226-231` with `pages/Owner.svelte:78-79,121` and
  `components/Overlay.svelte:82,94`.
  With the 316px bar, the stage is about 367px wide, so the two 224px share choices clip. The
  owner page's 240px nav, 80px padding and `owner-columns` (1fr + 360px + 48px gap), inside
  the overlay's 32px margins, leave the list column nothing below about 792px of viewport.
  Fix: `flex-wrap justify-center` on the share choices; `min-height` and `max-width: 100%` on
  a choice; stack `owner-columns` to one column under a container width (about 680px);
  smaller overlay and owner padding at narrow widths.

- **M67** `[neon]` LOW · Confirm width · `owner/ConfirmDialog.svelte:37`.
  `calc(100vw-48px)` includes the scrollbar's width.
  Fix: `calc(100%-48px)`.

---

## Direction proposals

The identity to keep: greys for every surface and word, and one eye colour that means
watching. None of the proposals below touches either.

| # | Proposal | From | Recommendation | Why | Phase |
| --- | --- | --- | --- | --- | --- |
| D1 | A second, non-colour cue on watched share icons | both | **Adopt with changes**: the lit shortcut's raised-2 pill (an existing pattern), not neon's eye-tinted pill or filled glyphs | Fixes 1.4.1 and keeps the eye on the glyph only, so the One Eye Rule holds | 01 (M1), also 06 |
| D2 | 1px rings on inputs, 1.5px on unchecked checkboxes; amend "Tone Not Lines" | both | **Adopt** in `--dim`; reject neon's ring values, which fail 3:1 | The rule already allows rings on controls; a field you cannot see is worse than a line | 01 (M2) |
| D3 | A hover step above raised-2 (neon's `--raised-3`) | neon | **Adopt with changes**: a state mix (raised-2 toward fg by a few %), not a fourth named surface grey | Keeps three surface tones; gives controls on raised-2 a hover | 01 (M9) |
| D4 | `--lift` per theme, a 1px highlight ring in dark, lift on the tile pill, transparent border for forced colours | neon | **Adopt with changes**: a softer light lift, lift on the tile pill, and the forced-colours border yes; the dark ring only where captures show an edge lost, at ≤8% white | Depth in dark and calm in light without turning floating panels into outlined boxes | 06 (M49) |
| D5 | Concentric nested radii; 1px inset outline on pictures and previews | neon | **Adopt**: owner panel outer 20px (12 + 8); pill and menu radii to match; a 10% picture outline in both themes, recorded in DESIGN's Shapes | Pinched corners show in captures, and bright shares melt into the white stage | 06 (M50) |
| D6 | Errors with an fg `circle-alert` and soft text | opus | **Adopt** | A shape tells an error from a hint without spending red, which stays for removing | 06 (M51) |
| D7 | A 0.96 press scale on every button | neon | **Reject** | DESIGN's press states are tonal and its motion quiet; scaling the most frequent action adds motion for no gain | 07 (M60) |

## Must not regress

Both reviewers named these; each phase checks its diff against them.

- **The Grey Ones and stage dominance**: the chrome stays neutral so the shares supply every
  colour (`room--sample-busy.*`, `room--sample-three.*`).
- **The One Eye Rule, red and amber**: eye only for watching (share icons, the follow dot, the
  mark's middle dot); stop-red only for destructive actions; amber only for the budget warning
  and a projected overrun.
- **One filled primary per surface**: Share screen in the room, Join on Invite, the create
  buttons, Raise. The empty stage's cards stay raised, not filled.
- **Text contrast**: every text pair passes 4.5:1 in both themes except M4, M5 and M7. Eye on
  ground 11.05:1 dark; warn on stage 10.22:1 dark and 5.19:1 light.
- **Reduced motion is honoured everywhere it moves**, except M44: avatar breathing and the eye
  scale, row-share breathing, FootPanel, SharerNote, the reconnecting pill, tile arrival,
  "Click for sound", Overlay, the confirm's content, the mark's loop, the volume thumb, and
  the hold-back at 1ms.
- **Always-mounted status regions**: the budget warning and reconnecting pill
  (`room/Stage.svelte:46-58`), own-share notes (`room/OwnShare.svelte:85`), and "still
  stopping" (`owner/People.svelte:256`). M39 copies this pattern.
- **IconButton**: `aria-label`, tooltip, `aria-keyshortcuts` and `aria-pressed` together;
  Lucide icons are `aria-hidden`.
- **Radio groups**: QualityChoice and You's Appearance and Language are radiogroups with roving
  tabindex and Arrow, Home and End.
- **Overlay discipline**: `role="dialog"`, `aria-modal`, the page under `inert`, Escape (a
  confirm or menu inside closes first; M36 must keep this), focus back to the opener (the You
  Menu's button when opened from the menu). Swap and SwapLayer keep covered pages inert.
- **Confirms**: they name the action and the object ("Remove Bia from graeae?"), say what
  happens in order, Cancel holds the initial focus, and Raise states the dollar ceiling.
- **The hold-back and whole-page swaps**: no loading flash on any capture; `PageTitle` sets
  titles at the swap; `pnpm perf` guards it.
- **Before first paint**: theme and `lang` are set before paint, the language options carry
  their own `lang`, `color-scheme` is declared, and zoom is not blocked.
- **Voice and glossary**: plain and warm, no exclamation marks, no
  user/account/stream/session/channel (M14's "grid" is the one slip); errors name the fix;
  plurals are handled; "Reconnecting…" uses the real ellipsis.
- **Small craft**: tabular figures on every count, amount and timer; `Intl.Segmenter` for
  initials; a double-click on a share icon counts once; the 720p mark; `text-wrap: balance` on
  headings.
- **Layout bones**: the stage grid fills at both sizes and centres a short last row; the focus
  strip scrolls under a fade; the bar meets the 1080p promise (316px); paired 112px own-share
  thumbnails on short viewports; the owner inspector sits at one place in all four sections,
  and the three columns hold at 1366.

## Not verified yet

| What | Why it is open | Phase |
| --- | --- | --- |
| A full keyboard walk of the room, owner page and You: tab order, every focus visible on every surface | Needs a browser | 05 |
| Screen-reader output: inserted live regions (M39), Forget names (M15), rail `h1` (M41), route moves (M42), StageChoice name (M18) | Needs a screen reader | 05 |
| Forced colours / Windows High Contrast: focus (M35), checkbox and inputs (M2), segmented controls | Needs `forced-colors: active` | 05 |
| Escape while renaming a room (M36) | The code is unambiguous; confirm it and add a journey | 05 |
| `prefers-contrast: more` (M11) | Nothing implements it yet | 01 |
| Contrast over live pictures: the tile pill (M7), "Click for sound", "Reconnecting…" over a bright frame | The captures' pictures are not bright | 01 |
| Watched vs not watched under colour-blind simulation (M1) | Needs a simulator on the captures | 01 |
| `you--over-list.light.1920x953` shows Appearance "Dark" on a light page | Probably the capture script forcing the class; one look | 01 |
| pt-BR rendered: budget strip (M24), share buttons, owner inspector, Usage row (M33) | Every `p0-baseline` capture is English | 02 (strings), then 03 and 04 |
| Theme-switch smear (M57) and motion played at 10× slow motion | Needs playback | 07 |
| What a click on a share icon or a watch shortcut does while the budget is used up (M65) | Read from code only | 08 |
| 200% zoom and a 960px half-width window: bar, budget strip, empty stage, owner columns (M66) | Needs a browser | 09 |

## Dropped

| From | Claim | Why dropped |
| --- | --- | --- |
| neon #15 (1) | Mute, "Hear only" and the own-share audio switch need `aria-pressed` | Each already swaps its label with its state ("Mute" / "Unmute", "Hear every share again"); adding `aria-pressed` to a label that changes states it twice |
| neon #20 (2) | `span()` / `timeAgo()` have edge bugs ("24 hours" for a day), and should use `Intl.ListFormat` / `RelativeTimeFormat`; `day()` hardcodes en-GB | The rounding is deliberate and reads correctly ("35 hours ago", "in a minute"); each catalog owns its list and date format, and en-GB gives the "12 December" the copy wants |
| neon #29 | Physical to logical properties across 30+ sites for RTL | graeae has en and pt-BR and no RTL locale is planned: churn across the codebase with no reader who gains |
| neon #18 (3) | Add `-moz-osx-font-smoothing` | Affects only Firefox on macOS; the product is Windows 11 Chrome and Helium (PRODUCT.md:36) |
| neon #33 (3) | Remove `select-none` from buttons | Unselectable button labels are the platform norm; nobody needs to select "Share screen" |
| neon #16 (part) | Guard `s` against Shift | Case-insensitive on purpose (Caps Lock); the WCAG 2.1.4 part is kept as M45 |
| opus #14 (part) | The rail hides who is followed and who is reconnecting | Wrong: `room/Rail.svelte:59-65` passes `followed` and `reconnecting` to Avatar, which draws the eye dot and the breathing. The `h1` (M41) and the weak sharing cue (M54) are kept |
| opus #16 (part) | A click while used up lights the eye | Wrong: `room-client.svelte.ts:524` returns before the share is asked for, so nothing lights. The dead control is kept as M65 |
| neon #1 (values) | `--control-border` `#52525b` / `#8e8e95` "verified ≥3:1" | They are 2.29:1 and 2.68:1 on raised; M2 uses `--dim` instead |
| neon #22 (part) | The tile pill without lift "contravenes DESIGN.md:258" | DESIGN's list of what floats does not name the pill; the lift is kept as a proposal (D4) |
