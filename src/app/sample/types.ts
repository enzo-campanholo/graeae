// The shape of the made-up data the shells can be filled with under `pnpm dev`, so a
// page can be checked against its design before the real data reaches it.

import type { Component } from "svelte";
import type { MeAnswer } from "../../shared/api.ts";
import type { Shortcut } from "../lib/room-client.svelte.ts";
import type { ShareKind } from "../lib/share.ts";

export type Scene = "game" | "race" | "webcam" | "webcam-2";

export interface SampleShare {
  id: string;
  name: string;
  kind: ShareKind;
  scene: Scene;
  /** A screen share with no screen audio: its caption says "video only". */
  videoOnly?: boolean;
  /** A screen share with screen audio, and whether this tab has it muted. */
  sound?: { muted: boolean };
  /** The browser refused its sound: "Click for sound" sits on it. */
  refused?: boolean;
  /** A share at two qualities, which offers the choice among its controls. */
  twoQualities?: boolean;
  /** It arrives at the lower of its two qualities: its caption carries "720p". */
  lower?: boolean;
  /** It offers Stop watching among its controls, as a real share does. */
  stoppable?: boolean;
}

export interface SamplePerson {
  id: string;
  name: string;
  followed: boolean;
  /** Present, but not heard for about 10 seconds. */
  reconnecting?: boolean;
  screen: { watched: boolean; reconnecting?: boolean } | null;
  webcam: { watched: boolean; reconnecting?: boolean } | null;
}

export interface SampleRoom {
  name: string;
  home: boolean;
  gear: boolean;
  me: string;
  people: SamplePerson[];
  away: string[];
  mine: { kind: ShareKind; watchers: string[]; scene: Scene }[];
  stage: SampleShare[];
  /** The watch shortcut the stage holds, lit in the "Here" heading. */
  picked: Shortcut | null;
}

export interface Sample {
  room: SampleRoom;
  /** The list of rooms, or null while it loads (`?sample=loading`). */
  rooms: { address: string; name: string; present: string[]; live: number }[] | null;
  you: MeAnswer;
  invite: { name: string };
  owner: { used: number; budget: number };
}

export interface SampleModule {
  /** The sample for this page load, or null when the address has no `?sample`. */
  sample: Sample | null;
  SampleScene: Component<{ scene: Scene }>;
}
