# 09: Persona 4 plain and entry pages (Rooms list, Invite, Setup, Nothing here)

**What to build:** Complete the Persona 4 transformation across every remaining route so a member never hits an unthemed page: turn the multi-room list into a Persona 4 channel directory with slanted hovered rows and live share counts, and give the invite join page, setup page, and "Nothing here" page cohesive Midnight Channel television standby framing with an optional lightweight Persona 4 ambient backdrop mounted only while Persona 4 is active.

Spec: [Plain pages and entry surfaces](../spec.md#plain-pages-and-entry-surfaces), [CRT transitions and ambient backdrop](../spec.md#crt-transitions-and-ambient-backdrop).

Blocked by: 03, 04

Status: ready-for-agent

- [x] Rooms list renders as a Persona 4 channel directory with broadcast header, slanted hovered room rows, clear present-member lists, and bold live-share count tags
- [x] Invite page renders with the Persona 4 broadcast mark, prominent slanted primary "Join as …" action button, and cohesive Midnight Channel standby framing
- [x] "Nothing here" and Setup (missing secrets) pages render in cohesive Persona 4 standby/signal-loss framing so every route matches the theme
- [x] Any Persona 4 ambient backdrop mounts conditionally only when Persona 4 is active, adding zero DOM overhead in Dark, Light, or Match system
- [ ] Dual-judge visual gate passed: both GPT 6.2 Sol (high) and Opus 5.5 (high) review rendered Playwright screenshots of the Rooms list, Invite, Setup, and "Nothing here" pages at 1920x953 and 1366x768 alongside the P4G references and the Design Bible ([§7, Pages and marks](../design-bible/07-pages-and-marks.md)) and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`); run it by [the gate playbook](../gate.md)

## Not yet known

- **The list with no room, outside Persona 4.** A member with access to no room (the owner took it all away) sees only the "Rooms" heading in Dark, Light and Match system. Persona 4 now shows one dead channel saying "No channels yet". The baseline line exists ("No rooms yet", `rooms.none`) but is shown only under Persona 4, since this ticket keeps the other appearances unchanged. Whether every appearance should show it is the owner's call.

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
