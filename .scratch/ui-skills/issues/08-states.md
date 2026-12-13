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
