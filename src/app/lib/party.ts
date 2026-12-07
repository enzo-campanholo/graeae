// Persona 4's party accents (design Bible §2.5): eight colours inspired by the
// Investigation Team and named by colour, one per member. Under Persona 4 an avatar is a
// party badge ringed in its member's accent; elsewhere the accent is never shown.
//
// The colour is chosen from the member's id alone, never the display name, so it holds
// on every device, after a reload and after a rename. Party colours never mean a state:
// yellow is follow, cyan watching, red alert.

/** The palette, in the Bible's order. Each is the token `--party-<name>` (themes/persona4/tokens.css). */
export const PARTY = ["silver", "orange", "green", "rose", "blue", "orchid", "teal", "violet"] as const;

export type PartyAccent = (typeof PARTY)[number];

const encoder = new TextEncoder();

/** FNV-1a, 32-bit, over the string's UTF-8 bytes. */
function fnv1a32(text: string): number {
  let hash = 0x811c9dc5;
  for (const byte of encoder.encode(text)) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** The member's accent: `PARTY[fnv1a32(id) % 8]`. Pass the member's id; a name only where no id exists (the sample room). */
export function partyAccent(id: string): PartyAccent {
  return PARTY[fnv1a32(id) % PARTY.length]!;
}
