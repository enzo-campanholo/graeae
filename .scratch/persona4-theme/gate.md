# The dual-judge visual gate: playbook

How to run the gate the [spec](spec.md) sets for every visual Persona 4 ticket ("Dual-model visual judge gate"). The orchestrator runs it; the implementer supplies the evidence and the fixes. Copy the two briefs below and fill in the brackets; the rest of a brief stays as written.

## The rules

- **Two judges**, read-only, launched with `delegate_task`: GPT-6.2 Sol at high effort through the `pi` provider, and Opus 5.5 at high effort through the `claudeAgent` provider.
- **Pass**: both judges score **9/10 or more** on both axes, (1) Persona 4 Golden authenticity and (2) UI craft and usability. Then tick the ticket's gate criterion, citing the round folder and the four scores.
- **Rounds**: round 1 is the first judged capture; each fix round makes the next. After **4 fix rounds** (round 5 judged) without a pass, stop: set `Status: ready-for-human`, and write under `## Not yet known` the last round's folder, both verdict files and the scores, so the owner breaks the tie.
- **Folder**: each round is a fresh `~/.t3/persona4-work/<ticket>/round-<n>/` (`<ticket>` two digits, as `07`), holding the shots, the contact sheet `index.html`, the implementer's close-ups in `zoom/`, and the verdicts `judge-gpt.md` and `judge-opus.md`. Nothing in it is committed.

## A round, step by step

1. **Evidence.** The implementer captures into the round's folder, adds close-ups of each region a fix touched (`pnpm pixels crop <png> <x> <y> <w> <h>` writes them to `zoom/`), and writes a handoff under the ticket's `## Comments` naming the folder. Done when every box of the checklist below is ticked.
2. **Launch.** Fill in the judge brief; its `[worktree]` needs `node_modules`, for `pnpm pixels`. Once no heavy job runs (CLAUDE.md's memory rules), launch the GPT judge, wait about a minute, then launch the Opus judge, so the two do not hit the API's rate limit together. Done when both verdict files are in the folder.
3. **Decide.** All four scores at 9 or more: pass. Otherwise, with fix rounds left, merge the two verdicts into the fix brief and hand it to the implementer, then go back to step 1 with round `n+1`. With none left: `ready-for-human`.
4. **Notes for other tickets.** A judge's note about a surface outside this ticket's scope goes into that ticket's file, quoted with its round and shot names (as ticket 08's "From ticket 03's visual gate" does), never into the fix brief.

## Evidence checklist

Every box is ticked before judges launch; a judge who finds evidence missing spends the round saying so.

- [ ] Captured with Dark beside Persona 4, Dark being the comparison and what keeps the journeys honest:
      `nix-shell --run 'GRAEAE_CAPTURE_THEMES=dark,persona4 GRAEAE_CAPTURE_DIR=~/.t3/persona4-work/<ticket>/round-<n> pnpm capture'`, and the folder has its `index.html`.
- [ ] Every state the ticket touches at both sizes, 1920x953 and 1366x768.
- [ ] Hover on each control family the ticket styles.
- [ ] Keyboard focus (reached by Tab, the pointer moved away) on each control family, including focus on the followed or selected item, so focus reads apart from follow and selection.
- [ ] pt-BR for every surface with text, at both sizes.
- [ ] The busiest layout (most members, shares, tags, the longest pt-BR labels) and the narrowest (1366x768, the folded rail, the most columns of tiles) of each surface.
- [ ] Each combination of alerts and states the ticket touches shown together (for the stage: reconnecting with a budget strip, at both sizes and on a grid).
- [ ] Motion (CRT wipes, entrances): a start / mid / settled strip. Icons: the contact sheet across their states.
- [ ] `nix-shell --run 'pnpm pixels dupes <round folder>'` is clean: no two shots of different states are the same picture, which would mean a state shot before it was reached.

## Judge brief

```
You are a read-only visual judge for graeae's Persona 4 theme, ticket [NN], round [n].
Write your verdict to [round folder]/judge-[gpt|opus].md and change nothing else.

Read:
- The ticket: [worktree]/.scratch/persona4-theme/issues/[NN-slug].md
- The Design Bible: [worktree]/.scratch/persona4-theme/design-bible/01-ground-rules.md,
  09-donts.md, and [the ticket's section files, from design-bible/README.md]
- The Persona 4 Golden references: ~/.t3/projects/graeae/.references/persona4/
  (INDEX.md lists them; R01…R46 in the Bible point there)
- The shots: [round folder]/, listed by surface in index.html, Dark beside Persona 4;
  the implementer's close-ups are in zoom/
- [Round 2 on:] The previous verdicts: [previous round folder]/judge-gpt.md and judge-opus.md

Scope: [the ticket's surfaces]. Do not mark down [other tickets' surfaces]; note them at the
end under "Outside scope".

Look at regions, not whole frames, through `pnpm pixels` (run from [worktree] as
`nix-shell --run 'pnpm pixels <command> …'`; `pnpm pixels --help`): `crop … --scale 1` for a
region of a layout, the default scale for detail; `sample` for a colour; `contrast` on a crop
of one run of text. Where a number answers the question, measure it. Judge only from the
rendered shots, never from source.

Score two axes from 0 to 10:
1. Persona 4 Golden authenticity: palette, type, menu framing, icons, TV motifs and motion
   against P4G, rejecting generic black-and-yellow and Persona 5 drift.
2. UI craft and usability: legibility, contrast, alignment, undistorted 16:9 pictures,
   en and pt-BR fit, clarity at both sizes.
Each score below 9 cites the defects that hold it there.

Verdict file:
- A scores table, with earlier rounds' scores beside this one's, and "passed" or "not passed".
- Blocking issues, most damaging first. Each names its shot file(s) and the region (pixel
  coordinates), says what is wrong against which Bible rule or reference, and what would
  fix it.
- [Round 2 on:] Each previous blocking issue, from both judges: fixed, partly fixed (what is
  left) or not fixed, with the shot that shows it.
- What works, to keep, in a few lines.
- Missing evidence: states you needed and could not find, kept apart from the defects.
- Outside scope: notes on other tickets' surfaces.
```

## Fix brief

```
Ticket [NN], fix round [k] of 4: the round-[n] verdicts are
[round folder]/judge-gpt.md and judge-opus.md (GPT [a]/[c], Opus [a]/[c]).

Fix, in this order (merged from both judges, each once):
1. [defect]: [shots and region]. [What the judges asked for; where they differ, both views
   and the one to follow.] Raised by [GPT / Opus / both].
2. …

Keep: [what both judges said works, which a fix must not lose].

Missing evidence to add: [states either judge could not find].

Then capture round [n+1] into ~/.t3/persona4-work/[NN]/round-[n+1]/ by the
evidence checklist in .scratch/persona4-theme/gate.md, add a close-up of each fixed region to
its zoom/, write the handoff under the ticket's ## Comments, and record in the Design Bible
file that holds it any rule a fix changed.
```

## Running it on this machine

- **Memory.** CLAUDE.md's memory rules hold for every agent here: a judge launches only while no heavy job runs, and judges and implementers read shots through `pnpm pixels` (a crop for what must be seen, a number for what can be measured), never as full-size PNGs.
- **A fresh worktree has no `node_modules`.** Run `nix-shell --run 'pnpm install --frozen-lockfile'` before any `pnpm` command, the judges' `pnpm pixels` included.
- **`feat/persona4-theme`** is the local integration branch, with no remote. A finished ticket's branch merges into it fast-forward only (`git merge --ff-only`); where that fails, the ticket's branch merges `feat/persona4-theme` in first.
- **Shots stay out of git.** Captures go to the round folder (outside the repo) or `.impeccable/review/captures/` (gitignored); commit none.
