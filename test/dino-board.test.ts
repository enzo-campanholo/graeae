// The leaderboard beside the dino game: the form it takes at each size of the stage, and the
// lines it shows when they do not all fit.

import { describe, expect, it } from "vitest";
import { boardFit, boardLines, type StageRoom } from "../src/app/lib/dino/board.ts";

/** What the stage leaves inside it, beside the open bar, in a window this big. */
const beside = (width: number, height: number, more: Partial<StageRoom> = {}): StageRoom => ({
  width: width - 316 - 8 - 24 - 8,
  height: height - 16 - 24 - 8,
  rem: 16,
  keys: 61,
  shares: 0,
  narrow: false,
  ...more,
});
/** The panel with one share and "Watch everything". */
const ONE_SHARE = 105;

describe("where the leaderboard goes", () => {
  it("is beside the keys on a desktop, a share live or not", () => {
    expect(boardFit(beside(1920, 953))).toMatchObject({ form: "beside", lines: 10, atTop: false });
    expect(boardFit(beside(1366, 768))).toMatchObject({ form: "beside", lines: 8, atTop: false });
    expect(boardFit(beside(1366, 768, { shares: ONE_SHARE }))).toMatchObject({ form: "beside", lines: 8 });
  });

  it("keeps a line beside the keys in a window too short for more", () => {
    expect(boardFit(beside(1366, 400))).toMatchObject({ form: "beside", lines: 1, linesApart: 1 });
  });

  it("is under the keys where the stage is too narrow, and in pairs where a share leaves too little for a list", () => {
    expect(boardFit(beside(1024, 700))).toMatchObject({ form: "under", lines: 5, headed: true, atTop: false });
    expect(boardFit(beside(1024, 700, { shares: ONE_SHARE }))).toMatchObject({ form: "pairs", lines: 2, atTop: false });
  });

  it("keeps the keys in the middle: it is beside them from 57rem inside, as at 1280 wide", () => {
    expect(boardFit(beside(1366, 768, { width: 912 })).form).toBe("beside");
    expect(boardFit(beside(1366, 768, { width: 911 })).form).toBe("under");
  });

  it("has its heading over pairs only under a share, and only where that fits as well", () => {
    expect(boardFit(beside(1024, 700, { shares: ONE_SHARE }))).toMatchObject({ lines: 2, headed: true });
    expect(boardFit(beside(1024, 690, { shares: ONE_SHARE }))).toMatchObject({ lines: 2, headed: false });
    expect(boardFit(beside(750, 342))).toMatchObject({ lines: 4, headed: false });
  });

  it("is five lines on an upright phone, whatever the stage's height", () => {
    expect(boardFit({ width: 342, height: 90, rem: 16, keys: 61, shares: 0, narrow: true })).toMatchObject({ form: "under", lines: 5, atTop: false });
  });

  it("is in pairs on a phone held sideways, the game at the top, and gives way to a share there", () => {
    expect(boardFit(beside(750, 342))).toMatchObject({ form: "pairs", lines: 4, atTop: true });
    expect(boardFit(beside(750, 342, { shares: ONE_SHARE }))).toMatchObject({ form: null, lines: 0, atTop: true });
  });

  it("shows fewer lines as the browser's font grows", () => {
    expect(boardFit(beside(1366, 768, { rem: 17 })).lines).toBeLessThan(8);
  });
});

describe("which lines show", () => {
  const entries = ["ana", "bia", "caio", "duda", "edu", "fe", "gabi", "hugo"].map((member, i) => ({ member, name: member, score: 800 - i * 100 }));
  const shown = (you: string | null, lines: number, linesApart = lines) =>
    boardLines(entries, you, { lines, linesApart }).map((line) => `${line.apart ? "… " : ""}${line.place} ${line.member}`);

  it("is all of them when they fit", () => {
    expect(shown("hugo", 8)).toHaveLength(8);
    expect(shown("hugo", 8).at(-1)).toBe("8 hugo");
  });

  it("is the top ones, and yours last with its real place, set apart", () => {
    expect(shown("bia", 4)).toEqual(["1 ana", "2 bia", "3 caio", "4 duda"]);
    expect(shown("duda", 4)).toEqual(["1 ana", "2 bia", "3 caio", "4 duda"]);
    expect(shown("gabi", 4)).toEqual(["1 ana", "2 bia", "3 caio", "… 7 gabi"]);
    expect(shown("edu", 4)).toEqual(["1 ana", "2 bia", "3 caio", "… 5 edu"]);
  });

  it("gives up a line where the gap over yours does not fit", () => {
    expect(shown("hugo", 5, 4)).toEqual(["1 ana", "2 bia", "3 caio", "… 8 hugo"]);
  });

  it("is yours alone where one fits, with nothing to be apart from", () => {
    expect(shown("gabi", 1)).toEqual(["7 gabi"]);
    expect(shown("ana", 1)).toEqual(["1 ana"]);
  });

  it("is the top ones for a member who has none", () => {
    expect(shown(null, 3)).toEqual(["1 ana", "2 bia", "3 caio"]);
    expect(shown("zeca", 3)).toEqual(["1 ana", "2 bia", "3 caio"]);
  });

  it("is none where there is no room", () => {
    expect(shown("ana", 0)).toEqual([]);
    expect(shown("hugo", 0)).toEqual([]);
  });
});
