# 01: The media work put off from 0.1

Type: research
Status: ready-for-agent
Blocked by: none

## Question

Should build tickets [29, two qualities as two tracks](../../v1-build/issues/29-two-qualities-as-two-tracks.md)
and [30, telling a weak upload apart](../../v1-build/issues/30-weak-upload-signal.md) still be done,
as written, in a smaller form, or not at all?

Both were triaged "after 0.1" and are switched off in the code (`TWO_QUALITIES`, `STEP_DOWN`). Much
has changed since they were written: tickets 53, 54, 61 and 69, share-reliability tickets 02, 11, 17
and 20, watching from a phone (74), and Chrome 159.

- For 29: who is helped, how often, and at what cost in upload, encoder load, usage and code? Then
  answer its open questions with an experiment on Cloudflare if the answer could change the verdict:
  does the media server pad a track of one quality, and how long does a move between tracks freeze?
- For 30: does anything now known give the sign it needs? What does a member on a weak upload see
  today, sharer and watcher both?
- If neither is worth building: should the switched-off code stay? Say what removing it touches.

Findings: `docs/research/put-off-media-work.md`.
