# 02: Throwaway Web Audio SFX prototype

**What to build:** Build a standalone throwaway interactive HTML prototype that synthesizes candidate Persona 4–style UI sound effects purely with the browser's Web Audio API (zero external or copyrighted audio files). Let the owner trigger and audition each cue individually and in sequence (menu hover/move tick, confirm snap/chime, cancel/back swipe, CRT television static channel pop) at realistic watch-party volumes so the owner can make a clear go/no-go decision on whether SFX belongs in graeae at all.

Spec: [User Stories — Web Audio SFX](../spec.md#web-audio-sfx-prototype-gated), [Web Audio SFX (prototype-gated)](../spec.md#web-audio-sfx-prototype-gated).

Blocked by: None (can start immediately)

Status: ready-for-agent

- [ ] Standalone throwaway HTML page synthesizes all four candidate UI cues (hover/move tick, confirm chime/snap, cancel/back swipe, CRT static channel pop) using only the Web Audio API with zero `.mp3`/`.wav` assets
- [ ] Includes a simple volume control, rapid-trigger test (simulating moving down a menu list), and a background audio test track toggle so the owner can judge how subtle the cues feel alongside someone else's shared game audio
- [ ] Synthesized cues produce no audio clicks, DC pops, or runaway audio nodes on repeated rapid presses
- [ ] Prototype is handed to the owner (`ready-for-human` for listening sign-off) and its go/no-go decision is recorded under `## Comments` to either unblock or close ticket 11 as `wontfix`
