// Watch arrival timings: each step of a watch and its first frame (`shown`) are measured
// from when that watch was asked for, even when the first frame arrives before the
// instance's `answered` confirmation returns.

import { describe, expect, it } from "vitest";
import { WatchTimings } from "../src/app/lib/watch-timing.ts";

interface Recorded {
  name: string;
  start: number;
  end: number;
  detail: string;
}

function makeTimings(initial = 0) {
  let now = initial;
  const measures: Recorded[] = [];
  const timings = new WatchTimings(
    (name, options) => measures.push({ name, ...options }),
    () => now,
  );
  return {
    timings,
    measures,
    at(ms: number) {
      now = ms;
    },
  };
}

describe("watch arrival timings", () => {
  it("measures every step and the first frame from when the watch was asked for", () => {
    const { timings, measures, at } = makeTimings(1_000);

    const watch = timings.start("bia:screen");
    at(1_015);
    expect(watch.step("media connection")).toBe(15);
    at(1_020);
    expect(watch.step("turn")).toBe(20);
    at(1_110);
    expect(watch.step("pull")).toBe(110);
    at(1_240);
    expect(watch.step("answer")).toBe(240);
    at(1_310);
    expect(timings.shown("bia:screen")).toBe(310);

    expect(measures).toEqual([
      { name: "graeae watch: media connection", start: 1_000, end: 1_015, detail: "bia:screen" },
      { name: "graeae watch: turn", start: 1_000, end: 1_020, detail: "bia:screen" },
      { name: "graeae watch: pull", start: 1_000, end: 1_110, detail: "bia:screen" },
      { name: "graeae watch: answer", start: 1_000, end: 1_240, detail: "bia:screen" },
      { name: "graeae watch: first frame", start: 1_000, end: 1_310, detail: "bia:screen" },
    ]);
  });

  it("still measures answer from the watch's start when the first frame arrives before answered", () => {
    const { timings, measures, at } = makeTimings(4_020_650);

    const watch = timings.start("bia:screen");
    at(4_020_750);
    expect(watch.step("pull")).toBe(100);
    // First frame arrives and clears the pending entry before `takePull` resolves.
    at(4_020_830);
    expect(timings.shown("bia:screen")).toBe(180);
    // `takePull` then resolves: `answer` must measure from 4_020_650, not from 0 (tab uptime).
    at(4_020_911);
    expect(watch.step("answer")).toBe(261);

    expect(measures).toEqual([
      { name: "graeae watch: pull", start: 4_020_650, end: 4_020_750, detail: "bia:screen" },
      { name: "graeae watch: first frame", start: 4_020_650, end: 4_020_830, detail: "bia:screen" },
      { name: "graeae watch: answer", start: 4_020_650, end: 4_020_911, detail: "bia:screen" },
    ]);
  });

  it("ignores a second first-frame report for the same watch", () => {
    const { timings, measures, at } = makeTimings(500);

    timings.start("bia:webcam");
    at(620);
    expect(timings.shown("bia:webcam")).toBe(120);
    at(900);
    expect(timings.shown("bia:webcam")).toBeUndefined();

    expect(measures).toEqual([{ name: "graeae watch: first frame", start: 500, end: 620, detail: "bia:webcam" }]);
  });

  it("forgets a cleared watch for shown, while an in-flight span still measures from its own start", () => {
    const { timings, measures, at } = makeTimings(2_000);

    const watch = timings.start("bia:screen");
    timings.clear("bia:screen");
    at(2_150);
    expect(timings.shown("bia:screen")).toBeUndefined();
    expect(watch.step("answer")).toBe(150);

    expect(measures).toEqual([{ name: "graeae watch: answer", start: 2_000, end: 2_150, detail: "bia:screen" }]);
  });

  it("keeps concurrent watches and re-watches independent", () => {
    const { timings, at } = makeTimings(1_000);

    const screen = timings.start("bia:screen");
    at(1_050);
    const webcam = timings.start("bia:webcam");
    at(1_200);
    expect(screen.step("answer")).toBe(200);
    expect(webcam.step("answer")).toBe(150);
    expect(timings.shown("bia:screen")).toBe(200);
    expect(timings.shown("bia:webcam")).toBe(150);

    // Watching the same share again measures from the new start.
    at(5_000);
    const again = timings.start("bia:screen");
    at(5_090);
    expect(again.step("answer")).toBe(90);
    at(5_140);
    expect(timings.shown("bia:screen")).toBe(140);
  });
});
