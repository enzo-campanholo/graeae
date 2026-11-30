// A watched screen share's sound kept just after its picture: how much longer the sound
// took than the picture, from two readings of each receiver's statistics, and the sound's
// next delay from it. The expected values are worked by hand from build ticket 69's rule:
// the picture never moves; each second the sound goes all the way to 35 ms after it when
// it is sooner, and half way when it is later; never more than 50 ms under the picture's
// delay, whatever it is, nor 150 over it, nor under none; and a silent second, or one
// whose level the browser does not give, is no reading.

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
      { delay: 20, emitted: 200, playout: 4000, samples: 100_000, energy: 0, duration: 0, received: 0, stretched: 0 },
      { delay: 32.5, emitted: 250, playout: 5920, samples: 148_000, energy: 1e-4, duration: 1, received: 48_000, stretched: 0 },
    ] as const;

    expect(soundAfterPicture(picture, sound)).toBeCloseTo(40);
  });

  it("leaves out the device when the browser does not give it", () => {
    const picture = [
      { delay: 0, emitted: 0 },
      { delay: 2.5, emitted: 10 },
    ] as const;
    const sound = [
      { delay: 0, emitted: 0, energy: 0, duration: 0, received: 0, stretched: 0 },
      { delay: 2.2, emitted: 10, energy: 1e-4, duration: 1, received: 48_000, stretched: 0 },
    ] as const;

    expect(soundAfterPicture(picture, sound)).toBeCloseTo(-30);
  });

  it("has no reading while the sound is still stretched or squeezed on its way to its delay", () => {
    const picture = [
      { delay: 0, emitted: 0 },
      { delay: 7.5, emitted: 30 },
    ] as const;
    const start = { energy: 0, duration: 0, received: 0 };
    // 48,000 samples received over the second, 3,706 of them added to slow it down: 7.7%,
    // as Chromium does while its buffer fills to a new target.
    const slowed = [
      { delay: 0, emitted: 0, ...start, stretched: 0 },
      { delay: 15, emitted: 50, energy: 1e-4, duration: 1, received: 48_000, stretched: 3706 },
    ] as const;
    // 218 of them, 0.45%, as it does now and then once it is there.
    const there = [
      { delay: 0, emitted: 0, ...start, stretched: 0 },
      { delay: 15, emitted: 50, energy: 1e-4, duration: 1, received: 48_000, stretched: 218 },
    ] as const;

    expect(soundAfterPicture(picture, slowed)).toBeNull();
    expect(soundAfterPicture(picture, there)).toBeCloseTo(50);
  });

  it("has no reading when the browser does not say what it stretched", () => {
    // Heard, but with no `insertedSamplesForDeceleration`: a buffer on its way cannot be told from one that is there.
    const picture = [
      { delay: 0, emitted: 0 },
      { delay: 7.5, emitted: 30 },
    ] as const;
    const sound = [
      { delay: 0, emitted: 0, energy: 0, duration: 0 },
      { delay: 15, emitted: 50, energy: 1e-4, duration: 1 },
    ] as const;

    expect(soundAfterPicture(picture, sound)).toBeNull();
  });

  it("has no reading when the browser does not give the sound's level", () => {
    // As above, but with no `totalAudioEnergy`: a silent second cannot be told from a heard one.
    const picture = [
      { delay: 0, emitted: 0 },
      { delay: 2.5, emitted: 10 },
    ] as const;
    const sound = [
      { delay: 0, emitted: 0 },
      { delay: 2.2, emitted: 10 },
    ] as const;

    expect(soundAfterPicture(picture, sound)).toBeNull();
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

  it("has no reading over a second of silence, when the sound's buffer swells", () => {
    const picture = [
      { delay: 0, emitted: 0 },
      { delay: 7.5, emitted: 30 },
    ] as const;
    // A second of sound whose mean square level is 1e-8 (-80 dBFS): a muted share, or a quiet game.
    const silent = [
      { delay: 0, emitted: 0, energy: 0, duration: 0, received: 0, stretched: 0 },
      { delay: 15, emitted: 50, energy: 1e-8, duration: 1, received: 48_000, stretched: 0 },
    ] as const;
    // The same at 1e-4 (-40 dBFS): something to hear.
    const heard = [
      { delay: 0, emitted: 0, energy: 0, duration: 0, received: 0, stretched: 0 },
      { delay: 15, emitted: 50, energy: 1e-4, duration: 1, received: 48_000, stretched: 0 },
    ] as const;

    expect(soundAfterPicture(picture, silent)).toBeNull();
    expect(soundAfterPicture(picture, heard)).toBeCloseTo(50);
  });
});

describe("the sound's delay, each second", () => {
  it("stays where it is with no reading", () => {
    expect(soundDelay(250, null, 250)).toBe(250);
  });

  it("keeps within its bounds of the picture's delay even with no reading", () => {
    // The picture moved to 400 while the sound's buffer is still on its way: 50 under is 350.
    expect(soundDelay(250, null, 400)).toBe(350);
    // And to 50: 150 over is 200.
    expect(soundDelay(250, null, 50)).toBe(200);
  });

  it("comes down half way to 35 ms after the picture", () => {
    // 105 after is 70 too late: 35 off the delay.
    expect(soundDelay(250, 105, 250)).toBe(215);
  });

  it("goes up all the way at once when the sound is sooner than 35 after", () => {
    // 15 after is 20 too soon: 20 on.
    expect(soundDelay(200, 15, 250)).toBe(220);
    // 30 ahead of the picture is 65 too soon: 65 on.
    expect(soundDelay(250, -30, 250)).toBe(315);
  });

  it("is left alone within 5 ms of 35 after", () => {
    expect(soundDelay(220, 39, 250)).toBe(220);
    expect(soundDelay(220, 31, 250)).toBe(220);
  });

  it("never goes more than 50 ms under the picture's delay, nor 150 over it", () => {
    // 210 after would take 230 to 142.5; 50 under 250 is 200.
    expect(soundDelay(230, 210, 250)).toBe(200);
    expect(soundDelay(390, -190, 250)).toBe(400);
  });

  it("keeps to the picture's delay as it is, not only 250", () => {
    // The picture at 400 (real-media's `delay 400`): 105 after is 35 off, as at 250.
    expect(soundDelay(400, 105, 400)).toBe(365);
    // 50 under 400 is 350: the sound goes no lower, though 250's bound would let it go to 200.
    expect(soundDelay(360, 100, 400)).toBe(350);
    expect(soundDelay(540, -190, 400)).toBe(550);
  });

  it("never asks for less than no delay, however small the picture's", () => {
    // The picture at 30: 50 under it would be -20, which the browser refuses.
    expect(soundDelay(20, 135, 30)).toBe(0);
    // The picture as soon as it can (null, read as 0).
    expect(soundDelay(30, 115, 0)).toBe(0);
  });
});
