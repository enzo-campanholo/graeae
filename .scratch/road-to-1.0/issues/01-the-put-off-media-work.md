# 01: The media work put off from 0.1

Type: research
Status: resolved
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

## Answer

[The findings](../../../docs/research/put-off-media-work.md), on paper and from two experiments.

- **29: not as written.** Nobody has been seen on a link too weak to watch. It would work: the media
  server does not pad a track of one quality, and 720p at 4 Mbps played whole on a 6 Mbit link where
  1080p stood still **[measured]**. After 1.0, first tell such a watcher that their own connection is the
  reason, since today nothing does. Before 1.0, only a README line on the download a watcher needs. The
  freeze of a move between tracks was not measured directly; a watch takes 1.0 to 4.2 s to show.
- **30: in a smaller form, after 1.0.** Since Chrome 158 "bandwidth" means dropped frames. It held in 18
  of 18 readings at 3 Mbit and in 5 of 863 on real evenings **[measured, the caps on a software
  encoder]**. The built rule still steps back up under a cap, which has to be fixed first.
- **The code:** remove `TWO_QUALITIES` after 1.0, keep `STEP_DOWN`. The findings list what each touches.

## Not yet known

Only the owner can check these; the steps are in the findings under "What only the owner could check".

- Whether "bandwidth" holds under a cap, and stays away in a whole match, with a Windows hardware encoder.
- What a phone on mobile data gets when it watches a share.
