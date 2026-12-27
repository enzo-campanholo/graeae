// From runs recorded with GRAEAE_RECORD_SHOWN=1: each second, how the picture's held time as the
// steering reads it moved, beside how late its frames arrived and how late they were shown, all
// in ms against the run's own median. A held time that falls by what the arrival rose, with the
// showing still, is a picture that has not moved.
//   bash scripts/shell.sh 'node .scratch/flaky-sound-tests/shown.ts <run.json>…'
import { readFileSync } from "node:fs";
import { readsOf, secondsOf } from "./table.ts";

const median = (values: number[]) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)]!;
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
for (const file of process.argv.slice(2)) {
  const run = JSON.parse(readFileSync(file, "utf8"));
  const zero = run.spied.sets.find(({ kind }: { kind: string }) => kind === "audio").at;
  // Past the first 8 s, when a moved delay has settled.
  const seconds = secondsOf(readsOf(run.spied.reads).steering).filter(({ at }) => at - zero > 8000);
  const frames = (run.spied.frames as Array<Record<"receiveTime" | "presentationTime" | "rtpTimestamp", number>>)
    .filter((frame) => frame.receiveTime !== undefined && frame.presentationTime - zero > 7000)
    .map((frame) => ({ at: frame.presentationTime, arrived: frame.receiveTime - frame.rtpTimestamp / 90, shown: frame.presentationTime - frame.rtpTimestamp / 90 }));
  const [arrived, shown, held] = [median(frames.map((f) => f.arrived)), median(frames.map((f) => f.shown)), median(seconds.map((s) => s.picture))];
  console.log(`\n${file}: load ${run.after.load[0]}, busy ${(run.busy * 100).toFixed(0)}%, ${frames.length} frames, held ${held.toFixed(0)}, shown ${(shown - arrived).toFixed(0)} after arrival (medians)\n   at |  held | arrived  shown | shown worst`);
  const reallyAfter: number[] = [];
  for (const s of seconds) {
    const own = frames.filter(({ at }) => at > s.at - s.over && at <= s.at);
    if (!own.length) continue;
    const n = (x: number) => x.toFixed(1).padStart(6);
    reallyAfter.push(s.sound + s.device - (run.pictureMs - 20) - (mean(own.map((f) => f.shown)) - shown));
    console.log(`${n((s.at - zero) / 1000)}|${n(s.picture - held)} | ${n(mean(own.map((f) => f.arrived)) - arrived)} ${n(mean(own.map((f) => f.shown)) - shown)} | ${n(Math.max(...own.map((f) => f.shown)) - shown)}`);
  }
  const range = (values: number[]) => `${Math.min(...values).toFixed(0)}..${Math.max(...values).toFixed(0)}`;
  const last = run.spied.reads.findLast((read: { video: unknown }) => read.video).video;
  console.log(`sound after the picture: as the steering reads it ${range(seconds.map((s) => s.raw))}, against the picture as shown ${range(reallyAfter)}; freezes ${last.freezeCount}, frames dropped ${last.framesDropped}`);
}
