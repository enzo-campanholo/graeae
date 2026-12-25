// The leaderboard of the dino game: where it goes in the room the game leaves on the stage, how
// large its cells are, how many lines it has, and which.

import { PITCH } from "./lettering.ts";

/** A member's line: their best run in this room. In the leaderboard's order, first place first. */
export interface BoardEntry {
  member: string;
  name: string;
  score: number;
}

export interface BoardLine extends BoardEntry {
  place: number;
}

/** In pixels, as they stand on the stage: what is over its shares' area, or inset in it, is not in them. */
export interface StageRoom {
  width: number;
  height: number;
  /** The root's font size: the lettering grows with it. */
  rem: number;
  /** The screen's pixels in one of the page's. */
  density: number;
  /** The game's keys, with what each does. */
  keys: number;
  /** The panel of shares under them, 0 while there is none. */
  shares: number;
  /** The window is under 40rem: the stage is as tall as what it holds, and the page scrolls. */
  narrow: boolean;
  /** How many members have a line. */
  count: number;
}

export interface BoardFit {
  /** Over the game, or under its keys and the shares; null where there is no room for any of it. */
  where: "over" | "under" | null;
  /** The most lines that show, and how many of them a column has. */
  lines: number;
  rows: number;
  /** A cell's side in pixels: a whole number of the screen's own, so that all are even and sharp. */
  cell: number;
  /** The letters a line is long, from its place to its score. */
  letters: number;
  /** How far out of its column your arrow hangs, in cells, and what is clear before and after the columns for it. */
  hang: number;
  before: number;
  after: number;
  /** A line's height, in pixels. */
  line: number;
  /** The game starts at the stage's top, as too little would fit under it from its usual place. */
  atTop: boolean;
}

/** The game's widest: twice its own 600 by 150. */
const GAME_WIDTH = 1200;
/** The game keeps this much of the height it leaves over it, the rest under it (`StageGame.svelte`). */
const OVER = 2 / 5;
/** Between the last line and the game under it. */
export const OVER_GAP = 28;
/** Over the keys, between them and what comes under them, and under the last of it. In rem, as the page has them. */
const KEYS_TOP = 2;
const BETWEEN = 1.5;
const FOOT = 0.5;
/** Over the leaderboard under the keys, besides `BETWEEN`. In pixels. */
export const UNDER_GAP = 4;

/**
 * Where the game starts at the stage's top (a phone held sideways): a stage narrower than this,
 * with less than this besides the keys under the game were it in its usual place. In rem, and
 * the pixels of the gaps, which do not grow here, so a larger font does not send it up sooner.
 */
const TOP_WIDTH = 57;
const TOP_UNDER = 6.5625;
const TOP_GAPS = 64;

/** A cell, in rem: 2px. */
const CELL = 1 / 8;
/** A line's height, in a window 40rem wide or more, and under that. In rem. */
const LINE = 1.75;
const LINE_NARROW = 1.625;
/**
 * A line's least height, in cells, for where they are rounded up (31.2px at 1.25x). No mark then
 * reaches a letter of the line above or below. Nor does one reach another between two lines,
 * except right under a letter with a mark under it (a cedilla, a dot): there a ring or a hook
 * shares a row with it, and the marks of a letter with two over it share up to three.
 */
export const LINE_CELLS = 13;
/** The letters of a line, in a window 40rem wide or more, and under that. */
const LETTERS = 26;
const LETTERS_NARROW = 19;
/** With fewer in each, two columns are one; with fewer in one, its cells are smaller. */
const LEAST_IN_TWO = 19;
const LEAST = 15;
/** Between two columns, in cells: your arrow hangs in it. */
export const COLUMN_GAP = 36;

/** A column's rows, from which on there is a second, and the most in one where two do not fit. */
const ROWS = 4;
const MOST_OVER = 8;
const MOST_UNDER = 5;

export function boardFit({ width, height, rem, density, keys, shares, narrow, count }: StageRoom): BoardFit {
  const across = Math.min(GAME_WIDTH, width);
  // An upright phone has no margin to spare: there the arrow hangs closer, and is not balanced at the other end.
  const arrow = narrow ? { hang: 12, before: 11, after: 1 } : { hang: 16, before: 16, after: 16 };
  const most = narrow ? LETTERS_NARROW : LETTERS;
  /** The letters each of `columns` has with a cell `size` of the screen's pixels. */
  const lettersIn = (columns: number, size: number) => {
    const cells = (across * density) / size - arrow.before - arrow.after - (columns - 1) * COLUMN_GAP;
    return Math.min(most, Math.floor((cells / columns + 1) / PITCH));
  };
  let size = Math.max(1, Math.round(CELL * rem * density));
  while (size > 1 && lettersIn(1, size) < LEAST) size--;
  const cell = size / density;
  const line = Math.max((narrow ? LINE_NARROW : LINE) * rem, LINE_CELLS * cell);
  const linesIn = (room: number, most: number) => Math.max(0, Math.min(most, Math.floor(room / line + 0.01)));
  const one = { cell, letters: Math.max(0, lettersIn(1, size)), ...arrow, line };

  const spare = Math.max(0, height - across / 4);
  const between = BETWEEN * rem;
  const below = (KEYS_TOP + FOOT) * rem + keys + (shares ? between + shares : 0);
  if (narrow) return { ...one, where: "under", lines: MOST_UNDER, rows: MOST_UNDER, atTop: false };

  // Whether it starts at the top holds with a share live or not, so one that comes does not move it.
  if (width < TOP_WIDTH * rem && spare * (1 - OVER) - keys < TOP_UNDER * rem + TOP_GAPS) {
    const rows = linesIn(spare - below - between - UNDER_GAP, MOST_UNDER);
    return { ...one, where: rows ? "under" : null, lines: rows, rows, atTop: true };
  }
  // The game gives way upwards to what is under it, down to the stage's top.
  const room = Math.min(spare * OVER, spare - below) - OVER_GAP;
  const letters = lettersIn(2, size);
  const rows = linesIn(room, letters >= LEAST_IN_TWO ? ROWS : MOST_OVER);
  if (letters < LEAST_IN_TWO || count <= rows) return { ...one, where: rows ? "over" : null, lines: rows, rows, atTop: false };
  return { ...one, letters, where: rows ? "over" : null, lines: 2 * rows, rows, atTop: false };
}

/**
 * The lines that show where at most `most` do: the top ones, and, when `you` are not among them,
 * your own as the last, with its real place.
 */
export function boardLines(entries: readonly BoardEntry[], you: string | null, most: number): BoardLine[] {
  const all = entries.map((entry, i) => ({ ...entry, place: i + 1 }));
  const yours = all.findIndex((entry) => entry.member === you);
  if (most === 0 || yours < most) return all.slice(0, most);
  return [...all.slice(0, most - 1), all[yours]!];
}
