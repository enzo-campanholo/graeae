# 03: Serve the build stamp

Status: needs-triage
Blocked by: none

**What was seen:** after a deploy, a check can tell the new release only by the entry script's hash (`/assets/index-<hash>.js` in the page). `pnpm run deploy --name graeae-test --wait` waits on that hash for the same reason.

**What to build:** the instance serves the `git describe` build it runs, in a header or a small JSON route, so `scripts/deploy.mjs`'s `--wait`, real-media runs and tickets can name the exact release they tested.

## Comments

**24 December 2026, from [the road to 1.0, ticket 14](../../road-to-1.0/issues/14-an-owner-with-a-name-and-a-version.md).**
The foot of the owner page's navigation now shows the same stamp (`src/app/lib/release.ts`), linked to the
releases. It covers a person: the owner, or an agent on the owner's device, can read there which build the
page came from. What it does not cover is this ticket's own need. It is in the page and not in an answer of
the instance's, only the owner's device sees it, and it names the build of the page that is open, so a tab
opened before a deploy still shows the old one. `--wait` still goes by the entry script's hash.
