// The dino game's leaderboard: where it goes and how many lines it has at each size of the stage,
// which lines those are, and the lettering it is drawn in.

import { describe, expect, it } from "vitest";
import { boardFit, boardLines, LINE_CELLS, OVER_GAP, UNDER_GAP, type StageRoom } from "../src/app/lib/dino/board.ts";
import { ARROW, LETTERS, lettersOf, nameIn, OVER, pathOf, UNDER, type Letter } from "../src/app/lib/dino/lettering.ts";
import { en } from "../src/app/lib/i18n/en.ts";
import { ptBR } from "../src/app/lib/i18n/pt-BR.ts";

/** What the stage leaves inside it, beside the open bar, in a window this big, with eight on the leaderboard. */
const stage = (width: number, height: number, more: Partial<StageRoom> = {}): StageRoom => ({
  width: width - 316 - 8 - 24 - 8,
  height: height - 16 - 24 - 8,
  rem: 16,
  density: 1,
  keys: 61,
  shares: 0,
  narrow: false,
  count: 8,
  ...more,
});
/** On an upright phone this wide. */
const phone = (width: number, more: Partial<StageRoom> = {}) => boardFit({ ...stage(0, 0), width: width - 48, height: 90, narrow: true, ...more });
/** The panel with one share and "Watch everything". */
const ONE_SHARE = 105;
/** "Reconnecting…" takes this from the stage's height, and a strip about the usage budget this. */
const RECONNECTING = 72;
const STRIP = 48;

describe("where the leaderboard goes", () => {
  it("is over the game on a computer, in two columns of four from the fifth member on", () => {
    for (const [width, height] of [[1920, 953], [1366, 768], [1280, 720]] as const) {
      expect(boardFit(stage(width, height))).toMatchObject({ where: "over", lines: 8, rows: 4, cell: 2, atTop: false });
      expect(boardFit(stage(width, height, { count: 5 }))).toMatchObject({ lines: 8, rows: 4 });
      expect(boardFit(stage(width, height, { count: 4 }))).toMatchObject({ lines: 4, rows: 4, letters: 26 });
    }
  });

  it("gives up the dots of two columns first, then the second column, which has as many lines as the height over the game holds", () => {
    expect(boardFit(stage(1366, 768)).letters).toBe(26);
    expect(boardFit(stage(1280, 720)).letters).toBe(24);
    expect(boardFit(stage(1096, 720))).toMatchObject({ rows: 4, lines: 8, letters: 19 });
    expect(boardFit(stage(1095, 720))).toMatchObject({ rows: 5, lines: 5, letters: 26 });
    expect(boardFit(stage(1024, 700))).toMatchObject({ where: "over", rows: 5, lines: 5 });
    expect(boardFit(stage(1024, 1000))).toMatchObject({ rows: 8, lines: 8 });
  });

  it("fits in the stage with every column's arrow, at any size, density and font", () => {
    for (let width = 340; width <= 1600; width += 7)
      for (const rem of [12, 16, 20, 24, 32])
        for (const density of [1, 1.1, 1.25, 1.5, 1.75, 2, 2.625])
          for (const narrow of [false, true]) {
            const room = { ...stage(0, 900), width: narrow ? width - 68 : width, rem, density, narrow };
            const fit = boardFit(room);
            const columns = fit.lines > fit.rows ? 2 : 1;
            const cells = columns * (fit.letters * 8 - 1) + (columns - 1) * 36 + fit.before + fit.after;
            expect(cells * fit.cell, JSON.stringify(room)).toBeLessThanOrEqual(Math.min(1200, room.width) + 0.01);
            expect(fit.letters).toBeGreaterThanOrEqual(15);
          }
  });

  it("gives up lines, then all of them, to what else is at the stage's top", () => {
    const over = (more: Partial<StageRoom>, taken = 0) => {
      const room = stage(1366, 768, more);
      const fit = boardFit({ ...room, height: room.height - taken });
      // What is left over it once it is there: it never goes past the stage's top.
      const spare = room.height - taken - room.width / 4;
      const above = Math.min(spare * 0.4, spare - 32 - 61 - 8 - (room.shares ? 24 + room.shares : 0));
      expect(above - (fit.rows ? OVER_GAP + fit.rows * 28 : 0)).toBeGreaterThanOrEqual(Math.min(0, above) - 0.5);
      return fit;
    };
    expect(over({}, RECONNECTING)).toMatchObject({ where: "over", rows: 4 });
    expect(over({}, RECONNECTING + STRIP)).toMatchObject({ where: "over", rows: 3, lines: 6 });
    // A shares' panel so tall that the game gives way upwards.
    expect(over({ shares: ONE_SHARE })).toMatchObject({ rows: 4 });
    expect(over({ shares: 240 })).toMatchObject({ rows: 2, lines: 4 });
    expect(over({ shares: 300 })).toMatchObject({ where: null, lines: 0 });
    expect(over({ shares: 900 })).toMatchObject({ where: null, lines: 0 });
    expect(boardFit(stage(1366, 400))).toMatchObject({ where: null, lines: 0, atTop: false });
  });

  it("is up to five lines under the keys on an upright phone, whatever the stage's height, with fewer dots on a narrower one", () => {
    expect(phone(390)).toMatchObject({ where: "under", lines: 5, rows: 5, letters: 19, line: 26, atTop: false });
    expect(phone(390, { shares: 400 })).toMatchObject({ where: "under", lines: 5 });
    expect(phone(360).letters).toBe(18);
    expect(phone(320).letters).toBe(15);
  });

  it("has lines of 28px, or of 13 cells where the screen's pixels make them larger, which can cost one", () => {
    const at = (width: number, height: number, density: number) => boardFit(stage(width, height, { density }));
    for (const density of [1, 1.5, 2]) expect(at(1366, 768, density).line).toBe(28);
    expect(at(1366, 768, 1.25).line).toBeCloseTo(31.2, 6);
    expect(phone(390, { density: 1.25 }).line).toBeCloseTo(31.2, 6);
    for (const rem of [12, 16, 20, 24, 32])
      for (const density of [0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.625])
        for (const narrow of [false, true]) {
          const { line, cell } = boardFit(stage(1366, 768, { rem, density, narrow }));
          expect(line / cell, `${rem}px at ${density}x`).toBeGreaterThanOrEqual(LINE_CELLS - 1e-9);
        }
    // Common windows at 1.25x: the last has just room for four at 28px.
    expect([at(1536, 730, 1.25).rows, at(1536, 650, 1.25).rows, at(1366, 650, 1.25).rows]).toEqual([4, 3, 3]);
    expect(at(1366, 650, 1).rows).toBe(4);
  });

  it("stays on the stage with a larger browser font, whose gaps and keys are larger too", () => {
    for (const rem of [20, 32])
      for (let width = 640; width <= 1920; width += 16)
        for (let height = 300; height <= 1000; height += 10)
          for (const shares of [0, (ONE_SHARE * rem) / 16]) {
            const room = stage(width, height, { rem, keys: (61 * rem) / 16, shares });
            const fit = boardFit(room);
            const spare = Math.max(0, room.height - Math.min(1200, room.width) / 4);
            const lines = fit.rows * fit.line;
            // As the page lays it out: 2rem over the keys, 1.5rem between what is under them, 0.5rem at the end.
            const under = 2 * rem + room.keys + (shares ? 1.5 * rem + shares : 0) + 0.5 * rem;
            const name = JSON.stringify({ width, height, rem, shares });
            if (fit.where === "under") expect(under + 1.5 * rem + UNDER_GAP + lines, name).toBeLessThanOrEqual(spare + 0.5);
            if (fit.where === "over") expect(Math.min(spare * 0.4, spare - under) - OVER_GAP - lines, name).toBeGreaterThanOrEqual(-0.5);
          }
  });

  it("is under the keys on a phone held sideways, the game at the top, and gives way to a share there", () => {
    expect(boardFit(stage(750, 342))).toMatchObject({ where: "under", lines: 2, rows: 2, atTop: true });
    expect(boardFit(stage(750, 342, { shares: ONE_SHARE }))).toMatchObject({ where: null, lines: 0, atTop: true });
  });

  it("starts the game at the top only where it did before the leaderboard went over it, with a larger font too", () => {
    expect(boardFit(stage(1024, 600)).atTop).toBe(false);
    expect(boardFit(stage(1024, 590)).atTop).toBe(true);
    expect(boardFit(stage(1024, 880, { rem: 32, keys: 122 })).atTop).toBe(false);
    expect(boardFit(stage(1024, 870, { rem: 32, keys: 122 })).atTop).toBe(true);
    expect(boardFit(stage(1366, 768, { width: 912, height: 300 })).atTop).toBe(false);
    expect(boardFit(stage(1366, 768, { width: 911, height: 300 })).atTop).toBe(true);
  });

  it("has cells of a whole number of the screen's pixels, which grow with the browser's font", () => {
    const pixels = (more: Partial<StageRoom>) => {
      const room = stage(1920, 953, more);
      return Number((boardFit(room).cell * room.density).toFixed(6));
    };
    expect([1, 1.25, 1.5, 2, 2.625].map((density) => pixels({ density }))).toEqual([2, 3, 3, 4, 5]);
    expect([12, 20, 24, 32].map((rem) => pixels({ rem }))).toEqual([2, 3, 3, 4]);
    // On a phone with a font twice as large they stop growing where a short name would not fit.
    expect(phone(390, { rem: 32, density: 2 })).toMatchObject({ letters: 15, cell: 2.5 });
    expect(boardFit(stage(1366, 768, { rem: 20 })).rows).toBeLessThanOrEqual(4);
  });
});

describe("which lines show", () => {
  const entries = ["ana", "bia", "caio", "duda", "edu", "fe", "gabi", "hugo"].map((member, i) => ({ member, name: member, score: 800 - i * 100 }));
  const shown = (you: string | null, most: number) => boardLines(entries, you, most).map((line) => `${line.place} ${line.member}`);

  it("is all of them when they fit", () => {
    expect(shown("hugo", 8)).toHaveLength(8);
    expect(shown("hugo", 10).at(-1)).toBe("8 hugo");
  });

  it("is the top ones, and yours last with its real place", () => {
    expect(shown("bia", 4)).toEqual(["1 ana", "2 bia", "3 caio", "4 duda"]);
    expect(shown("duda", 4)).toEqual(["1 ana", "2 bia", "3 caio", "4 duda"]);
    expect(shown("gabi", 4)).toEqual(["1 ana", "2 bia", "3 caio", "7 gabi"]);
    expect(shown("gabi", 1)).toEqual(["7 gabi"]);
  });

  it("is the top ones for a member who has none, and none where there is no room", () => {
    expect(shown(null, 3)).toEqual(["1 ana", "2 bia", "3 caio"]);
    expect(shown("zeca", 3)).toEqual(["1 ana", "2 bia", "3 caio"]);
    expect(shown("ana", 0)).toEqual([]);
    expect(shown("hugo", 0)).toEqual([]);
  });
});

/** A letter's filled cells, as "x,y". */
const cells = (letter: Letter) => letter.flatMap(([x, y, length]) => Array.from({ length }, (_, i) => `${x + i},${y}`));
const outside = (letter: Letter) => letter.filter(([, y]) => y < 0 || y > 6);

describe("the lettering", () => {
  it("has every letter 7 by 7, each unlike the others, and an arrow as tall", () => {
    for (const [char, rows] of Object.entries(LETTERS)) {
      expect(rows.split(" ").map((row) => row.length), char).toEqual([7, 7, 7, 7, 7, 7, 7]);
      expect(rows, char).toMatch(/^[.# ]+$/);
    }
    const same = Object.values(LETTERS).filter((rows, i, all) => all.indexOf(rows) !== i);
    expect(same, "only Đ and Ð look the same").toEqual([LETTERS["Ð"]]);
    expect(new Set(ARROW.map(([, y]) => y)).size).toBe(7);
  });

  it("draws the digits, the alphabet in capitals and the punctuation of a keyboard", () => {
    const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("");
    expect(lettersOf(ascii)).toHaveLength(95);
    expect(lettersOf("Marta")).toEqual(lettersOf("MARTA"));
    expect(lettersOf("O’Neil “Zé” — ok…")).toHaveLength(17);
  });

  it("draws every letter of the European alphabets and of Vietnamese, with each of its marks", () => {
    const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i));
    // Not × and ÷, nor ĸ, which has no capital.
    const letters = [...range(0xc0, 0x17f), ...range(0x1ea0, 0x1ef9), ..."ǍǎǪǫȀȁȂȃȘșȚțƏəƠơƯư"].filter((char) => !"×÷ĸ".includes(char));
    for (const char of letters) {
      const drawn = lettersOf(char);
      expect(drawn, char).not.toBeNull();
      const marks = [...char.toUpperCase().normalize("NFD")].filter((one) => one in OVER || one in UNDER);
      const base = lettersOf(char.toUpperCase().normalize("NFD").replace(/\p{M}/gu, ""))!;
      const added = cells(drawn![0]!).length - cells(base[0]!).length;
      expect(added, char).toBe(marks.flatMap((one) => cells((OVER[one] ?? UNDER[one])!)).length);
      // No mark lies on another or on its letter, nor reaches a letter of the line above or below.
      // It may reach a mark there: see the next test.
      expect(new Set(cells(drawn![0]!)).size, char).toBe(cells(drawn![0]!).length);
      for (const [, y] of drawn![0]!) expect(y > 6 - LINE_CELLS && y < LINE_CELLS, char).toBe(true);
    }
    expect(outside(lettersOf("ã")![0]!)).toHaveLength(OVER["\u0303"]!.length);
    // Typed as one character or as two, it is one letter.
    expect(lettersOf("Joa\u0303o")).toEqual(lettersOf("João"));
    expect(lettersOf("Straße")).toHaveLength(7);
  });

  it("keeps a mark clear of those under the letter right above it, but for a ring or a hook, which share a row with some", () => {
    const meets = (over: string, under: string) => {
      const above = new Set(cells(UNDER[under]!.map(([x, y, length]) => [x, y - LINE_CELLS, length] as const)));
      return cells(OVER[over]!).filter((cell) => above.has(cell));
    };
    for (const over of Object.keys(OVER))
      for (const under of Object.keys(UNDER)) {
        const rows = new Set(meets(over, under).map((cell) => cell.split(",")[1]));
        expect(rows.size, `A${over} under A${under}`).toBeLessThanOrEqual("\u0309\u030A".includes(over) ? 1 : 0);
      }
  });

  it("draws none of a name with more marks on a letter than its line has room for", () => {
    expect(lettersOf("Nguyễn Ẩ")).toHaveLength(8);
    for (const name of [`A${"\u0301".repeat(39)}`, `Z${"\u0301".repeat(7)}`, "A\u0301\u0301\u0301", "ẨA\u0309\u0309\u0309"]) {
      expect(lettersOf(name)).toBeNull();
      expect(nameIn(name, 9)).toBeNull();
    }
  });

  it("draws none of a name with anything it does not have", () => {
    for (const name of ["Владимир", "山田太郎", "محمد", "Zé 🦖", "a\u20DD", "\u0301a", "constructor\u200D", "\uD800"]) expect(lettersOf(name), name).toBeNull();
    expect(nameIn("Владимир", 9)).toBeNull();
  });

  it("cuts a name to its place, with an ellipsis", () => {
    expect(nameIn("Marta", 5)).toEqual({ letters: lettersOf("MARTA"), cut: false });
    expect(nameIn("Constança", 5)).toEqual({ letters: lettersOf("CONS…"), cut: true });
    expect(nameIn("Ana Clara", 5)).toEqual({ letters: lettersOf("ANA…"), cut: true });
    expect(nameIn("A".repeat(40), 16)!.letters).toHaveLength(16);
    expect(nameIn("", 16)).toEqual({ letters: [], cut: false });
    expect(nameIn("Ana", 1)).toEqual({ letters: lettersOf("…"), cut: true });
  });

  it("draws a run of cells as one shape, a letter every 8 cells", () => {
    expect(pathOf(lettersOf("-_")!, 2)).toBe("M17 3h5v1h-5zM24 6h7v1h-7z");
    expect(pathOf([], 3)).toBe("");
  });

  it("has every place, in English and Portuguese", () => {
    const { place } = en.room.stage.dino;
    expect([1, 2, 3, 4, 10, 11, 12, 13, 21, 22, 23, 24, 101, 111].map(place)).toEqual([
      "1st", "2nd", "3rd", "4th", "10th", "11th", "12th", "13th", "21st", "22nd", "23rd", "24th", "101st", "111th",
    ]);
    expect([1, 21].map(ptBR.room.stage.dino.place)).toEqual(["1º", "21º"]);
    for (const words of [en, ptBR]) expect(lettersOf(words.room.stage.dino.place(12))).not.toBeNull();
  });
});
