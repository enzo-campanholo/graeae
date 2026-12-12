# Variants of the weakest surfaces

Type: task
Status: ready-for-agent
Blocked by: 09
Spec: ../spec.md

Skill: `variant` (`~/.claude/skills/variant/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p10-variants`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

The orchestrator names up to three surfaces the reviewers still rate weakest. For each, build three to four variants as `?sample=` fixtures (never on the real page, never `?__variant`), capture them, and hand them to the reviewers, who pick. Promote the winner, delete the rest and the picker.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments
