// The runs of the dino game a tab tells the instance of, and when: the ones that may be its
// member's best in the room, at once or, while the connection is lost, once it has the room
// again.

import { describe, expect, it } from "vitest";
import { LeaderboardRuns } from "../src/app/lib/leaderboard-runs.ts";

/** A tab of Kiko's, whose best in the room is `best`, null for none. */
function tabWith({ best = null as number | null, synced = true } = {}) {
  const tab = { member: "kiko", best, synced, sent: [] as number[], runs: null as unknown as LeaderboardRuns };
  tab.runs = new LeaderboardRuns(
    () => ({ member: tab.member, best: tab.best }),
    (request) => tab.sent.push(request.score),
    () => tab.synced,
  );
  return tab;
}

describe("a run that ends", () => {
  it("is sent when it beats the member's best in the room, or is their first there", () => {
    const first = tabWith();
    expect(first.runs.ended(312)).toBe(true);
    expect(first.sent).toEqual([312]);

    const better = tabWith({ best: 312 });
    expect(better.runs.ended(313)).toBe(true);
    expect(better.sent).toEqual([313]);
  });

  it("is not sent when it is lower than their best, or equal to it", () => {
    const tab = tabWith({ best: 312 });
    expect(tab.runs.ended(311)).toBe(false);
    expect(tab.runs.ended(312)).toBe(false);
    expect(tab.sent).toEqual([]);
  });

  it("is no best after a better one the instance has not answered yet", () => {
    const tab = tabWith();
    tab.runs.ended(312);
    expect(tab.runs.ended(200)).toBe(false);
    expect(tab.sent).toEqual([312]);
  });
});

describe("a run that ends while the connection is lost", () => {
  it("is held, the best of several, and sent once the tab has the room again", () => {
    const tab = tabWith({ best: 100, synced: false });
    expect(tab.runs.ended(200)).toBe(true);
    expect(tab.runs.ended(300)).toBe(true);
    expect(tab.runs.ended(250)).toBe(false);
    expect(tab.sent).toEqual([]);

    tab.synced = true;
    tab.runs.rejoined();

    expect(tab.sent).toEqual([300]);
  });

  it("is not sent when the member has done as well from another tab meanwhile", () => {
    const tab = tabWith({ synced: false });
    tab.runs.ended(300);

    tab.best = 300;
    tab.synced = true;
    tab.runs.rejoined();

    expect(tab.sent).toEqual([]);
  });

  it("is never sent as another member's, whose the browser has become meanwhile", () => {
    const tab = tabWith({ synced: false });
    tab.runs.ended(300);

    tab.member = "lia";
    tab.synced = true;
    tab.runs.rejoined();
    expect(tab.sent).toEqual([]);

    expect(tab.runs.ended(200)).toBe(true);
    expect(tab.sent).toEqual([200]);
  });

  it("is sent again when it went out on a connection that was dead already, until the room has it", () => {
    const tab = tabWith();
    tab.runs.ended(312);

    tab.runs.rejoined();
    expect(tab.sent).toEqual([312, 312]);

    tab.best = 312;
    tab.runs.rejoined();
    expect(tab.sent).toEqual([312, 312]);
  });
});
