// The room's news for a screen reader: who arrived or left, whose share went live, and who
// began watching one of your own, between two looks at the room.

import { describe, expect, it } from "vitest";
import { roomNews, type RoomLook } from "../src/app/lib/room-news.ts";

function look({ present = [], live = [], screen, webcam }: { present?: string[]; live?: string[]; screen?: string[]; webcam?: string[] }): RoomLook {
  return {
    present: new Set(present),
    live: new Set(live),
    watching: { ...(screen ? { screen: new Set(screen) } : {}), ...(webcam ? { webcam: new Set(webcam) } : {}) },
  };
}

describe("room news", () => {
  it("is nothing when nothing changed", () => {
    const same = look({ present: ["bia"], live: ["bia:screen"], screen: ["bia"] });
    expect(roomNews(same, look({ present: ["bia"], live: ["bia:screen"], screen: ["bia"] }))).toEqual([]);
  });

  it("says who arrived and who left, then whose share went live", () => {
    const before = look({ present: ["bia", "caio"] });
    const after = look({ present: ["caio", "dora"], live: ["dora:webcam", "caio:screen"] });
    expect(roomNews(before, after)).toEqual([
      { type: "here", member: "dora" },
      { type: "left", member: "bia" },
      { type: "live", member: "dora", kind: "webcam" },
      { type: "live", member: "caio", kind: "screen" },
    ]);
  });

  it("says nothing of a share that ends, only of one that goes live", () => {
    expect(roomNews(look({ present: ["bia"], live: ["bia:screen"] }), look({ present: ["bia"] }))).toEqual([]);
  });

  it("says who began watching your share, from the first watcher of a share just started", () => {
    expect(roomNews(look({ screen: ["bia"] }), look({ screen: ["bia", "caio"], webcam: ["dora"] }))).toEqual([
      { type: "watching", member: "caio", kind: "screen" },
      { type: "watching", member: "dora", kind: "webcam" },
    ]);
  });
});
