// One line for each run `record.ts` saved: whether it failed, and over the seconds the
// steering read, the range of each number behind the reading.
//   bash scripts/shell.sh 'node .scratch/flaky-sound-tests/summary.ts <run.json>…'
import { readFileSync } from "node:fs";
import { readsOf, secondsOf } from "./table.ts";

const range = (values: number[], digits = 0) => `${Math.min(...values).toFixed(digits)}..${Math.max(...values).toFixed(digits)}`;
for (const file of process.argv.slice(2)) {
  const run = JSON.parse(readFileSync(file, "utf8"));
  const all = secondsOf(readsOf(run.spied.reads).steering);
  const last = all.slice(-12);
  const sets = run.spied.sets.filter(({ kind }: { kind: string }) => kind === "audio").map(({ ms }: { ms: number }) => ms);
  console.log(
    `${file.split("/").slice(-2).join("/")} load ${run.after.load[0].toFixed(1)} busy ${(run.busy * 100).toFixed(0)}% ${run.failed.join(", ") || "pass"} | target ${range(sets)} | last 12 s: sound ${range(last.map((s) => s.sound))} device ${range(last.map((s) => s.device), 1)} picture ${range(last.map((s) => s.picture))} reading ${range(last.map((s) => s.raw), 1)} | whole: device ${range(all.map((s) => s.device), 1)} own ${range(all.map((s) => s.own))} jitter ${range(all.map((s) => s.jitter), 1)} fill ${range(all.map((s) => s.concealed), 1)} tick ${range(all.map((s) => s.over))} frames ${range(all.map((s) => s.frames))}`,
  );
}
