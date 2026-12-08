// `pnpm pixels <command> --help`: measures screenshots without reading them whole, so a
// design pass crops, samples and checks a few pixels instead of opening full-size PNGs
// or writing a throwaway script. Uses sharp.
//
//   pnpm pixels crop <png> <x> <y> <w> <h> [--scale N] [--out file]   a small zoomed PNG; prints its path
//   pnpm pixels sample <png> <x> <y> [<x2> <y2>]                        hex colours of a pixel or a region
//   pnpm pixels contrast <png> <x> <y> <w> <h> [--fg #hex] [--bg #hex] WCAG contrast ratio of a run of text
//   pnpm pixels dupes <dir>                                             byte-identical shots, grouped
//
// Coordinates are in the PNG's own pixels, from its top-left corner.

import { mkdirSync } from "node:fs";
import { basename, dirname, join, extname } from "node:path";
import sharp from "sharp";
import { describe, duplicateGroups } from "./capture/dupes.ts";

// A missing file or a region outside the image is one line, not a stack.
process.on("uncaughtException", (error) => {
  console.error(error.message);
  process.exit(1);
});

const HELP: Record<string, string> = {
  crop: `pnpm pixels crop <png> <x> <y> <w> <h> [--scale N] [--out file]
  Cuts the region out, enlarges it N times (default 4, nearest-neighbour, so pixels stay
  sharp) and prints the path of the PNG. Default output: <dir of png>/zoom/<name>.<x>_<y>_<w>x<h>@N.png.`,
  sample: `pnpm pixels sample <png> <x> <y> [<x2> <y2>]
  One pixel: its hex colour. Two corners: the region's distinct colours with their pixel
  counts, most common first (the 20 most common; the rest are counted).`,
  contrast: `pnpm pixels contrast <png> <x> <y> <w> <h> [--fg #hex] [--bg #hex]
  WCAG 2 contrast ratio. Crop one run of text in one colour. The background is the region's
  most common colour; the text is the colour furthest from it in contrast among those that
  are more than one-off pixels (a tenth of the commonest of them, and at least 3), since
  antialiasing only blends text into its background, so every edge blend lies between the
  two. It prints those colours, most contrasting first, then the text's ratio. Give --fg
  or --bg to fix one side, or both for just their ratio. An icon or a ring in the region
  that contrasts more than the text is taken for it: crop it out.`,
  dupes: `pnpm pixels dupes <dir>
  Groups the folder's byte-identical PNGs by hash and prints each group. Exit 1 when a group
  holds shots of different states (the name before .<theme>.<w>x<h>.png) that scripts/capture/dupes.ts
  does not allow; the same state in two themes is fine.`,
};

const [command, ...rest] = process.argv.slice(2);
if (!command || command === "--help" || command === "-h" || !(command in HELP)) {
  console.log(`Usage: pnpm pixels <command> [args]\n\n${Object.values(HELP).join("\n\n")}`);
  process.exit(command && !["--help", "-h"].includes(command) ? 1 : 0);
}
if (rest.includes("--help") || rest.includes("-h")) {
  console.log(HELP[command]);
  process.exit(0);
}

const flags = new Map<string, string>();
const args: string[] = [];
for (let i = 0; i < rest.length; i++) {
  const arg = rest[i]!;
  if (arg.startsWith("--")) flags.set(arg.slice(2), rest[++i] ?? "");
  else args.push(arg);
}
const fail = (message: string): never => {
  console.error(`${message}\n\n${HELP[command]}`);
  process.exit(1);
};
const numbers = (from: number, count: number) => {
  const values = args.slice(from, from + count).map(Number);
  if (values.length !== count || values.some((n) => !Number.isInteger(n) || n < 0)) fail(`Expected ${count} whole numbers.`);
  return values as number[];
};

type Rgb = [number, number, number];
const hex = ([r, g, b]: Rgb) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
const parseHex = (text: string): Rgb => {
  const m = /^#?([0-9a-f]{6})$/i.exec(text);
  if (!m) return fail(`"${text}" is not a #rrggbb colour.`);
  const n = parseInt(m[1]!, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const luminance = ([r, g, b]: Rgb) => {
  const [lr, lg, lb] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
};
const ratio = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

/** Fails naming the image's size when the region is not inside it, where sharp says only "bad extract area". */
async function inside(png: string, x: number, y: number, w: number, h: number) {
  const { width = 0, height = 0 } = await sharp(png).metadata();
  if (w < 1 || h < 1 || x + w > width || y + h > height) fail(`The region ${x},${y} ${w}x${h} is not inside the ${width}x${height} image.`);
}

/** The region's pixels as colour → count (alpha dropped: shots are opaque). */
async function colours(png: string, x: number, y: number, w: number, h: number) {
  await inside(png, x, y, w, h);
  const { data, info } = await sharp(png).removeAlpha().extract({ left: x, top: y, width: w, height: h }).raw().toBuffer({ resolveWithObject: true });
  const counts = new Map<string, number>();
  for (let i = 0; i < data.length; i += info.channels) {
    const key = hex([data[i]!, data[i + 1]!, data[i + 2]!]);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}

const file = args[0] ?? fail("Missing the PNG.");

if (command === "crop") {
  const [x, y, w, h] = numbers(1, 4) as [number, number, number, number];
  const scale = Number(flags.get("scale") ?? 4);
  if (!(scale >= 1)) fail("--scale is 1 or more.");
  await inside(file, x, y, w, h);
  const out = flags.get("out") ?? join(dirname(file), "zoom", `${basename(file, extname(file))}.${x}_${y}_${w}x${h}@${scale}.png`);
  mkdirSync(dirname(out), { recursive: true });
  await sharp(file)
    .extract({ left: x, top: y, width: w, height: h })
    .resize({ width: Math.round(w * scale), height: Math.round(h * scale), kernel: "nearest" })
    .png()
    .toFile(out);
  console.log(out);
} else if (command === "sample") {
  if (args.length === 3) {
    const [x, y] = numbers(1, 2) as [number, number];
    console.log((await colours(file, x, y, 1, 1))[0]![0]);
  } else {
    const [x, y, x2, y2] = numbers(1, 4) as [number, number, number, number];
    const all = await colours(file, Math.min(x, x2), Math.min(y, y2), Math.abs(x2 - x) + 1, Math.abs(y2 - y) + 1);
    for (const [colour, count] of all.slice(0, 20)) console.log(`${colour}  ${count}`);
    if (all.length > 20) console.log(`… ${all.length - 20} more colours`);
  }
} else if (command === "contrast") {
  const [x, y, w, h] = numbers(1, 4) as [number, number, number, number];
  const all = await colours(file, x, y, w, h);
  const fixedFg = flags.has("fg") ? parseHex(flags.get("fg")!) : undefined;
  const bg = flags.has("bg") ? parseHex(flags.get("bg")!) : fixedFg ? parseHex(all.find(([c]) => c !== hex(fixedFg))?.[0] ?? all[0]![0]) : parseHex(all[0]![0]);
  if (fixedFg) {
    console.log(`${hex(fixedFg)} on ${hex(bg)}: ${ratio(fixedFg, bg).toFixed(2)}:1`);
  } else {
    const others = all.filter(([c]) => c !== hex(bg));
    if (!others.length) fail("The region is one colour.");
    // Antialiasing blends a glyph into its ground, so every blend sits between the two and
    // the glyph's own colour is the one furthest from the ground: the most contrasting of
    // the colours that are not one-off pixels. (The commonest of them is no guide: a thin
    // grey caption has its blends nearly as often as its own colour.)
    const floor = Math.min(others[0]![1], Math.max(3, others[0]![1] / 10));
    const rated = others
      .filter(([, n]) => n >= floor)
      .map(([c, n]) => ({ c, n, r: ratio(parseHex(c), bg) }))
      .sort((a, b) => b.r - a.r);
    const text = rated[0]!;
    console.log(`background ${hex(bg)}`);
    for (const { c, n, r } of rated.slice(0, 6)) console.log(`  ${c}  ${n} px  ${r.toFixed(2)}:1`);
    if (rated.length > 6) console.log(`  … ${rated.length - 6} more, all closer to the background`);
    console.log(`text ${text.c} on ${hex(bg)}: ${text.r.toFixed(2)}:1`);
  }
} else {
  const groups = duplicateGroups(file);
  if (!groups.length) console.log("No byte-identical shots.");
  const unexpected = groups.filter((g) => !g.expected);
  if (groups.length - unexpected.length) {
    console.log(`Same state in several themes or allowed (${groups.length - unexpected.length} groups):\n${describe(groups.filter((g) => g.expected))}`);
  }
  if (unexpected.length) {
    console.error(`Different states with identical pixels (${unexpected.length} groups):\n${describe(unexpected)}`);
    process.exit(1);
  }
}
