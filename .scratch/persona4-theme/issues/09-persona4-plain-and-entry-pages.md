# 09: Persona 4 plain and entry pages (Rooms list, Invite, Setup, Nothing here)

**What to build:** Complete the Persona 4 transformation across every remaining route so a member never hits an unthemed page: turn the multi-room list into a Persona 4 channel directory with slanted hovered rows and live share counts, and give the invite join page, setup page, and "Nothing here" page cohesive Midnight Channel television standby framing with an optional lightweight Persona 4 ambient backdrop mounted only while Persona 4 is active.

Spec: [Plain pages and entry surfaces](../spec.md#plain-pages-and-entry-surfaces), [CRT transitions and ambient backdrop](../spec.md#crt-transitions-and-ambient-backdrop).

Blocked by: 03, 04

Status: resolved

- [x] Rooms list renders as a Persona 4 channel directory with broadcast header, slanted hovered room rows, clear present-member lists, and bold live-share count tags
- [x] Invite page renders with the Persona 4 broadcast mark, prominent slanted primary "Join as …" action button, and cohesive Midnight Channel standby framing
- [x] "Nothing here" and Setup (missing secrets) pages render in cohesive Persona 4 standby/signal-loss framing so every route matches the theme
- [x] Any Persona 4 ambient backdrop mounts conditionally only when Persona 4 is active, adding zero DOM overhead in Dark, Light, or Match system
- [x] Dual-judge visual gate passed in round 3 (`~/.t3/persona4-work/09/round-3/`, verdicts `judge-gpt.md` and `judge-opus.md`: GPT 9.4/9.2, Opus 9.2/9.2): both GPT 6.2 Sol (high) and Opus 5.5 (high) review rendered Playwright screenshots of the Rooms list, Invite, Setup, and "Nothing here" pages at 1920x953 and 1366x768 alongside the P4G references and the Design Bible ([§7, Pages and marks](../design-bible/07-pages-and-marks.md)) and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`); run it by [the gate playbook](../gate.md)

## Comments

**Handoff (ticket 09, round 1).** Every criterion except the dual-judge gate is met. That gate was not run, by request. The screenshots for it are in `~/.t3/persona4-work/09/round-1/` (`index.html` is the contact sheet: Dark beside Persona 4, each state at 1920x953 and 1366x768; close-ups in `zoom/`).

**What changed.**

- `src/app/themes/persona4/pages.css` (new, imported by the theme's `index.css`) holds every Persona 4 rule for these pages, in `@layer persona4`. [§7, Pages and marks](../design-bible/07-pages-and-marks.md) now describes what it draws.
- `Backdrop.svelte` (new, `plain/`) is the ambient backdrop, mounted only while `theme.persona4` holds, `aria-hidden` and `pointer-events: none`. It has two grounds:
  - the night (`#2400B8`→`#0E007E`, faint teal scanlines, the streaks and ten four-pointed glints, R31/R37) behind the pages a member stands on alone;
  - the field's equalizer lozenges (R01/R11) behind the list.
  In Dark, Light and Match system it is not in the page at all, and leaving Persona 4 removes it live.
- `EntryPage.svelte` (new, `plain/`) is the centred column of Nothing here, the invite and setup. It keeps the same `main` and classes as before. Under Persona 4 it adds the yellow card, its ink band of stamps and the backdrop; `bare` keeps loading states plain on the night.
- `NothingHere.svelte` shows, under Persona 4, the stage's standby set with SMPTE bars reading `CH-00`. `Standby.svelte` gained a `channel` prop (default `CH-01`, unchanged in the room).
- `Invite.svelte` and `Setup.svelte` use `EntryPage`, and setup's file name and secrets list have slots. The invite's "Join as …" keeps the member's own case (§3).
- `Rooms.svelte` and `PlainPage.svelte`:
  - The heading carries a `TV` stamp under Persona 4 ("Channels", from the existing Persona 4 copy).
  - Each row has an `aria-hidden` channel tile (`CH 01`, a fixed 56px, per ticket 10's note on stamp widths) and slots.
  - A row's accessible name is unchanged.
  - Hover is white, lifted and underlined; keyboard focus is the ink plate (§9).
- The samples' `?sample=busy` gives the list six rooms: nine people in one, a long name, rooms with people and no shares.
- `scripts/capture/samples.capture.ts` has one appended block of shots, in en and pt-BR, listed below. Where an English rest shot would repeat an existing one, it is left to that one.
- `playwright.config.ts`: the Persona 4 list journey is its own file and project, `several rooms, Persona 4`, after `several rooms` and before `people`. `check-locators` treats any file that turns Persona 4 on as a Persona 4 file, so keeping it in `rooms.spec.ts` would have put that Dark journey under the check.
- The Bible: [§7, Pages and marks](../design-bible/07-pages-and-marks.md) has its two rows rewritten to match what was built. The old Rooms row said "hover is the ink slash with yellow", which §9 forbids, so pointer and keyboard are now told apart. [§8](../design-bible/08-copy.md) adds the new decorative stamps, which stay English in pt-BR as ON AIR does.

**How it was checked.**

- `test/browser/persona4-pages.spec.ts` (Seam 2, three journeys):
  - Nothing here has no backdrop under Dark, Light or Match system. Under Persona 4 it has one, hidden and pointer-proof, which goes when Persona 4 does.
  - Setup with two secrets missing lists them under Persona 4 and Dark, and its button goes on into the room, where there is no backdrop.
  - An invite in Dark has no backdrop. Under Persona 4 its button keeps "Pia" as written, and joining lands in the room.
- `test/browser/rooms-persona4.spec.ts` (Seam 2): under Persona 4 the list reads "Channels". It counts a live webcam as "1 share on air" and shows "No one here", with accessible names unchanged. Removing Persona 4 brings back "Rooms" and no backdrop. Enter and a click still open rooms.
- `pnpm typecheck` and `pnpm lint` are clean. `pnpm test`: 604 Workers tests passed; of 97 Playwright tests, 96 passed. The one failure was the loopback's sound steering, at `loopback.spec.ts:139` ("…moved to 400…"), the known flaky test in agent-environment 05. That file passed 14/14 alone straight after.
- Dark is unchanged. Dark shots of all four pages (both sizes, en and pt-BR, rest, hover and keyboard: 44 shots) were taken on the `feat/persona4-theme` tip's components and on this branch's. All are byte-identical. One differed on a first run by antialiasing around the header's gear, and matched on a rerun.

**Shots for the gate** (each `.dark.` and `.persona4.`, at both sizes):

- The list: `rooms--busy`, `-hover` (the third row, the long name) and `-keyboard` (the first row, by Tab), each also `-ptbr`. Also `rooms--sample` (three rooms) and `rooms--list`, the journeys' real app with a live room.
- The invite: `invite--sample` (rest, en), `invite--entry-ptbr`, and `invite--entry-hover` and `-keyboard`, each also `-ptbr`. Also `invite--fresh` from the journeys.
- Setup: `setup--secrets-missing` (rest, en, the journeys), `setup--missing-ptbr`, and `setup--missing-hover` and `-keyboard`, each also `-ptbr`. Setup's keyboard shot focuses its one button after a keypress, because Tab from the page's only control leaves the page.
- Nothing here: `nothing-here--stranger` (en, the journeys) and `nothing-here--entry-ptbr`.
- Loading states stay the shared `Loading` mark on the night, unchanged by this ticket.

**Evidence checklist** ([gate.md](../gate.md)):

- [x] Captured with Dark beside Persona 4, with the folder's `index.html`.
- [x] Every state at both sizes.
- [x] Hover on each control family: the list's rows and the entry pages' buttons.
- [x] Keyboard focus on each, the pointer moved away. Setup's is focused after a keypress, as above.
- [x] pt-BR for every surface with text, at both sizes.
- [x] The busiest layout (six rooms, nine people, a long name, pt-BR's "7 transmissões no ar") and the narrowest (1366x768).
- [x] Combinations of states: rows with and without shares, with and without people, on one list.
- [x] Motion: none in this ticket; the backdrop is still.
- [x] `pnpm pixels dupes` is clean.

**For the judges.**

- The stamps are English in pt-BR by §8.
- The list's long room name is cut with an ellipsis on the name line, beside its tag; the full name is the link's accessible name.
- The critique pass before this round, against the Bible and the references, made three changes:
  - the invite's button no longer upper-cases the member's name (§3);
  - a row's on-air tag moved to the name's line, so present names get the full width;
  - card paragraphs wrap balanced, so pt-BR's remember line leaves no word alone.
  Close-ups in `zoom/` show a focused row with its tile, a hovered row, the heading with its stamp, the equalizer, the card's band, the invite's button under the pointer, setup's secrets and focused button, the small standby set and the night's glints.

**Handoff (ticket 09, round 2).** This round follows fix brief 1 (round 1: GPT 8.5/8.3, Opus 8.5/8.5). The screenshots are in `~/.t3/persona4-work/09/round-2/` (`index.html`, Dark beside Persona 4, both sizes; a close-up of each fixed region in `zoom/`). The Bible records the changes: [§7, Pages and marks](../design-bible/07-pages-and-marks.md) (both rows), [§4](../design-bible/04-geometry.md) (the equalizer's scale; the needle flare, new) and [§8](../design-bible/08-copy.md) (the `CH-00` stamp).

**Fixed, in the brief's order.**

1. **Long room names.**
   - From 1600px wide the column grows to `min(1040px, 70vw)`, so at 1920 "Sunday movie night with the whole crew and their cousins" fits on one line.
   - Where a name still cannot fit (1366), it takes a second line, with the on-air plate pinned to the first. Past two lines it is cut.
   - The type size and the bold count are unchanged. Rows are `min-height`, so a two-line row grows.
2. **Invite keyboard ring.** `primitives.css` scales the ring's slant by a 36px slab. The card's slabs are 54px and 42px tall, so their rings now scale by their own height (`--p4-h`, in `pages.css`). Both legs run parallel at an even width, and the orange offset stays. The slab's line below has 8px more room, so the ring never touches it.
3. **The ellipsis.** "P4 Ellipsis" is a `@font-face` with Chakra Petch's 700 file for U+2026 only. It leads the room name's and present line's font stacks, so a cut ends on baseline dots.
4. **Missing secrets.** They are upright Chakra tags in ink on pale-2, with a 2px ink keyline and a red lamp each. There is no slant and no yellow on ink.
5. **The glints.** They are redrawn as needle flares: a 1 : 0.6 vertical axis and hairline arms, in four sizes (190/96/52, and 22–26px). The two big ones sit in opposite corners.
6. **The night's interference.**
   - The streaks and scanlines are one faint layer, masked so they fade out towards the middle.
   - Most of the ground is now the flat gradient, with the vignette kept.
7. **The equalizer.** It is `clamp(530px, 33.9vw, 650px)` wide with the SVG's own aspect: 120×38 lozenges at 1920 and about 100×32 at 1366. The left fade is kept.
8. **Idle rows.**
   - At rest a channel is only its slanted pale face: no keyline, no offset, 10px apart.
   - Hover adds the 2px ink keyline, a 6px offset, the white face, the lift and the underline.
   - Keyboard focus is the ink plate on its orange offset.
   - The silhouette, the tiles and the two states' contrast are unchanged.
9. **Polish.**
   - Nothing here's band has `CH-00` at the right.
   - The tiles' grey ring is now a 1.5px white keyline.
   - Both card buttons are italic Barlow 800. The invite keeps the name's case; setup's is in capitals.
   - The row names were already M PLUS Rounded 1c 800 (`--display`), as §7 says.

**Evidence the round-1 judges missed** (each `.dark.` and `.persona4.` at both sizes):

- `invite--long-name` and `invite--long-name-keyboard`, each also `-ptbr`. The name is "Maria Eduarda de Albuquerque Vasconcelos", 40 characters, the limit. Past about 26 characters the label sets on two balanced lines of an 80px slab (`data-long` on the button; the slab's slant and ring scale with it).
- `rooms--empty` and `rooms--empty-ptbr`. With no room, Persona 4 shows one dashed dead channel ("CH --", "No channels yet" / "Nenhum canal ainda"). Dark still shows only the heading; see `## Not yet known`.
- `rooms--many` and `rooms--many-ptbr`: 14 rooms, more than the window holds.
- `rooms--sample-ptbr`.
- `invite--refused`: an invite the instance refuses is Nothing here, by design. The pair is allowed in `scripts/capture/dupes.ts`, since the Dark shots match `nothing-here--stranger`.
- `rooms--loading` (`?sample=loading`) shows three fainter channel faces. `setup--working` shows the bare `Loading` mark on the night. The invite's loading is the same component, and the samples' server refuses an invite address from the first frame, so `setup--working` stands for both.

**Checks.**

- `pnpm test`: 604/604 Workers tests and 97/97 Playwright tests.
- `pnpm typecheck` and `pnpm lint` are clean.
- Dark: the shared pages changed only by data attributes, the `?sample` variants and a Persona-4-only branch.
- `pnpm capture` (Dark and Persona 4): 488 shots, exit 0. `pnpm pixels dupes` finds only the allowed pairs.

**Close-ups in `zoom/`**, all Persona 4:

| Fix | Shot and region |
| --- | --- |
| 1, long name | `rooms--busy-hover` 1920, one line; `rooms--busy-keyboard` 1366, two lines |
| 2, ring | `invite--entry-keyboard` 1366; `invite--long-name-keyboard-ptbr` 1366 |
| 4, tags | `setup--secrets-missing` 1920, at 3× |
| 5, flares | `nothing-here--stranger` 1920, the top-left and bottom-right flares |
| 6, streaks | `nothing-here--stranger` 1920, the left edge |
| 7, equalizer | `rooms--busy` 1920 and 1366, at 1× (the whole block) |
| 8, rows | `rooms--busy-hover` 1920 (idle around hover); `rooms--busy-keyboard` 1366 (focus over idle) |
| 9, polish | Nothing here's band (`CH-00`); a tile at 4×; setup's italic button |

No captured state cuts a name, since every sample name fits in two lines. So the ellipsis (fix 3) has no close-up; only a 41+ character name or a long present list in a narrow window would show it.

**Handoff (ticket 09, round 3).** This round follows fix brief 2 (round 2: GPT 9.2/8.8, Opus 9.0/8.5). The screenshots are in `~/.t3/persona4-work/09/round-3/` (`index.html`, Dark beside Persona 4, both sizes; close-ups in `zoom/`). The Bible records the changes in [§4](../design-bible/04-geometry.md) (Equalizer, Needle flare) and [§7](../design-bible/07-pages-and-marks.md) (both rows).

**Fixed, in the brief's order.**

1. **The invite's keyboard ring is one unbroken band.**
   - *Cause.* The ring is the button's box-shadow, cut by its clip-path into a parallelogram band. A box-shadow is never painted inside the element's own box. The base slab's 6px slant keeps its legs outside the box. The card's slabs slant 9, 12 and 18px, so the top of the left leg and the foot of the right one fell inside the box and were simply missing: rows 0–11 of the 54px slab, and more of the 80px one.
   - *Fix.* The focused card button also fills its box in the ring's colour (`background: var(--ring)`, in `pages.css`). The same clip-path then cuts one continuous band from box and shadow alike, and the plate covers the rest of the box.
   - *Test.* A new browser check in `test/browser/persona4-pages.spec.ts` screenshots the focused Join slab at 1366, for "Pia" and a 38-character name, and requires a ring leg, then field, then the plate on every row of the slab, on each side.
     - It failed first, on the old build: left leg rows 0–11, right leg rows 42–53.
     - It passes now.
   - *Verified.* A script read both legs on every slab row of all eight Persona 4 invite keyboard shots (entry and long name, each in English and pt-BR, at both sizes): both legs are whole in each.
     - On round 2's shots the same script finds the judges' breaks.
     - `pnpm pixels sample` at the judges' coordinates (x551–559/y441–446 and x806–814/y486–493 on the entry, x490–498/y428–435 and x869–876/y486–492 on the long pt-BR name) now finds ink `#161616` where it found only field.
2. **The equalizer is clear of the rows.**
   - The block now ends 24px short of the rows' right edge: `--p4-col-half`, half the column's content, is 336px at 1366 and `(min(1040px, 70vw) − 48px) / 2` from 1600px.
   - Its left columns are cut off where the window is too narrow, so the lozenges keep §4's scale (about 100×32 at 1366, 120×38 at 1920).
   - At 1366 that shows three columns and a faded fourth.
   - At 1920 it is about 416px wide rather than 650px, because the wider column would otherwise run over its left columns. The rest of the scale is unchanged.
   - `rooms--busy-keyboard-ptbr` and `rooms--many-end` at both sizes show it beside the rows.
3. **The tile keyline is inside the ink.** It is a 1.5px white keyline 2px inside the tile's ink edge (`inset 0 0 0 2px ink, inset 0 0 0 3.5px white`), as R41's screen has it.
4. **Polish (optional; done, since it was cheap).**
   - Each equalizer column's top lozenge, its cap, is solid `#FDF956` (R11) over a fainter body (`#FFF98A` at 60%), so the stacks read as levels.
   - The needle flares are near square: 0.9 as wide as tall, against R31's 167×170. They are hard white with no halo.

**New evidence.**

- **An ellipsis that renders.** Room names are capped at 40 characters (`DISPLAY_NAME_MAX`), which fit in two lines at both sizes, so a member can never see a cut room name. The cut a member does see is a crowd on the present line. The `many` sample's first room has 19 people, so `rooms--many` ends that line on "…", on the baseline (close-up at 1366).
- **`rooms--many-end`** (and `-ptbr`): the 14-room list scrolled to its end, the last rows beside the equalizer.

**Checks.**

- `pnpm typecheck` and `pnpm lint` are clean.
- `pnpm test`: 604/604 Workers tests; 97 browser and loopback tests, of which 96 passed in the full run.
  - The one failure was the media client's loopback "sound is steered smoothly": 11.25ms against its 10ms tolerance.
  - It touches no page or style and passed when rerun alone.
- `pnpm capture` (Dark and Persona 4): 496 shots, exit 0. `pnpm pixels dupes` finds only the allowed pairs.

**Close-ups in `zoom/`**, all Persona 4:

| Fix | Shot and region |
| --- | --- |
| 1, ring | the Join slab with both legs: `invite--entry-keyboard` and `invite--long-name-keyboard-ptbr`, each at 1366 and 1920 |
| 2, equalizer | `rooms--many-end` at 1366 and 1920; `rooms--busy-keyboard-ptbr` at 1366 |
| 3, tile | `rooms--busy-hover` 1920, at 4× |
| 4, flare | `nothing-here--stranger` 1920, the top-left flare |
| Ellipsis | `rooms--many` 1366, the first room's present line |

**Closing note (ticket 09).** The list with no room outside Persona 4 (Dark, Light and Match system show only the heading): the owner agreed to a follow-up, `.scratch/member-without-rooms/issues/01-the-list-for-a-member-with-no-room.md`.

The dual-judge gate passed in round 3 (GPT 9.4/9.2, Opus 9.2/9.2; `~/.t3/persona4-work/09/round-3/judge-gpt.md` and `judge-opus.md`). Non-blocking notes in those verdicts, passed to ticket 10:

- The equalizer shows 3 columns at 1920 where R11 has 5.
- The loading skeleton is a generic grey one.
- The empty list's dashed box is upright.
- A cut present list does not say how many are hidden.

Not deployed, per the ticket: the deploy is once, at the end of the spec, as tickets 04, 05 and 07 say.
