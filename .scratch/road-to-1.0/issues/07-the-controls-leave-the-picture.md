# 07: The controls leave the picture

Type: task
Status: ready-for-agent
Blocked by: none

Finding 1 of [A member's evening](../../../docs/research/a-members-evening.md): a film in fullscreen keeps its pill of controls and its pointer for as long as it plays.

**Decided by the orchestrator, the owner's to overturn:** 3 seconds, the figure touch already uses.

## Done when

- [ ] In fullscreen, the pill and the pointer go after 3 seconds without movement. A movement or a key brings
      them back. They stay while the keyboard's focus is in the pill, while the pointer rests on the pill,
      and while the volume is held.
- [ ] In the grid, a mouse press on a control no longer holds the pill once the pointer leaves the picture.
      The keyboard's focus still does.
- [ ] Touch behaves as before.
- [ ] While a picture is fullscreen, no key opens something behind it (`S`, `[`). `F` and Escape still work.
- [ ] A journey or test for each line above, seen to fail without the change. `pnpm test`, `pnpm typecheck` and `pnpm lint` pass, and the surfaces that changed are captured and looked at, dark and light, in both sizes and on the phone.
- [ ] `DESIGN.md` says what is now true, both catalogs have the words, and `CHANGELOG.md` has a line in a member's words.
