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

**Handoff, round 1 (implementer).** Evidence is in `~/.t3/persona4-work/06/round-1/` (contact sheet `index.html`, Dark beside Persona 4, at 1920x953 and 1366x768; close-ups in `zoom/`). `pnpm pixels dupes` on it is clean.

- **Where each state is.** The bar at rest is the samples' shots: `room--sample-busy` (busy), `room--sample-one` (following Caio) and `room--sample-three` (Duda reconnecting, Edu and Fê not here). `bar--*` holds everything else:
  - hover: `hover-row`, `hover-tile`, `hover-shortcut`, `hover-toggle`, `hover-followed`, `hover-stop`, `rail-hover`, `notice-choice-hover`;
  - keyboard focus: `focus-tile`, `focus-shortcut`, `focus-row`, `focus-toggle`, `focus-share`, `focus-stop`, `focus-followed` (a yellow ring on the followed row's ink), `notice-choice-focus` (the ▶ cursor);
  - `avatar-open` (the stamp hides under the menu), `long-name` (40 characters: one line, an ellipsis);
  - own shares: `own-paired` (the compact pair, on-air buttons side by side on the laptop), `sharer-notes` (48 fps note and the quiet software note), `member-following`;
  - the rail: `rail`, `rail-followed`;
  - the notice and the hand-over in the foot and beside the rail (`notice-*`, `handover-*`). The empty-stage notice is the journeys' `room--stage-notice`; the empty-stage hand-over is `handover-stage`;
  - pt-BR: `pt-BR-busy`, `pt-BR-rail`, `pt-BR-own-paired`, `pt-BR-notice-foot|stage|rail`, `pt-BR-handover-foot`.
- **Built.** `src/app/themes/persona4/room.css` styles the bar, rail and share controls through `data-slot` hooks added to the room components. Markup is otherwise unchanged; the one exception is the row tag's `·`, now its own span. Dark and Light rules are untouched; compare the Dark shots.
  - the ribbon with its CH stamp; the channel comes from `/api/rooms`, so it is the room's place in your list;
  - skill-tile header buttons, the Party heading with its count pill, and slab watch shortcuts;
  - party-plate rows with the ink-and-yellow-slash follow;
  - share cells (watched cyan on ink; reconnecting white with a red keyline);
  - the own-share card (ON AIR, kind, Stop, watchers under the preview, notes);
  - stacked slab share buttons;
  - the notice and hand-over as dialogue boxes (nameplate, khaki body, stacked choice bar) in all three places;
  - the rail.
- **Changed in the Bible.**
  - `02-colour.md`: `--p4-absent` #5E5000 for members not here (5.2:1; `--p4-dim` stays for disabled controls).
  - `07-room.md`:
    - the candy edge runs inside the bar's 316px;
    - rows start 14px in, and a tag gives way to a short name;
    - the sharer note has an amber edge;
    - the share buttons are 36px under 800px of height, and the on-air pair sits side by side there;
    - the dialogue's choices stack, with the offset ink in the foot and orange-deep elsewhere;
    - a long nameplate title wraps rather than ending in an ellipsis.
- **Capture changes.**
  - `bar-journeys` runs in a third pass of `scripts/capture/run.sh`, on a fresh instance: the journeys leave the month's budget spent. CLAUDE.md still says capture "runs in two passes".
  - Shots that duplicated the samples' and journeys' were dropped.
  - `dupes.ts` allows `bar--hover-followed` = `room--sample-one` in Dark, where the followed row already wears hover's background.
- **Known, left as is.**
  - At 1366x768 with an own share, the roster scrolls the members not here under the fold; Dark shows them. Nothing is lost, the list scrolls.
  - With two share cells beside it, the RECONNECTING tag ends in an ellipsis (`room--sample-busy` at 1366); the broken red ring still says it.
  - The stage Standby's fixed CH-01 is ticket 07's.
  - The own-share kind label is `aria-hidden`: the preview's and Stop's names already say it.
- **For ticket 08:** the CH stamp sits inside `room-ribbon`, under `bar-header`, and hides while the avatar menu is open (`bar-header:has([data-dropdown-menu-trigger][aria-expanded="true"])`).
- **Tests:** `test/browser/persona4-bar.spec.ts` (4 journeys, Seam 2) covers:
  - the bar's width and fit in en and pt-BR, and contrast for members not here;
  - keyboard focus showing on the followed row;
  - the upright 16:9 preview, the on-air pair and the rail;
  - the one-line ribbon with its channel;
  - the dialogue boxes in all three places, titles and choices whole, in both locales.
