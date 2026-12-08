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

**From ticket 07's visual gate (non-blocking for 07; this ticket's surfaces).** Both judges scored only the room the stage gives the open note, never its look.

- **The "Before you pick" screen notice on the empty stage looks like Dark's.** Opus, round 5, `room--stage-notice*`: "It is still a Dark-style `#222` rounded panel with a sentence-case body-font title, not §7 Room's dialogue box." Round 4 (`room--stage-notice`) put it beside the bar's placement: "unlike the bar's version (`room--screen-notice`), which is a pale panel with slab buttons. Ticket 06's criterion names the empty-stage placement, and Bible §7 Room asks for a dialogue box (nameplate title, khaki body, choice bar)." GPT, round 5: "The empty-stage note still uses a plain grey panel." Give it [Bible §7 Room](../design-bible/07-room.md)'s dialogue box, the same as the bar foot and beside the folded rail. Ticket 07 sized the stage around the panel (`StageEmpty` measures it and hangs `--p4-note` on the standby, which steps down by its height), so a taller dialogue box keeps fitting; re-run `persona4-stage.spec.ts`'s notice journey, which checks the last button ends 12px or more above the window's bottom at 1366x768 and 1920x953.
- **Its pt-BR buttons wrap raggedly.** Opus, round 5, `room--stage-notice-ptbr`: "In pt-BR its buttons wrap onto two ragged lines: CANCELAR alone on the right, then "ESCOLHER O QUE MOSTRAR" under it."
- **The hand-over offer** shows in the bar, not under the stage's cards, so neither judge saw it on the empty stage (Opus, round 5). This ticket's shots should show it in all three placements.
- **The own-share preview.** Opus, round 4, `room--member-reconnecting`: "The own-share preview is a flat black box with an olive webcam glyph."
- **Keep:** in the same shot, "the rail's reconnecting member reads clearly, with the broken red ring and "· reconnecting"" (Opus, round 4); GPT, round 5, measured that label at 4.60:1.

**A previous run's work in progress (for the next implementer).** A first run of this ticket left uncommitted work, saved as `~/.t3/persona4-work/06/wip-on-b3524d5.patch` (494 lines). It is also still uncommitted in worktree `~/.t3/worktrees/graeae/t3-f3d012d0-31b084ea5f7cdee6` (branch `t3/persona4-room-bar-share-controls`); leave that worktree alone and work from the patch.

- **What it touches:**
  - new: `scripts/capture/bar.capture.ts`, `scripts/capture/bar-journeys.capture.ts`, `test/browser/persona4-bar.spec.ts`;
  - small edits: `scripts/capture/capture.config.ts`, `src/app/pages/Room.svelte`, `src/app/sample/index.ts`.
- **It was made on `b3524d5`, and `feat/persona4-theme` has moved since:**
  - ticket 07's stage work (`Room.svelte` and the samples among it);
  - the capture harness's changes;
  - the locator check. `pnpm lint` runs `scripts/check-locators.ts`, which fails a locator in `scripts/capture/` or a Persona 4 test under `test/browser/` that names an element by baseline copy Persona 4 rewords ("Share screen" is "Broadcast screen"). The bar specs and captures select exactly such copy, so each locator either uses Persona 4's wording or carries a `// base-copy: <why>` comment where its page really is still in Dark.
- **To pick it up:** start a fresh branch from the new `feat/persona4-theme` tip, `git apply --3way ~/.t3/persona4-work/06/wip-on-b3524d5.patch`, resolve the conflicts, then make `pnpm typecheck`, `pnpm lint` and `pnpm test` pass before building on it.
- **Capture now runs in two passes** (`scripts/capture/run.sh`), and fails when two shots of different states are byte-identical (one was shot before its state was reached; the allowlist is in `scripts/capture/dupes.ts`). New bar shots must each reach their state. [gate.md](../gate.md)'s evidence checklist has the capture command and the `pnpm pixels dupes` check.
