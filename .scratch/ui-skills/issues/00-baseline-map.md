# The map: the whole UI as it is, reviewed once

Type: research
Status: ready-for-agent
Blocked by: none
Spec: ../spec.md

Skill: `better-interface` (`~/.claude/skills/better-interface/SKILL.md`), read-only.
Captures: `p0-baseline` (taken on `main` at 85cfe11 before any change).

## What to do

Two reviewers, each on their own (Opus 5.5 and Gemini 4 Neon), run `better-interface` over the
whole UI in scope (see the spec) as it is on `main`, from the code and the `p0-baseline`
captures, and write their report in the skill's `review-format.md` to
`.scratch/ui-skills/map/<reviewer>.md`. Change nothing else. Lift the skill's 15-finding cap:
every finding above nit, ranked, each tagged with the skill that owns it (`better-colors`,
`better-writing`, `better-typography`, `better-layout`, `better-accessibility`, `better-ui`,
`better-motion`) and the surface it is on. Name what is already strong and must not regress.

The orchestrator merges the two into `.scratch/ui-skills/map/map.md`, one section per owning
skill, which each later ticket takes its findings from.

## Comments
