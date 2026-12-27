// The runs of the dino game a tab tells the instance of, for the room's leaderboard: only
// those that beat its member's best in the room, as far as the tab knows.
//
// A run that ends while the connection is lost is held, for as long as the room is open,
// and goes once a new socket has brought the room. So does one sent on a socket that turns
// out to have been dead: the tab cannot tell, so each time the room arrives it sends its
// best run again if the room does not have it. The instance keeps only a new best, so one
// it had heard after all changes nothing.
//
// A run is only ever its own member's: the browser may have become another's by the time
// the connection is back, through an invite opened in another tab.

import type { LeaderboardRequest } from "../../shared/socket/index.ts";

/** The member the tab belongs to, and their score on the leaderboard as the tab has it, null for none. */
export interface Player {
  member: string;
  best: number | null;
}

export class LeaderboardRuns {
  /** The best run this tab has sent or holds, and whose it is; null until there is one. */
  private own: { member: string; score: number } | null = null;

  /**
   * `player` is null until the tab has had the room; `send` sends a request; `synced` says
   * whether the socket has brought the room's state, without which a run is held.
   */
  constructor(
    private readonly player: () => Player | null,
    private readonly send: (request: LeaderboardRequest) => void,
    private readonly synced: () => boolean,
  ) {}

  /**
   * A run ended by a crash with `score`, the points the game showed. Whether it is the
   * member's new best in the room, as far as this tab knows; one that is not goes nowhere.
   */
  ended(score: number): boolean {
    const player = this.player();
    if (!player || !beats(score, player.best) || (this.own?.member === player.member && score <= this.own.score)) return false;
    this.own = { member: player.member, score };
    if (this.synced()) this.send({ type: "ended", score });
    return true;
  }

  /** The socket has brought the whole room, the first time or again. */
  rejoined() {
    const player = this.player();
    if (this.own?.member !== player?.member) this.own = null;
    if (this.own && player && beats(this.own.score, player.best)) this.send({ type: "ended", score: this.own.score });
  }
}

function beats(score: number, best: number | null): boolean {
  return best === null || score > best;
}
