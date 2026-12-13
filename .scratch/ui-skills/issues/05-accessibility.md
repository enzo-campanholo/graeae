# Accessibility: WCAG 2.2 on every surface

Type: task
Status: ready-for-agent
Blocked by: 04
Spec: ../spec.md

Skill: `better-accessibility` (`~/.claude/skills/better-accessibility/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p5-accessibility`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

Keyboard paths and focus order, the focus indicator, accessible names, ARIA only where native elements cannot, forms and their errors, live announcements (who joins, who shares, who watches, reconnecting, the budget), hit areas, reduced motion and 200% zoom, against the skill. Audit by reading the code and by keyboard runs in Playwright on the fakes; no axe or lighthouse. Rule on whether borderless inputs and controls meet 1.4.11 non-text contrast. Take the accessibility findings from ticket 00's map.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments

### Carried from 01 (orchestrator)

- Focus is invisible under forced colours: input, checkbox and button use `outline-none` with
  shadow rings, which forced colours drop. Use `outline-hidden` (or a transparent outline) so a
  focus outline shows there. Check fields, ticks, buttons and focus over video.

### Carried from 03

- Named tooltips and accessible names still interpolate user-typed names as one plain string: `IconButton.svelte:55-58`, used by `PersonRow.svelte:104`, `StageTile.svelte:116-130` and `ShareAudio.svelte:46,69` (watchToggle, tile focus/fullscreen/stopWatching, audio mute/unmute/hearOnly). Let `IconButton` take `string | readonly Part[]`: the joined text for `aria-label`, `BdiParts` in the tooltip. Check the spoken name with a mixed-direction name. (Sol and Neon, phase 03 round 2.)

### Carried from 04

- In a compact own share (two own shares in a window under the cutoff), the watchers line is clamped to three lines. Make its full text reachable by keyboard focus, not only by hover, and read in full by a screen reader. (Sol, phase 04 round 1.)
- The bar's people list (`Bar.svelte`, `.people`, `overflow-y-auto`) clips about 2px of a focused `PersonRow`'s ring on the start side. Give it the foot's bleed (`-mx-2 px-2`) or another fix that shows the whole ring. Pre-existing; Neon, phase 04 round 2.
