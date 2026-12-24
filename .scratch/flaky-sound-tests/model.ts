// The steering's real rule (`soundAfterPicture`, `soundDelay`) closed around a model of
// Chromium's sound buffer, with no browser and no clock: the same answer every time.
//
// The model, from `hold:` recordings and Chromium's `decision_logic.cc` (ExpectedPacketAvailable):
// the buffer is left alone from its target up to BAND ms over it, moves by one stretch or
// squeeze of OP ms at a time, at most 7.7% of a second, and is reported in whole 10 ms
// steps, `phase` apart from where it really is.
//
//   bash scripts/shell.sh 'node .scratch/flaky-sound-tests/model.ts'
// prints how often the spec's two limits fail over 2,000 starts, with a picture read as on an
// idle machine and as on a loaded one, and the start of a watch with and without the wait for
// the buffer (`MOVING_ABOVE`), which ticket 69 added when the sound overshot.

import { SOUND_AFTER_MS, WATCH_DELAY_MS, soundAfterPicture, soundDelay, type ReceiverTotals } from "../../src/app/lib/media/watch-delay.ts";

const BAND = 27;
const OP = 4.54;
const MOST_A_SECOND = 77;

export interface Watch {
  pictureMs: number;
  seconds: number;
  /** ms, 0 to 10: where the buffer's 10 ms steps fall. */
  phase: number;
  /** ms of the picture's reading over or under its real delay, second by second. */
  pictureOff: (second: number) => number;
  /** False hides the stretching from the rule, as before it waited for the buffer. */
  waits?: boolean;
}

export function steeredWatch({ pictureMs, seconds, phase, pictureOff, waits = true }: Watch) {
  let target = WATCH_DELAY_MS;
  let buffer = 40;
  const picture: ReceiverTotals = { delay: 0, emitted: 0 };
  const sound = { delay: 0, emitted: 0, playout: 0, samples: 0, energy: 0, duration: 0, stretched: 0, received: 0 };
  const seen: Array<{ target: number; buffer: number; after: number | null }> = [];
  for (let second = 0; second < seconds; second++) {
    const before = { picture: { ...picture }, sound: { ...sound } };
    // Each tenth of a second: a tenth of what the buffer may move, then five packets out of it.
    let spare = 0;
    for (let tenth = 0; tenth < 10; tenth++) {
      spare += MOST_A_SECOND / 10;
      while (spare >= OP && (buffer < target || buffer >= target + BAND)) {
        buffer += buffer < target ? OP : -OP;
        sound.stretched += waits ? OP * 48 : 0;
        spare -= OP;
      }
      spare = Math.min(spare, OP);
      sound.delay += (4800 * (10 * Math.floor((buffer - phase) / 10) + 9)) / 1000;
      sound.emitted += 4800;
    }
    sound.received += 48_000;
    sound.playout += 48_000 * 0.03;
    sound.samples += 48_000;
    sound.energy += 0.1;
    sound.duration += 1;
    picture.delay += (30 * (pictureMs - 20 + pictureOff(second))) / 1000;
    picture.emitted += 30;
    const after = soundAfterPicture([before.picture, picture], [before.sound, sound]);
    // The first tick has only one reading of each.
    if (second > 0) target = soundDelay(target, after, pictureMs);
    seen.push({ target, buffer, after });
  }
  return seen;
}

if (process.argv[1]?.endsWith("model.ts")) {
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
      let ceiling = 0, settled = 0, top = 0, worst = 0, low = Infinity, high = -Infinity;
      for (let run = 0; run < RUNS; run++) {
        const seen = steeredWatch({ pictureMs, seconds: pictureMs === 250 ? 22 : 27, phase: random() * 10, pictureOff });
        const last = seen.slice(-5);
        const off = Math.max(...last.map(({ after }) => (after === null ? 35 : Math.abs(after - SOUND_AFTER_MS))));
        const most = Math.max(...seen.map(({ target }) => target));
        if (most > Math.max(WATCH_DELAY_MS, pictureMs)) ceiling++;
        if (off > 10) settled++;
        top = Math.max(top, most);
        worst = Math.max(worst, off);
        for (const { buffer } of last) {
          low = Math.min(low, buffer - pictureMs);
          high = Math.max(high, buffer - pictureMs);
        }
      }
      console.log(
        `${name}, picture ${pictureMs}: ceiling fails ${((100 * ceiling) / RUNS).toFixed(1)}% (top ${top}), settled fails ${((100 * settled) / RUNS).toFixed(1)}% (worst ${worst.toFixed(1)}), buffer at the end ${low.toFixed(0)}..${high.toFixed(0)} ms from the picture's target`,
      );
    }
  }
  for (const waits of [true, false]) for (const pictureMs of [250, 400]) {
    const seen = steeredWatch({ pictureMs, seconds: 14, phase: 5, pictureOff: () => 0, waits });
    console.log(`${waits ? "waits for the buffer" : "does not wait"}, picture ${pictureMs}: target ${seen.map(({ target }) => target).join(" ")}`);
  }
}
