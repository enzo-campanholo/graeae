# The road to 1.0

Label: wayfinder:map

## Destination

What graeae still needs before it is called 1.0, with every candidate decided: built on
`feat/road-to-1.0` and reviewed, left out with its reason, or handed to the owner with the exact
steps. It covers the work put off when 0.1 was released, and every other rough edge a member, an
owner or someone deciding whether to deploy it would notice.

## Notes

**This effort carries execution.** The owner (24 December 2026) allowed going "the full way":
investigate, write the tickets and implement them, with informed decisions, while away for hours. So
this map overrides wayfinder's "plan, don't do", and takes more than one ticket a session.

**Nobody grilled the owner.** Decisions that would be a conversation are made by the orchestrator
from the spec, `PRODUCT.md`, `DESIGN.md`, the ADRs and the owner's recorded answers. Each is marked
**[orchestrator]** and is the owner's to overturn. A recorded decision of the owner's is never
reversed here, only questioned in the handoff.

**The bar for building something.** A member, an owner or a deployer hits it through ordinary use,
or it can lose their picture, their access or their money. The smallest change that removes it wins;
a warning is the last resort. A feature needs a scene from `PRODUCT.md`. What the spec puts out of
scope (voice, chat, recording, notifications when someone goes live, a desktop helper) stays out.

**Skills.** Build: `mattpocock-skills:tdd`. Anything visual: the `better-*` skills, with `DESIGN.md`
winning. Words: `better-writing`, `good-writing`, and both languages (`en.ts`, `pt-BR.ts`). Bugs:
`mattpocock-skills:diagnosing-bugs`. Reviews: by an agent that wrote none of it.

**The machine.** Two agents at once, for the whole machine. The leaderboard effort
(`.scratch/dino-leaderboard/` on `feat/dino-leaderboard`) holds one slot, this one the other.

**Branches.** Integration is `feat/road-to-1.0`, from `main`. Nothing is pushed or merged into
`main`; that is the owner's. Off limits: `src/app/lib/dino/`, the dino parts of `Stage.svelte`,
`feat/persona4-theme`, `.references/`. `graeae-test` is shared: only the orchestrator deploys.

## Decisions so far

All **[orchestrator]**, 24 December 2026.

- [What can still break](issues/03-what-can-still-break.md): five defects, all fixed before 1.0. The token
  check is closed; splitting `shares.ts` and unique journey names come after.
- [A member's evening](issues/02-a-members-evening.md): five small fixes, and the "after" notes of tickets 32
  and 33 that carry no risk. Choosing the camera and changing what you share are built too, though the
  finding put them after 1.0. A share that floats over a game is left: whether it stays over one in
  fullscreen is unknown.
- [The first impression](issues/04-the-first-impression.md): a name for the owner, a version line, and the
  guides mended. No automatic call to GitHub.
- [Choosing the camera](issues/12-choosing-the-camera.md) and [changing what you share](issues/13-changing-what-you-share.md):
  both inside the live share, with nothing in the instance changed. A share that started without sound cannot
  gain any, and says so.
- [A lost answer](issues/05-a-lost-answer-leaves-no-way-out.md): what five reviews and Cloudflare itself added
  to it is in its comments.
- [The media work put off from 0.1](issues/01-the-put-off-media-work.md): neither ticket is built as written.
  29 is closed: it would work, and every sharer would pay for a watcher nobody has seen. 30's sign now
  exists, and its code goes back on after one Windows check by the owner.

## Build order

One agent at a time, most harm first: 05, 06, 07, 08, 09, 10, 11, 14, 15, 12, 13, then 16 if there is time.
17, 18 and 19 are after 1.0. Then a review by an agent that wrote none of it, the gates, and the real media.

## Checking on graeae-test

From 24 December `graeae-test` is on the leaderboard's migration 0011. A deploy from here is made from a
throwaway branch, `check/road-to-1.0`, of `feat/road-to-1.0` with `feat/dino-leaderboard` merged in, so that
neither branch carries the other: the owner has yet to judge the leaderboard. No migration here; if one is
ever needed, it is 0012 or later.

## What 1.0 promises that 0.1 does not

**[orchestrator]**, the owner's to overturn. No new promise about data or updates: 0.1 already updates without
a manual step. What changes is what an evening can no longer do to you:

- A connection that drops, a restart or a failing media server leaves nobody needing a reload, as far as five
  reviews and the real media server could show. What is left is in ticket 05's comments.
- Whatever does not work says so, and says what to do.
- Changing a camera, or the window you share, no longer sends your watchers away.

**Only the owner can do these, before 1.0 is released:**

- [Choosing the camera](issues/12-choosing-the-camera.md) and [changing what you share](issues/13-changing-what-you-share.md)
  on real phones and Windows: the steps are under "Not yet known" in each.
- [The README's opening](issues/20-the-readmes-opening-before-1.0.md), on Discord and Brazil, read again.

The step-down ([ticket 17](issues/17-the-step-down-switched-back-on.md)) is the owner's to check too, after 1.0.

## Out of scope

- Everything under "Out of Scope" in [the v1 spec](../v1-build/spec.md#out-of-scope).
- The dino game's leaderboard and the Persona 4 theme, each its own effort.
