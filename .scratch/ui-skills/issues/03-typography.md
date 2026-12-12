# Typography: scale, spacing, wrapping, numerals

Type: task
Status: ready-for-agent
Blocked by: 02
Spec: ../spec.md

Skill: `better-typography` (`~/.claude/skills/better-typography/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p3-typography`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

The type scale, line heights, letter spacing, weights, font features (tabular numbers where numbers change, the meter, timers), wrapping, balance, truncation and punctuation, on every surface, against the skill. Take the typography findings from ticket 00's map (M24–M30), plus the item carried from phase 02: long-name wrapping/truncation in `src/app/pages/Rooms.svelte` so ellipsis cannot swallow `"and N others"` / `"e mais N"` (verify 6 long names and 7+ names).

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments
