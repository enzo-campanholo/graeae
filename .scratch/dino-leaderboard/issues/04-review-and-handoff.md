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

So it fails without the leaderboard [observed]. That it is the machine's load is only likely
[inferred]; its cause is not known, and it is outside this feature.
