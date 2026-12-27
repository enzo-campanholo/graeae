// How often the limits the loopback's deleted tests had (ticket 01) fail over 2,000 starts of the
// model in `test/steered-watch.ts`, with a picture read as on an idle machine and as on a loaded
// one, and the start of a watch second by second.
//
//   bash scripts/shell.sh 'node .scratch/flaky-sound-tests/model.ts'
//
// For the start of a watch with no wait for the buffer, which ticket 69 added when the sound
// overshot, take the `MOVING_ABOVE` line out of `soundAfterPicture` and run it again.

import { SOUND_AFTER_MS, WATCH_DELAY_MS } from "../../src/app/lib/media/watch-delay.ts";
import { steeredWatch } from "../../test/steered-watch.ts";

let seed = 1;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const RUNS = 2000;
const pictures = {
  "idle: ±3 ms": () => (random() + random() - 1) * 3,
  // As recorded with 8 processes spinning: mostly ±8, and one second in five with frames 10 to 45 ms late.
  "loaded: ±8 ms, late frames 1 s in 5": () => (random() + random() - 1) * 8 - (random() < 0.2 ? 10 + random() * 35 : 0),
};
for (const [name, pictureOff] of Object.entries(pictures)) {
  for (const pictureMs of [250, 400, 100]) {
    let ceiling = 0, settled = 0, top = 0, worst = 0, sooner = -Infinity, later = -Infinity;
    for (let run = 0; run < RUNS; run++) {
      const seen = steeredWatch({ pictureMs, seconds: pictureMs === 250 ? 22 : 27, phase: random() * 10, pictureOff });
      const last = seen.slice(-5);
      const off = Math.max(...last.map(({ after }) => (after === null ? SOUND_AFTER_MS : Math.abs(after - SOUND_AFTER_MS))));
      const most = Math.max(...seen.map(({ target }) => target));
      if (most > Math.max(WATCH_DELAY_MS, pictureMs)) ceiling++;
      if (off > 10) settled++;
      top = Math.max(top, most);
      worst = Math.max(worst, off);
      sooner = Math.max(sooner, ...last.map(({ overAim }) => -overAim));
      later = Math.max(later, ...last.map(({ overAim }) => overAim));
    }
    console.log(
      `${name}, picture ${pictureMs}: ceiling fails ${((100 * ceiling) / RUNS).toFixed(1)}% (top ${top}), settled fails ${((100 * settled) / RUNS).toFixed(1)}% (worst ${worst.toFixed(1)}), at the end the sound is ${sooner.toFixed(0)} ms sooner to ${later.toFixed(0)} later than its aim`,
    );
  }
}
for (const pictureMs of [250, 400]) {
  const seen = steeredWatch({ pictureMs, seconds: 14, phase: 5, pictureOff: () => 0 });
  console.log(`picture ${pictureMs}: target ${seen.map(({ target }) => target).join(" ")}`);
}
