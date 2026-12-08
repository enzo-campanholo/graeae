# 11: Optional Web Audio menu SFX integration (gated on prototype 02)

**What to build:** Only if the owner approves the throwaway Web Audio SFX prototype in ticket 02 (otherwise close this ticket as `wontfix`), integrate the zero-asset Web Audio synthesizer into Persona 4 interactions (menu hover/focus move, confirm/select, cancel/back, CRT channel switch) behind a dedicated per-device "Menu sounds" toggle inside "You" that appears only while Persona 4 is active, keeping audio subtle and non-intrusive alongside watched shares.

Spec: [User Stories — Web Audio SFX](../spec.md#web-audio-sfx-prototype-gated), [Web Audio SFX (prototype-gated)](../spec.md#web-audio-sfx-prototype-gated).

Blocked by: 02, 03, 08

Status: wontfix

- [ ] Ticket 02 records explicit owner approval to ship Web Audio SFX (if declined, close this ticket as `wontfix` without modifying app code)
- [ ] All menu sound effects are synthesized purely via the browser's Web Audio API with zero external or copyrighted audio files and safe audio-context unlocking on user gesture
- [ ] A per-device "Menu sounds" toggle appears in the "You" overlay (localized in English and Brazilian Portuguese) only while Persona 4 is active, persists across reloads, and silences all synthesized cues when off
- [ ] Switching away from Persona 4 disables all synthesized cues immediately and hides the toggle
- [ ] Seam 2 browser tests verify toggle visibility (Persona 4 only) and per-device persistence across reload; typecheck, lint, and full tests pass

## Comments

**Deferred to future work (owner, 2026-12-08).** Ticket 02's prototype did not get the owner's approval: they do not like the cues as they sound now. Per this ticket's first criterion, it closes as `wontfix` with no app code changed. It is deferred, not rejected: if menu sounds come back, start from a new prototype round in ticket 02's `sfx-prototype/`, and reopen this ticket as `ready-for-agent` once the owner approves it.
