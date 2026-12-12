# Colors: palette, tokens and contrast

Type: task
Status: ready-for-agent
Blocked by: 00
Spec: ../spec.md

Skill: `better-colors` (`~/.claude/skills/better-colors/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p1-colors`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

Audit every colour in the UI against the skill (palette structure, semantic tokens, contrast in both themes, states: hover, pressed, disabled, focus, selected), then fix what it finds. The skill reports only by default; in this phase, fix too. Take the colour findings from ticket 00's map.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments
