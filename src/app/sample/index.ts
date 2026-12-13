// What `$sample` resolves to under `pnpm dev` and in the fake-media build: the sample,
// when the address carries `?sample`. `?sample=one` follows Caio, whose one share fills
// the stage, `?sample=none` watches nothing, and `?sample=busy` watches seven shares.
// Each is a state the room can really be in: only members here share, and a followed
// member's shares are all that is watched.

import SampleScene from "./SampleScene.svelte";
import type { Sample, SampleModule, SampleShare } from "./types.ts";
import { VARIANTS } from "./variants/index.ts";

export { SampleScene };

const DAY = 86_400_000;

// `?sample=<state>:<variant>` draws one of phase 10's variants in place of the real piece
// (`./variants/`), over the sample `<state>` (any name the states below do not know, such as
// `default`, is the plain room).
const [variant = null, design = null] = new URLSearchParams(window.location.search).get("sample")?.split(":") ?? [];

export const variants: SampleModule["variants"] = (design && VARIANTS[design]) || {};
// `?sample=mixed` is the busy room with some shares not watched, so a row holds a watched icon beside one that is not.
const isBusy = variant === "busy" || variant === "mixed";
const MIXED_OFF = new Set(["bia-webcam", "duda-screen"]);
// `?sample=sharing` is the plain room with your screen and webcam both live, one of their
// watchers a 40-character name with no space in it, here with the others.
const isSharing = variant === "sharing" || variant === "notes";
const UNBROKEN = "AlexandrinaVasconcelosCavalcantiNogueira";

const stage: SampleShare[] = [
  { id: "bia-screen", name: "Bia", kind: "screen", scene: "game" },
  { id: "caio-screen", name: "Caio", kind: "screen", scene: "race" },
  { id: "bia-webcam", name: "Bia", kind: "webcam", scene: "webcam" },
];

const busy: SampleShare[] = [
  ...stage,
  { id: "duda-webcam", name: "Duda", kind: "webcam", scene: "webcam-2" },
  { id: "edu-screen", name: "Edu", kind: "screen", scene: "race" },
  { id: "caio-webcam", name: "Caio", kind: "webcam", scene: "webcam-2" },
  { id: "duda-screen", name: "Duda", kind: "screen", scene: "game" },
];

function build(): Sample {
  const onStage = variant === "one" ? stage.filter((share) => share.id === "caio-screen") : variant === "none" ? [] : variant === "mixed" ? busy.filter((share) => !MIXED_OFF.has(share.id)) : isBusy ? busy : stage;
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
          followed: variant === "one",
          screen: { watched: watched("caio-screen") },
          webcam: isBusy ? { watched: watched("caio-webcam") } : null,
        },
        {
          id: "duda",
          name: "Duda",
          followed: false,
          reconnecting: true,
          screen: isBusy ? { watched: watched("duda-screen"), reconnecting: true } : null,
          webcam: { watched: watched("duda-webcam"), reconnecting: true },
        },
        ...(isBusy ? [{ id: "edu", name: "Edu", followed: false, screen: { watched: watched("edu-screen") }, webcam: null }] : []),
        ...(isSharing ? [{ id: "long", name: UNBROKEN, followed: false, screen: null, webcam: null }] : []),
      ],
      away: isBusy ? ["Fê"] : ["Edu", "Fê"],
      mine: isSharing
        ? [
            { kind: "screen", watchers: ["Bia", "Caio", "Duda", UNBROKEN], scene: "game" },
            { kind: "webcam", watchers: [UNBROKEN, "Bia"], scene: "webcam-2" },
          ]
        : [{ kind: "webcam", watchers: ["Bia", "Caio"], scene: "webcam-2" }],
      stage: onStage,
      picked: variant === "none" ? "nothing" : variant === "busy" ? "everything" : null,
    },
    // `?sample=no-rooms`: a member whose last room was taken away.
    // `?sample=long-rooms`: long room names, 6 long present names, and 8 long present names
    // (capping to 5 + "and 3 others" / "e mais 3"), plus unbroken 40-char names.
    rooms:
      variant === "no-rooms"
        ? []
        : variant === "long-rooms"
          ? [
              {
                address: "six-long",
                name: "Weekend strategy & late-night watch room",
                present: [
                  "Fernanda Silveira Cavalcanti",
                  "Guilherme Henrique Nogueira",
                  "Alexandrina Vasconcelos Dias",
                  "Matheus Rodrigues Albuquerque",
                  "Constança Medeiros Peixoto",
                  "Bernardo Figueiredo Tavares",
                ],
                live: 3,
              },
              {
                address: "eight-long",
                name: "Friday night raids",
                present: [
                  "Fernanda Silveira Cavalcanti",
                  "Guilherme Henrique Nogueira",
                  "Alexandrina Vasconcelos Dias",
                  "Matheus Rodrigues Albuquerque",
                  "Constança Medeiros Peixoto",
                  "Bernardo Figueiredo Tavares",
                  "Valentina Queiroz Siqueira",
                  "Henrique Baptista Guimarães",
                ],
                live: 5,
              },
              {
                address: "unbroken",
                name: "SupercalifragilisticexpialidociousRoomsX",
                present: ["AlexandrinaVasconcelosCavalcantiNogueira"],
                live: 1,
              },
            ]
          : variant === "many-rooms"
            ? // `?sample=many-rooms`: a friend group's six rooms, oldest first, two of them
              // quiet and one with someone in it and nothing live (phase 10's variants of the rows).
              [
                { address: "den", name: "The den", present: ["Bia", "Caio", "Duda"], live: 4 },
                { address: "games", name: "Game night", present: [], live: 0 },
                { address: "late", name: "Late shift", present: ["Edu"], live: 1 },
                { address: "movies", name: "Movie club", present: ["Malu"], live: 0 },
                { address: "study", name: "Study hall", present: ["Fê", "Gabi", "Hugo", "Iara", "João", "Kaká", "Lia"], live: 2 },
                { address: "quiet", name: "Quiet room", present: [], live: 0 },
              ]
            : [
              { address: "den", name: "The den", present: ["Bia", "Caio", "Duda"], live: 4 },
              { address: "late", name: "Late shift", present: ["Edu"], live: 1 },
              { address: "quiet", name: "Quiet room", present: [], live: 0 },
            ],
    you: {
      name: "Marta",
      owner: variant !== "no-rooms",
      devices: [
        { id: "a", browser: "Chrome", os: "Windows", lastUsed: Date.now(), current: true },
        { id: "b", browser: "Helium", os: "Windows", lastUsed: Date.now() - 2 * DAY, current: false },
        { id: "c", browser: "Firefox", os: "Linux", lastUsed: Date.now() - 21 * DAY, current: false },
      ],
      home: "/",
    },
    invite: { name: "Bia" },
    owner: { used: 312, budget: 1000 },
  };
}

// `?sample=crowd`: a full evening in the den, 20 here (four of them sharing, all watched) and
// 12 away, with your screen and webcam live, so the bar's list, its foot and the rail each
// have more than they show.
const CROWD = ["Bia", "Caio", "Duda", "Edu", "Fê", "Gabi", "Hugo", "Iara", "João", "Kaká", "Lia", "Malu", "Nina", "Otto", "Pri", "Quim", "Rafa", "Sofi", "Tati"];
const AWAY = ["Ana", "Beto", "Cris", "Dani", "Enzo", "Flávia", "Guto", "Helena", "Ivo", "Jana", "Léo", "Mel"];

function crowd(base: Sample): Sample {
  const sharing = CROWD.slice(0, 4);
  return {
    ...base,
    room: {
      ...base.room,
      people: CROWD.map((name, i) => ({
        id: name.toLowerCase(),
        name,
        followed: false,
        screen: i < 4 ? { watched: true } : null,
        webcam: i < 2 ? { watched: true } : null,
      })),
      away: AWAY,
      mine: [
        // A 144 Hz monitor, no hardware encoder and a weak upload: notes that run the foot past
        // what it holds at 1366x768 (at 1920x953 the people leave it room for every note).
        { kind: "screen", watchers: CROWD.slice(0, 14), scene: "game", notes: { at48: true, software: true, upload: "720p" } },
        { kind: "webcam", watchers: CROWD.slice(2, 9), scene: "webcam-2", notes: { at48: false, software: true, upload: null } },
      ],
      stage: [
        ...sharing.map((name, i): SampleShare => ({ id: `${name}-screen`, name, kind: "screen", scene: i % 2 ? "race" : "game" })),
        ...sharing.slice(0, 2).map((name, i): SampleShare => ({ id: `${name}-webcam`, name, kind: "webcam", scene: i % 2 ? "webcam-2" : "webcam" })),
      ],
      picked: "everything",
    },
  };
}

// `?sample=quiet`: the den with no one else sharing and nothing of yours live, so the empty
// stage offers sharing (phase 10's variants of its choices).
function quiet(base: Sample): Sample {
  return {
    ...base,
    room: {
      ...base.room,
      people: base.room.people.map((person) => ({ ...person, followed: false, reconnecting: false, screen: null, webcam: null })),
      mine: [],
      stage: [],
      picked: null,
    },
  };
}

// `?sample=notes`: `sharing`, with every note each share can carry (phase 10's variants of
// the bar's foot): 48 fps and the upload on the screen, which has no sound, and software on
// the webcam.
function noted(base: Sample): Sample {
  const notes = {
    screen: { at48: true, software: false, upload: "720p" as const },
    webcam: { at48: false, software: true, upload: null },
  };
  return { ...base, room: { ...base.room, mine: base.room.mine.map((share) => ({ ...share, notes: notes[share.kind] })) } };
}

export const sample: SampleModule["sample"] =
  variant === null
    ? null
    : variant === "crowd"
      ? crowd(build())
      : variant === "quiet"
        ? quiet(build())
        : variant === "notes"
          ? noted(build())
          : build();
