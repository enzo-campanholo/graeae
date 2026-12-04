// Reads the evidence a Windows run pushes (a MONSTRAO agent's `docs/evidence/<run>/`), one
// start at a time. A start is a folder holding `timing.json` (its UTC `shareStart`,
// `motionStart` and `shareStop`), `sharer-samples.jsonl` and `watcher-samples.jsonl` (the
// members' `sample 250` readings, `scripts/real-media/page.js`) and `event-logs/*.log`
// (the sharer's WebRTC event log). The match is `motionStart` plus `--seconds` (300); the
// menu, for `freezes`, is `shareStart` + 5 s to + 120 s. Each view prints a line a start.
//
//   pnpm evidence freezes <start>... [--linux-a <dir>]   a watcher's freezes, menu and match, and its picture's
//                                                       and sound's jitter buffer (ms waited, aimed for, and the network alone needed);
//                                                       from Linux A's `samples-NN.jsonl` with --linux-a
//   pnpm evidence sharer <start>...                     encode time, QP, low-QP readings and QP falls, pacer wait
//   pnpm evidence loops <start>... [-v]                 frame-dropper loops: under 7 frames sent in 1 s
//                                                       while the capture gives 50 or more
//   pnpm evidence causes <start>... [-v]                each watcher freeze against the sharer's key and huge
//                                                       frames in the 1.5 s before it
//   pnpm evidence frames <start>... [--episodes] [--big] [--probe]
//                                                       each sent video frame from the event log: size,
//                                                       spread, lateness; episodes over 100 ms late, frames
//                                                       over 150 KB, and the estimate around each
//   pnpm evidence estimate <event log>                  the estimate's events, one JSON a line
//
// A run pushes its evidence on a branch: `git archive origin/<branch> docs/evidence/<run> | tar -x -C <scratch>`.
// Once it is read, its report goes to `main` as `docs/evidence/<run>.md` with no raw files and a
// line saying the branch is gone, and the branch is deleted. Check the report for personal details first.

import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { readEventLog, type Row } from "./eventlog.ts";

type Stat = Record<string, unknown>;
type Sample = { at: number; estimate?: number | null; in?: Stat[]; out?: Stat[] };
type Start = { label: string; dir: string; share: { from: number; to: number }; match: { from: number; to: number } };

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const option = (name: string) => {
  const at = args.indexOf(name);
  return at < 0 ? undefined : args[at + 1];
};
const seconds = Number(option("--seconds") ?? 300);
const linuxA = option("--linux-a");
const positional = args.filter((arg, i) => !arg.startsWith("-") && !["--seconds", "--linux-a"].includes(args[i - 1] ?? ""));
const [view, ...targets] = positional;

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const lines = (file: string) =>
  readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Sample);
const n = (stat: Stat | undefined, key: string) => {
  const value = stat?.[key];
  return typeof value === "number" ? value : 0;
};
const sent = (sample: Sample) => sample.out?.find((o) => o.kind === undefined && o.frames !== undefined);
const received = (sample: Sample) => sample.in?.find((i) => i.kind === "video" && i.frames !== undefined);
const clock = (ms: number) => new Date(ms).toISOString().slice(11, 23);
const fixed = (x: number, digits = 1) => +x.toFixed(digits);
const quantile = (values: number[], p: number) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] ?? NaN;
};
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

function start(dir: string): Start {
  const timing = JSON.parse(readFileSync(join(dir, "timing.json"), "utf8")) as Record<string, unknown>;
  const at = (key: string) => {
    const value = timing[key];
    if (typeof value !== "string") fail(`${dir}/timing.json has no ${key}`);
    return Date.parse(value);
  };
  const motion = at("motionStart");
  return {
    label: typeof timing.id === "string" ? timing.id : basename(dir),
    dir,
    share: { from: at("shareStart"), to: at("shareStop") },
    match: { from: motion, to: motion + 1000 * seconds },
  };
}

/** The last sample at or before `t`, from samples in time order. */
const before = <T extends { at: number }>(samples: T[], t: number) => {
  let found = samples[0];
  for (const sample of samples) {
    if (sample.at > t) break;
    found = sample;
  }
  return found;
};

/** The received stream `keep` takes over [from, to] with the most bytes: its first and last readings. */
function busiest(samples: Sample[], from: number, to: number, keep: (stat: Stat) => boolean) {
  const byMid = new Map<string, Array<Stat & { at: number }>>();
  for (const sample of samples) {
    if (sample.at < from || sample.at > to) continue;
    for (const stat of sample.in ?? []) {
      if (!keep(stat)) continue;
      const mid = String(stat.mid);
      byMid.set(mid, [...(byMid.get(mid) ?? []), { at: sample.at, ...stat }]);
    }
  }
  const span = (list: Array<Stat & { at: number }>) => n(list.at(-1), "bytes") - n(list[0], "bytes");
  const best = [...byMid.values()].sort((a, b) => span(b) - span(a))[0] ?? [];
  const a = best[0];
  const b = best.at(-1);
  return !a || !b || a === b ? null : { a, b, d: (key: string) => n(b, key) - n(a, key) };
}

/**
 * A jitter buffer's means over a delta, in ms: what a frame or sample waited (`jbMs`), what
 * the buffer aimed for (`targetJbMs`, `jitterBufferTargetDelay`, which the delay a page sets
 * raises: build ticket 69), and what the network alone would need (`minJbMs`,
 * `jitterBufferMinimumDelay`, which leaves that delay out). Null for a counter the readings lack.
 */
const buffered = ({ b, d }: { b: Stat; d: (key: string) => number }) => {
  const per = (key: string) => (b[key] === undefined ? null : fixed((1000 * d(key)) / d("jitterBufferEmitted")));
  return { jbMs: per("jitterBufferDelay"), targetJbMs: per("jitterBufferTargetDelay"), minJbMs: per("jitterBufferMinimumDelay") };
};

/** A watcher's received video over [from, to]: the stream with the most bytes, as a delta, with its sound's jitter buffer. */
function watched(samples: Sample[], from: number, to: number) {
  const video = busiest(samples, from, to, (stat) => (stat.kind === undefined || stat.kind === "video") && stat.frames !== undefined);
  if (!video) return null;
  const { a, b, d } = video;
  const sound = busiest(samples, from, to, (stat) => stat.kind === "audio");
  const secs = (b.at - a.at) / 1000;
  return {
    from: clock(a.at),
    to: clock(b.at),
    secs: Math.round(secs),
    freezes: d("freezes"),
    freezeS: fixed(d("freezeSeconds")),
    freezePct: fixed((100 * d("freezeSeconds")) / secs),
    received: d("received"),
    decoded: d("frames"),
    dropped: d("dropped"),
    lost: d("lost"),
    nack: d("nack"),
    pli: d("pli"),
    keyFrames: d("keyFrames"),
    fps: fixed(d("frames") / secs),
    ...buffered(video),
    sound: sound && buffered(sound),
    decodeMs: fixed((1000 * d("decodeTime")) / d("frames"), 2),
    size: `${String(b.width)}x${String(b.height)}`,
    decoder: b.decoder,
    codec: b.codec,
    mbps: fixed((8 * d("bytes")) / secs / 1e6, 2),
  };
}

function freezes(s: Start) {
  const samples = linuxA
    ? readdirSync(linuxA)
        .filter((f) => /^samples-\d+\.jsonl$/.test(f))
        .sort()
        .flatMap((f) => lines(join(linuxA, f)))
    : lines(join(s.dir, "watcher-samples.jsonl"));
  const menu = watched(samples, s.share.from + 5000, s.share.from + 120000);
  const match = watched(samples, s.match.from, s.match.to);
  console.log(JSON.stringify({ start: s.label, watcher: linuxA ? "Linux A" : "watcher", menu, match }));
}

/** The sharer's sent video in the match, with each reading's time. */
function sharerSamples(s: Start, all = false) {
  return lines(join(s.dir, "sharer-samples.jsonl"))
    .filter((r) => all || (r.at >= s.match.from && r.at <= s.match.to))
    .map((r) => ({ at: r.at, estimate: r.estimate ?? 0, v: sent(r) }))
    .filter((r): r is { at: number; estimate: number; v: Stat } => r.v !== undefined);
}

function sharer(s: Start) {
  const rows = sharerSamples(s);
  const a = rows[0]?.v;
  const b = rows.at(-1)?.v;
  if (!a || !b) return console.log(`${s.label}: no sharer readings in the match`);
  const d = (key: string) => n(b, key) - n(a, key);
  // Encode time per frame in 1 s bins (4 readings of 250 ms).
  const bins: number[] = [];
  for (let i = 4; i < rows.length; i += 4) {
    const p = rows[i - 4]?.v;
    const q = rows[i]?.v;
    const frames = n(q, "frames") - n(p, "frames");
    if (frames > 0) bins.push((1000 * (n(q, "encodeTime") - n(p, "encodeTime"))) / frames);
  }
  let lowQp = 0;
  let qpFalls = 0;
  let previous: number | undefined;
  for (let i = 1; i < rows.length; i++) {
    const p = rows[i - 1]?.v;
    const q = rows[i]?.v;
    const frames = n(q, "frames") - n(p, "frames");
    if (frames <= 0) continue;
    const qp = (n(q, "qpSum") - n(p, "qpSum")) / frames;
    if (qp <= 20) lowQp++;
    if (previous !== undefined && previous - qp >= 10) qpFalls++;
    previous = qp;
  }
  let captureRateChanges = 0;
  for (let i = 4; i < rows.length; i += 4) {
    if (Math.round(n(rows[i]?.v, "captureFps")) !== Math.round(n(rows[i - 4]?.v, "captureFps"))) captureRateChanges++;
  }
  console.log(
    JSON.stringify({
      start: s.label,
      encodeMs: fixed((1000 * d("encodeTime")) / d("frames"), 2),
      p95EncodeMs: fixed(quantile(bins, 0.95), 2),
      maxEncodeMs: fixed(Math.max(...bins), 2),
      qp: fixed(d("qpSum") / d("frames")),
      readingsQpAtMost20: lowQp,
      qpFallsOf10: qpFalls,
      captureRateChanges,
      keyFrames: d("keyFrames"),
      hugeFrames: d("hugeFrames"),
      pli: d("pli"),
      sendDelayMsPerPacket: fixed((1000 * d("sendDelay")) / d("packets")),
    }),
  );
}

function loops(s: Start) {
  const all = sharerSamples(s, true);
  const rows = all.filter((r) => r.at >= s.match.from && r.at <= s.match.to);
  const episodes: Array<Record<string, unknown>> = [];
  let inLoop = false;
  let from = 0;
  let loopSecs = 0;
  let loopFrames = 0;
  let loopQp = 0;
  for (let i = 4; i < rows.length; i++) {
    const a = rows[i - 4];
    const b = rows[i];
    if (!a || !b) continue;
    const low = n(b.v, "frames") - n(a.v, "frames") <= 6 && (n(b.v, "captureFps") || 60) >= 50;
    if (low && !inLoop) [inLoop, from] = [true, a.at];
    if (!low && inLoop) {
      inLoop = false;
      const s0 = before(all, from);
      const s1 = before(all, b.at);
      const pre = before(all, from - 2000);
      if (!s0 || !s1 || !pre) continue;
      const frames = n(s1.v, "frames") - n(s0.v, "frames");
      const qp = frames ? (n(s1.v, "qpSum") - n(s0.v, "qpSum")) / frames : NaN;
      episodes.push({
        at: clock(from),
        secs: fixed((b.at - from) / 1000),
        frames,
        qp: Math.round(qp),
        kbPerFrame: frames ? Math.round((n(s1.v, "bytes") - n(s0.v, "bytes")) / frames / 1000) : null,
        keyFramesBefore: n(s0.v, "keyFrames") - n(pre.v, "keyFrames"),
        pliBefore: n(s0.v, "pli") - n(pre.v, "pli"),
        hugeBefore: n(s0.v, "hugeFrames") - n(pre.v, "hugeFrames"),
        targetMbps: fixed(n(s0.v, "target") / 1e6),
        estimateMbps: fixed(s0.estimate / 1e6),
      });
      loopSecs += (b.at - from) / 1000;
      loopFrames += frames;
      loopQp += frames * qp;
    }
  }
  const a = rows[0]?.v;
  const b = rows.at(-1)?.v;
  const matchQp = (n(b, "qpSum") - n(a, "qpSum")) / (n(b, "frames") - n(a, "frames"));
  const inLoops = loopFrames ? (loopQp / loopFrames).toFixed(1) : "-";
  console.log(`${s.label}: ${episodes.length} loops, ${loopSecs.toFixed(1)} s; QP in loops ${inLoops} against ${matchQp.toFixed(1)} over the match`);
  if (flag("-v")) for (const episode of episodes) console.log("   ", JSON.stringify(episode));
}

function causes(s: Start) {
  const watcher = lines(join(s.dir, "watcher-samples.jsonl"))
    .map((r) => ({ at: r.at, v: received(r) }))
    .filter((r): r is { at: number; v: Stat } => r.v !== undefined);
  const sharerAll = sharerSamples(s, true);
  let count = 0;
  let total = 0;
  let withKeyFrame = 0;
  let withHuge = 0;
  const details: string[] = [];
  for (let i = 1; i < watcher.length; i++) {
    const a = watcher[i - 1];
    const b = watcher[i];
    if (!a || !b || b.at < s.match.from || b.at > s.match.to) continue;
    const added = n(b.v, "freezes") - n(a.v, "freezes");
    if (added <= 0) continue;
    const secs = n(b.v, "freezeSeconds") - n(a.v, "freezeSeconds");
    count += added;
    total += secs;
    const s0 = before(sharerAll, b.at - 1500);
    const s1 = before(sharerAll, b.at);
    if (!s0 || !s1) continue;
    const d = (key: string) => n(s1.v, key) - n(s0.v, key);
    if (d("keyFrames")) withKeyFrame++;
    if (d("hugeFrames")) withHuge++;
    const frames = d("frames");
    const jb = (1000 * (n(b.v, "jitterBufferDelay") - n(a.v, "jitterBufferDelay"))) / Math.max(1, n(b.v, "jitterBufferEmitted") - n(a.v, "jitterBufferEmitted"));
    details.push(
      `  ${clock(b.at)} +${added} ${secs.toFixed(3)} s  keyFrames ${d("keyFrames")} (pli ${d("pli")}) huge ${d("hugeFrames")}  ` +
        `${frames} frames, ${(frames ? d("bytes") / frames / 1000 : NaN).toFixed(0)} KB a frame, QP ${(frames ? d("qpSum") / frames : NaN).toFixed(0)}  jitter buffer ${jb.toFixed(0)} ms`,
    );
  }
  console.log(`${s.label}: ${count} freezes, ${total.toFixed(2)} s; a key frame in the 1.5 s before: ${withKeyFrame}; a huge frame: ${withHuge}`);
  if (flag("-v")) for (const line of details) console.log(line);
}

type Frame = { rtp: number; first: number; last: number; bytes: number; packets: number };

function frames(s: Start) {
  const logDir = join(s.dir, "event-logs");
  const file = readdirSync(logDir).find((f) => f.endsWith(".log"));
  if (!file) return console.log(`${s.label}: no event log`);
  const log = readEventLog(join(logDir, file));
  const packets = log.outgoingRtp();
  const from = s.match.from - log.offset;
  const to = s.match.to - log.offset;
  // The main video stream is the ssrc that carries the most bytes.
  const bytesBySsrc = new Map<number, number>();
  for (const p of packets) bytesBySsrc.set(p.ssrc ?? 0, (bytesBySsrc.get(p.ssrc ?? 0) ?? 0) + (p.payload ?? 0));
  const main = [...bytesBySsrc.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const video = packets.filter((p: Row) => p.ssrc === main && (p.t ?? 0) >= from && (p.t ?? 0) <= to && (p.payload ?? 0) > 0);
  // Frames by RTP timestamp, unwrapped.
  const list: Frame[] = [];
  const byRtp = new Map<number, Frame>();
  let wraps = 0;
  let previous: number | undefined;
  for (const p of video) {
    const raw = p.rtp ?? 0;
    if (previous !== undefined && raw < previous - 2 ** 31) wraps++;
    previous = raw;
    const rtp = raw + wraps * 2 ** 32;
    const t = p.t ?? 0;
    let frame = byRtp.get(rtp);
    if (!frame) {
      frame = { rtp, first: t, last: t, bytes: 0, packets: 0 };
      byRtp.set(rtp, frame);
      list.push(frame);
    }
    frame.last = t;
    frame.bytes += p.payload ?? 0;
    frame.packets++;
  }
  list.sort((a, b) => a.rtp - b.rtp);
  if (list.length < 2) return console.log(`${s.label}: no video frames in the match`);
  const captured = list.map((f) => f.rtp / 90);
  const rawLate = list.map((f, i) => f.last - (captured[i] ?? 0));
  const floor = Math.min(...rawLate);
  // How late each frame's last packet left, against the least late frame.
  const late = rawLate.map((x) => x - floor);
  const firstLate = list.map((f, i) => f.first - (captured[i] ?? 0) - floor);
  const captureGap = captured.slice(1).map((c, i) => c - (captured[i] ?? 0));
  const sendGap = list.slice(1).map((f, i) => f.last - (list[i]?.last ?? 0));
  const sizes = list.map((f) => f.bytes);
  const spreads = list.map((f) => f.last - f.first);
  const kb = (bytes: number) => fixed(bytes / 1000);
  console.log(
    JSON.stringify({
      start: s.label,
      frames: list.length,
      captureGapMs: { mean: fixed(mean(captureGap)), p50: quantile(captureGap, 0.5), p99: quantile(captureGap, 0.99), max: Math.max(...captureGap), over50: captureGap.filter((g) => g > 50).length },
      sendGapsOver100: sendGap.filter((g) => g > 100).length,
      lastPacketLateMs: { p50: quantile(late, 0.5), p90: quantile(late, 0.9), p99: quantile(late, 0.99), max: Math.max(...late) },
      firstPacketLateMs: { p50: quantile(firstLate, 0.5), p99: quantile(firstLate, 0.99) },
      frameKB: { p50: kb(quantile(sizes, 0.5)), p99: kb(quantile(sizes, 0.99)), max: kb(Math.max(...sizes)) },
      spreadMs: { p50: quantile(spreads, 0.5), p99: quantile(spreads, 0.99) },
    }),
  );
  const utc = (t: number) => clock(t + log.offset);
  if (flag("--episodes")) {
    // A run of frames whose last packet left over 100 ms late, while the next stay over 60 ms.
    for (let i = 0; i < list.length; ) {
      if ((late[i] ?? 0) <= 100) {
        i++;
        continue;
      }
      let j = i;
      while (j + 1 < list.length && (late[j + 1] ?? 0) > 60) j++;
      const first = list[i];
      const window = list.filter((_, k) => (captured[k] ?? 0) >= (captured[i] ?? 0) - 1500 && (captured[k] ?? 0) <= (captured[j] ?? 0));
      const biggest = window.reduce((a, b) => (b.bytes > a.bytes ? b : a));
      const k = list.indexOf(biggest);
      console.log(
        `${utc(first?.last ?? 0)} ${j - i + 1} frames, at most ${Math.max(...late.slice(i, j + 1))} ms late; ` +
          `biggest ${kb(biggest.bytes)} KB, captured ${Math.round((captured[i] ?? 0) - (captured[k] ?? 0))} ms before the first, ` +
          `${late[k]} ms late itself, its packets spread over ${biggest.last - biggest.first} ms`,
      );
      i = j + 1;
    }
  }
  const big = list.filter((f) => f.bytes > 150_000);
  if (flag("--big") && big.length) {
    const drain = big.map((f) => (8 * f.bytes) / Math.max(1, f.last - f.first) / 1000);
    console.log(
      JSON.stringify({
        over150KB: big.length,
        meanKB: kb(mean(big.map((f) => f.bytes))),
        drainMbps: { p10: fixed(quantile(drain, 0.1)), p50: fixed(quantile(drain, 0.5)), p90: fixed(quantile(drain, 0.9)) },
        spreadMs: { p50: quantile(big.map((f) => f.last - f.first), 0.5), p90: quantile(big.map((f) => f.last - f.first), 0.9) },
      }),
    );
  }
  if (flag("--probe")) {
    const events = log.estimate();
    const lossBased = (t: number) => {
      let bps: number | undefined;
      for (const e of events) {
        if ((e.t ?? 0) > t) break;
        if (e.type === "loss") bps = e.bps;
      }
      return (bps ?? 0) / 1e6;
    };
    for (const f of big) {
      const probes = events.filter((e) => (e.t ?? 0) <= f.first && (e.t ?? 0) > f.first - 3000 && e.type.startsWith("probe"));
      console.log(
        `${utc(f.first)} ${kb(f.bytes)} KB  estimate ${lossBased(f.first - 1000).toFixed(1)} -> ${lossBased(f.first).toFixed(1)} Mbps over the second before; ` +
          `probes in the 3 s before: ${probes.map((e) => `${e.type} ${f.first - (e.t ?? 0)} ms before, ${((e.bps ?? 0) / 1e6).toFixed(1)}`).join("; ") || "none"}`,
      );
    }
  }
}

const views: Record<string, (s: Start) => void> = { freezes, sharer, loops, causes, frames };
if (view === "estimate") {
  if (!targets[0]) fail("usage: pnpm evidence estimate <event log>");
  for (const event of readEventLog(targets[0]).estimate()) console.log(JSON.stringify(event));
} else {
  const run = view ? views[view] : undefined;
  if (!run || targets.length === 0) fail(`usage: pnpm evidence ${Object.keys(views).join(" | ")} <start dir>... (see scripts/evidence/read.ts), or estimate <event log>`);
  for (const dir of targets) run(start(dir));
}
