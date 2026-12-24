// The shapes of the instance's HTTP answers, and the mark on its refused page, shared by
// the instance and the page.

import type { ShareKind } from "./socket/shares.ts";

/**
 * The attribute on the page's `<html>` when the instance refused its address. Every
 * refusal carries it alike, so it says no more than the 404 status does, but the page
 * can read it before it draws anything.
 */
export const REFUSED_MARK = "data-refused";

export interface RoomSummary {
  address: string;
  name: string;
}

/** Who the visiting device belongs to. Also the answer to `POST /api/me/name` with `{ name }`, the member renamed. */
export interface Me {
  name: string;
  owner: boolean;
}

/**
 * `POST /api/setup` with `{ secret, name? }`: where the owner's device goes next, and the
 * other secrets the deploy left unset. `name` is the owner's display name, taken only as the
 * owner is made. While there is no owner, a setup that fails says why;
 * after that it is refused as any address is.
 */
export type SetupAnswer = { to: string; missing: MediaSecret[] } | { problem: SetupProblem };

/** The secret sent is not the setup secret, or the instance's own is missing or too short, so none would do. */
export type SetupProblem = "wrong" | "unusable";

/** What the instance needs of Cloudflare for media, each with a pair of secrets of its own. */
export type MediaPart = "media server" | "relay";

/** The two secrets of each part, by name: which of the pair is wrong, Cloudflare does not always say. */
export const MEDIA_SECRETS = {
  "media server": ["SFU_APP_ID", "SFU_APP_SECRET"],
  relay: ["TURN_KEY_ID", "TURN_KEY_TOKEN"],
} as const satisfies Record<MediaPart, readonly string[]>;

/** The name of one of those secrets. */
export type MediaSecret = (typeof MEDIA_SECRETS)[MediaPart][number];

/**
 * `POST /api/owner/media-check`: the secrets left unset, and the parts whose secrets
 * Cloudflare refuses. A part that gave no answer is not named.
 */
export interface MediaCheckAnswer {
  missing: MediaSecret[];
  refused: MediaPart[];
}

/** `GET /api/rooms`: the rooms the member has access to, oldest first. */
export interface RoomsAnswer {
  rooms: RoomSummary[];
  me: Me;
}

/** `GET /api/rooms/<address>`. */
export interface RoomAnswer {
  room: RoomSummary;
  me: Me;
}

export interface DeviceSummary {
  id: string;
  browser: string;
  os: string;
  /** When the device last visited, in milliseconds since the epoch. */
  lastUsed: number;
  /** Whether it is the device asking. */
  current: boolean;
}

/** `GET /api/me`: the member, with their devices, most recently used first. */
export interface MeAnswer extends Me {
  devices: DeviceSummary[];
  /** Where the home link goes: the member's one room, or the list of rooms (`/`) when they have more. */
  home: string;
}

/** An owner's invite nobody has used or cancelled, and that has not expired. */
export interface PendingInvite {
  /** The invite's address is `/invite/<code>`. */
  code: string;
  /** The display name the invited person will have. */
  name: string;
  /** The rooms they will get access to, oldest first. */
  rooms: RoomSummary[];
  /** When it stops working, in milliseconds since the epoch. */
  expiresAt: number;
}

/** `GET /api/owner/invites`: the instance's rooms to choose from, and the pending invites, newest first. */
export interface InvitesAnswer {
  rooms: RoomSummary[];
  invites: PendingInvite[];
}

/** `POST /api/owner/invites` with `{ name, rooms? }`: the invite just made. */
export interface CreateInviteAnswer {
  invite: PendingInvite;
}

/** `GET /api/invites/<code>`: what the invite page shows before the press. */
export interface InviteAnswer {
  name: string;
}

/** `POST /api/invites/<code>`: the press. Where the new member goes next. */
export interface JoinAnswer {
  to: string;
}

/** `POST /api/owner/rooms` with `{ name }`: the room just made. */
export interface CreateRoomAnswer {
  room: RoomSummary;
}

/** A member's "Add a device" invite: one browser, once, within 10 minutes. */
export interface DeviceInvite {
  /** The invite's address is `/invite/<code>`, the same page as an owner's invite. */
  code: string;
  /** When it stops working, in milliseconds since the epoch. */
  expiresAt: number;
}

/** `POST /api/me/devices`: the press of "Add a device". */
export interface DeviceInviteAnswer {
  invite: DeviceInvite;
}

/** `PATCH /api/owner/rooms/<address>` with `{ name }`: the room as renamed. Its address never changes. */
export interface RenameRoomAnswer {
  room: RoomSummary;
}

/** `GET /api/owner/rooms`: every room of the instance, oldest first, for the owner page's Rooms section. */
export interface OwnerRoomsAnswer {
  rooms: RoomSummary[];
}

/** A remembered device of a member, as the owner sees it on the People section. */
export interface MemberDevice {
  id: string;
  browser: string;
  os: string;
  /** When the device last visited, in milliseconds since the epoch. */
  lastUsed: number;
  /** Whether it is the owner's device asking. */
  current: boolean;
}

/** One member on the owner page's People section. */
export interface MemberEntry {
  id: string;
  name: string;
  owner: boolean;
  /** The addresses of the rooms they have access to, oldest room first. The owner has every room. */
  rooms: string[];
  /** The addresses of the rooms they are present in now. */
  present: string[];
  /** What they share now: each live share, with the address of the room it is live in. */
  sharing: { room: string; kind: ShareKind }[];
  /** Their remembered devices, most recently used first. */
  devices: MemberDevice[];
  /** Their latest visit from any device, in milliseconds since the epoch; null with no device left. */
  lastVisit: number | null;
  /** The pending "Let back in" invite for them, if there is one. */
  letBackIn: PendingInvite | null;
}

/** `GET /api/owner/people`: every room, oldest first, and every member, oldest first (the owner first). */
export interface PeopleAnswer {
  rooms: RoomSummary[];
  people: MemberEntry[];
  /**
   * The members whose cut-off (a removal, or a forgotten device) has had a forced close
   * failing for a minute or more, which the instance is still trying. A member removed
   * from graeae is named here though gone from `people`.
   */
  unconfirmed: UnconfirmedCutOff[];
}

/** A member the owner hears could not yet be confirmed cut off. */
export interface UnconfirmedCutOff {
  member: string;
  name: string;
}

/**
 * `PUT /api/owner/people/<id>/rooms/<address>`, the tick that grants access, and
 * `DELETE` on the same address, the confirmed untick: the member as they are now.
 */
export interface GrantAnswer {
  person: MemberEntry;
}

/** A gigabyte, as usage is counted and Cloudflare bills: 10⁹ bytes. */
export const GIGABYTE = 1_000_000_000;

/**
 * `GET /api/owner/usage`, and `PUT /api/owner/usage/reset-day` with `{ day }`: the
 * month's usage as the owner page shows it. Bytes are counted by the instance's own
 * rules, the safety margin and the rest already applied; a gigabyte is 10⁹ bytes.
 */
export interface UsageAnswer {
  /** Usage this month so far, in bytes. */
  used: number;
  /** The usage budget, in bytes. */
  budget: number;
  /** The month so far extended to its end at the same daily rate, in bytes. */
  projected: number;
  /** The day of the month, in UTC, on which usage resets: 1 to 31, the last day of a shorter month. */
  resetDay: number;
  /** When this month began and when it ends, in milliseconds since the epoch. */
  since: number;
  until: number;
}
