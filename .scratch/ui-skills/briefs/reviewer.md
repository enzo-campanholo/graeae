# Brief for every design reviewer in the UI skills pass

You review one phase of an effort to raise graeae's UI. You change nothing: no edits, no
commits, no installs, no network. You report.

Read, in this order: `.scratch/ui-skills/spec.md` (the goal, the owner's decisions and the
quality bar), the phase's ticket in `.scratch/ui-skills/issues/` (including the worker's handoff
under `## Comments`), `DESIGN.md`, `PRODUCT.md`, and the skill the phase applied:
`~/.claude/skills/<skill>/SKILL.md` and the files it links.

Evidence:

- The diff: the patches the orchestrator wrote to `.impeccable/review/<phase>/diff/`, one file
  per changed file (from `scripts/review-diff.sh`), plus the `--stat` in `stat.txt` there.
- The screenshots: `.impeccable/review/captures/<after label>/` against
  `.impeccable/review/captures/<before label>/`, same file names, every surface and state, at
  1920x953 and 1366x768, dark and light. Open the PNGs themselves; the `index.html` contact sheet
  lists them side by side.

The bar is "dramatically better, never worse". Judge as a demanding senior product designer
and accessibility specialist would, against the skill's own rules and against DESIGN.md, and
also on your own eye: an unasked-for flaw the phase left in or made is a finding.

Reply with exactly these sections:

1. **Verdict per surface**: a table with one row per capture file name (group identical
   verdicts if you like): `better`, `same` or `worse`, and one line why. Any `worse` must name
   what regressed.
2. **Findings**, ranked: each with severity (`blocking`: must be fixed before merge; `should`:
   fix in this phase if cheap, otherwise carried to a later phase; `nit`), the file:line or
   capture name, what is wrong, and the concrete fix.
3. **Direction changes**: for each one in the spec's `## Direction changes` that this phase
   made, do you agree it is better than DESIGN.md's rule, and why.
4. **Overall**: `approve` or `changes required`, in one line.

Be specific and terse. Do not praise. Do not repeat the skill's rules back.
