// Phase 10's variants (throwaway; `.scratch/ui-skills/issues/10-variants.md`), by the name
// `?sample=<state>:<name>` gives: three per piece, each a different answer on the piece's one
// axis (structure). The reviewers pick; the winner is built into the real component and
// this folder goes.

import ChoicesFrames from "./ChoicesFrames.svelte";
import ChoicesPerson from "./ChoicesPerson.svelte";
import ChoicesRows from "./ChoicesRows.svelte";
import FootCompact from "./FootCompact.svelte";
import FootContained from "./FootContained.svelte";
import FootSlot from "./FootSlot.svelte";
import RoomsActive from "./RoomsActive.svelte";
import RoomsPaired from "./RoomsPaired.svelte";
import RoomsSheet from "./RoomsSheet.svelte";
import type { Variants } from "../types.ts";

export const VARIANTS: Record<string, Variants> = {
  // The empty stage's choices (`?sample=none:…` with shares live, `?sample=quiet:…` alone).
  person: { StageEmpty: ChoicesPerson },
  rows: { StageEmpty: ChoicesRows },
  frames: { StageEmpty: ChoicesFrames },
  // The list of rooms' rows (`/?sample=many-rooms:…`, `long-rooms`, `default`).
  paired: { RoomsList: RoomsPaired },
  sheet: { RoomsList: RoomsSheet },
  "active-first": { RoomsList: RoomsActive },
  // The bar's foot (`?sample=default:…` one share, `sharing`, `notes`, `crowd`).
  compact: { Bar: FootCompact },
  contained: { Bar: FootContained },
  "one-slot": { Bar: FootSlot },
};
