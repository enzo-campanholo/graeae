<script lang="ts" module>
  // The sprite is part of the game's code: a stage that has one has the other, so the game
  // never opens on an empty ground (`Room.svelte` waits for this module).
  import spriteUrl from "./chromium/sprite.png?url";

  const sprite = new Image();
  sprite.src = spriteUrl;
  await sprite.decode();
</script>

<script lang="ts">
  // Chromium's dinosaur game (`chromium/README.md`) at the width of its place: it is drawn at
  // its own 600 by 150 and scaled whole, so a wide stage makes it larger, never easier. It is
  // drawn dark on nothing, and the theme it sits in turns it light (`--sprite`). Its high score
  // is kept on this device.
  import { untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { readStored, writeStored } from "$lib/stored.js";
  import { Runner } from "./chromium/runner.js";
  // Its notice ships beside it, as its licence asks.
  import licence from "./chromium/LICENSE.txt?url&no-inline";
  import press from "./chromium/button-press.mp3?url&no-inline";
  import hit from "./chromium/hit.mp3?url&no-inline";
  import reached from "./chromium/score-reached.mp3?url&no-inline";

  let {
    label,
    dark,
    held = false,
    onnight,
    onover,
  }: {
    /** Its accessible name. */
    label: string;
    /** The page is dark: the game's own nights turn it light. */
    dark: boolean;
    /** Something covers it: it stands still and takes no keys. */
    held?: boolean;
    /** Its night came, at 700 points and every 700 after, or went, 12 seconds on. */
    onnight?: (night: boolean) => void;
    /** A run ended, with the points the game shows for it, or (null) the next one began. */
    onover?: (score: number | null) => void;
  } = $props();

  const HIGH_SCORE_KEY = "graeae:dino";
  /** What the game draws at, before it is scaled. */
  const WIDTH = 600;
  /** From about here up, its pixels are whole screen pixels or more, and stay sharp-edged. */
  const CRISP = 1150;

  const highScore = () => Number(readStored(HIGH_SCORE_KEY)) || 0;

  let width = $state(WIDTH);
  let runner = $state.raw<Runner | null>(null);

  const run: Attachment<HTMLElement> = (element) => {
    const game = untrack(
      () =>
        new Runner(element, {
          sprite,
          sounds: { BUTTON_PRESS: press, HIT: hit, SCORE: reached },
          label,
          dark,
          highScore: highScore(),
          // 0 is the player's own reset; another tab may have kept a higher one meanwhile.
          onHighScore: (score) => {
            if (score === 0 || score > highScore()) writeStored(HIGH_SCORE_KEY, String(score));
          },
          onNight: (night) => onnight?.(night),
          onOver: (score) => onover?.(score),
        }),
    );
    game.start();
    runner = game;
    // The journeys reach the game here, as no test can play it to 700 points.
    // eslint-disable-next-line no-undef -- vite.config.ts defines it
    if (__GRAEAE_FAKE_MEDIA__) (window as unknown as { __dino: Runner }).__dino = game;
    return () => {
      runner = null;
      game.destroy();
    };
  };

  $effect(() => runner?.setDark(dark));
  $effect(() => runner?.setLabel(label));
  $effect(() => runner?.setHeld(held));
</script>

<div class="frame" bind:clientWidth={width} style:height="{width / 4}px" data-licence={licence}>
  <div class={["game", { crisp: width >= CRISP }]} style:transform="scale({width / WIDTH})" {@attach run}></div>
</div>

<style>
  /* Its own ground, kept under forced colours, where the stage's could be as dark as the game. */
  .frame {
    position: relative;
    width: 100%;
    overflow: hidden;
    direction: ltr;
  }
  @media (forced-colors: active) {
    .frame {
      border-radius: 8px;
      background: var(--stage);
      forced-color-adjust: none;
    }
  }
  .game {
    position: absolute;
    inset: 0 auto auto 0;
    width: 600px;
    height: 150px;
    transform-origin: 0 0;
    filter: var(--sprite);
    /* With the stage under it (`Stage.svelte`). */
    transition: filter var(--night);
  }
  .game :global(.runner-container) {
    position: absolute;
    width: 44px;
    height: 150px;
    overflow: hidden;
  }
  .game :global(canvas) {
    position: absolute;
    top: 0;
    max-width: none;
  }
  .crisp :global(canvas) {
    image-rendering: pixelated;
  }
  /* The slower speed's checkbox and its messages, which only the audio cues use. */
  .game :global(.hidden),
  .game :global(.offline-runner-live-region) {
    display: none;
  }
</style>
