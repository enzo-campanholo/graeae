# Chromium's dinosaur game

The game Chrome shows when it is offline, from Chromium at commit `a667e1de1b9fde5d36b625045f6e60d3c7f1b35f`: `components/neterror/resources/dino_game/`, and its 200% sprite and three sounds from `images/` and `sounds/` beside it. It is Copyright The Chromium Authors, under the BSD 3-clause [LICENSE](LICENSE.txt) in this folder, not graeae's 0BSD. The notice ships with the app (`DinoGame.svelte` serves it beside the game), and Google's and Chromium's names are not used to promote graeae.

The code keeps Chromium's own style, so it can be compared with a later version: ESLint skips this folder. What graeae changed is marked `graeae:` where it is a behaviour.

- `runner.ts` is Chromium's `offline.ts`. `Runner` takes its container and options instead of being a singleton that finds the error page, and it can be started, held still and destroyed. Out: the error page's strings and high-score calls, arcade mode, the resize listener, the disabled-by-policy message. The app's controls keep their own keys, a key let go counts only if the game took its press, and the pointer counts only on the game. It pauses with the tab from its first jump, not only once the intro is over, and a tab coming back resumes it once, not once for being shown and again for the focus. Its sounds are files it fetches, not text in the page, and its opening runs through `element.animate`, not a style sheet. The canvas is always drawn at twice its 600×150, as `DinoGame.svelte` scales it, and night goes to the app (`onNight`) instead of a class on the page.
- Left as it is: a run started while the dinosaur still blinks, as graeae's first always is, has two frame loops, so it speeds up twice as fast as the runs after it. `chrome://dino` does the same (measured in Chromium 159: two updates a frame, then one).
- Chrome's audio cues for playing by ear, and the slower speed that can come with them, need the game to have the focus. Here it takes none, so they are never on.
- `game_over_panel.ts` and `sprite.png` are without the Chrome logo, a trademark the licence does not cover: the first two frames of the restart button's animation are out of the list and erased from the picture.
- `constants.ts` always picks the 200% sprite, and `assert.ts` stands in for Chromium's own.
- `distance_meter.ts` does without `TouchEvent` where the browser has none, as Firefox on a computer with no touch screen: it threw there, and no run could be started again.
- The rest differ from Chromium's only in where they import `assert` from.
