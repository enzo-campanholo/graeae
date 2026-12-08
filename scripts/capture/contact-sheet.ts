// After `pnpm capture`: an `index.html` beside the shots, grouped by surface, with an
// earlier set beside each shot when `GRAEAE_CAPTURE_AGAINST` names one.
// Then it fails the capture when two shots of different states are byte-identical (a state
// the journey never reached), unless scripts/capture/dupes.ts allows the pair.

import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, duplicateGroups } from "./dupes.ts";
import { DIR, LABEL, ROOT, THEMES } from "./shoot.ts";

export default function contactSheet() {
  const dir = DIR;
  if (!existsSync(dir)) return;
  const against = process.env.GRAEAE_CAPTURE_AGAINST;
  const before = against && existsSync(join(ROOT, against)) ? new Set(readdirSync(join(ROOT, against))) : null;
  const shots = readdirSync(dir)
    .filter((file) => file.endsWith(".png"))
    .sort();

  const surfaces = new Map<string, string[]>();
  for (const shot of shots) {
    const surface = shot.split("--")[0] ?? shot;
    surfaces.set(surface, [...(surfaces.get(surface) ?? []), shot]);
  }

  // The earlier set, as a path from this one, which may be in another folder.
  const earlier = against ? relative(dir, join(ROOT, against)) : "";
  const figure = (src: string, caption: string) =>
    `<figure><a href="${src}"><img src="${src}" loading="lazy" alt=""></a><figcaption>${caption}</figcaption></figure>`;
  const sections = [...surfaces]
    .map(([surface, files]) => {
      const rows = files
        .map((file) => {
          const now = figure(file, before ? `${LABEL}: ${file}` : file);
          if (!before) return now;
          const then = before.has(file) ? figure(`${earlier}/${file}`, `${against}: ${file}`) : `<p>Not in ${against}</p>`;
          return `<div class="pair">${then}${now}</div>`;
        })
        .join("\n");
      return `<section><h2>${surface}</h2><div class="${before ? "pairs" : "grid"}">${rows}</div></section>`;
    })
    .join("\n");

  writeFileSync(
    join(dir, "index.html"),
    `<!doctype html><meta charset="utf-8"><title>graeae captures: ${LABEL}</title>
<style>
  body { margin: 0; padding: 24px; background: #0b0b0c; color: #b9b9bf; font: 13px/1.45 system-ui, sans-serif; }
  h1 { font-size: 20px; font-weight: 500; color: #ececee; }
  h2 { font-size: 15px; font-weight: 500; color: #ececee; margin: 40px 0 12px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(420px, 1fr)); gap: 16px; }
  .pairs { display: grid; gap: 24px; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  figure { margin: 0; }
  img { width: 100%; display: block; border-radius: 6px; }
  figcaption { margin-top: 6px; color: #8e8e95; font-size: 12px; word-break: break-all; }
</style>
<h1>graeae captures: ${LABEL}${before ? ` against ${against}` : ""}</h1>
<p>${shots.length} shots in ${THEMES.join(", ")}, taken by <code>pnpm capture</code> on the fakes.</p>
${sections}
`,
  );

  // After the sheet is written, so it is there to look at when this fails. Only this run's
  // shots, since the folder may hold an earlier run's of states no longer taken: from the
  // start of run.sh's first pass (`GRAEAE_CAPTURE_SINCE`, in seconds), so its last pass
  // checks both, or else from the start of this Playwright run.
  const since = Number(process.env.GRAEAE_CAPTURE_SINCE) * 1000 || performance.timeOrigin;
  const wrong = duplicateGroups(dir, since).filter((group) => !group.expected);
  if (wrong.length)
    throw new Error(
      `${wrong.length} sets of shots of different states are byte-identical, so one state was not reached when it was shot ` +
        `(or, if they should match, allow the pair in scripts/capture/dupes.ts):\n${describe(wrong)}`,
    );
}
