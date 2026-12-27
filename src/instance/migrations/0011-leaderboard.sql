-- The dino game's leaderboard: each member's best run in each room, and when it was
-- reached, which puts the first to reach a score above whoever equals it later.
--
-- A member who loses access to a room keeps their row, so access given back brings their
-- score back with it. Removing the member from the instance deletes their rows.
--
-- WITHOUT ROWID keeps the primary key as the table itself, not as an index beside it, so
-- a new best writes one row, not two (ADR 0004).
CREATE TABLE leaderboard (
  room_address TEXT NOT NULL REFERENCES room (address),
  member_id TEXT NOT NULL REFERENCES member (id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  reached_at INTEGER NOT NULL,
  PRIMARY KEY (room_address, member_id)
) WITHOUT ROWID;
