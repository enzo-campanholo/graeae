# 04: Review, the test instance, and the handoff

Type: task
Status: ready-for-agent
Blocked by: 03

The orchestrator's. Read `../spec.md` first.

- [ ] A code review by an agent that wrote none of it, against the standards, the spec and for bugs.
- [ ] A design review by an agent that wrote none of it, on the captures.
- [ ] Findings fixed, and every gate run again on `feat/dino-leaderboard`.
- [ ] Deployed to `graeae-test` and checked there with two members, since removed.
- [ ] Left unmerged, with the prototypes' pictures, for the owner to judge.

## Comments

### The media timing test, on `main`

`test/loopback/loopback.spec.ts:139` ("with the picture's delay moved to 400 once watching…") failed once in
ticket 01's gate. Run alone five times on each, one browser at a time but with other agents at work:

| Code | Failed | How |
| --- | --- | --- |
| `feat/dino-leaderboard-instance` | 1 of 5 | sound at 409 ms, limit 400 |
| `main`, `0379bcd1` | 5 of 5 | sound at 406 ms once; four times 13 to 26 ms from its place at the end, limit 10 |

So it fails without the leaderboard [measured]. That it is the machine's load is only likely
[inferred]; its cause is not known, and it is outside this feature.

### The code review, and what was done

By an agent that wrote none of it, on dd9983f3: nothing blocking, `approve`. It proved the first three
findings in a browser.

| Finding | Done |
| --- | --- |
| A run held by a tab whose browser has become another member's was sent as theirs | Fixed: a held run knows whose it is |
| A screen reader heard "Game over" twice when another device did better | Fixed |
| Upright phone: the bar moved 8px at a first run below the lines that fit | Fixed: the gap's place is kept too |
| No test for a place said late | Added to `test/browser/leaderboard.spec.ts` |
| A page on this release and an instance not on it yet: opening the game threw | Fixed: a state without a leaderboard has an empty one. No test |
| The spec said a held run lasts as long as the tab; it is as long as the room is open | The spec says so now |
| `board.ts`: the lines' count never below 0 in one place | Done |
| `board.ts`: `linesApart` could have a default | Left: the four returns read alike as they are |

Without the fixes the two journeys fail (the second "Game over", the 8px); with them the three files' 42
journeys pass. The run sent as another member's is held by a unit test.

Seen on `main` too, not this feature's: with scrollbars that take up width, the stage's flips on and
off at a few window heights (1366x400, 1286x380). It has no ticket yet.

### The design review, and what was decided

By an agent that made none of it, on the captures and on frames of its own: nothing blocking,
`changes required`. C stays the pick. Its full text is in ticket 05, which makes the changes.

- **Taken (ticket 05):** a tone behind a new best's line; "new best here"; the old line no longer shows and
  blinks out before the new one; pairs further apart; a heading over one row under a share, if nothing
  moves for it; "Ranking" in Portuguese, and a plainer place sentence; true night captures in light.
- **Left for the owner:** on a phone the drawn Space key takes no tap, only the game itself does. It was so
  before the leaderboard, and a touch anywhere on the stage is a change to the game, not to this.
- **Left as it is:** the list leaning right, and ten lines at 1920x953.
