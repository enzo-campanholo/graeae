# Every state, then every stress scenario

Type: task
Status: ready-for-agent
Blocked by: 07
Spec: ../spec.md

Skill: `state-machine, then break` (`~/.claude/skills/state-machine, then break/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p8-states`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

For each component with more than one state (the room's stage and bar, shares, avatars, the You menu, the owner page's sections and confirms, the usage meter, the invite and setup pages, the Overlay, Loading), render every state with `state-machine` as `?sample=` fixtures, fix what looks wrong in any state, then stress it with `break` (long and pt-BR names, many members and shares, none, errors, slow network) and fix what breaks. Keep the fixtures that show real states, so `pnpm capture` shoots them from now on; delete the switcher and break's extreme-input scaffolding.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments

### Carried from 04

- Capture the bar's scroll-contained foot and the rail when they overflow, at both scroll ends, so the fade's states are on the contact sheet. (Sol, phase 04 round 1.)

### Carried from 06

- M52: forgetting another device (You, `You.svelte:256`; owner People, `People.svelte:432`) happens at once, with no confirm or undo. Reuse the existing inline confirmation. (Phase 06 worker; Sol and Opus agreed to carry.)
- Under forced colours a starting empty-stage card keeps its contents at 40% opacity, while every off or starting Button turns GrayText (`dim-off`). Give the starting card the same GrayText treatment if it reads better (`StageChoice.svelte`, the `.choice.starting` rules). (Sol, phase 06 round 4.)
- `dim-off` is checked only in Chromium: `-webkit-text-fill-color` with `color-mix` in Firefox and Safari is unverified. Check it with 11's browser pass.

### Carried from 07

- ~~A mouse click on the You menu's button draws the focus outline around the open menu.~~ Done in 07 round 2 (`outline-none` on the panel).
- The "Share screen" tooltip can cover the screen notice's Cancel button. (Phase 07 worker.)
- When a confirm or the foot panel opens from the keyboard, its first focus ring fades in with the panel (it passes 60% within about 30ms; kept from before 07). Sol suggests showing the panel at once for a keyboard open and animating only the backdrop. (Sol, 07 round 2.)
