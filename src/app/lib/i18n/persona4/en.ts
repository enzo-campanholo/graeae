// Persona 4's English copy: a few of the room's words in a broadcast voice, laid over
// the English catalog while that appearance is on (Design Bible §8). It rewords and never
// renames: a share is still a share, a room still a room where meaning matters, and the
// glossary's copy stays the baseline every other appearance reads.

import type { Rewording } from "../reword.ts";
import type { Messages } from "../types.ts";

export const persona4En: Rewording<Messages> = {
  rooms: {
    title: "Channels",
    none: "No channels yet",
    sharesLive: (count) => `${count} ${count === 1 ? "share" : "shares"} on air`,
  },
  room: {
    bar: {
      here: "Party",
    },
    shareButtons: {
      shareScreen: "Broadcast screen",
      shareWebcam: "Broadcast webcam",
      starting: "Tuning signal…",
      screenLive: "Screen on air",
      webcamLive: "Webcam on air",
      startingScreen: "Tuning your screen in",
      startingWebcam: "Tuning your webcam in",
    },
    handOver: {
      title: (kind) => `Your ${kind} is already on air`,
    },
    stage: {
      empty: {
        followingIdle: (name) => `${name} is off air for now.`,
        noOneSharing: "No signal yet.",
      },
    },
  },
  // The band says what the section is (`help`), so the sheet's lead says what to do there.
  owner: {
    sections: {
      people: {
        description: "Pick someone to change their rooms, see their devices, let them back in or remove them.",
      },
    },
  },
};
