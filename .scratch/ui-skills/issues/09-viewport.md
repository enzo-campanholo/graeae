# Every width

Type: task
Status: ready-for-agent
Blocked by: 08
Spec: ../spec.md

Skill: `viewport-audit` (`~/.claude/skills/viewport-audit/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p9-viewport`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

Sweep every surface at every width the app supports (desktop first: 1024 to 2560, plus 1280 at 200% zoom; report narrower widths without redesigning for phones), fix what overflows or looks awkward, and add the skill's overflow regression spec to the Playwright journeys (on the fakes). Reimplement the sweep under `.impeccable/review/p9-viewport/` with `GRAEAE_CHROMIUM`; do not run the skill's sweep.mjs. Evidence in that folder, never the Desktop.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments

### Carried from 03

- No capture or assertion shows a wrapped budget strip together with the reconnecting pill: a narrow pt-BR owner view should show the whole 95% warning, the Usage link, and the pill below the strip (`room/BudgetStrip.svelte:13-28`, `room/Stage.svelte:46-56`). (Sol, phase 03 round 1.)

### Carried from 04

- The owner page's sticky close button sits in an `h-0` overlay with no backing band. At 1366 and 1920 nothing slides under it (content stops 56px short of its end edge), but once this phase narrows the padding or stacks `owner-columns`, give it a backing band or keep that gutter clear. (Sol and Neon, phase 04 round 1.)
- Reflow at 320px CSS width (400% zoom, WCAG 1.4.10): the room's fixed 316px bar crowds out the stage, and the owner panel's 240px nav leaves about 8px for the form. Reflow the bar and the owner nav above their content at narrow widths. Phase 05 already stacks the owner inspector below 40rem and wraps the empty stage's choices. (Sol, phase 05 round 1.)
- At 683x384 (200% zoom) with the bar open, five watched shares make pictures about 104x58. On a screen tile with Mute and Hear only, the wrapped Stop falls below the clipped picture but still takes focus (2.4.7/2.4.11). Reserve room for the controls outside the picture, or use fewer columns and scroll the stage. Check by keyboard with five shares and two audible screens. (Sol, phase 05 round 2.)
