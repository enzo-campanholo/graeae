# 13: Changing what you share without ending it

Type: task
Status: ready-for-agent
Blocked by: 12

[A member's evening](../../../docs/research/a-members-evening.md), "What a friend would miss", 1. At a watch party the next film is in another window. Today that is Stop, Share and the picker, and everyone drops out of fullscreen, focus and mute.

**Decided by the orchestrator, the owner's to overturn:** the finding proposed the hand-over, which encodes
two screens for a moment and wants a Windows machine to judge. Instead the new capture replaces the track
inside the same share (`replaceTrack`), so one screen is encoded at a time and no viewer moves.

## First, an answer

Work out, in the browser and against the loopback, what `replaceTrack` keeps when the new source has another
size, frame rate or surface, and what happens to sound in all four cases (sound before or not, sound
after or not). A share that starts without sound has no audio track at the media server: say whether one can be added
to a live share simply, whether every screen share can offer one from the start, or whether that case stays
Stop and Share. If none is simple, stop, write down why, and close this as `wontfix`.

## Done when

- [ ] "Change" on your own screen share's unit opens the picker. A choice replaces the picture for every
      viewer, who keep fullscreen, focus, volume and mute. A closed picker changes nothing.
- [ ] Sound follows the new source, or stops with a "Video only" line as today. No sound but a tab's or an
      application's is ever sent (v1-build ticket 52).
- [ ] The statistics, notes, content hint, degradation, size steps and the browser's own "Stop sharing" bar
      follow the new track.
- [ ] Checked with `pnpm real-media` on Cloudflare, by the orchestrator.
- [ ] A journey or test for each line above, seen to fail without the change. `pnpm test`, `pnpm typecheck` and `pnpm lint` pass, and the surfaces that changed are captured and looked at, dark and light, in both sizes and on the phone.
- [ ] `DESIGN.md` says what is now true, both catalogs have the words, and `CHANGELOG.md` has a line in a member's words.
