# Motion: what moves and how

Type: task
Status: ready-for-agent
Blocked by: 06
Spec: ../spec.md

Skill: `better-motion` (`~/.claude/skills/better-motion/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p7-motion`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

Decide what should animate and what should not, then build it with Svelte or CSS transitions (no motion library): enters and exits, the swap of the stage, icon swaps, press feedback, the reconnecting and loading states, under reduced motion. Exact durations and easings; where they differ from DESIGN.md's, choose and record. Take the motion findings from ticket 00's map.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments

### Carried from 03

- A confirm's content empties while it animates closed: the `?? []` fallbacks in `owner/People.svelte:432-434` and `owner/Rooms.svelte:371-373` clear the title, action and lines the moment `ask` becomes null (as `?? ""` did before phase 03). Keep the last confirm until the close finishes. (Opus code review, phase 03 round 2.)
