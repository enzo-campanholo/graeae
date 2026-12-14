# Rules between a share's notes

Type: task
Status: resolved
Blocked by: none
Spec: ../spec.md

The owner's request (14 December 2026): in a share's unit at the bar's foot (`OwnShare.svelte`, `SharerNote.svelte` with `inShare`), a dismissible note such as "Capturing at 48 fps…" runs into what is above it (the share's head: "Your screen", who is watching, Stop) and below it (another note, "Encoded in software…"), so the unit reads as one block and its X could pass for closing more than the note. Draw a 1px rule between each part, as the rooms list does, but carried to the unit's edges rather than inset.

## What to do

- Inside a share's unit, a 1px raised-2 rule (the rooms list's colour; DESIGN.md's Tone Not Lines allows rules inside one surface between what is read in order) between the head and the first note, and between each note and the next. Nothing above the head and nothing under the last note.
- Full bleed: each rule runs to the unit's left and right edges (through its 4px padding), not inset as the rooms list's are.
- Space: keep the rhythm even, the same room above and below each rule. The notes keep their text alignment and the X its place; nothing else moves.
- Both layouts: the full one (preview above the head) and the stepped-down one (112x63 thumbnail beside the head; the rule goes under the whole thumbnail row). Both themes. Under forced colours the rule stays visible (CanvasText or GrayText as the existing rules there do).
- A note arriving (`arrive-up`) brings its rule with it; a note dismissed takes its rule away; no rule is left hanging when the last note goes, or above the first when the first goes.
- The quiet notes (Video only, Encoded in software) are divided the same way, so the notes read as a list.
- Update DESIGN.md (Tone Not Lines' list of rules; the own share's section) and `.impeccable/design.json`.

## Done when

- Captures `room--sharer-notes`, `room--sharer` and any other with a note show the rules; nothing else changes.
- A journey (or an extension of an existing one) checks: the rules are there between head and note and between notes, run to the unit's edges, and none hangs after dismissing.
- The gate: `pnpm typecheck && pnpm lint && pnpm test`, `pnpm perf`, `GRAEAE_CAPTURE=p13-note-rules GRAEAE_CAPTURE_AGAINST=p11-final-r5 pnpm capture`.

## Comments

### Handoff (worker), 5e83b531

- **`OwnShare.svelte`:** each note in the unit (`[data-notes] > *`, dismissible or quiet) has a `::before` rule.
  - The rule is `border-top: 1px solid var(--raised-2)`, 5px above the note, at `inset-inline: -10px -6px`.
  - That reaches the unit's edges in both layouts, because the words sit 10px in from the start and 6px in from the end in both. Stepped down, it runs under the whole thumbnail row.
  - Because it is a border, under forced colours it is CanvasText and meets the unit's own edge.
  - The rule belongs to its note, so it rises with the note's `arrive-up` and goes when the note is dismissed. Nothing sits above the head or under the last note.
  - **Room:** 4px above and below each rule, box to box. The notes' gap went from 4px to 9px. Their top padding went from 2px to 9px at full width and from 6px to 9px stepped down. The text alignment and the X are unchanged.
- **DESIGN.md:** Tone Not Lines' list now includes the notes, and the own share's notes paragraph describes the rules. In `.impeccable/design.json`, the rule text, the own-share card and its sample (now with a ruled quiet note) are updated.
- **Journey:** `notes.spec.ts`, "a sharer's notes are ruled off from the head and from each other, across the whole unit, and no rule outstays its note" (Tavi). It measures each rule with one note, with two, after dismissing the first, with none left (no rules and no height), stepped down, and stepped down under forced colours.
- **Gate:**
  - typecheck and lint are clean;
  - Vitest 598, Playwright 123;
  - `pnpm perf` passed;
  - captures `p13-note-rules` against `p11-final-r5`: 214 of 272 are identical. Of the other 58:
    - 20 show the rules (`room--sharer-notes`, `room--sample-sharing` and its pt-BR version, `room--sample-crowd`, `room--sample-crowd-end`; the unit is 7px taller for one note and 5px more for each after it);
    - 32 are run data (ports, codes, the usage "now" tick and figures);
    - 6 are anti-aliasing noise.
  - `room--sharer` has no note, so it is unchanged.
- **Notes and shots:** `.impeccable/review/p13-note-rules/notes.md` and `shots/`: full and stepped down; dark, light and forced; none, one, two, dismissed and gone; with `report.json`.

### Round 2 handoff (worker), 1b4f57f2

The code review's two Shoulds and four nits.

- **Even room to the eye.**
  - In a share, a quiet note gets the X's 4.5px centring padding, shared as one constant in `SharerNote.svelte`.
  - The notes' top padding goes from 9px to 13.5px in both layouts. The 9px gap and the rule's position stay.
  - Every rule is now 8.5px from the text on either side, the head (or the thumbnail's row) included. The X and every note's box stay 4px clear.
  - The bottom padding goes from 4px to 0 at full width (2px stepped down, unchanged), so the last note's text is 10.5px from the unit's edge in both layouts.
- **RTL.** The caption's padding is logical (`padding-block: 0 2px; padding-inline: 6px 2px`), so the rules meet both edges right to left.
- **Journey.**
  - It now measures text to rule (8.5px), box to rule (4px), and last text to edge (10.5px).
  - The rule's colour is checked against the resolved `--raised-2`.
  - An RTL step is added. Run against the old physical padding as a canary, it failed (`start: 4, end: -4`).
  - `rules()` has a comment saying it assumes nothing clips the rule.
- **Docs.** In design.json, the sample's room now matches the app (margin 7.5px, padding 4.5px 2px 6.5px 6px). DESIGN.md is updated to match.
- **Gate.**
  - Typecheck and lint are clean.
  - Vitest 598 and Playwright 123.
  - `pnpm perf` passed.
  - Captures `p13-note-rules-r2` against `p11-final-r5`: 215 of 272 are identical. Of the other 57, 20 show the rules, 32 are run data and 5 are noise.
- **For the coordinator.** At 1920x953, `room--sharer-notes` now steps down: two shares, the 48 fps note and the software note.
  - The two notes take about 21px more than in round 1, and that tips the bar's unchanged measure. DESIGN.md already allows it ("unless their notes run long").
  - It is still a visible change at 1080p, and it is the owner's call whether to keep it or tighten the room.
- **Notes and shots.** `.impeccable/review/p13-note-rules/r2/notes.md` and `r2/shots/`: full and stepped down; dark, light and forced; none, one, two, two in RTL, dismissed and gone; with `report.json`.

### Round 3 handoff (worker), 30c1ccb9

The 1080p step-down fixed.

- **The threshold:** I worked it out from `fit` in `Bar.svelte`, with a probe that runs its sum in the `room--sharer-notes` state.
  - At 1920x953 with five people, the shares may take 581px (room 841 − the people's 260).
  - Slack on each committed build: p11-final-r5 21px, round 1 9px, round 2 −1px (stepped down), round 3 **9px**.
  - Round 2 cost about 10px over round 1, not 21px (21 was its cost over p11).
- **The room:**
  - Each rule is 6.5px from the text on either side (14px text to text), head or thumbnail row included.
  - Every note's box is its text, dismissible and quiet alike.
  - The 28px close stands 4.5px out of its note above and below, which leaves it **2px** clear of each rule. Its focus ring sits on its edge, inside those 2px.
  - The last text is 9px from the unit's edge in both layouts (10px under forced colours).
- **For the coordinator:**
  - **The close is 2px clear, not 4px.** A 4px-clear close needs 8.5px of text room on its side; with even room everywhere that is round 2's geometry, about 0px of slack.
  - The options are:
    - even 6.5px with the close 2px clear (this commit);
    - uneven room (8.5px above a dismissible note's text);
    - 8.5px everywhere, with the 1080p step-down accepted.
- **Layout check (item 2):** against p11-final-r5, nothing steps down now that was full, and nothing the other way. Round 2's `room--sharer-notes` 1920x953 was the only regression and is full again. Where the people list scrolls (`sample-crowd-end`), it shows about one row fewer; the people keep their floor.
- **Journey:**
  - A new step: at 1920x945, five people, screen and webcam, both notes; the shares stay whole. As a canary, round 2's files fail it.
  - The rules journey now expects 6.5px of text room, the close 2px from its rule, every close ≥ 2px from every rule, and the foot at 9px.
- **Docs:** DESIGN.md (the notes paragraph) and design.json (the own-share card and its sample).
- **Gate:**
  - Typecheck and lint are clean.
  - Vitest 598, Playwright 124.
  - The first run's one failure was the loopback's audio steering (10.16ms against a 10ms bound), which this ticket doesn't touch. A full re-run passed.
  - `pnpm perf` passed.
  - Captures `p13-note-rules-r3` against `p11-final-r5`: 218 of 272 are identical. Of the other 54, 20 show the rules, 32 are run data and 2 are noise.
- **Notes and shots:** `.impeccable/review/p13-note-rules/r3/notes.md`, `r3/shots/` (with a keyboard-focus state for the close's ring), `r3/probe.spec.ts`, `r3/capture-diff/`.

### Closed (orchestrator)

- Code review (three rounds) and Sol's design review approved. Their six nits are fixed in fed20688:
  - a close's focus ring is drawn half inside its edge, so 1px stays clear of the rule;
  - the 1080p journey waits for the full ruling and two frames, with messages, and finds Yara by her button (a repeat run had found her twice);
  - DESIGN.md's 9px to spare is for five or more people;
  - design.json's caption is the figure's last child.
- Gate on fed20688:
  - typecheck and lint are clean;
  - `notes.spec.ts` passed 12 of 12 with `--repeat-each 3`;
  - `pnpm test` passed (Vitest 598, Playwright 124).
