// What changed in the room since the tab last looked, for a screen reader: who is now
// present and who left, whose share went live, and who began watching one of your own.
// The bar shows all of it, but nothing there is read out as it changes. The room the tab
// first sees is not news, and neither is anything you did yourself.

import type { ShareKind } from "../../shared/socket/index.ts";

export interface RoomLook {
  /** Present members other than you. */
  present: ReadonlySet<string>;
  /** Live shares of members other than you, as `member:kind`. */
  live: ReadonlySet<string>;
  /** Who watches each of your own live shares. */
  watching: { readonly [kind in ShareKind]?: ReadonlySet<string> };
}

export type RoomNews =
  | { type: "here"; member: string }
  | { type: "left"; member: string }
  | { type: "live"; member: string; kind: ShareKind }
  | { type: "watching"; member: string; kind: ShareKind };

const KINDS: readonly ShareKind[] = ["screen", "webcam"];

/** The news between two looks at the room, in the order a person would want it read. */
export function roomNews(before: RoomLook, after: RoomLook): RoomNews[] {
  const news: RoomNews[] = [];
  for (const member of after.present) if (!before.present.has(member)) news.push({ type: "here", member });
  for (const member of before.present) if (!after.present.has(member)) news.push({ type: "left", member });
  for (const share of after.live) {
    if (before.live.has(share)) continue;
    const [member, kind] = share.split(":") as [string, ShareKind];
    news.push({ type: "live", member, kind });
  }
  for (const kind of KINDS) {
    const was = before.watching[kind] ?? new Set<string>();
    for (const member of after.watching[kind] ?? []) if (!was.has(member)) news.push({ type: "watching", member, kind });
  }
  return news;
}
