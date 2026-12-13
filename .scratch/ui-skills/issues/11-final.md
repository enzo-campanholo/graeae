# Final cross-discipline review

Type: task
Status: ready-for-agent
Blocked by: 10
Spec: ../spec.md

Skill: `better-interface, then interface-review` (`~/.claude/skills/better-interface, then interface-review/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p11-final`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

Run `better-interface` over the whole UI as it now is and fix every finding above nit. Then `interface-review` over the effort's whole diff (base: the commit `main` was at before ticket 01, named in the spec) for anything introduced or regressed. Base is local; no `gh`, no fetch, no worktree outside the repo.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments

### Carried from 05

- The media loopback's sound-timing checks (`test/loopback/loopback.spec.ts:129` caps a delay at 400ms, `:131` allows 10ms) overshoot slightly now and then while the loopback runs beside the browser journeys (404ms; 10.9ms). This was seen twice in phase 05 and passed on rerun. Find out whether it is load and set the margin from evidence, or run the loopback apart from the journeys. Don't just widen it blindly. (Phase 05 rounds 4 and 5.)

### Carried from 06

- M54: the rail gives no badge or tooltip word for a member who is sharing (`Rail.svelte:55-72`). Since 06 a live share button there rests with no fill, so live and on-offer already differ; a badge and "sharing" in the tooltip would finish it.
- Under forced colours an avatar is its initial alone (the circle goes) and the eye dot vanishes (`Avatar.svelte:66-80`). The dot is the visible "watching" cue, so restore its shape in a system colour, and check its meaning also reaches the text. Not a phase 06 regression.
- Firefox: `::-moz-range-progress` paints over the volume track, so the filled part has no `--edge` there while WebKit and Chromium frame it. Check with the other Firefox checks (its range thumb hover, `non-scaling-stroke`).

### Carried from 07

- Motion is checked only as paused frames in headless Chromium: check real playback at 60 and 144Hz, Firefox, Safari, and Windows's own "Animation effects" setting (reduced motion).

### Carried from 08

- The invite page treats a join with no answer as refused (`Invite.svelte:39-41`: a dropped connection, caught as `null`, becomes `{ state: "refused" }`). A member on a flaky connection then sees "Nothing here", as for a used or expired invite, and may ask for a new one when pressing Join again would have worked. Tell the two apart and offer Join again when nothing answered.

### Carried from 09

- The crowd at 683x384 (1366x768 at 200% zoom), while you share with notes: the bar's foot (your shares and their notes) takes nearly all the height, so the people list is all but hidden (Sol, phase 09 round 2). Phase 09 kept the share buttons in the window; how the foot and the people share a short bar is a design question for here (`r2/room-crowd-683x384-round2.png` in `.impeccable/review/p9-viewport/`).
