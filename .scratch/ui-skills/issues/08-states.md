# Every state, then every stress scenario

Type: task
Status: resolved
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

### Handoff, round 2 (worker)

Checks: typecheck clean; lint clean but for the round 2 reviewer's untracked
`.impeccable/review/p8-states/review-opus/*.mjs` (`process`, `console` undefined), not part of
the tree; Vitest 595 in 41 files; Playwright 92 (78 journeys + 14 loopback); perf 20/20 moves,
none flashing; capture `p8-states-r2` against `p7-motion-r2`, 268 PNGs. Against round 1's
`p8-states`, only `room--sample-crowd` and `-crowd-end` change (the foot's notes); the rest is
a random invite link or room address, a usage tick and a few antialiased pixels. Evidence in
`.impeccable/review/p8-states/r2/` (untracked), listed in its `notes.md`.

- Blocking, the fade over a focused row: `scroll-fade` adds `scroll-padding-block: 20px` (the
  16px fade, then the 2px ring at a 2px offset). Tab and Shift+Tab at both ends of the bar's
  people, the rail and the crowded empty stage now stop 20px from the edge (0px before;
  `r2/before`, `r2/after`). DESIGN.md says so beside the fades.
- The foot's overflow capture: `?sample=crowd`'s screen carries the 48fps, upload and software
  notes (with "video only") and its webcam the software note, so the foot scrolls 24px at
  1366x768 and `-crowd-end` shows its end. At 1920x953 the people keep 387px and the foot fits
  every note, as DESIGN.md intends; no realistic content overflows it there. The handed-over
  note and the share-failed line contradict two live shares, so they were not used.
- Forced colours: `.choice.starting` also takes `-webkit-text-fill-color: GrayText`.
- Tooltips: the stage's Share screen (`StageChoice` `quiet`, passed while the stage panel is
  open) stays shut over its notice, its name unchanged. `IconButton`, `ShareButtons` and
  `StageChoice` refuse to open while quiet through a function binding, so both `$effect`s are
  gone and bits-ui's 400ms timer cannot open one after the panel comes.
- Forget (You and People): the asking Forget ignores the second click of a double-click
  (`event.detail < 2`); "Last used" or "This device" stays and the warning sits under it, both
  in the action's description; a failure keeps the row asking with an announced Problem line
  ("Couldn't forget the device. Try again." / "Não foi possível esquecer o dispositivo. Tente de
  novo.") and the focus on Forget, and if the refresh shows the device gone, the focus goes as on
  success. You uses `holdFocus()` on success, as People does.
- D14: the panel and the confirm come at once when what took the focus (the way on; Cancel,
  which the confirm now focuses itself through `onOpenAutoFocus`, where bits-ui focused the
  panel) matches `:focus-visible`. `lib/last-press.ts` is deleted; spec.md and DESIGN.md say so.
- Owner sections whose load fails: People, Invites and Rooms show "Couldn't load this section.
  Reload the page to try again." (`owner.loadFailed`, both locales) as a Problem line where the
  loading mark sat; Usage does the same once its first ask fails (`OwnerUsage.failed`) instead
  of spinning, and still asks every 15 seconds.
- Tests: `you.spec.ts` checks Keep returns the focus to that row's Forget and "Last used" stays;
  `people.spec.ts` has the owner forget one of Nilo's two devices (asks, Keep, Forget, the focus
  on the Forget left); `presence.spec.ts` checks the crowd bar's `data-below`/`data-above` at
  each end; `stage.spec.ts` checks a keyboard-opened notice runs no animation.
- Nits: `scroll-edges.ts` observes `subtree: false`, its comment corrected; the tile caption's
  tag shrinks at `shrink-[10000]`.
- Carried to 11: the invite page's join with no answer read as refused.

## Handoff, round 3 (worker)

Typecheck and lint clean; Vitest 595 in 41 files; Playwright 92 (78 journeys + 14 loopback),
exit 0; perf 20/20 moves, none flashing; capture `p8-states-r3` against `p7-motion-r2`, 268
PNGs. Against `p8-states-r2` nothing of this round shows at rest (the strip's start sat on its
padding under the old fade too); the rest is a random invite link or room address, usage ticks
and a few pixels of a playing picture. Evidence in `.impeccable/review/p8-states/r3/`
(untracked), listed in its `notes.md`.

- Tooltips already open: `IconButton` (`quiet`), `ShareButtons` (`asking`) and `StageChoice`
  (`!key || quiet`) close an open tooltip again in an `$effect` and keep the setter guard, so
  one open on focus or hover shuts as the panel comes and none opens on the timer meanwhile.
  `stage.spec.ts` checks the stage's tooltip open on focus and gone after Enter;
  `screen.spec.ts` hovers Share screen in the bar and in the rail, presses `S`, and checks the
  tooltip gone with the notice open. (`S` asks in the bar, so the stage's card is not under it.)
- The strip under a focused share: `scroll-fade-inline` (`scroll-padding-inline: 20px`, a 16px
  fade at an end with more, mirrored right to left), with `scrollEdges` now also marking
  `data-start`/`data-end`. Chrome did not scroll to a strip picture's Focus button that already
  showed 32px or more (it sat 82px past the end); `scrollEdges` now brings a control the
  keyboard reaches whole into view (`scrollIntoView` nearest, only on `:focus-visible`, so a
  click never moves a row from under the pointer). Tab and Shift+Tab at 1366x768: nearest to a
  fading end 101px / 55px (before: -82px); 1920x953 has no fade at all now. The block lists stay
  at 20px. DESIGN.md says the strip fades only at an end with more.
- Forget (You and People): `forgetting` stays set through the refresh after a failure, so a
  press meanwhile sends nothing. `you.spec.ts` aborts the DELETE, holds the GET of `/api/me`,
  presses Enter on Forget while it is held, and checks one DELETE, the failure line, the focus
  on Forget and the row still asking, then forgets for real.
- `people.spec.ts`: Cancel has the focus at "Remove Jo from First room?", and opened from the
  keyboard (Space on the tick) Cancel has it too, with no animation on the confirm; Escape keeps
  the tick.
- `presence.spec.ts`: the crowd test waits for the fonts and scrolls to the end inside `toPass`.
- Usage's failure line is its own: "Couldn’t load usage. Trying again…" / "Não foi possível
  carregar o uso. Tentando de novo…" (`owner.usage.loadFailed`), as it asks every 15 seconds.

## Handoff, round 4 (worker)

Typecheck and lint clean; Vitest 595 in 41 files; Playwright 92 (78 journeys + 14 loopback),
exit 0 (a first run lost one Vitest file to a pool worker that could not start, unrelated; the
rerun was clean); perf 20/20 moves, none flashing; capture `p8-states-r4` against
`p7-motion-r2`, 268 PNGs, unchanged from `p8-states-r3` but for a random invite link or room
address, usage ticks and a few pixels of a playing picture.

- A tooltip a panel shuts: its content takes `hidden` while quiet (`IconButton` `quiet`,
  `ShareButtons` `asking`, `StageChoice` `quiet`), so it is gone on the panel's first frame and
  never fades over it; every other close keeps its 100ms fade. `invisible` was tried first and
  does not do it: the content's `duration-100` transitions every property, and `visibility`
  stays visible through a transition to hidden. `test/browser/app.ts` has
  `tooltipBesideDialog`, which looks at the notice's first frame (`requestAnimationFrame`) for
  a visible Share screen tooltip, closing ones included; the bar, the rail and the stage check
  it. It failed on round 3's build and passes now. (It looks at that tooltip alone: "Show the
  bar", left by the pointer just before, can still be fading elsewhere.)
- Keep (You and People) is `aria-disabled` and ignored while a Forget is pending, and back once
  the failure is known. `you.spec.ts` checks it off and pressed during the held refresh, and on
  again after.
- The strip's scroll into view: the crowd journey in `presence.spec.ts` goes on to
  `?sample=busy` at 1366x768 with a share focused: the last picture shows in part under the end
  fade; a pointer pressed on it takes the focus without scrolling the strip; every Tab stop to
  it and every Shift+Tab stop back sits whole in view, 20px clear of an end that fades.
- `scroll-fade-inline`'s right-to-left rules are keyed as `meter-fill`'s
  (`:where(:dir(rtl), [dir="rtl"], [dir="rtl"] *)`), one per end; the both-ends gradient is
  symmetric, so it has no right-to-left rule.
- `scroll-edges.ts` says the reveal assumes a list in a shell that does not scroll and holds no
  text input.
- DESIGN.md: a tooltip shut by a panel goes at once; Keep is among the buttons that turn off
  while holding the focus.

### Closed (orchestrator)

Reviews: round 1 Opus design (for Neon) and Sol changes, code approve; round 2 Opus design approve, Sol changes, code a Must (an open tooltip left over the notice); round 3 Neon and code approve, Sol changes; round 4 Sol, Neon and code approve. The orchestrator made the code review's round 4 should (the strip test waits two frames before measuring) and Neon's nit (every Forget reads as off while one device is pending). Final gate: typecheck and lint clean, Vitest 595, Playwright 91 of 92 with one loopback timing failure (10.5ms against a 10ms bound, in the media client, which 08 doesn't touch; it passed 3 of 3 alone).

Merged to main at 41ee4c3f and deployed to graeae-test as 76851283-06d0-4d56-9aa5-dfd89da098bb (the root answers 404 to a stranger, as it should). The work shown in `.impeccable/review/show/p8.html`.
