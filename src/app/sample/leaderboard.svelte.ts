// The made-up leaderboard of `?sample`: others' best runs, and yours, which a run played in the
// sample beats as it would in a room.

import type { SampleLeaderboard } from "./types.ts";

export class MadeUpLeaderboard implements SampleLeaderboard {
  readonly you = "you";
  readonly #me: string;
  readonly #others: readonly (readonly [name: string, score: number])[];
  #best = $state<number | null>(null);

  constructor(me: string, others: readonly (readonly [name: string, score: number])[], best: number | null) {
    this.#me = me;
    this.#others = others;
    this.#best = best;
  }

  get entries() {
    return [
      ...this.#others.map(([name, score]) => ({ member: name, name, score })),
      ...(this.#best === null ? [] : [{ member: this.you, name: this.#me, score: this.#best }]),
    ].toSorted((a, b) => b.score - a.score);
  }

  ended(score: number): boolean {
    if (this.#best !== null && score <= this.#best) return false;
    this.#best = score;
    return true;
  }
}
