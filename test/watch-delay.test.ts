// A watched screen share's sound kept just after its picture: how much longer the sound
// took than the picture, from two readings of each receiver's statistics, and the sound's
// next delay from it. The expected values are worked by hand from build ticket 69's rule:
// the picture never moves, the sound goes half way each second to 35 ms after it, and never
// more than 150 ms from the picture's delay.

import { describe, expect, it } from "vitest";
import { soundAfterPicture, soundDelay } from "../src/app/lib/media/watch-delay.ts";

describe("how much longer the sound took than the picture, over a second", () => {
  it("is the sound's jitter buffer and device against the picture's jitter buffer", () => {
    // Picture: 30 frames held 7.5 s in all, 250 ms each.
    // Sound: 50 packets held 12.5 s, 250 ms each; 48,000 samples 1,920 s on the device, 40 ms each.
    const picture = [
      { delay: 10, emitted: 100 },
      { delay: 17.5, emitted: 130 },
    ] as const;
    const sound = [
      { delay: 20, emitted: 200, playout: 4000, samples: 100_000 },
      { delay: 32.5, emitted: 250, playout: 5920, samples: 148_000 },
    ] as const;

    expect(soundAfterPicture(picture, sound)).toBeCloseTo(40);
  });

  it("leaves out the device when the browser does not give it", () => {
    const picture = [
      { delay: 0, emitted: 0 },
      { delay: 2.5, emitted: 10 },
    ] as const;
    const sound = [
      { delay: 0, emitted: 0 },
      { delay: 2.2, emitted: 10 },
    ] as const;

    expect(soundAfterPicture(picture, sound)).toBeCloseTo(-30);
  });

  it("has no reading while either plays nothing", () => {
    const still = [
      { delay: 3, emitted: 12 },
      { delay: 3, emitted: 12 },
    ] as const;
    const playing = [
      { delay: 0, emitted: 0 },
      { delay: 2.5, emitted: 10 },
    ] as const;

    expect(soundAfterPicture(still, playing)).toBeNull();
    expect(soundAfterPicture(playing, still)).toBeNull();
  });
});

describe("the sound's delay, each second", () => {
  it("stays where it is with no reading", () => {
    expect(soundDelay(250, null)).toBe(250);
  });

  it("goes half way to 35 ms after the picture", () => {
    // 105 after is 70 too late: 35 off the delay.
    expect(soundDelay(250, 105)).toBe(215);
    // 15 after is 20 too soon: 10 on.
    expect(soundDelay(160, 15)).toBe(170);
  });

  it("is left alone within 5 ms of 35 after", () => {
    expect(soundDelay(180, 39)).toBe(180);
    expect(soundDelay(180, 31)).toBe(180);
  });

  it("holds a sound that plays ahead of the picture past the picture's delay", () => {
    // 30 ahead is 65 too soon: 32.5 on.
    expect(soundDelay(250, -30)).toBe(283);
  });

  it("never moves the sound more than 150 ms from the picture's delay", () => {
    expect(soundDelay(110, 210)).toBe(100);
    expect(soundDelay(390, -190)).toBe(400);
  });
});
