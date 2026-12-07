// Screenshots of the prototype in every reviewed state, at 1920x953 and 1366x768.
// Run inside nix-shell from the repo root (Playwright resolves from a checkout with node_modules):
//   nix-shell --run 'node .scratch/persona4-theme/prototype/capture.mjs <out-dir> [node_modules-root]'
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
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
  ["room-alerts-reconnecting", "?motion=0&reconnecting=1&budget=1"],
  ["owner", "?motion=0&view=owner"],
  ["owner-hover", "?motion=0&view=owner", async (p) => { await p.hover(".navlabel[data-sec=rooms]"); }],
  ["owner-hover-row", "?motion=0&view=owner", async (p) => p.hover(".orow:nth-child(3)")],
  ["owner-focus-keyboard", "?motion=0&view=owner", async (p) => { await p.focus("#remove-cal"); await p.keyboard.press("Shift+Tab"); await p.keyboard.press("Tab"); }],
  ["owner-section-usage", "?motion=0&view=owner", async (p) => p.click(".navlabel[data-sec=usage]")],
  ["owner-section-invites", "?motion=0&view=owner&sec=invites", async (p) => p.hover(".insp[data-sec=invites] .btn")],
  ["owner-section-rooms", "?motion=0&view=owner&sec=rooms"],
  ["owner-wipe-mid", "?view=owner&wipe=mid"],
  ["you", "?motion=0&view=you"],
  ["you-focus-name", "?motion=0&view=you", async (p) => { await p.focus("#name-field"); }],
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
  ["icons", "?motion=0&view=icons"],
];

const browser = await chromium.launch({ executablePath: process.env.GRAEAE_CHROMIUM });
const files = [];
for (const [w, h] of sizes) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  for (const [name, query, act] of shots) {
    const p = await ctx.newPage();
    p.on("pageerror", (e) => console.error(name, e.message));
    await p.goto(page0 + query, { waitUntil: "networkidle" });
    await p.evaluate(() => document.fonts.ready);
    if (act) await act(p);
    await p.waitForTimeout(350);
    const file = `${w}x${h}-${name}.png`;
    await p.screenshot({ path: resolve(out, file) });
    files.push(file);
    await p.close();
  }
  await ctx.close();
}
await browser.close();
console.log(files.join("\n"));
