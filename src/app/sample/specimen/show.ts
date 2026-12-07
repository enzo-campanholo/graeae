// Draws the primitives' specimen in place of the page, for `pnpm capture`
// (scripts/capture/primitives.capture.ts), which imports this under `pnpm dev` once a
// `?sample` page has drawn. The page's own app stays mounted, hidden, so the theme, the
// language and the stores are the app's.

import { mount, unmount } from "svelte";
import Sheet from "./Sheet.svelte";
import Specimen from "./Specimen.svelte";

let shown: ReturnType<typeof mount> | null = null;

export function show(ground: "field" | "ink") {
  if (shown) void unmount(shown);
  const app = document.getElementById("app");
  if (app) app.hidden = true;
  let target = document.getElementById("specimen");
  if (!target) {
    target = document.createElement("div");
    target.id = "specimen";
    document.body.append(target);
  }
  shown = mount(Specimen, { target, props: { ground } });
}

/** Draws Persona 4's icons, marks or avatars sheet (Sheet.svelte) in place of the page, for scripts/capture/marks.capture.ts. */
export function showSheet(view: "icons" | "marks" | "avatars") {
  if (shown) void unmount(shown);
  const app = document.getElementById("app");
  if (app) app.hidden = true;
  let target = document.getElementById("specimen");
  if (!target) {
    target = document.createElement("div");
    target.id = "specimen";
    document.body.append(target);
  }
  shown = mount(Sheet, { target, props: { view } });
}
