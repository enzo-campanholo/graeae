// The made-up leaderboard of `?sample`: others' best runs, and yours, which a run played in the
// sample beats as it would in a room. Each member's id is their name.

type Score = readonly [name: string, score: number];

export class MadeUpLeaderboard {
  #best = $state<number | null>(null);

  constructor(
    private readonly me: string,
    private readonly others: readonly Score[],
    best: number | null,
  ) {
    this.#best = best;
  }

  /** Highest score first. */
  get entries() {
    const all = this.#best === null ? this.others : [...this.others, [this.me, this.#best] as const];
    return all.map(([name, score]) => ({ member: name, name, score })).toSorted((a, b) => b.score - a.score);
  }

  /** A run ended with this score: whether it is your new best. */
  ended(score: number): boolean {
    if (this.#best !== null && score <= this.#best) return false;
    this.#best = score;
    return true;
  }
}
