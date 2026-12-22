# 01: The dino game on the empty stage

Type: task
Status: ready-for-agent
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

- [ ] Space opens the game whenever the stage offers sharing, unless a control has the focus or the keyboard shortcuts are off on "You"; the row opens it by click in either case. Esc and Close close it.
- [ ] Its code loads only when it is opened, and a failure to load is said.
- [ ] It stands still while the tab is away or something is over the room.
- [ ] Shares going live behave as decided.
- [ ] The night turns the stage alone, and leaves with the game.
- [ ] English and Brazilian Portuguese; dark, light, more contrast, forced colours, reduced motion; 1920, 1366 and 360 wide.
- [ ] The licence is in the repo, named in the README and served with the app.
- [ ] Journeys cover the above on the fakes. Typecheck, lint, `pnpm test`, `pnpm capture` and `pnpm perf` pass.
- [ ] Deployed to `graeae-test` and checked there.

Out of scope: a shared high score, and Chrome's audio cues for playing by ear.
