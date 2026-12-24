// The leaderboard beside the dino game: which form it takes in the room the game leaves on the
// stage, and which of its lines show there.

/** A member's line: their best run in this room. In the leaderboard's order, first place first. */
export interface BoardEntry {
  member: string;
  name: string;
  score: number;
}

export interface BoardLine extends BoardEntry {
  place: number;
  /** Places are left out between this line and the one before it. */
  apart: boolean;
}

/** In pixels, as they stand on the stage. */
export interface StageRoom {
  width: number;
  height: number;
  /** The root's font size: the lines grow with it. */
  rem: number;
  /** The game's keys, with what each does. */
  keys: number;
  /** The panel of shares under them, 0 while there is none. */
  shares: number;
  /** The window is under 40rem: the stage is as tall as what it holds, and the page scrolls. */
  narrow: boolean;
}

/**
 * "beside" the keys; "under" them, as a list; or there, where that is too short for a list, in
 * "pairs", two by two, with no heading over them but under a share to watch.
 */
export type BoardForm = "beside" | "under" | "pairs";

export interface BoardFit {
  /** Null where there is no room for any of it. */
  form: BoardForm | null;
  /** The most lines that fit. */
  lines: number;
  /** The most that fit with a gap over the last. */
  linesApart: number;
  /** The heading is seen, not only heard. */
  headed: boolean;
  /** The game starts at the stage's top, as nothing would fit under it from its usual place. */
  atTop: boolean;
}

/** The game's widest: twice its own 600 by 150. */
const GAME_WIDTH = 1200;
/** The game keeps this much of the height it leaves under it, the rest over it (`StageGame.svelte`). */
const UNDER = 3 / 5;
/** Over the keys, between them and what comes under them, and under the last of it. */
const KEYS_TOP = 32;
const BETWEEN = 24;
const FOOT = 8;
// In rem, as `Leaderboard.svelte` draws them.
const LINE = 1.625;
/** The heading, and the gap under it. */
const HEADING = 1.1875 + 0.5;
/** Over the heading of pairs under the shares' panel, in pixels, and the heading with the gap under it there. */
const BETWEEN_HEADED = 12;
const HEADING_CLOSE = 1.1875 + 0.25;
/** The gap over a line that is set apart. */
const APART = 0.5;
/** The keys, 22rem, with the list's least, 15rem, and 2.5rem between at either side, so they stay in the middle. */
const BESIDE_WIDTH = 22 + 2 * (15 + 2.5);
const MOST_BESIDE = 10;
const MOST_UNDER = 5;
/** Fewer than these under the heading read worse than pairs without it. */
const LEAST_UNDER = 3;

export function boardFit({ width, height, rem, keys, shares, narrow }: StageRoom): BoardFit {
  const lines = (room: number, most: number) => Math.max(0, Math.min(most, Math.floor(room / rem / LINE + 0.01)));
  const spare = Math.max(0, height - Math.min(GAME_WIDTH, width) / 4);

  if (!narrow && width >= BESIDE_WIDTH * rem) {
    const room = spare * UNDER - KEYS_TOP - HEADING * rem - FOOT;
    // One always fits: it is no taller than the keys it is beside.
    const fits = (room: number) => Math.max(1, lines(room, MOST_BESIDE));
    return { form: "beside", lines: fits(room), linesApart: fits(room - APART * rem), headed: true, atTop: false };
  }
  if (narrow) return { form: "under", lines: MOST_UNDER, linesApart: MOST_UNDER, headed: true, atTop: false };

  // Whether it starts at the top holds with a share live or not, so one that comes does not move it.
  const taken = KEYS_TOP + keys + BETWEEN + FOOT;
  const atTop = spare * UNDER - taken < (HEADING + LEAST_UNDER * LINE) * rem;
  const room = (atTop ? spare : spare * UNDER) - taken - (shares ? shares + BETWEEN : 0);
  const listed = lines(room - HEADING * rem, MOST_UNDER);
  if (listed >= LEAST_UNDER) {
    return { form: "under", lines: listed, linesApart: lines(room - (HEADING + APART) * rem, MOST_UNDER), headed: true, atTop };
  }
  // Two by two, there is no gap: the lines stay level.
  const rows = lines(room, 2);
  // Under the shares' panel they could pass for more of it, so there the heading shows if it fits.
  const headed = shares > 0 && rows > 0 && lines(room + BETWEEN - BETWEEN_HEADED - HEADING_CLOSE * rem, 2) >= rows;
  return { form: rows > 0 ? "pairs" : null, lines: 2 * rows, linesApart: 2 * rows, headed, atTop };
}

/**
 * The lines that show where at most `fit.lines` do: the top ones, and, when `you` are not among
 * them, your own with its real place as the last.
 */
export function boardLines(entries: readonly BoardEntry[], you: string | null, fit: Pick<BoardFit, "lines" | "linesApart">): BoardLine[] {
  if (fit.lines === 0) return [];
  const all = entries.map((entry, i) => ({ ...entry, place: i + 1, apart: false }));
  const yours = all.findIndex((entry) => entry.member === you);
  if (all.length <= fit.lines || yours < fit.lines) return all.slice(0, fit.lines);
  const top = all.slice(0, Math.max(0, fit.linesApart - 1));
  return [...top, { ...all[yours]!, apart: top.length > 0 && yours > top.length }];
}
