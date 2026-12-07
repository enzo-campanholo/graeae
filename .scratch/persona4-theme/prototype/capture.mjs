// Screenshots of the prototype in every reviewed state, at 1920x953 and 1366x768.
// Run inside nix-shell from the repo root (Playwright resolves from a checkout with node_modules):
//   nix-shell --run 'node .scratch/persona4-theme/prototype/capture.mjs <out-dir> [node_modules-root]'
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.argv[2] ?? "captures");
const root = resolve(process.argv[3] ?? process.cwd());
const { chromium } = createRequire(resolve(root, "package.json"))("@playwright/test");
const page0 = pathToFileURL(resolve(here, "index.html")).href;
mkdirSync(out, { recursive: true });

const sizes = [[1920, 953], [1366, 768]];
const shots = [
  ["room", "?motion=0"],
  ["room-hover-row", "?motion=0", async (p) => p.hover("#row-dee")],
  ["room-hover-tile", "?motion=0", async (p) => { await p.hover("#tile-cal .picture"); await p.hover('#tile-cal .hc [aria-label="Hear only this"]'); }],
  ["room-hover-button", "?motion=0", async (p) => p.hover("#share-screen")],
  ["room-focus-keyboard", "?motion=0", async (p) => { for (let i = 0; i < 5; i++) await p.keyboard.press("Tab"); }],
  ["room-active-pressed", "?motion=0", async (p) => { await p.hover("#share-screen"); await p.mouse.down(); }],
  ["room-active-stop", "?motion=0", async (p) => p.hover("#stop")],
  ["room-menu-avatar", "?motion=0&menu=avatar", async (p) => p.hover("#menu .mi:nth-of-type(1)")],
  ["room-empty-stage", "?motion=0&stage=empty", async (p) => p.hover(".choice:nth-child(1)")],
  ["room-no-signal", "?motion=0&stage=empty&feeds=0"],
  ["room-alerts-reconnecting", "?motion=0&reconnecting=1&budget=1"],
  ["owner", "?motion=0&view=owner"],
  ["owner-hover", "?motion=0&view=owner", async (p) => { await p.hover(".navlabel[data-sec=rooms]"); }],
  ["owner-hover-row", "?motion=0&view=owner", async (p) => p.hover(".orow:nth-child(3)")],
  ["owner-focus-keyboard", "?motion=0&view=owner", async (p) => { await p.focus("#remove-cal"); await p.keyboard.press("Shift+Tab"); await p.keyboard.press("Tab"); }],
  ["owner-section-usage", "?motion=0&view=owner", async (p) => p.click(".navlabel[data-sec=usage]")],
  ["owner-section-invites", "?motion=0&view=owner&sec=invites", async (p) => p.hover(".insp[data-sec=invites] .btn")],
  ["owner-section-rooms", "?motion=0&view=owner&sec=rooms"],
  // The channel-switch wipe as a strip: frozen at 30%, 50% and 70%, then a real click let run to rest,
  // then the same click under reduced motion (no wipe at all).
  ["owner-wipe-1-start", "?view=owner&wipe=start"],
  ["owner-wipe-2-mid", "?view=owner&wipe=mid"],
  ["owner-wipe-3-end", "?view=owner&wipe=end"],
  ["owner-wipe-4-settled", "", async (p) => { await p.click("#to-owner"); await p.waitForTimeout(400); }],
  ["owner-reduced-motion", "", async (p) => { await p.emulateMedia({ reducedMotion: "reduce" }); await p.click("#to-owner"); }],
  ["you", "?motion=0&view=you"],
  ["you-focus-name", "?motion=0&view=you", async (p) => { await p.focus("#name-field"); }],
  ["you-focus-segment", "?motion=0&view=you", async (p) => { await p.keyboard.press("Shift"); await p.focus("#c-appearance [aria-checked=true]"); }],
  ["you-hover-segment", "?motion=0&view=you", async (p) => p.hover("#c-language .seg button:nth-child(2)")],
  ["confirm", "?motion=0&view=confirm"],
  ["confirm-hover-remove", "?motion=0&view=confirm", async (p) => p.hover("#opt-remove")],
  ["confirm-focus-remove", "?motion=0&view=confirm", async (p) => p.keyboard.press("ArrowRight")],
  ["pt-room", "?motion=0&lang=pt"],
  ["pt-owner", "?motion=0&lang=pt&view=owner"],
  ["pt-owner-usage", "?motion=0&lang=pt&view=owner&sec=usage"],
  ["pt-you", "?motion=0&lang=pt&view=you"],
  ["pt-confirm", "?motion=0&lang=pt&view=confirm"],
  ["pt-menu-avatar", "?motion=0&lang=pt&menu=avatar"],
  ["icons", "?motion=0&view=icons", null, { fullPage: true }],
];

const browser = await chromium.launch({ executablePath: process.env.GRAEAE_CHROMIUM });
const files = [];
for (const [w, h] of sizes) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  for (const [name, query, act, opts] of shots) {
    const p = await ctx.newPage();
    p.on("pageerror", (e) => console.error(name, e.message));
    await p.goto(page0 + query, { waitUntil: "networkidle" });
    await p.evaluate(() => document.fonts.ready);
    if (act) await act(p);
    await p.waitForTimeout(350);
    const file = `${w}x${h}-${name}.png`;
    await p.screenshot({ path: resolve(out, file), ...opts });
    files.push(file);
    await p.close();
  }
  await ctx.close();
}

// Contact sheets (one per size) and the wipe strip (start, mid, end, settled, reduced motion, side by side).
const sheet = async (name, list, cols) => {
  const cells = list.map((f) => `<div><img src="${pathToFileURL(resolve(out, f)).href}" style="width:100%;display:block"><div>${f}</div></div>`).join("");
  const html = `<html><body style="margin:0;background:#222;color:#fff;font:14px sans-serif;display:grid;grid-template-columns:repeat(${cols},1fr);gap:6px;padding:6px">${cells}</body></html>`;
  const htmlFile = resolve(out, `${name}.png.html`);
  writeFileSync(htmlFile, html);
  const p = await browser.newPage({ viewport: { width: 2400, height: 100 } /* fullPage grows it to the content: no empty canvas under a strip */ });
  await p.goto(pathToFileURL(htmlFile).href, { waitUntil: "load" });
  await p.screenshot({ path: resolve(out, `${name}.png`), fullPage: true });
  await p.close();
  files.push(`${name}.png`);
};
for (const [w, h] of sizes) {
  const mine = files.filter((f) => f.startsWith(`${w}x${h}-`)).sort();
  await sheet(`contact-sheet-${w}`, mine.filter((f) => !f.includes("-icons")), 4);
  await sheet(`wipe-strip-${w}`, mine.filter((f) => f.includes("-owner-wipe-") || f.includes("-owner-reduced-motion")), 5);
}
await browser.close();
console.log(files.join("\n"));
