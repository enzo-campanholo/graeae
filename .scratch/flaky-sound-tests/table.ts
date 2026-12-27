// Prints a run `record.ts` saved, second by second: what the steering read, the numbers
// behind it, and the target it then set; and beside it what the test read, on its own clock.
//   bash scripts/shell.sh 'node .scratch/flaky-sound-tests/table.ts <run.json>…'
//
// sound, device, picture: ms each held what it played over the second (the reading is
// sound + device - picture). in/out: ms of sound added by stretching / taken out by squeezing.
// asked: the mean target NetEq says it held to; own: the target it would have had by itself.

import { readFileSync } from "node:fs";
import { soundAfterPicture, type ReceiverTotals } from "../../src/app/lib/media/watch-delay.ts";

export interface Read {
  by: string;
  frame?: string;
  asked: number;
  audio: Record<string, number>;
  video: Record<string, number> | null;
  playout: Record<string, number> | null;
}
const soundTotals = ({ audio: a, playout: p }: Read): ReceiverTotals => ({
  delay: a.jitterBufferDelay!, emitted: a.jitterBufferEmittedCount!, energy: a.totalAudioEnergy, duration: a.totalSamplesDuration,
  stretched: a.insertedSamplesForDeceleration! + a.removedSamplesForAcceleration!, received: a.totalSamplesReceived,
  playout: p?.totalPlayoutDelay, samples: p?.totalSamplesCount,
});
const pictureTotals = ({ video: v }: Read): ReceiverTotals => ({ delay: v!.jitterBufferDelay!, emitted: v!.jitterBufferEmittedCount! });

/** Each second between two reads by the same asker. */
export function secondsOf(reads: Read[]) {
  return reads.slice(1).flatMap((now, at) => {
    const then = reads[at]!;
    if (!then.video || !now.video) return [];
    const a = (field: string) => now.audio[field]! - then.audio[field]!;
    const v = (field: string) => now.video![field]! - then.video![field]!;
    const p = (field: string) => (now.playout?.[field] ?? 0) - (then.playout?.[field] ?? 0);
    const sound = (a("jitterBufferDelay") / a("jitterBufferEmittedCount")) * 1000;
    const device = p("totalSamplesCount") > 0 ? (p("totalPlayoutDelay") / p("totalSamplesCount")) * 1000 : 0;
    const picture = (v("jitterBufferDelay") / v("jitterBufferEmittedCount")) * 1000;
    return [{
      at: now.asked, over: now.asked - then.asked, sound, device, picture, raw: sound + device - picture,
      after: soundAfterPicture([pictureTotals(then), pictureTotals(now)], [soundTotals(then), soundTotals(now)]),
      inserted: a("insertedSamplesForDeceleration") / 48, removed: a("removedSamplesForAcceleration") / 48, concealed: a("concealedSamples") / 48,
      asked: (a("jitterBufferTargetDelay") / a("jitterBufferEmittedCount")) * 1000, own: (a("jitterBufferMinimumDelay") / a("jitterBufferEmittedCount")) * 1000,
      frames: v("framesDecoded"), dropped: v("framesDropped"), packets: a("packetsReceived"), jitter: now.audio.jitter! * 1000,
      synthesized: p("synthesizedSamplesDuration") * 1000,
    }];
  });
}

/** The reads of the steering's own second, and of the test's. */
export function readsOf(reads: Read[]) {
  const client = reads.filter(({ by }) => by === "client");
  const counts = Map.groupBy(client, ({ frame }) => frame);
  const steering = [...counts.values()].sort((a, b) => b.length - a.length)[0] ?? [];
  return { steering, test: reads.filter(({ by }) => by === "test") };
}

if (process.argv[1]?.endsWith("table.ts")) {
  for (const file of process.argv.slice(2)) {
    const run = JSON.parse(readFileSync(file, "utf8"));
    const sets: Array<{ at: number; kind: string; ms: number }> = run.spied.sets;
    const zero = sets.find(({ kind }) => kind === "audio")!.at;
    console.log(`\n${file} ${run.failed.length ? "FAIL " + run.failed.join(", ") : "pass"}, load ${run.before.load[0]}, busy ${(run.busy * 100).toFixed(0)}%, Chromium ${run.chromium}`);
    console.log("sets:", sets.map(({ at, kind, ms }) => `${((at - zero) / 1000).toFixed(1)}s ${kind} ${ms}`).join("; "));
    const { steering, test } = readsOf(run.spied.reads);
    for (const [who, reads] of [["steering", steering], ["test", test]] as const) {
      console.log(`${who}:\n   at   over |  after    raw | sound device picture |  in  out fill | asked  own jitter | frames drop pkts | target then`);
      for (const s of secondsOf(reads)) {
        const target = sets.filter(({ at, kind }) => kind === "audio" && at <= s.at + 60).at(-1)?.ms;
        const n = (x: number, width: number, digits = 0) => (Number.isFinite(x) ? x.toFixed(digits) : "-").padStart(width);
        console.log(
          `${n((s.at - zero) / 1000, 5, 1)} ${n(s.over, 6)} | ${s.after === null ? "     -" : n(s.after, 6, 1)} ${n(s.raw, 6, 1)} | ${n(s.sound, 5)} ${n(s.device, 6, 1)} ${n(s.picture, 7, 1)} | ${n(s.inserted, 3)} ${n(s.removed, 4)} ${n(s.concealed, 4)} | ${n(s.asked, 5)} ${n(s.own, 4)} ${n(s.jitter, 6, 1)} | ${n(s.frames, 6)} ${n(s.dropped, 4)} ${n(s.packets, 4)} | ${target}`,
        );
      }
    }
  }
}
