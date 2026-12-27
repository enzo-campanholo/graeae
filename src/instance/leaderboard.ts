// The dino game's leaderboard: each member's best run in each room, kept in the
// `leaderboard` table. The score of a member who loses access to a room stays there unseen,
// for when access is given back; removing a member from the instance deletes theirs with
// them, by the table's own rule (`0011-leaderboard.sql`). What a tab may say of a run, and
// what the room hears, is in `src/shared/socket/leaderboard.ts`.

import { ranked, type LeaderboardEntry } from "../shared/socket/leaderboard.ts";

interface Row extends Record<string, SqlStorageValue> {
  member_id: string;
  score: number;
  reached_at: number;
}

export class Leaderboard {
  constructor(private readonly sql: SqlStorage) {}

  /** The leaderboard of the room at `address`, whose `members` are those with access to it, first place first. */
  of(address: string, members: readonly { id: string }[]): LeaderboardEntry[] {
    const withAccess = new Set(members.map((member) => member.id));
    return ranked(this.rows(address).filter((entry) => withAccess.has(entry.member)));
  }

  /** `member`'s best in the room at `address`, or null when no run of theirs has counted there. */
  best(address: string, member: string): LeaderboardEntry | null {
    return this.rows(address).find((entry) => entry.member === member) ?? null;
  }

  /**
   * A run of `member`'s in the room at `address` ended with `score`. Their new entry when
   * that is a new best. Null, and nothing written, when it is not: an equal score keeps the
   * time it was first reached.
   */
  ended(address: string, member: string, score: number): LeaderboardEntry | null {
    const row = this.sql
      .exec<Row>(
        `INSERT INTO leaderboard (room_address, member_id, score, reached_at) VALUES (?, ?, ?, ?)
         ON CONFLICT DO UPDATE SET score = excluded.score, reached_at = excluded.reached_at
           WHERE excluded.score > score
         RETURNING member_id, score, reached_at`,
        address,
        member,
        score,
        Date.now(),
      )
      .toArray()[0];
    return row ? toEntry(row) : null;
  }

  /** Every member's best in the room at `address`, whether or not they have access to it now. */
  private rows(address: string): LeaderboardEntry[] {
    return this.sql
      .exec<Row>("SELECT member_id, score, reached_at FROM leaderboard WHERE room_address = ?", address)
      .toArray()
      .map(toEntry);
  }
}

function toEntry(row: Row): LeaderboardEntry {
  return { member: row.member_id, score: row.score, reachedAt: row.reached_at };
}
