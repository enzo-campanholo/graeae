# 02: A member's evening, start to end

Type: research
Status: resolved
Blocked by: none

## Question

Where does the app still get in a member's way, look unfinished or fall short of what it could be,
and which of those are worth fixing before 1.0?

Walk the scenes in `PRODUCT.md` in the running app on the fakes, from the invite link to closing the
tab, in both themes and languages and on a phone. Include states that are easy to miss: first visit,
alone in a room, everyone gone, a refused capture, a lost connection, a removed member. Rule on each
note already written down:

- [Ticket 32](../../v1-build/issues/32-second-critique-pass.md): a sign in the folded rail that a note
  is waiting, a time on "reconnecting", Esc from focus back to the grid, keys for Share webcam and
  Watch everything/nothing, the bar once the budget is used up, a date on the used-up stage, the
  names of the bar's buttons.
- [Ticket 33](../../v1-build/issues/33-app-feels-slow.md): kept data, no waterfalls, asking ahead.
- [Ticket 74](../../v1-build/issues/74-the-room-on-a-phone.md): a button to switch to the back camera.

Findings: `docs/research/a-members-evening.md`.

## Answer

[A member's evening](../../../docs/research/a-members-evening.md): six findings, each seen in the running
app on the fakes.

- **Before 1.0, all S:** controls that never leave a fullscreen picture; one "Try again" for every camera
  failure; a folded bar that hides a failed share; "No one is sharing yet." when the share you watched
  ends; a used invite that strands the member it let in.
- **After:** a watch that fails without a word (S).
- **Old notes:** leave the rail's sign, a time on "reconnecting", more keys, kept data and asking ahead.
  After 1.0: Esc from focus, the bar and the date once the usage budget is used up, the bar's button names,
  `/owner`'s waterfall, and the back camera.
- **What a friend would miss, all after:** changing what you share (M), choosing the camera (M), a share
  that floats over a game (M).
- **To run again:** `pnpm perf` at 60ms flashed on a busy machine, where ticket 33 had it clean.
