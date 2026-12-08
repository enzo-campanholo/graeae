// What `$sample` resolves to under `pnpm dev`: the sample, when the address carries
// `?sample`. `?sample=one` follows Caio, whose one share fills the stage, `?sample=none`
// watches nothing, and `?sample=busy` watches seven shares. `?sample=paired` is the default
// with your screen live beside your webcam, so both previews share the foot. Each is a
// state the room can really be in: only members here share, and a followed member's
// shares are all that is watched.

import SampleScene from "./SampleScene.svelte";
import type { Sample, SampleModule, SampleShare } from "./types.ts";

export { SampleScene };

const DAY = 86_400_000;

const variant = new URLSearchParams(window.location.search).get("sample");
// `?sample=busy-long` is `busy` with the longest caption on its narrow tiles: Edu by a
// long name, his screen video only, and Duda's screen muted.
const isLong = variant === "busy-long";
const isBusy = variant === "busy" || isLong;
const edu = isLong ? "Eduardo Albuquerque Vasconcelos" : "Edu";

const stage: SampleShare[] = [
  { id: "bia-screen", name: "Bia", kind: "screen", scene: "game" },
  { id: "caio-screen", name: "Caio", kind: "screen", scene: "race" },
  { id: "bia-webcam", name: "Bia", kind: "webcam", scene: "webcam" },
];

// `?sample=busy` watches them as real shares are: each can be stopped, and Bia's screen has
// sound and two qualities, so a narrow tile's controls carry everything a real one can.
const busy: SampleShare[] = (
  [
    { id: "bia-screen", name: "Bia", kind: "screen", scene: "game", sound: { muted: false }, twoQualities: true },
    ...stage.slice(1),
    { id: "duda-webcam", name: "Duda", kind: "webcam", scene: "webcam-2" },
    { id: "edu-screen", name: edu, kind: "screen", scene: "race", ...(isLong ? { videoOnly: true } : {}) },
    { id: "caio-webcam", name: "Caio", kind: "webcam", scene: "webcam-2" },
    { id: "duda-screen", name: "Duda", kind: "screen", scene: "game", ...(isLong ? { sound: { muted: true } } : {}) },
  ] satisfies SampleShare[]
).map((share) => ({ ...share, stoppable: true }));

// `?sample=tags` watches four screens with everything a caption and the controls can
// carry: sound (one refused until a click, one muted), two qualities, one arriving at
// 720p, one video only, and Caio followed. Edu and Duda are here, as in `busy`.
const isTags = variant === "tags";
const tags: SampleShare[] = [
  { id: "bia-screen", name: "Bia", kind: "screen", scene: "game", sound: { muted: false }, refused: true, twoQualities: true, stoppable: true },
  { id: "caio-screen", name: "Caio", kind: "screen", scene: "race", twoQualities: true, lower: true, stoppable: true },
  { id: "edu-screen", name: "Edu", kind: "screen", scene: "race", videoOnly: true, stoppable: true },
  { id: "duda-screen", name: "Duda", kind: "screen", scene: "game", sound: { muted: true }, stoppable: true },
];

function build(): Sample {
  const onStage =
    variant === "one"
      ? stage.filter((share) => share.id === "caio-screen")
      : variant === "none"
        ? []
        : isBusy
          ? busy
          : isTags
            ? tags
            : stage;
  const watched = (id: string) => onStage.some((share) => share.id === id);
  return {
    room: {
      name: "The den",
      home: true,
      gear: true,
      me: "Marta",
      people: [
        {
          id: "bia",
          name: "Bia",
          followed: false,
          screen: { watched: watched("bia-screen") },
          webcam: { watched: watched("bia-webcam") },
        },
        {
          id: "caio",
          name: "Caio",
          followed: variant === "one" || isTags,
          screen: { watched: watched("caio-screen") },
          webcam: isBusy ? { watched: watched("caio-webcam") } : null,
        },
        {
          id: "duda",
          name: "Duda",
          followed: false,
          reconnecting: true,
          screen: isBusy || isTags ? { watched: watched("duda-screen"), reconnecting: true } : null,
          webcam: { watched: watched("duda-webcam"), reconnecting: true },
        },
        ...(isBusy || isTags ? [{ id: "edu", name: edu, followed: false, screen: { watched: watched("edu-screen") }, webcam: null }] : []),
      ],
      away: isBusy || isTags ? ["Fê"] : ["Edu", "Fê"],
      mine: [
        ...(variant === "paired" ? [{ kind: "screen" as const, watchers: ["Caio"], scene: "race" as const }] : []),
        { kind: "webcam", watchers: ["Bia", "Caio"], scene: "webcam-2" },
      ],
      stage: onStage,
      picked: variant === "none" ? "nothing" : isBusy ? "everything" : null,
    },
    // `?sample=busy` on the list: six rooms, a full one, a long name, one with people and no shares.
    // `?sample=empty`: access to no room. `?sample=many`: more rooms than the window holds.
    // `?sample=loading`: no list yet, so the page shows its loading rows.
    rooms:
      variant === "loading"
        ? null
        : variant === "empty"
          ? []
          : variant === "many"
            ? ["The den", "Late shift", "Quiet room", "Racing", "Study hall", "Movie club", "Retro games", "Music", "Book club", "Speedruns", "Board games", "Cooking", "Art corner", "Late late show"].map((name, i) => ({
                address: `room-${i + 1}`,
                name,
                // The first room's crowd is more than its line holds, so it ends on an ellipsis.
                present:
                  i === 0
                    ? ["Bia", "Caio", "Duda", "Edu", "Fê", "Gil", "Helô", "Iara", "Juca", "Lia", "Malu", "Nando", "Otto", "Pri", "Rafa", "Sol", "Teo", "Vivi", "Zeca"]
                    : i % 3 === 0 ? ["Bia", "Caio"] : i % 3 === 1 ? ["Edu"] : [],
                live: i % 4 === 0 ? 2 : 0,
              }))
            : isBusy
              ? [
                { address: "den", name: "The den", present: ["Bia", "Caio", "Duda", "Edu", "Fê", "Gil", "Helô", "Iara", "Juca"], live: 7 },
                { address: "late", name: "Late shift", present: ["Edu"], live: 1 },
                { address: "crew", name: "Sunday movie night with the whole crew and their cousins", present: ["Caio", "Duda"], live: 2 },
                { address: "quiet", name: "Quiet room", present: [], live: 0 },
                { address: "racing", name: "Racing", present: ["Gil"], live: 0 },
                { address: "study", name: "Study hall", present: [], live: 0 },
              ]
              : [
                { address: "den", name: "The den", present: ["Bia", "Caio", "Duda"], live: 4 },
                { address: "late", name: "Late shift", present: ["Edu"], live: 1 },
                { address: "quiet", name: "Quiet room", present: [], live: 0 },
              ],
    you: {
      id: "marta",
      name: "Marta",
      owner: true,
      devices: [
        { id: "a", browser: "Chrome", os: "Windows", lastUsed: Date.now(), current: true },
        { id: "b", browser: "Helium", os: "Windows", lastUsed: Date.now() - 2 * DAY, current: false },
        { id: "c", browser: "Firefox", os: "Linux", lastUsed: Date.now() - 21 * DAY, current: false },
      ],
      home: "/",
    },
    // `?sample=long-name`: the longest display name there can be (40 characters).
    invite: { name: variant === "long-name" ? "Maria Eduarda de Albuquerque Vasconcelos" : "Bia" },
    owner: { used: 312, budget: 1000 },
  };
}

export const sample: SampleModule["sample"] = variant === null ? null : build();
