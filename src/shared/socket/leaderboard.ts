// The leaderboard area: the dino game's best run of each member with access to the room.
//
// A tab says each time a run of its member's ends by a crash that may be their best here,
// with the points the game showed. The instance takes the tab's word for the score: it
// checks only that it is one the game can show, and that the member may be in the room.
// A run that is not a new best changes nothing and is not answered. A new best reaches
// every tab in the room, the one that sent it included.
//
// A member who loses access to the room leaves the leaderboard with the people area's
// `removed`, with no change of its own here (`applyMessage`).

import { unknownChange } from "./area.ts";

/** One member's line: their best run in this room. Their name is in the people area. */
export interface LeaderboardEntry {
  member: string;
  /** The points the game showed as the run ended. */
  score: number;
  /** When the instance heard of the run, in milliseconds since the epoch. */
  reachedAt: number;
}

export interface LeaderboardState {
  /** One entry for each member with access to the room who has a best here, in `ranked` order. */
  entries: LeaderboardEntry[];
}

export type LeaderboardChange =
  /**
   * A member's best here is now this: a new one, or the one they had when their access to
   * the room was taken away, now given back.
   */
  { type: "best"; entry: LeaderboardEntry };

export type LeaderboardRequest =
  /** A run ended by a crash with this score. */
  { type: "ended"; score: number };

/** The most points the game can show: its score has five digits, and grows to six once. */
const SCORE_MAX = 999_999;

/** Whether `value` is a score the game can show: a whole number of points, not negative. */
export function isScore(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= SCORE_MAX;
}

/**
 * `entries` as a leaderboard lists them, first place first: the highest score, and of equal
 * ones the one reached first. Two reached in the same millisecond go by member, so that the
 * instance and every tab agree.
 */
export function ranked(entries: readonly LeaderboardEntry[]): LeaderboardEntry[] {
  return entries.toSorted((a, b) => b.score - a.score || a.reachedAt - b.reachedAt || (a.member < b.member ? -1 : 1));
}

/** The leaderboard without `member`, who has lost access to the room (the people area's `removed`). */
export function withoutMember(state: LeaderboardState, member: string): LeaderboardState {
  return { entries: state.entries.filter((entry) => entry.member !== member) };
}

export function applyLeaderboard(state: LeaderboardState, change: LeaderboardChange): LeaderboardState {
  switch (change.type) {
    case "best":
      return { entries: ranked([...withoutMember(state, change.entry.member).entries, change.entry]) };
    default:
      // A union of one kind does not narrow to `never`, but its `type` does.
      return unknownChange(state, change.type);
  }
}
