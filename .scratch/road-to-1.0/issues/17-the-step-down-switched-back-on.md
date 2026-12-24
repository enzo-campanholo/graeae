# 17: The step-down, switched back on

Type: task
Status: ready-for-human (after 1.0)
Blocked by: none

Replaces v1-build ticket 30. From [The media work put off from 0.1](../../../docs/research/put-off-media-work.md). On a weak upload, 720p gave 39
frames a second where 1080p gave 11 (3 Mbit, in software).

**The owner's part, on Windows with hardware encoding,** since this machine cannot tell: share a game with
Chrome's upload held at 10, 5 and 3 Mbit for 2 minutes each, then one whole match with no cap. `pnpm logs`
then shows whether "bandwidth" holds under 5 and 3 and stays away in the match. The findings have the steps.

## Done when

- [ ] The Windows readings agree with the ones here. If they do not, `STEP_DOWN` and its code go instead.
- [ ] The step back up does not come while the cap is still there (at 5 Mbit it came after 33 seconds).
- [ ] `STEP_DOWN` is on, with its note, and the spec, README and `CHANGELOG.md` say so.
