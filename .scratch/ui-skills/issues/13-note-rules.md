# Rules between a share's notes

Type: task
Status: ready-for-agent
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
