# Layout: grouping, alignment, reading order

Type: task
Status: ready-for-agent
Blocked by: 03
Spec: ../spec.md

Skill: `better-layout` (`~/.claude/skills/better-layout/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p4-layout`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

Grouping, alignment, spacing rhythm, reading order, how each surface holds when resized and when pt-BR's longer strings fill it, against the skill. Take the layout findings from ticket 00's map.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments

### Carried from 03

- Switching owner sections moves the inspector: a two-line section intro (pt-BR People, 94 characters, wrapped at the 35rem measure) starts the inspector 22px lower than a one-line one (Usage). Sol (round 2) wants the measure dropped; the measure stays, so fix it in the layout (for example, the inspector aligned to a fixed line, not to the intro's end).
