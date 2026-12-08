# 06: Persona 4 room bar, folded rail, and share controls

**What to build:** Transform the room's sidebar and folded rail into an unmistakable Persona 4 Golden party roster and broadcast desk while preserving every interaction, shortcut, and layout invariant. This covers the slanted yellow/black room banner header, party-accent member rows with bold yellow follow slash, live/watched/reconnecting share icons, monochrome absent members, angled watch shortcuts and share buttons fitting cleanly in both English and Brazilian Portuguese, Persona 4 own-share previews (video undistorted) with watcher lists and sharer notes, P4 dialogue-box first-time screen notice and hand-over offer panels, and the collapsed rail.

Spec: [Room, bar, rail, and party roster](../spec.md#room-bar-rail-and-party-roster), [Theme state, boot, and CSS architecture](../spec.md#theme-state-boot-and-css-architecture).

Blocked by: 03, 04

Status: ready-for-agent

- [ ] Bar header displays a bold slanted Persona 4 broadcast banner for the room's name with cleanly aligned collapse, home, owner gear, and avatar menu controls
- [ ] Present member rows read as Persona 4 party cards with deterministic party-accent badges, a sharp slanted yellow selection slash when followed, unmistakable watched/unwatched/reconnecting share icons, and desaturated static-grey styling for absent members
- [ ] Watch shortcuts and Share screen / Share webcam buttons are styled as bold Persona 4 command controls that fit cleanly inside the bar width in both English and Brazilian Portuguese without overlapping or clipping
- [ ] Own-share previews keep shared screen and webcam video strictly unskewed and undistorted while styling captions, watcher lists, audio switches, stop buttons, and dismissible/quiet sharer notes in Persona 4 framing (including compact paired previews below 800px height)
- [ ] First-time screen notice and hand-over offer panels render as Persona 4 dialogue/prompt boxes across all three placements (bar foot, beside folded rail, and empty stage)
- [ ] Folded rail preserves party-accent avatars, watching/sharing/reconnecting cues, stacked share buttons, and avatar menu placement
- [ ] Bar width continues to satisfy the 1080p height-limited single-share sizing promise, and Dark/Light rendering is unchanged
- [ ] Dual-judge visual gate passed: both GPT 6.2 Sol (high) and Opus 5.5 (high) review rendered Playwright screenshots of the room bar (busy, followed, reconnecting, own-share preview, screen notice, `pt-BR` buttons) and folded rail at 1920x953 and 1366x768 alongside the P4G references and the Design Bible ([§7, Room](../design-bible/07-room.md)) and score at least 9/10 on both Persona 4 Golden authenticity and UI craft/usability (max 4 fix rounds before escalating to `ready-for-human`); run it by [the gate playbook](../gate.md)

## Comments

Carried from ticket 01's gate (GPT-6.2 Sol, round 5): an absent member's olive name on the yellow roster measured about 4.39:1. Keep absent-member text at 4.5:1 or more (darker text or a plain pale backing), avatars still desaturated.
