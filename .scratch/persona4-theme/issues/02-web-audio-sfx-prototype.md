# 02: Throwaway Web Audio SFX prototype

**What to build:** Build a standalone throwaway interactive HTML prototype that synthesizes candidate Persona 4–style UI sound effects purely with the browser's Web Audio API (zero external or copyrighted audio files). Let the owner trigger and audition each cue individually and in sequence (menu hover/move tick, confirm snap/chime, cancel/back swipe, CRT television static channel pop) at realistic watch-party volumes so the owner can make a clear go/no-go decision on whether SFX belongs in graeae at all.

Spec: [User Stories — Web Audio SFX](../spec.md#web-audio-sfx-prototype-gated), [Web Audio SFX (prototype-gated)](../spec.md#web-audio-sfx-prototype-gated).

Blocked by: None (can start immediately)

Status: resolved

- [ ] Standalone throwaway HTML page synthesizes all four candidate UI cues (hover/move tick, confirm chime/snap, cancel/back swipe, CRT static channel pop) using only the Web Audio API with zero `.mp3`/`.wav` assets
- [ ] Includes a simple volume control, rapid-trigger test (simulating moving down a menu list), and a background audio test track toggle so the owner can judge how subtle the cues feel alongside someone else's shared game audio
- [ ] Synthesized cues produce no audio clicks, DC pops, or runaway audio nodes on repeated rapid presses
- [ ] Prototype is handed to the owner (`ready-for-human` for listening sign-off) and its go/no-go decision is recorded under `## Comments` to either unblock or close ticket 11 as `wontfix`

## Comments

**Prototype ready for listening (agent).** Open `.scratch/persona4-theme/sfx-prototype/index.html` straight from disk in Chromium (for example `chromium .scratch/persona4-theme/sfx-prototype/index.html`), then click anything to start audio. It is one file with no audio files: every sound, the background track included, is synthesized with the Web Audio API.

- Four cues, two variants each: move tick (A glass, B wood), confirm (A chime, B snap), cancel/back (A swipe, B drop), CRT static pop (A short, B long).
- SFX and track volume sliders, and a toggle for a synthesized looping game-style track to judge the cues against shared game audio.
- Play sequence, a rapid test (twelve ticks 60ms apart, then confirm), a 200-tick stress test, and a mini menu you drive with ↑/↓/Enter/Esc/T or by hovering. An A/B button picks the variant those use.
- An "Audio graph" readout shows live voices and nodes. Each sound disconnects its nodes when its sources end, envelopes start and end at zero, and a soft limiter sits on the output.

Checked in Chromium with Playwright: every cue, the sequence, the rapid and stress tests with the track playing, and the menu keys all ran with no console errors. Live nodes peaked at 80 and went back to 0 once sound stopped.

Still needed: the owner's go/no-go after listening. Record it here, then unblock ticket 11 or close it as `wontfix`.

**Owner's decision (2026-12-08): no-go for now; menu sounds are future work.** The owner listened to the prototype and does not like how the cues sound as they are. No SFX enters this spec: ticket 11 closes as `wontfix`, deferred rather than rejected. The prototype stays in `sfx-prototype/` as the starting point if menu sounds come back as a later effort, which would begin with a new listening round.
