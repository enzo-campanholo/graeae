# Variants of the weakest surfaces

Type: task
Status: resolved
Blocked by: 09
Spec: ../spec.md

Skill: `variant` (`~/.claude/skills/variant/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p10-variants`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

The orchestrator names up to three surfaces the reviewers still rate weakest. For each, build three to four variants as `?sample=` fixtures (never on the real page, never `?__variant`), capture them, and hand them to the reviewers, who pick. Promote the winner, delete the rest and the picker.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments

### Orchestrator: the three pieces (from Sol's and Neon's rankings, `.impeccable/review/p10-variants/rank-neon/notes.md` and the reports quoted here)

Both reviewers ranked the first two. The third is Neon's; Sol dropped it only because its short-bar trade-off was queued for 11, and variants are the right tool for that question, so 11's carry moves here. Sol's third (the Usage meter) is not taken: Neon names it among the strongest parts.

1. **The empty stage's choices** (`StageChoice.svelte` and the empty stage that holds them): `room--choices`, `room--sample-none`, `room--owner-alone`, `room--pt-BR-sample-none`. Sol: identical large cards repeat one person who shares a screen and a webcam, slow to scan. Neon: every tab opens here, yet the 224x136 raised slabs read as placeholder tiles with a small cluster floating in grey; one sharer is split into two boxes beside the bar that lists them; "Watch everything" drifts below; alone, two slabs echo the bar's share buttons. Axis: **Structure**. Positions to start from (refine if you have better ones, keep one axis): Per-member (one entry per sharer with its screen and webcam inside it), Rows (a compact list in the bar's row grammar), Tiles (unlit 16:9 frames like the stage tile, caption under). Both states: shares live and nobody else sharing.
2. **The rooms list's rows** (`/`): `rooms--sample`, `rooms--sample-long`, `rooms--pt-BR-sample-long`, `rooms--list`. Sol: the far-right live count feels detached, worse when member names wrap. Neon: bare text on ground, no surface; a room with three people and four shares reads almost as an empty one. Axis: **Structure**. Starts: Paired (name and live count together, members under), Sheet (rooms in one inset panel with rules, as the owner's lists are), Active first (rooms with people above, the quiet ones compact below).
3. **The bar's foot** (your shares, their notes, the share buttons): `room--sample-sharing`, `room--sharer`, `room--sharer-notes`, `room--sample-crowd` (and 11's carry: at 683x384 the foot all but hides the people list, `r2/room-crowd-683x384-round2.png` in `.impeccable/review/p9-viewport/`). Neon: previews sit against the fading people list with no boundary, swing from 300x169 at 1920 to cramped rows at 1366 that break watcher names mid-word, notes interleave raised and bare lines so it blurs which share they belong to, and "Screen live" / "Webcam live" sit inert under the Stop buttons. Axis: **Structure** (or Density, if you argue for it). Starts: Compact (status rows, small or no preview, people keep the height), Contained (each share with its controls and notes in one unit, inert labels gone), One slot (a single preview with a switcher when both are live).

Protected (both reviewers): the watched stage, its tiles, the focus strip and the tile pill; the bar's people list and watch controls; the owner overlay's shell and Usage meter.

Process: build every set's variants as `?sample=` fixtures (the real page's chrome and data, three per set; the current design is not one of them but is the baseline they are judged against), capture them at 1920x953 and 1366x768 in both themes, plus the narrow and zoomed widths phase 09 made work (320 and 683x384) where the piece shows there, and report. The reviewers then pick one per set, or keep the current design where no variant beats it. You then promote each winner into the real component, delete the fixtures, and run the full gate. Capture label for the variants: `p10-variants`; for the promoted result: `p10-variants-final`, against `p9-viewport-r3`.

### Worker: variants built (first half; nothing promoted)

Three variants per piece, each a `?sample=<state>:<name>` fixture over the real page's chrome and the sample's data. Without `:<name>`, a sample is the current design. The shots are in `.impeccable/review/p10-variants/variants/<set>/` (untracked): each set has an `index.md` (name, axis position, trade-off, file names) and `compare/` side-by-sides of the four designs. `shots.spec.ts` and `shots.config.ts` beside them retake the shots against the fake-media build: `bash scripts/shell.sh 'pnpm exec playwright test -c .impeccable/review/p10-variants/shots.config.ts'`.

- **choices** (`/r/den?sample=none:…`, and `quiet:…` alone): `person` (one card per sharer with a button per share), `rows` (one raised panel of 40px rows, "Watch everything" its last row), `frames` (unlit 16:9 letterbox frames with the tile's caption).
- **rooms** (`/?sample=many-rooms:…`, `long-rooms:…`, `default:…`): `paired` (live count as a tag on the name's line), `sheet` (one raised panel with 1px rules), `active-first` (rooms with anyone or anything live first, empty ones as compact lines below).
- **foot** (`/r/den?sample=default:…` one share, `sharing:…`, `notes:…`, `crowd:…`): `compact` (status rows with a 64px thumbnail), `contained` (one raised unit per share, stepping down to a 128px thumbnail on a short bar), `one-slot` (one preview with a Screen/Webcam switch, stepping down likewise). In all three, the share buttons offer only the kinds not live, so "Screen live" and "Webcam live" are gone.

The seam:
- `$sample` exports `variants`, which is `{}` in `none.ts` and without `:<name>`.
- `Room.svelte` draws `variants.Bar ?? Bar` and `variants.StageEmpty ?? StageEmpty`.
- `Rooms.svelte` has one `{:else if variants.RoomsList}` branch.

The current design renders the same as before: `room--sample-none`, `-sharing`, `-crowd`, `rooms--sample` and `-long` match `p9-viewport-r3` pixel for pixel at both sizes and in both themes (`.impeccable/review/p10-variants/same/`).

New sample states:
- `quiet`: nobody else sharing, nothing of yours live.
- `notes`: `sharing` with every note.
- `many-rooms`: six rooms.

The variants' own strings ("Your shares" and "with notes", en and pt-BR) are in `src/app/sample/variants/copy.ts`. They move into i18n with a winner.

On promotion:
- The winners are built into the real components.
- `src/app/sample/variants/`, the seam in `Room.svelte` and `Rooms.svelte`, `variants` in `types.ts` and `none.ts`, and `copy.ts` all go.
- Any sample state the captures do not need goes too.

Fixed while looking:
- Compact and Contained were blank at first: a `bind:ref` started as undefined against a prop with a fallback.
- Contained's unbroken watcher overflowed its unit.
- One-slot had no step-down at 683x384, so it hid the people.
- One-slot's quiet note was drawn in fg body text.
- Frames' caption was off its baseline.

Not checked:
- Hover states (only one stays in a still).
- Screen-reader output.
- 200% zoom.

Shots are with reduced motion on, so Duda's reconnecting avatar is still.

Gate: `pnpm typecheck && pnpm lint && pnpm test` passes (Vitest 595 in 41 files, Playwright 103 journeys and loopback).

### Orchestrator: the picks (Sol `pick-sol/notes.md`, Neon `pick-neon/notes.md`, in `.impeccable/review/p10-variants/`)

- **Choices: `rows`, grouped by sharer.** Sol picked rows, Neon person. Rows is the only variant that keeps every share and "Watch everything" in view at 683x384, keeps the name in every row's visible label (person's buttons read "Screen" / "Webcam", which a voice-control user can't tell apart), and makes "Watch everything" part of the same list. Borrowed from person (Sol): a sharer's rows sit together with a small gap between sharers. Fixes: Share screen's S tooltip must not cover Share webcam (`alone.rows.focus.1366x768.png`); rows distinguishable under forced colours without weakening the focus ring (`alone.rows.forced.1366x768.png`); a live share's row in the alone state follows M53 (drops its fill as the card did); the focus ring keeps clear of its neighbours.
- **Rooms: `paired`, on `sheet`'s panel.** Sol picked paired, Neon sheet with paired's tag borrowed. Combined: the live count is paired's quiet tag on the name's line (Sol: the count belongs to the room; it never sits in an end column), and the rooms sit on sheet's inset panel with its rules (Neon: the list gets the surface the room and owner pages have). No Monitor icon (it means a screen, wrong for a webcam-only room). Fixes: an unbroken room name wraps inside its gutter at 320 (`long.paired.dark.320x844.png`); under forced colours the count is status text, not an outlined badge that looks clickable (`three.paired.forced.1366x768.png`); the rules beside a row hide on `:focus-visible` as on hover (`many.sheet.focus.1366x768.png`); the loading rows sit in the same panel, so nothing shifts when the list arrives.
- **Foot: `contained`** (both). Fixes: the foot's minimum height comes from the first share's preview and controls, not its notes, so notes scroll before the people list goes (`crowd.contained.dark.683x384.png`, `notes.contained.dark.683x384.png`); borrowed from compact (Sol): each unit's visible "Your screen" / "Your webcam" label, since forced colours wash the previews out (`two.contained.forced.1366x768.png`); the notes' dismiss buttons and the audio toggle hover to raised-2 (raised is invisible on the unit); Stop keeps its dimmed fill while stopping; Share screen / Share webcam stay mounted (aria-disabled) while starting, and when a share goes live and its button leaves, focus moves to that share's Stop, never to the body.
- Dropped: person, frames, sheet alone, active-first (moves rooms as presence changes, can drop focus), compact (a 64px preview even at 1920), one-slot (hides the second share's Stop and notes).

### Worker: the picks promoted (second half)

The three winners are built into the real components, with every fix the picks list. `src/app/sample/variants/` is gone, as are the `variants` seam in `Room.svelte` and `Rooms.svelte` and `variants` in `types.ts` and `none.ts`.

Sample states:
- `quiet` stays. `pnpm capture` now takes it as `room--sample-quiet` (the alone choices).
- `notes` and `many-rooms` are dropped. `crowd`, `room--sharer-notes` and `rooms--sample` / `-long` already cover them.

No new copy was needed. The rows use the existing share labels, and the foot uses the existing "Your screen" / "Your webcam".

By surface:
- **Empty stage** (`StageEmpty.svelte`, `StageChoice.svelte`): one raised panel of 40px rows, grouped by sharer with 8px between groups.
  - "Watch everything" is the last row, under a raised-2 rule.
  - Alone, Share screen and Share webcam are two rows. The S tooltip opens above, clear of Share webcam.
  - Rows have no fill until hovered (raised-2). Under forced colours each row has a 1px border, and the 2px ring sits at offset 0, inside the 4px gutter between rows.
  - A live row rests with no fill and muted text (M53).
  - `--choice` and `--choice-h` are gone from `app.css`.
- **Rooms list** (`Rooms.svelte`): rooms and the loading rows share one inset panel on the stage's tone, with 1px raised-2 rules between rows.
  - A rule hides beside a row on hover and on `:focus-visible`.
  - The live count is a quiet tag on the name's line. Under forced colours it is plain text after a dot.
  - No Monitor icon.
  - An unbroken name wraps inside the gutter at 320.
- **The bar's foot** (`OwnShare.svelte`, `Bar.svelte`, `SharerNote.svelte`, `ShareButtons.svelte`): each share is one raised unit holding its preview, its "Your screen" / "Your webcam" label, the watchers, the audio switch, Stop and its notes, as label lines inside it.
  - Stepped down, the preview is a 112x63 thumbnail, so the label, the audio switch and Stop share one line. At 128 the label wrapped in `room--sharer-notes`.
  - The foot's minimum height is the first unit less its notes, so notes scroll before the people lose their floor.
  - The dismiss buttons and the audio switch hover to raised-2, and Stop keeps a dimmed raised-2 fill while stopping.
  - The bar's share button stays mounted (`aria-disabled`) while starting and leaves once its share is live. If it held the focus, the focus goes to that share's Stop.
  - The rail keeps M53's "Screen live".

Tests:
- The journeys' `"Screen live"` / `"Webcam live"` checks in the bar now look for that share's Stop.
- `shares.spec.ts` uses the stage's row for those checks, and adds the focus hand-off from Share webcam to Stop. It holds the start and checks Starting… stays focused and `aria-disabled`.
- `viewport.spec.ts` adds the 683x384 check: notes scroll in the foot while the people keep their heading and three rows, and Stop stays in view.
- `rooms.spec.ts` adds the loading rows: they sit in the panel the rooms fill, and the panel does not move.

Docs:
- DESIGN.md has the room's foot, plain pages, shapes, elevation, buttons, Empty Stage, Own Share and Screen Notice.
- The spec has D16 (capture labels `p10-variants-final` against `p9-viewport-r3`), with a note under M53.

Shots (untracked):
- `.impeccable/review/captures/p10-variants-final/`, with its contact sheet.
- `.impeccable/review/p10-variants/final/`: each piece at 320x844, 683x384 and 1366x768 dark, and focus, forced, focus-forced and pt-BR at 1366x768. `final.spec.ts` retakes them with `P10_SPEC=final.spec.ts` and `shots.config.ts`.

Gate:
- `pnpm typecheck && pnpm lint && pnpm test` passes: Vitest 595 in 41 files, Playwright 106 (journeys and loopback).
- `pnpm perf` passes, with no flash.
- The capture takes 272 shots, 4 of them new (`room--sample-quiet`).

`scripts/shell.sh` now prints a nix warning on each run: nix cannot download `flake-registry.json` and falls back to its cached copy. Every command still ran.

Not checked:
- Screen-reader output.
- Hover, beyond what the stills show.

### Worker: round 2 (every finding in `.impeccable/review/p10-variants/r1/findings.md`)

Each finding, what was done and the shot that shows it are in `.impeccable/review/p10-variants/r2/notes.md`.

- **Alone stage:** the panel has 12px more room above it, so the S tooltip is clear of the hint at 320, 683x384 and 1366, in both languages and under forced colours. A journey measures it.
- **The foot:**
  - It lost `pb-2`. The 8px before the share buttons is now the buttons' row's own padding, and only while a share is in the foot and the row shows something.
  - A lone share at 683x384 no longer scrolls or fades. With both shares live, the last unit sits flush with the bottom. With no share, the foot adds nothing.
  - Two journeys check this.
- **Focus:**
  - The hand-off to Stop is keyboard-only.
  - Stop pressed from the keyboard gives the focus back to the share button that returns.
  - Journeys cover both kinds and the click path.
- **Docs and the rest:**
  - `.impeccable/design.json` has the rows panel, Stop on raised-2, and the new Own Share and Rooms List entries.
  - Stop has an edge under forced colours.
  - DESIGN.md has the updated Raised Two, Ghost and Destructive lines, plus the foot's 8px, the keyboard-only hand-off and the alone panel's clearance.
  - Every nit is taken.

Gate:
- `pnpm typecheck && pnpm lint && pnpm test` passes: Vitest 595 in 41 files, Playwright 111.
- `pnpm perf` passes.
- The capture `p10-variants-r2` against `p10-variants-final` passes (272 shots).

### Worker: round 3 (every finding in `.impeccable/review/p10-variants/r2/findings.md`)

Each finding, what was done and the journey that covers it are in `.impeccable/review/p10-variants/r3/notes.md`.

- **Focus:**
  - Keyboard or pointer is now judged by the press (`event.detail === 0`), not by `:focus-visible`. This applies to the hand-off to Stop (the button's own press, or "Choose what to share" on the screen path) and to the hand-back from Stop.
  - A keyboard Stop that is slow to be answered gives up the hand-back as soon as the member presses the pointer or the focus moves anywhere else.
  - Three new journeys cover this: Tab, then click, on the webcam path and on the screen path, and a Stop whose acknowledgement is held back.
- **`.impeccable/design.json`:** the Rooms List, Own Share and Destructive specimens now match the code: sizes, Stop's outline ring, the forced-colours dot, and the rules hiding beside a hovered or focused row.
- **StageEmpty:** `mt-3` now has a comment.

Gate:
- `pnpm typecheck && pnpm lint && pnpm test` passes: Vitest 595 in 41 files, Playwright 113.
- `pnpm perf` passes.
- The capture `p10-variants-r3` against `p10-variants-r2` passes (272 shots). 36 shots differ byte for byte, all from run-to-run noise:
  - 32 owner pages, which show a random invite token and port.
  - 4 room shots that look identical by eye.
  - None of the differences is intended.

### Worker: round 4 (every finding in `.impeccable/review/p10-variants/r3/findings.md`)

Each finding, what was done and the journey that covers it are in `.impeccable/review/p10-variants/r4/notes.md`.

- **Keyboard or pointer:**
  - The hand-off to Stop now goes by the last input of any kind. ShareButtons listens on the document, in the capture phase, for `keydown`, `pointerdown`, and a `click` with `detail === 0`.
  - S on a focused Share screen hands the focus to Stop, and so does a Tab back to a starting button. Tab then click still counts as the pointer.
  - Three new journeys cover this:
    - focused S, with the notice already seen
    - Shift+Tab away and Tab back during a held start
    - the notice opened by the pointer and confirmed with Enter
  - The first two fail on round 3's code.
- **OwnShare:** the shadowed `event` is renamed `input`.

Gate:
- `pnpm typecheck && pnpm lint && pnpm test` passes: Vitest 595 in 41 files, Playwright 116.
- `pnpm perf` passes.
- No capture this round, since nothing visual changed.

### Closed (orchestrator)

Four review rounds. Neon approved round 2, Sol round 4, the Opus code review every round. Round 4's nit (a modifier alone counting as the keyboard) was made by me in 182175f1. The gate after it: typecheck and lint clean, 595 Vitest, 116 Playwright. Earlier rounds passed perf and captures (`p10-variants-r3`, unchanged in round 4). main fast-forwarded to 182175f1 and deployed to graeae-test as fb5044f0-d208-4d0b-8737-ccafb5a856c0. 11's foot carry is answered here: at 683x384 the crowd keeps the people heading and three rows while the notes scroll.
