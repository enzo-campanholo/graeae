// The runs of the dino game a tab tells the instance of, for the room's leaderboard: only
// those that beat its member's best in the room, as far as the tab knows.
//
// A run that ends while the connection is lost is held, for as long as the page is open,
// and goes once a new socket has brought the room. So does one sent on a socket that turns
// out to have been dead: the tab cannot tell, so each time the room arrives it sends its
// best run again if the room does not have it. The instance keeps only a new best, so one
// it had heard after all changes nothing.

import type { LeaderboardRequest } from "../../shared/socket/index.ts";

export class LeaderboardRuns {
  /** The best run this tab has sent or holds; null until there is one. */
  private own: number | null = null;

  /**
   * `best` is the member's score on the leaderboard as the tab has it, null for none;
   * `send` sends a request; `synced` says whether the socket has brought the room's state,
   * without which a run is held.
   */
  constructor(
    private readonly best: () => number | null,
    private readonly send: (request: LeaderboardRequest) => void,
    private readonly synced: () => boolean,
  ) {}

  /**
   * A run ended by a crash with `score`, the points the game showed. Whether it is the
   * member's new best in the room, as far as this tab knows; one that is not goes nowhere.
   */
  ended(score: number): boolean {
    if (!beats(score, this.best()) || !beats(score, this.own)) return false;
    this.own = score;
    if (this.synced()) this.send({ type: "ended", score });
    return true;
  }

  /** The socket has brought the whole room, the first time or again. */
  rejoined() {
    if (this.own !== null && beats(this.own, this.best())) this.send({ type: "ended", score: this.own });
  }
}

function beats(score: number, best: number | null): boolean {
  return best === null || score > best;
}
