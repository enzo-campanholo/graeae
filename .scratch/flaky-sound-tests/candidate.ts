// Tries a looser browser check, one that asks only what a browser is needed for, on runs
// `record.ts` saved; and says how far the sound itself went from its aim, against where the
// picture is due (20 ms under its target, as an idle machine reads it) and not where the
// second's frames read.
//   bash scripts/shell.sh 'node .scratch/flaky-sound-tests/candidate.ts <run.json>…'
import { readFileSync } from "node:fs";
import { SOUND_OVER_MOST_MS, SOUND_UNDER_MOST_MS, WATCH_DELAY_MS } from "../../src/app/lib/media/watch-delay.ts";
import { readsOf, secondsOf } from "./table.ts";

for (const file of process.argv.slice(2)) {
  const run = JSON.parse(readFileSync(file, "utf8"));
  const seconds: Array<{ after: number | null; picture: number; sound: number; played: { concealed: number; received: number } }> = run.seconds;
  const low = Math.max(0, run.pictureMs - SOUND_UNDER_MOST_MS);
  const targets = seconds.map(({ sound }) => sound);
  const firstMove = targets.findIndex((sound) => sound !== WATCH_DELAY_MS);
  const failed = [
    seconds.some(({ picture }) => picture !== run.pictureMs) && "picture moved",
    !(firstMove >= 0) && "never moved",
    targets.slice(Math.max(0, firstMove)).some((sound) => sound < low || sound > run.pictureMs + SOUND_OVER_MOST_MS) && "out of bounds",
    seconds.filter(({ after }) => after !== null).length < 3 && "fewer than 3 readings",
    seconds.some(({ played }) => played.concealed !== 0) && "concealed",
  ].filter(Boolean);
  const all = secondsOf(readsOf(run.spied.reads).steering);
  const due = all.slice(-15).map((s) => s.sound + s.device - (run.pictureMs - 20));
  console.log(
    `${file.split("/").slice(-2).join("/")}: spec ${run.failed.join(", ") || "pass"} | looser ${failed.join(", ") || "pass"} | first move ${firstMove + 1} s, readings ${seconds.filter(({ after }) => after !== null).length}/${seconds.length}, top target ${Math.max(...targets)} (${Math.max(...targets) - Math.max(run.pictureMs, WATCH_DELAY_MS)}), concealed ${seconds.reduce((sum, { played }) => sum + played.concealed, 0)} | last 15 s, sound after where the picture is due ${Math.min(...due).toFixed(0)}..${Math.max(...due).toFixed(0)}, most stretched ${Math.max(...all.slice(-15).map((s) => s.inserted + s.removed)).toFixed(0)} ms/s, least frames ${Math.min(...all.slice(-15).map((s) => s.frames))}`,
  );
}
