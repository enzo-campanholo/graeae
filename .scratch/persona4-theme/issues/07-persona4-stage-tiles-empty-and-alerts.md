# 07: Persona 4 stage, watched share tiles, empty stage, and broadcast alerts

**What to build:** Transform the room's stage into the Midnight Channel broadcast wall: television-framed watched share tiles with strictly unskewed 16:9 pictures, angled Persona 4 nameplate ribbons, crisp hover/focus broadcast controls, focused-tile mode with scrollable strip, untuned Midnight Channel empty-stage standby screens with slanted action cards, and broadcast-styled reconnecting and usage budget alerts.

Spec: [Stage and watched shares](../spec.md#stage-and-watched-shares), [Theme state, boot, and CSS architecture](../spec.md#theme-state-boot-and-css-architecture).

Blocked by: 03, 04

Status: ready-for-agent

- [ ] Stage background carries subtle Persona 4 television/SMPTE broadcast framing and scanline/halftone chrome on empty surfaces without ever overlaying patterns onto watched video pictures
- [ ] Every watched share tile keeps its 16:9 video container strictly rectangular and unskewed while preserving the 1080p height-limited single-share sizing promise and clean 1/2/3/4-column packing
- [ ] Tile captions render as angled Persona 4 nameplate ribbons displaying member name, share kind, video-only/muted tags, and lower-quality `720p` badge cleanly even in narrow strip tiles
- [ ] Tile hover/focus control overlays (mute, volume slider, hear only, quality choice, focus/back to grid, fullscreen, stop watching) and the "Click for sound" prompt render as crisp, high-contrast Persona 4 broadcast overlays legible over bright or dark video
- [ ] Focused-tile layout and the thumbnail strip beneath it scroll and focus smoothly with clear hover/focus feedback
- [ ] All empty-stage states (no one sharing, only you sharing, live shares to pick from, following an idle member, usage budget used up) render as Midnight Channel standby screens with slanted Persona 4 choice cards
- [ ] Reconnecting pill and 80%/95% usage budget warning strip render as unmistakable Persona 4 broadcast alerts preserving reserved warning/stop color semantics
- [ ] Dual-judge visual gate passed: both GPT 6.2 Sol (high) and Opus 5.5 (high) review rendered Playwright screenshots of the stage (empty, live choices, single share, 4-tile grid, focused with strip, hovered controls, reconnecting pill, budget warning) at 1920x953 and 1366x768 alongside the P4G references and Design Bible and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`)

## Comments

Carried from ticket 01's gate (GPT-6.2 Sol, round 5): the prototype's empty stage counted three live shares but offered two individual picks. The live-share count, the individual picks and "Watch everything" must all describe the same set of watchable feeds.
