// Phase 10's variants (throwaway): the empty stage's live shares, one entry per sharer.

import type { ShareKind } from "$lib/share.js";

/** A share someone else has live, as `StageEmpty`'s `LiveChoice` has it. */
interface LiveChoice {
  member: string;
  name: string;
  kind: ShareKind;
}

export interface Sharer {
  member: string;
  name: string;
  shares: LiveChoice[];
}

/** The shares by sharer, in the order they come (by name, a screen before a webcam). */
export function bySharer(shares: readonly LiveChoice[]): Sharer[] {
  const sharers: Sharer[] = [];
  for (const share of shares) {
    const last = sharers.at(-1);
    if (last && last.member === share.member) last.shares.push(share);
    else sharers.push({ member: share.member, name: share.name, shares: [share] });
  }
  return sharers;
}
