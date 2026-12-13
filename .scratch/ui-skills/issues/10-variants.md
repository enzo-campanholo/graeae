# Variants of the weakest surfaces

Type: task
Status: ready-for-agent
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
