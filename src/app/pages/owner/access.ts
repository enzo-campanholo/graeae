// A member's access to one room, changed on the page once the instance has confirmed it.
// People and Rooms both send these, and more than one can be on its way at once (a tick on
// each of two rows): each answer carries the whole member as it stood when that one was
// made, so an older answer landing last would undo a newer change. Only the change confirmed
// is applied, to the member as the page holds them now.

import type { MemberEntry, RoomSummary } from "../../../shared/api.ts";

/**
 * `entry` with the room at `address` granted (`on`) or taken away. Granted, it takes its place
 * in `rooms`' order (oldest first). Taken away, the page also stops showing them present there
 * or sharing there: the instance cuts them off from the room and ends their shares in the
 * background, so its answer need not show that yet, and the next refresh says what is so.
 */
export function withAccess(entry: MemberEntry, address: string, on: boolean, rooms: readonly RoomSummary[]): MemberEntry {
  if (on) {
    if (entry.rooms.includes(address)) return entry;
    const order = rooms.map((room) => room.address);
    const next = [...entry.rooms, address].sort((a, b) => rank(order, a) - rank(order, b));
    return { ...entry, rooms: next };
  }
  return {
    ...entry,
    rooms: entry.rooms.filter((other) => other !== address),
    present: entry.present.filter((other) => other !== address),
    sharing: entry.sharing.filter((share) => share.room !== address),
  };
}

/** Where `address` stands in `order`, a room the page does not know of going last. */
function rank(order: readonly string[], address: string): number {
  const at = order.indexOf(address);
  return at === -1 ? order.length : at;
}
