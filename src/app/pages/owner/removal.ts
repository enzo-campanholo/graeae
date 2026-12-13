// What the removal confirm says before a member loses a room or leaves graeae: where
// they are now, which of their shares end for the people watching, and what they keep.
// People asks it from a member's side and Rooms from a room's, in the same words.

import type { MemberEntry, RoomSummary } from "../../../shared/api.ts";
import { t, type Part, type RemovalShareGroup } from "$lib/i18n/index.svelte.js";
import { plain } from "$lib/i18n/parts.js";
import { andList } from "$lib/words.js";

export interface Removal {
  title: Part[];
  /** The confirm's button: the action and who it is done to. */
  action: Part[];
  lines: Part[][];
}

/** A room's name, from its address. */
export function roomName(rooms: readonly RoomSummary[], address: string): string {
  return rooms.find((room) => room.address === address)?.name ?? t().removal.fallbackRoom;
}

/** The confirm for taking the room at `address` away from `person`. */
export function removalFromRoom(person: MemberEntry, address: string, rooms: readonly RoomSummary[]): Removal {
  const copy = t().removal;
  const name = person.name;
  const room = roomName(rooms, address);
  const keeps = person.rooms.filter((other) => other !== address).map((other) => roomName(rooms, other));
  return {
    title: copy.fromRoomTitle(name, room),
    action: copy.action(name),
    lines: [
      ...(person.present.includes(address)
        ? [copy.inRoomNow(name, room), sharingLine(person, rooms, address)]
        : [copy.notInRoomNow(name, room)]),
      keeps.length > 0 ? copy.keepsRooms(andList(keeps)) : copy.onlyRoom(room),
    ],
  };
}

/** The confirm for removing `person` from graeae. */
export function removalFromInstance(person: MemberEntry, rooms: readonly RoomSummary[]): Removal {
  const copy = t().removal;
  const name = person.name;
  const named = (addresses: readonly string[]) => andList(addresses.map((address) => roomName(rooms, address)));
  return {
    title: copy.fromInstanceTitle(name),
    action: copy.action(name),
    lines: [
      ...(person.present.length > 0
        ? [copy.inRoomsNow(name, named(person.present)), sharingLine(person, rooms)]
        : [copy.notInAnyRoom(name)]),
      person.rooms.length > 0 ? copy.losesRooms(named(person.rooms)) : plain(copy.noRoomToLose),
      plain(copy.devicesForgotten(person.devices.length)),
    ],
  };
}

/**
 * What a removal ends of a present member's shares: in the room at `address`, or in
 * every room without it. Shares end for their viewers too, so the owner hears that
 * before the press.
 */
function sharingLine(person: MemberEntry, rooms: readonly RoomSummary[], address?: string): Part[] {
  const copy = t().removal;
  const shares = person.sharing.filter((share) => address === undefined || share.room === address);
  if (shares.length === 0) return plain(copy.notSharing(address !== undefined));
  const groups: RemovalShareGroup[] =
    address === undefined
      ? [...new Set(shares.map((share) => share.room))].map((room) => ({
          roomName: roomName(rooms, room),
          kinds: shares.filter((share) => share.room === room).map((share) => share.kind),
        }))
      : [{ roomName: roomName(rooms, address), kinds: shares.map((share) => share.kind) }];
  return copy.sharingEnds(groups, address !== undefined);
}
