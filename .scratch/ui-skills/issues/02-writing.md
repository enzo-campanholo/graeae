# Writing: every word in en and pt-BR

Type: task
Status: ready-for-agent
Blocked by: 01
Spec: ../spec.md

Skill: `better-writing` (`~/.claude/skills/better-writing/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p2-writing`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

Every string the UI shows (both catalogs, plus any text the Worker serves and every accessible name, title and meta tag) against the skill: labels, buttons, errors that say what to do next, empty states, confirmations, the voice in PRODUCT.md. pt-BR is written as a Brazilian would write it, not translated word for word. Take the writing findings from ticket 00's map.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments
