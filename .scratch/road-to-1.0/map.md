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

- [03, what can still break](issues/03-what-can-still-break.md): three small defects to fix before 1.0
  (answers lost in a dead socket, device invites that outlive the device, a connection stuck after a
  failed close) and two after. See [the findings](../../docs/research/what-can-still-break.md).

## Not yet specified

- The build tickets: which findings of tickets 01 to 04 pass the bar, and in what order.
- What "1.0" promises that 0.1 does not, and whether anything only the owner can check stands
  before it.

## Out of scope

- Everything under "Out of Scope" in [the v1 spec](../v1-build/spec.md#out-of-scope).
- The dino game's leaderboard and the Persona 4 theme, each its own effort.
