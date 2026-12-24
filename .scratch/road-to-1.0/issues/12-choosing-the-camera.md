# 12: Choosing the camera

Type: task
Status: ready-for-agent
Blocked by: 08

[Ticket 74](../../v1-build/issues/74-the-room-on-a-phone.md) named the back camera "the first thing to add
next", and [A member's evening](../../../docs/research/a-members-evening.md) found the same gap on a desktop with a virtual camera or a second one.

**Decided by the orchestrator, the owner's to overturn:** one control on your own webcam's unit, there only
while the webcam is live and there is more than one camera. No settings page, no preview before going
live, and no microphone, ever.

## Done when

- [ ] With two cameras, one press takes the other. With more, the control lists them by name. On a phone
      it goes between front and back.
- [ ] The picture changes inside the live share (`replaceTrack`): no viewer loses it, nothing is negotiated
      again, and the old camera is released. If the new one does not start, the old one stays and ticket
      08's line says why. On phones that cannot open two cameras at once, the old one is let go first and
      taken back on a failure.
- [ ] The choice is kept on the device and used next time. A camera no longer there falls back in silence.
- [ ] The preview mirrors a front camera and not a back one, if it mirrors today.
- [ ] Unplugging the chosen camera ends the share as it does today.
- [ ] Checked with `pnpm real-media` on Cloudflare, by the orchestrator.
- [ ] A journey or test for each line above, seen to fail without the change. `pnpm test`, `pnpm typecheck` and `pnpm lint` pass, and the surfaces that changed are captured and looked at, dark and light, in both sizes and on the phone.
- [ ] `DESIGN.md` says what is now true, both catalogs have the words, and `CHANGELOG.md` has a line in a member's words.
