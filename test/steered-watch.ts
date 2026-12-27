// The steering's real rule (`soundAfterPicture`, `soundDelay`) closed around a model of
// Chromium's sound buffer, with no browser and no clock: the same answer every time. It
// shows what the rule does over a watch, where each second's reading answers to the delay
// the second before set. It cannot show that Chromium still behaves so: the loopback checks
// only that its real statistics reach the steering (`loopback/loopback.spec.ts`).
//
// Where its numbers come from: recordings of the loopback on Chromium 159.0.8154.107 on
// Linux, and that build's `decision_logic.cc` (`ExpectedPacketAvailable`), both in
// `.scratch/flaky-sound-tests/diagnosis.md`.

import { SOUND_AFTER_MS, WATCH_DELAY_MS, soundAfterPicture, soundDelay, type ReceiverTotals } from "../src/app/lib/media/watch-delay.ts";

/** ms over its target the buffer may be and still be left alone: held at 230, it read 229 coming up and 249 coming down. */
const BAND = 27;
/** ms one stretch or squeeze moves the buffer: 218 samples at 48 kHz. */
const STEP = 4.54;
/** The most ms the buffer moves in a second: 7.7% of it. */
const MOST_A_SECOND = 77;
/** The buffer is reported in steps this many ms apart. */
const REPORTED_IN = 10;
/** ms the sound's device took, in every second recorded. */
const DEVICE = 30;
/** ms under its target the picture was held, on an idle machine: 230 at 250, 380 at 400. */
const PICTURE_UNDER = 20;

export interface Watch {
  /** The picture's `jitterBufferTarget`. The sound's starts at WATCH_DELAY_MS. */
  pictureMs: number;
  seconds: number;
  /** ms, 0 to 10: where the steps the buffer is reported in fall. */
  phase: number;
  /** ms the picture's reading is over or under how long it is really held, each second. */
  pictureOff: (second: number) => number;
}

export interface WatchedSecond {
  /** The sound's `jitterBufferTarget` the second leaves. */
  target: number;
  /** ms the buffer holds at the end of the second. */
  buffer: number;
  /** ms the sound took longer than the picture, as the steering read it (null: no reading). */
  after: number | null;
  /** ms the sound really is over its aim, SOUND_AFTER_MS after the picture: under 0 is sooner. */
  overAim: number;
}

/** A watched screen share with its sound, steered each second. */
export function steeredWatch({ pictureMs, seconds, phase, pictureOff }: Watch): WatchedSecond[] {
  const pictureHeld = pictureMs - PICTURE_UNDER;
  let target = WATCH_DELAY_MS;
  let buffer = 40;
  const picture: ReceiverTotals = { delay: 0, emitted: 0 };
  const sound = { delay: 0, emitted: 0, playout: 0, samples: 0, energy: 0, duration: 0, stretched: 0, received: 0 };
  const seen: WatchedSecond[] = [];
  for (let second = 0; second < seconds; second++) {
    const before = { picture: { ...picture }, sound: { ...sound } };
    // Each tenth of a second: a tenth of what the buffer may move, then a tenth of the sound out of it.
    let spare = 0;
    for (let tenth = 0; tenth < 10; tenth++) {
      spare += MOST_A_SECOND / 10;
      while (spare >= STEP && (buffer < target || buffer >= target + BAND)) {
        buffer += buffer < target ? STEP : -STEP;
        sound.stretched += STEP * 48;
        spare -= STEP;
      }
      spare = Math.min(spare, STEP);
      const reported = REPORTED_IN * Math.floor((buffer - phase) / REPORTED_IN) + REPORTED_IN - 1;
      sound.delay += (4800 * reported) / 1000;
      sound.emitted += 4800;
    }
    sound.received += 48_000;
    sound.samples += 48_000;
    sound.playout += (48_000 * DEVICE) / 1000;
    sound.energy += 0.1;
    sound.duration += 1;
    picture.delay += (30 * (pictureHeld + pictureOff(second))) / 1000;
    picture.emitted += 30;
    // The steering's first second has only one reading of each receiver, and sets nothing.
    const after = second > 0 ? soundAfterPicture([before.picture, picture], [before.sound, sound]) : null;
    if (second > 0) target = soundDelay(target, after, pictureMs);
    seen.push({ target, buffer, after, overAim: buffer + DEVICE - pictureHeld - SOUND_AFTER_MS });
  }
  return seen;
}
