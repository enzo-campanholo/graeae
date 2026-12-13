// The shape of the made-up data the shells can be filled with under `pnpm dev` and in
// the fake-media build, so a page can be checked against its design before the real
// data reaches it.

import type { Component, ComponentProps } from "svelte";
import type Bar from "../lib/components/room/Bar.svelte";
import type StageEmpty from "../lib/components/room/StageEmpty.svelte";
import type { MeAnswer } from "../../shared/api.ts";
import type { ListedRoom } from "../../shared/socket/list.ts";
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
}

export interface Sample {
  room: SampleRoom;
  rooms: { address: string; name: string; present: string[]; live: number }[];
  you: MeAnswer;
  invite: { name: string };
  owner: { used: number; budget: number };
}

/**
 * Phase 10's variants (throwaway, `.scratch/ui-skills/issues/10-variants.md`): a piece drawn
 * another way in place of the real one, chosen by the second half of `?sample=<state>:<variant>`.
 * Each takes the props of what it stands in for. Empty in every other load, and in a
 * production build, so the real page draws as it always does.
 */
export interface Variants {
  /** The empty stage, in place of `StageEmpty`. */
  StageEmpty?: Component<ComponentProps<typeof StageEmpty>>;
  /** The bar, in place of `Bar`: the same header and people, its own foot. */
  Bar?: Component<ComponentProps<typeof Bar>>;
  /** The list of rooms' rows, in place of the list's `<ul>`. */
  RoomsList?: Component<{ rooms: ListedRoom[] }>;
}

export interface SampleModule {
  /** The sample for this page load, or null when the address has no `?sample`. */
  sample: Sample | null;
  SampleScene: Component<{ scene: Scene }>;
  variants: Variants;
}
