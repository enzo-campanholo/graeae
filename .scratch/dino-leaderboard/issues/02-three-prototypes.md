# 02: Three prototypes of how it looks

Type: prototype
Status: ready-for-agent
Blocked by: none

Branch: `prototype/dino-leaderboard`, throwaway and never merged. Read `../spec.md` first, then
`DESIGN.md` (The Dino Game, Stage, Key Caps, the rules on colour, tone and motion), `PRODUCT.md` and
`docs/design/decided.md`. Use `/mattpocock-skills:prototype`, and `/better-layout`, `/better-ui` and
`/better-typography` for the craft. DESIGN.md wins where a skill disagrees with it.

**The question:** where does the leaderboard sit around the game, and what form does it take?

Three variants that differ in structure, not in styling, on the real room under
`pnpm dev:fake-media`, picked by the address as the last prototype's were
(`prototype/dino-game`: `?sample=…&variant=B`). Made-up scores, no instance work. Suggested, and
yours to improve:

- **A, a panel under the keys:** the stage's own raised panel, a row a member, in the place and
  manner of the shares' panel.
- **B, part of the game:** the scores in the game's own pixel type, in its own space (its sprite has digits
  and a few letters only; see what is possible for names), like an arcade cabinet.
- **C, a line that gives way:** compact and horizontal, or beside the game, so that nothing moves
  and a short window still holds it.

Each has to answer for all of these:

- Before the first run; after a run that is a new best, one that is not, and one that takes first
  place; an empty board; one member; 8 members; you in last place; a 40-character name; 5-digit
  scores.
- A share live at game over, whose panel also goes under the keys.
- During a run it is gone, and the game does not move when it comes or goes.
- 1920x953, 1366x768 and a phone (390x664, 750x342); dark, light and the game's night.

## Done when

- [ ] The three run from one branch, each at an address.
- [ ] Screenshots are in the main checkout's `.review/captures/dino-leaderboard-prototypes/`, named
      `<variant>--<state>.<theme>.<size>.png`: for each variant at least a full board after a new
      best, 8 members with you last, a share live too, and an empty board, at 1366x768 dark, the first
      also at 1920x953, in light and on the phone.
- [ ] The report ranks them, says plainly what is weak in each, recommends one, and lists what to take from
      the others.
