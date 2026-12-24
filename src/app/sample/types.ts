// The shape of the made-up data the shells can be filled with under `pnpm dev` and in
// the fake-media build, so a page can be checked against its design before the real
// data reaches it.

import type { Component } from "svelte";
import type { MeAnswer } from "../../shared/api.ts";
import type { SharerNotes } from "../lib/media/sending.ts";
import type { Shortcut } from "../lib/room-client.svelte.ts";
import type { ShareKind } from "../lib/share.ts";

export type Scene = "game" | "race" | "webcam" | "webcam-2";

export interface SampleShare {
  id: string;
  name: string;
  kind: ShareKind;
  scene: Scene;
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
  mine: { kind: ShareKind; watchers: string[]; scene: Scene; notes?: SharerNotes }[];
  stage: SampleShare[];
  /** The watch shortcut the stage holds, lit in the "Here" heading. */
  picked: Shortcut | null;
  leaderboard: SampleLeaderboard;
}

/** The dino game's leaderboard, made up, on which a run played in the sample counts. */
export interface SampleLeaderboard {
  you: string;
  /** Highest score first. */
  readonly entries: { member: string; name: string; score: number }[];
  /** A run ended with this score: whether it is your new best. */
  ended(score: number): boolean;
}

export interface Sample {
  room: SampleRoom;
  rooms: { address: string; name: string; present: string[]; live: number }[];
  you: MeAnswer;
  invite: { name: string };
  owner: { used: number; budget: number };
}

export interface SampleModule {
  /** The sample for this page load, or null when the address has no `?sample`. */
  sample: Sample | null;
  SampleScene: Component<{ scene: Scene }>;
}
