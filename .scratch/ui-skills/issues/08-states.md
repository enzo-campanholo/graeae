# Every state, then every stress scenario

Type: task
Status: ready-for-agent
Blocked by: 07
Spec: ../spec.md

Skill: `state-machine, then break` (`~/.claude/skills/state-machine, then break/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p8-states`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

For each component with more than one state (the room's stage and bar, shares, avatars, the You menu, the owner page's sections and confirms, the usage meter, the invite and setup pages, the Overlay, Loading), render every state with `state-machine` as `?sample=` fixtures, fix what looks wrong in any state, then stress it with `break` (long and pt-BR names, many members and shares, none, errors, slow network) and fix what breaks. Keep the fixtures that show real states, so `pnpm capture` shoots them from now on; delete the switcher and break's extreme-input scaffolding.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments

### Carried from 04

- Capture the bar's scroll-contained foot and the rail when they overflow, at both scroll ends, so the fade's states are on the contact sheet. (Sol, phase 04 round 1.)

### Carried from 06

- M52: forgetting another device (You, `You.svelte:256`; owner People, `People.svelte:432`) happens at once, with no confirm or undo. Reuse the existing inline confirmation. (Phase 06 worker; Sol and Opus agreed to carry.)
- Under forced colours a starting empty-stage card keeps its contents at 40% opacity, while every off or starting Button turns GrayText (`dim-off`). Give the starting card the same GrayText treatment if it reads better (`StageChoice.svelte`, the `.choice.starting` rules). (Sol, phase 06 round 4.)
- `dim-off` is checked only in Chromium: `-webkit-text-fill-color` with `color-mix` in Firefox and Safari is unverified. Check it with 11's browser pass.

### Carried from 07

- ~~A mouse click on the You menu's button draws the focus outline around the open menu.~~ Done in 07 round 2 (`outline-none` on the panel).
- The "Share screen" tooltip can cover the screen notice's Cancel button. (Phase 07 worker.)
- When a confirm or the foot panel opens from the keyboard, its first focus ring fades in with the panel (it passes 60% within about 30ms; kept from before 07). Sol suggests showing the panel at once for a keyboard open and animating only the backdrop. (Sol, 07 round 2.)

### Handoff, round 1 (worker)

Checks: typecheck and lint clean; Vitest 595 in 41 files; Playwright 90 (76 journeys + 14
loopback); perf 20/20 moves, none flashing; capture `p8-states` against `p7-motion-r2`, 268 PNGs
(16 new: `room--sample-crowd`, `-crowd-end`, `-crowd-rail`, `-crowd-rail-end`). Pixel for pixel,
every other shot matches `p7-motion-r2` but for a random invite link or room address, a usage
figure's tick, the sample's moving pictures and a few antialiased pixels: none of this phase's
fixes shows in the existing shots, which never overflow. Break's screenshots, before and after,
are in `.impeccable/review/p8-states/{before,after}/`, listed in its `notes.md` (untracked; the
scenes were `?sample=break-*` scaffolding, deleted, plus an owner instance seeded with 11 rooms,
23 members and 14 invites by `scratch/owner.scratch.ts`). No state-machine switcher was built:
the existing `?sample=` scenes and the journeys' captures already reach every state but the
overflowing ones, which `?sample=crowd` now keeps.

**Changes by surface**

- Bar, rail, empty stage (`scroll-fade` in `app.css`, `lib/scroll-edges.ts`): each list that
  scrolls on its own fades 16px only at an edge with more beyond it. The bar's people faded at
  the bottom always and never at the top (a scrolled list was cut hard under the heading), the
  rail the same, and the empty stage's choices (24 at 1366x768) were cut hard with "Watch
  everything" out of sight. The foot's own fade code in `Bar.svelte` moves to the shared
  attachment. Carried from 04: `?sample=crowd` (20 here, 12 away, both your shares live) is
  captured with the bar's people and foot at their top and bottom, and the rail at both ends.
- Stage tile caption: with a long name in a narrow tile (four columns), "screen" or "webcam"
  dropped out, so two tiles of one member read the same. The kind now stays, "video only" or
  "muted" gives way first, then the name, whole in its `title` everywhere (was the strip only).
- Owner Invites, People, Rooms: `grid-cols-1` on the sections, lists, forms and fieldsets. An
  invite's room list (one unwrapped line) grew the list's implicit grid track, so with long room
  names every row ran under the "New invite" panel and out of the page; in the inspectors a long
  room or member name pushed its checkbox row past the padding.
- Forget a device (M52, You and People): every device's Forget now asks in its row, as this
  device's did: Keep holds the focus, Forget in the stop tint (named "Forget <device>"),
  described by "Using it again takes a new invite." / "Usá-lo de novo exige um novo convite."
  (`you.devices.confirmOther`). Keep gives the focus back to that row's Forget. `you.spec.ts`
  presses Forget twice now and checks Keep has the focus.
- Share buttons (carried from 07): while the screen notice or the hand-over offer is open in the
  bar or beside the rail, the share buttons' tooltips stay shut (`asking` on `ShareButtons`,
  `quiet` on `IconButton`). The pointer back on Share screen opened its tooltip over the
  notice's Cancel, and in the rail over its title (`n-bar-rehover.png`, `n-rail-rehover.png`).
- Confirms and the foot panel (carried from 07, D14): opened by a key, the panel is there at once
  and only the dim fades, so its first focus ring is whole from the first frame; under a pointer
  they arrive as before. `lib/last-press.ts` keeps whether the latest press was a key.
- Empty stage, forced colours (carried from 06): a starting card turns GrayText whole, contents
  and edge, as an off button does; its contents were at 40% (`n-starting-fc-*.png`).
- DESIGN.md: the bar's and rail's fades, the caption's order of giving way, Forget asking on
  every device, the starting card under forced colours, and the Arrival Rule's keyboard case.

**Findings not fixed, and why**

- An owner section (People, Invites, Rooms, Usage) whose load fails, refused or with no answer,
  renders nothing under its heading. `lib/api.ts` makes a page learn only that it was refused,
  and every other page shows "Nothing here" then; a network error with its own retry would be a
  new state for the whole app, not this phase's. Worth a ticket if it is seen in practice.
- The invite page treats a join that gets no answer as refused ("Nothing here"), by the same
  design.
- A removal confirm's action button truncates a 40-character name ("Remove Alexandrina…"); the
  title above it holds the name whole, so it stays.
- Emoji names render as boxes in this headless Chromium (no emoji font), so their widths are
  not checked.

**Not verified**

- `dim-off` and the starting card's GrayText in Firefox and Safari, and real Windows High
  Contrast (Chromium's forced-colours emulation only): for 11's browser pass.
- The keyboard-open panels on touch devices and with a screen reader running.
- The fades' cost on a slow machine with a long list (a ResizeObserver and a MutationObserver per
  list; nothing in perf moved).

**Direction changes**: D14 (above), and three within DESIGN's intent recorded beside it in the
spec (M52; the fades, the caption and the starting card).
