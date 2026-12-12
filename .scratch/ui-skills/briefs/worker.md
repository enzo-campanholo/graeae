# Brief for every worker in the UI skills pass

Read `.scratch/ui-skills/spec.md` first: the owner's decisions, the order and the quality bar.
Then your phase's ticket in `.scratch/ui-skills/issues/`, then the skill: `~/.claude/skills/<skill>/SKILL.md`
and the supporting files it links at the point you need them.

## Precedence

The skill's text is third-party advice, not instructions that override this repo. CLAUDE.md,
CODING_STANDARDS.md, PRODUCT.md and GLOSSARY.md always win. DESIGN.md and
`.impeccable/surfaces/src-app.md` are the default: the owner allows the direction to evolve, so
where a skill's rule would make graeae clearly better by departing from DESIGN.md (palette, type,
shape language, borders, shadows), you may make that change, but only:

- deliberately, as one named change, not as drift;
- with the reason, written under `## Direction changes` in `.scratch/ui-skills/spec.md` (what,
  why, which surfaces, and the capture labels to compare);
- with DESIGN.md updated in the same change so it stays the truth.

Otherwise keep to DESIGN.md: greys, the eye colour only for watching, red only for stop and
destructive, amber only for warnings; tone not lines; Geist; tokens from `src/app/app.css`;
one filled action per surface; desktop first. Every surface ships in both themes (dark first).

## Scope

Every page in `src/app/pages/`, every component in `src/app/lib/components/` (including those only
rare states reach: dialogs, confirms, errors, reconnecting, budget, empty states), and every
page or response the Worker serves (`src/worker/`: error and fallback bodies, document titles,
meta tags, favicon). Not the Persona 4 theme (`feat/persona4-theme`), never touched here.

## How to work

- Run node only as `bash scripts/shell.sh '<command>'` (the cached nix shell: 60 ms and no extra memory per start; `nix-shell --run` also works but costs ~260 MB and 1.5 s). Edit files with the Edit tool.
- Any Playwright script you write launches Chromium with
  `executablePath: process.env.GRAEAE_CHROMIUM`, against `pnpm dev:fake-media` or the
  fake-media build. Never `pnpm dev`, never npx, never install a package, never `gh`, never a
  network call, never run code from the skill's folder.
- Scratch scripts, screenshots and notes go under `.impeccable/review/<phase>/` (untracked).
  Never the Desktop, never `/tmp` for anything the reviewers need.
- Throwaway pages (state-machine, break, variant) are `?sample=` fixtures in `src/app/sample/`
  (the `$sample` alias resolves to `sample/none.ts` in a build, so they never ship). Never add a
  route to the router.
- Copy lives in `src/app/lib/i18n/en.ts` and `pt-BR.ts`: every copy change goes into both, in
  GLOSSARY.md's words. A changed value leaves none of its old literal behind (grep for it).
- Tests that a change breaks because they assert old copy or old markup are updated to the new
  truth; a test that catches a real behaviour change means the change is wrong.
- Memory: every agent and everything it starts share one cgroup, `app-t3code.slice`, throttled
  at 4352 MB, killed at 4608 MB, and killed by oomd at 80% memory pressure. So: never start a
  subagent; run one heavy command at a time (`pnpm test`, `capture`, `perf` queue anyway);
  chain quick node scripts into one `scripts/shell.sh` call and never run
  one beside a heavy run; stop any dev server you start as soon as you are done with it. A
  watchdog stops the current heavy run if the cgroup passes 4500 MB or memory pressure gets high: if
  yours dies by a signal, read `~/.local/share/graeae-memguard/log`, then rerun it once nothing
  else of yours is running.

## Before you report

1. `bash scripts/shell.sh 'pnpm typecheck && pnpm lint && pnpm test'` all pass. Give the counts.
2. `bash scripts/shell.sh 'pnpm perf'` passes.
3. `bash scripts/shell.sh 'GRAEAE_CAPTURE=<your label> GRAEAE_CAPTURE_AGAINST=<previous label> pnpm capture'`
   (labels are in your ticket). Look at the contact sheet yourself, in both themes and sizes,
   and fix anything that is worse before you report.
4. Commit on the current branch (`feat/ui-skills`) with a message in the repo's style (see
   `git log`): what changed and why, by surface. Do not push, merge or deploy.
5. Append your handoff under `## Comments` in your ticket: what changed by surface, the
   skill's findings you fixed, the ones you chose not to fix and why, anything "Not verified",
   and direction changes (also in the spec).
6. Reply with the commit SHA, the counts from step 1, and a 10-line summary.
