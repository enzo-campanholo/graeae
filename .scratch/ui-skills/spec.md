# UI skills pass

Status: ready-for-agent

Raise every surface of graeae's finished UI (the Svelte app under `src/app/`, every shared
component in `src/app/lib/components/`, including the ones only rare states reach, and every page
or response the Worker serves: error and fallback bodies, document titles, meta tags, favicon)
with the interface skills from github.com/jakubkrehel/skills (commit `f8457b0`, installed under
`~/.claude/skills/<name>/`). This is separate from the Persona 4 theme on `feat/persona4-theme`.

## Owner's decisions (12 December 2026)

- The direction may evolve. A skill may propose changes to the identity itself (palette, type,
  shape language), not only craft within it. Each change of that kind is written under
  "Direction changes" below with the reason and before/after captures, so the owner can see it.
  Craft that stays inside DESIGN.md needs no such entry.
- Scope: every shared component and the Worker-served pages, besides the app's pages.
- Landing: each phase that passes every gate merges into `main` and is deployed to `graeae-test`.
- Reviewers: Gemini 4 Neon (high) and GPT-6.2 Sol (high). GPT-6.3 Astra is not offered on this
  machine. Workers are Opus 5.5 (high) or Neon. Sol never writes code.
- Before any merge, an Opus 5.5 general code review checks that nothing broke.

## Skills and order

0. `better-interface`, read-only, over the whole UI as it is: the ranked map of what to beat,
   from two reviewers (Opus and Neon) on their own. Each later phase's ticket carries the map's
   findings in its domain.
1. `better-colors`: palette, tokens, contrast in both themes.
2. `better-writing`: every label, error, empty state and confirmation, in en and pt-BR together.
   Before typography, so wrapping and truncation are tuned on the final strings.
3. `better-typography`: type scale, spacing, wrapping, truncation, numerals.
4. `better-layout`: grouping, alignment, reading order, room for pt-BR.
5. `better-accessibility`: keyboard, focus, names, forms, announcements, motion and zoom (WCAG
   2.2), on the settled palette, copy and layout, so its contrast and focus rulings are final.
6. `better-ui`: radius, optical alignment, surfaces, icon states.
7. `better-motion`: what moves, with exact values; reduced motion.
8. `state-machine`, then `break`: every state, then every stress scenario, of each component.
9. `viewport-audit`: every width the app supports.
10. `variant`: only on surfaces the reviewers still rate weakest; the reviewers pick.
11. `better-interface` over the whole UI, then `interface-review` over the whole effort's diff.

Not used: `afk` and `upskill` (the orchestrator is the loop), `explain-interface` (explains, changes
nothing), `build-design` (no new design to build from). `setup-design-system` and
`better-design-system` are listed on interfaces.dev but sold to magazine readers only, and are not
in the repo; they run here only if the owner supplies them.

Foundations first, because every later skill measures against the tokens, scale and grid they
set. Accessibility before writing, because accessible names are copy too. Polish and motion
on a settled layout. Stress tests and widths once the surfaces stop moving. Variants only for what
is still weakest, and the cross-discipline review last, to catch what one domain did to another.
A later phase that contradicts an earlier one reruns the earlier skill's review on what it touched.

Base: `main` at `85cfe11` (the effort's diff for ticket 11 is from here). Baseline captures:
`p0-baseline`.

## The quality bar (every phase, before it merges)

A phase merges only when all of these hold. It is fixed or reverted otherwise; nothing regresses.

1. `pnpm typecheck`, `pnpm lint` and `pnpm test` pass, with the same counts as before the phase
   or more.
2. `pnpm perf` passes: no move flashes a loading state.
3. `pnpm capture` with `GRAEAE_CAPTURE=pN-<skill>` and `GRAEAE_CAPTURE_AGAINST=` the last merged
   phase's label: every surface and state, both themes, both sizes.
4. Neon and Sol review on their own, from the diff (`scripts/review-diff.sh`), the skill's rules
   and the before/after captures. Each returns, per surface, `better`, `same` or `worse`, and
   findings ranked by severity. Any `worse`, or any blocking finding, sends the phase back.
5. An Opus 5.5 general code review of the diff against `main` (the repo's Standards and Spec
   review, plus correctness) finds nothing blocking.
6. Then merge into `main`, deploy with `pnpm run deploy --name graeae-test --wait`, and write the
   handoff under the ticket's `## Comments`.

## Direction changes

Accepted by the orchestrator from the map's proposals (`map/map.md`, "Direction proposals"),
under the owner's leave for the direction to evolve. The identity holds: greys for every surface
and word, one eye colour that means watching.

- D1 (phase 01, also 06): watched share icons get a second, non-colour cue, the lit shortcut's
  raised-2 pill; the eye stays on the glyph alone.
- D2 (01): inputs get a 1px ring and unchecked checkboxes a 1.5px ring, in `--dim`, so a field is
  visible (WCAG 1.4.11). "Tone Not Lines" in DESIGN.md is amended to allow control edges.
- D3 (01): controls on raised-2 get a hover step, a mix of raised-2 toward fg, not a fourth
  named surface grey.
- D4 (06): `--lift` per theme (softer in light), lift on the tile pill, a transparent border for
  forced colours; a dark-theme ring (≤8% white) only where captures show an edge lost.
- D5 (06): concentric nested radii (owner panel 20px outside a 12px inside, and so on); a 10%
  inset outline on pictures and previews in both themes.
- D6 (06): errors carry an fg `circle-alert` icon and soft text, so they differ from hints by
  shape, not by spending red.
- Rejected: D7, a 0.96 press scale on every button. Press states stay tonal.

Each phase that makes one of these records the capture labels to compare here, beside it.

## Side findings

- `pnpm capture` on `main` (85cfe11) failed once in `journeys.capture.ts:120`: Caio's `· you`
  link was not visible within 5 s after joining (Bia's was). The rerun passed. A flake under
  load, in the capture script's join helper, not in the app as far as the run shows.
