# 01: The dino game on the empty stage

Type: task
Status: resolved
Blocked by: none

The owner's request (22 December 2026): when no one is sharing, the stage offers Share screen and Share webcam; under them, a surprise that Space opens: Chrome's dinosaur game, the real one, from Chromium's code if its licence allows. It does (BSD 3-clause).

## Decided with the owner, on the prototype

The prototype is on the branch `prototype/dino-game` (`/r/den?sample=alone&variant=B&keys=4` under `pnpm dev:fake-media`).

- The game takes the whole stage in place of the choices, as wide as it, up to 1200px. Turned down: a strip under the choices, and a tile.
- Its night, at 700 points, turns the whole stage to the other theme for 12 seconds of play, in both themes. A run that ends at night leaves it so until the next, as in Chrome.
- No lines of text. A row, "Surprise me", ends the panel of choices with its Space drawn as a key; under the game, Esc, Space and the down arrow are drawn as a small keyboard, with Close, Jump and Duck beneath. Space is a little smaller than on the prototype (224px, from 288px).
- A share going live mid-run does not end the run. It is offered at game over, and pressing it in the bar closes the game at once.
- The high score is kept on the device. A shared one would be a ticket of its own.
- The Chrome logo, a trademark the licence does not cover, is out of the restart button's animation and its picture.

## Done when

- [x] Space opens the game whenever the stage offers sharing, unless a control has the focus or the keyboard shortcuts are off on "You"; the row opens it by click in either case. Esc and Close close it.
- [x] Its code loads only when it is opened, and a failure to load is said.
- [x] It stands still while the tab is away or something is over the room.
- [x] Shares going live behave as decided.
- [x] The night turns the stage alone, and leaves with the game.
- [x] English and Brazilian Portuguese; dark, light, more contrast, forced colours, reduced motion; 1920, 1366 and 360 wide.
- [x] The licence is in the repo, named in the README and served with the app.
- [x] Journeys cover the above on the fakes. Typecheck, lint, `pnpm test`, `pnpm capture` and `pnpm perf` pass.
- [x] Deployed to `graeae-test` and checked there.

Out of scope: a shared high score, and Chrome's audio cues for playing by ear.

## Comments

### Handoff, 34576dd2

- **What changed:** Chromium's game, vendored in `src/app/lib/dino/chromium/` (its README lists every change from the original), opens on the empty stage from "Surprise me" or Space. `DinoGame.svelte` fits it to the page, `StageGame.svelte` to the room. `KeyCap.svelte` draws the keys. `StageShares` and `StageChoices` came out of `StageEmpty`, as the game offers shares too.
- **Close to the original, after a second review:** the first run speeds up twice as fast as the next, because a run started while the dinosaur still blinks has two frame loops. The first review had taken that out as a bug. Measured on `chrome://dino` in Chromium 159, it does the same (two updates a frame, then one), so it is back.
- **Checked on the fakes:** typecheck and lint; Vitest 606; Playwright 133, 8 of them the game's; `pnpm perf`; `GRAEAE_CAPTURE=dino-01 pnpm capture`. Forced colours, more contrast, reduced motion and 360 wide were looked at in screenshots before the second review, which changed none of the game's looks.
- **Checked on `graeae-test`**, with two members since removed: none of the game's code is asked for before it is opened, and the licence is served; two updates a frame in the first run and one in the next; a webcam going live mid-run left the run alone, was offered at game over, and played in the game's place once pressed.
- **Deployed:** `graeae-test`, Current Version ID `796d585a-783c-41e5-ae37-5d8755b29914`.
- **Left:** nobody has judged the sounds by ear. The game has not been run in Firefox; the one thing known to break there (no `TouchEvent` without a touch screen) is fixed and covered by a journey in Chromium. A screen reader is not told when a run ends. The prototype stays on its local branch, `prototype/dino-game`.
