// Shape of every locale's message catalog. Every catalog satisfies this interface, so
// missing keys, extra keys, or mismatched parameters fail typecheck.

import type { MediaPart } from "../../../shared/api.ts";
import type { ShareKind } from "../../../shared/socket/shares.ts";
import type { Facing } from "../media/camera.ts";
import type { Blocked } from "../media/capture.ts";

/** A piece of a sentence: a value set apart (a display name, a file, an amount), or the words around it. */
export interface Part {
  text: string;
  strong: boolean;
}

export interface RemovalShareGroup {
  roomName: string;
  kinds: readonly ShareKind[];
}

export interface Messages {
  common: {
    close: string;
    cancel: string;
    save: string;
    saved: string;
    copy: string;
    copied: string;
    linkCopied: string;
    copyAgain: string;
    copyLink: string;
    forget: string;
    keep: string;
    dismiss: string;
    loading: string;
    owner: string;
    member: string;
    you: string;
    ownerPage: string;
    rooms: string;
    pageTitle: (page: string) => string;
    ownerSectionTitle: (section: string) => string;
  };
  nothingHere: {
    title: string;
    body: string;
    /** Before the link to `/`, on the same line. The same for every visitor. */
    before: string;
    goToGraeae: string;
  };
  invite: {
    title: string;
    heading: string;
    joinAs: (name: string) => Part[];
    remember: string;
    /** Loading the invite or pressing Join got no answer, or an error on the way: the invite may still be good. */
    unreached: string;
    /** Loads an invite that never loaded again. */
    tryAgain: string;
  };
  setup: {
    /** The form of an instance with no owner yet. */
    title: string;
    heading: string;
    body: string;
    secret: string;
    /** Under the owner's "Display name", which may be left empty. */
    nameHint: string;
    submit: string;
    secretEmpty: string;
    secretWrong: string;
    /** The instance's own setup secret, `secret`, is missing or too short: where to set a longer one, the dashboard or `file`. */
    secretUnusable: (secret: string, file: string) => Part[];
    /** The media values that are missing or that Cloudflare refuses. */
    mediaTitle: string;
    mediaHeading: string;
    parts: Record<MediaPart, string>;
    secretsLabel: string;
    unset: (count: number) => string;
    refused: Record<MediaPart, string>;
    /** A new media server application may not be known to Cloudflare yet. */
    takesAMinute: string;
    /** A link to the dashboard's `page`, named as Cloudflare names it. */
    openPage: (page: string) => string;
    /** Where the owner changes a secret: the dashboard, or `file` and another deploy. */
    whereToFix: (file: string) => Part[];
    checkAgain: string;
    stillWrong: string;
    goToRooms: string;
    goToRoom: string;
  };
  rooms: {
    title: string;
    noOneHere: string;
    sharesLive: (count: number) => string;
    emptyTitle: string;
    emptyBody: string;
  };
  you: {
    title: string;
    displayName: {
      title: string;
      description: string;
      failed: string;
    };
    devices: {
      title: string;
      description: string;
      listLabel: string;
      thisDevice: string;
      lastUsed: (ago: string) => string;
      confirmThis: string;
      /** Under another device, while its Forget asks. */
      confirmOther: string;
      forgetThis: string;
      /** The name of the Forget button beside a device. */
      forgetLabel: (device: string) => string;
      add: string;
      addFailed: string;
      /** Under a device still asking, when forgetting it failed. */
      forgetFailed: string;
      linkRegionLabel: string;
      expiredHeading: string;
      expiredBody: string;
      copiedHeading: string;
      readyHeading: string;
      copiedBody: (expires: string) => string;
      readyBody: (expires: string) => string;
    };
    appearance: {
      title: string;
      options: Record<"dark" | "light" | "system", string>;
    };
    language: {
      title: string;
      matchBrowser: string;
    };
    /** The room's one-key shortcuts, on or off on this device (`lib/shortcuts.svelte.ts`). */
    shortcuts: {
      title: string;
      description: string;
      /** Where the browser cannot capture a screen, so no key shares one. */
      descriptionNoScreen: string;
      options: Record<"on" | "off", string>;
    };
  };
  room: {
    /** What changed in the room, read out by a screen reader (`room-news.ts`). */
    news: {
      here: (name: string) => string;
      left: (name: string) => string;
      live: (name: string, kind: "screen" | "webcam") => string;
      watching: (name: string, kind: "screen" | "webcam") => string;
    };
    bar: {
      peopleLabel: string;
      hide: string;
      show: string;
      here: string;
      notHere: string;
      youTag: string;
      reconnectingTag: string;
      /** After a name in the rail's tooltip, while that member has a live share. */
      sharingTag: string;
      follow: (name: string, state: { sharing: boolean; reconnecting: boolean }) => Part[];
    };
    shortcuts: {
      groupLabel: string;
      webcams: string;
      everything: string;
      nothing: string;
    };
    shareKind: (kind: ShareKind) => string;
    shareButtons: {
      shareScreen: string;
      shareWebcam: string;
      starting: string;
      screenLive: string;
      webcamLive: string;
      startingScreen: string;
      startingWebcam: string;
    };
    watchToggle: (options: {
      name: string;
      kind: ShareKind;
      own: boolean;
      watched: boolean;
      reconnecting: boolean;
    }) => Part[];
    ownShare: {
      stop: string;
      stopLabel: (kind: ShareKind) => string;
      audioToggle: (kind: ShareKind, on: boolean) => string;
      previewLabel: (kind: ShareKind, hasPicture: boolean) => string;
      handedOver: string;
      failed: (kind: ShareKind, why: Blocked | null) => string;
      camera: {
        /** To the other side of a phone. */
        turn: (to: Facing) => string;
        /** To the other of two cameras, by its name. */
        switchTo: (name: string) => string;
        switch: string;
        /** Over the list of cameras. */
        title: string;
        /** A camera the browser gives no name. */
        numbered: (number: number) => string;
        /** The other camera did not start, and the share goes on. */
        failed: (why: Blocked | null) => string;
        /** The camera chosen on this device is not there, and the share started on another. */
        another: string;
      };
      /** The browser's picker again, for the live screen share. */
      change: string;
      /** The picker was refused, and the share goes on as it was. */
      changeFailed: (why: Blocked | null) => string;
      note48Dismiss: string;
      note48: string;
      noteUploadDismiss: string;
      noteUpload: (quality: "720p" | "720p30") => string;
      noteVideoOnly: string;
      /** What it was changed to has sound, which a share that started without any cannot send. */
      noteUnsent: string;
      noteSoftware: string;
    };
    screenNotice: {
      title: string;
      action: string;
      firefox: string;
      chromium: string;
    };
    handOver: {
      title: (kind: ShareKind) => string;
      body: string;
      action: string;
    };
    stage: {
      label: string;
      /** The link before the bar that takes the keyboard straight to the stage. */
      skipTo: string;
      reconnecting: string;
      otherShares: string;
      empty: {
        budgetUsedUp: string;
        /** `day` is when the month resets and watching comes back. */
        budgetUsedUpOwner: (day: string) => string;
        budgetUsedUpMember: (day: string) => string;
        raiseInUsage: string;
        followingIdle: (name: string) => Part[];
        followingHint: string;
        notWatching: string;
        onlyYouSharing: string;
        noOneSharing: string;
        /** A share you were watching ended. No name: it was your own, from another tab or device. */
        shareEnded: (name: string | null, kind: ShareKind) => Part[];
        /** A share you picked brought no picture. */
        didNotOpen: (name: string | null, kind: ShareKind) => Part[];
        pickAgainHint: string;
        /** Under "Only you are sharing." once there is nothing left for you to share. */
        whoeverCanWatch: string;
        pickShareHint: string;
        startSharingHint: string;
        /** The same where the browser cannot capture a screen. */
        startSharingWebcamHint: string;
        watchShareLabel: (name: string, kind: ShareKind) => string;
        watchEverything: string;
      };
      /** The dino game, on the empty stage. */
      dino: {
        /** The row that opens it. */
        open: string;
        failed: string;
        /** The game's accessible name. */
        label: string;
        /** The Space key's name, on the drawn key. */
        space: string;
        /** The Down arrow key's name, for a screen reader. */
        down: string;
        jump: string;
        duck: string;
        leaderboard: string;
        /** A place on the leaderboard ("3rd"), drawn in capitals. */
        place: (n: number) => string;
        /**
         * What a screen reader hears as a run ends: its score, whether it is your new best in
         * the room, and your line on the leaderboard, null when it has none yet.
         */
        over: (score: number, newBest: boolean, yours: { score: number; place: number; of: number } | null) => string;
      };
      budgetStrip: {
        past: (level: "80%" | "95%") => string;
        stopsWhenOut: string;
        usageLink: string;
      };
      tile: {
        focus: (name: string, kind: ShareKind) => Part[];
        unfocus: string;
        leaveFullscreen: string;
        fullscreen: (name: string, kind: ShareKind) => Part[];
        stopWatching: (name: string, kind: ShareKind) => Part[];
        videoOnlyTag: string;
        mutedTag: string;
        receivedAtSr: string;
        pictureLabel: (name: string, kind: ShareKind, state: "live" | "connecting" | "noPicture") => string;
        clickForSound: string;
        clickForSoundLabel: (name: string, kind: ShareKind) => Part[];
      };
      audio: {
        mute: (name: string, kind: ShareKind) => Part[];
        unmute: (name: string, kind: ShareKind) => Part[];
        volumeOf: (name: string, kind: ShareKind) => string;
        volumeValue: (volume: number, muted: boolean) => string;
        hearEvery: string;
        hearOnly: (name: string, kind: ShareKind) => Part[];
      };
      quality: {
        groupLabel: (name: string, kind: ShareKind) => string;
        auto: string;
      };
    };
  };
  owner: {
    navLabel: string;
    /** For a screen reader, the link that shows the release the instance runs: that, and where it goes. */
    releasesLabel: (release: string) => string;
    /** In place of a section whose data did not load. */
    loadFailed: string;
    sections: {
      people: { label: string; description: string };
      invites: { label: string; description: string };
      rooms: { label: string; description: string };
      usage: { label: string; description: string };
    };
    meter: {
      title: string;
      ariaLabel: string;
      of: (budget: string) => string;
      valueText: (used: string, budget: string) => string;
    };
    people: {
      membersLabel: string;
      hereNowCount: (count: number) => string;
      hereNow: string;
      noDevice: string;
      ownerTag: string;
      stillStopping: (name: string) => Part[];
      removedNote: (name: string) => Part[];
      nobodyElse: string;
      onlyYouSoFar: string;
      summary: (total: number, hereNow: number) => string;
      pickHint: string;
      ownerSubtitle: string;
      notInAnyRoom: string;
      presentIn: (rooms: readonly Part[]) => Part[];
      hereTag: string;
      devicesHeading: string;
      noDeviceLeft: string;
      forgetOwnWarning: string;
      letBackIn: string;
      removeFromGraeae: string;
      letBackInCopied: (name: string) => Part[];
      letBackInReady: (name: string) => Part[];
      letBackInHint: (expires: string) => string;
      cancelInvite: string;
      inviteFailed: string;
    };
    invites: {
      pendingLabel: string;
      notUsedYet: string;
      newInvite: string;
      empty: string;
      namePlaceholder: string;
      createAndCopy: string;
      createFailed: string;
      nameMissing: string;
      roomsMissing: string;
      copiedStatus: (name: string, expires: string) => Part[];
      readyStatus: (name: string, expires: string) => Part[];
      unusedStatus: (expires: string) => string;
    };
    rooms: {
      everyRoom: string;
      newRoom: string;
      countHere: (count: number) => string;
      roomName: string;
      namePlaceholder: string;
      createRoom: string;
      createFailed: string;
      nameMissing: string;
      onlyYouAccess: string;
      renameFormLabel: (name: string) => string;
      renameFailed: string;
      /** The room's fixed address, set apart so it can render in monospace without translation. */
      addressStays: (address: string) => Part[];
      rename: string;
      access: string;
    };
    usage: {
      /** In place of the figures while they did not load; asked for again every 15 seconds. */
      loadFailed: string;
      thisMonth: string;
      period: (since: string, until: string) => string;
      progress: (pct: number, today: number, days: number) => string;
      usedSoFar: string;
      projected: string;
      usageBudget: string;
      included: string;
      costSoFar: string;
      projectedCost: string;
      nextReset: string;
      resetAt: (day: string) => string;
      runsOut: string;
      footnote: string;
      settingsLabel: string;
      gbPerMonth: string;
      costPerMonth: (zero: boolean, formatted: string) => string;
      budgetInvalid: string;
      budgetFailed: string;
      stopsWatching: string;
      pricingNote: (includedGb: string, perGbCost: string) => string;
      resetDayHeading: string;
      dayOfMonth: string;
      resetDayInvalid: string;
      resetDayFailed: string;
      nextResetSentence: (day: string) => string;
      resetDayHint: string;
      raise: {
        title: (amount: string) => string;
        action: (amount: string) => string;
        /** The most the new budget adds to a month's bill, `cost` set apart. */
        adds: (cost: string) => Part[];
        addsDetail: (
          includedGb: string,
          perGbCost: string,
          currentCostPositive: boolean,
          amount: string,
          maxCost: string,
        ) => string;
        addsZero: (cost: string, includedGb: string) => Part[];
      };
    };
  };
  words: {
    watchersLine: (names: readonly string[]) => Part[];
    /** Who is present, as the list of rooms shows it: up to six names, then how many more, names set apart for `<bdi>`. */
    namesLine: (names: readonly string[]) => Part[];
    gigabytes: (value: number) => string;
    wholeNumber: (value: number) => string;
    andList: (names: readonly string[]) => Part[];
    timeLeft: (until: number, now: number) => string;
    timeRemaining: (until: number, now: number) => string;
    timeAgo: (at: number, now: number) => string;
    deviceLabel: (browser: string, os: string) => string;
    dollars: (value: number) => string;
    day: (ms: number) => string;
  };
  removal: {
    fallbackRoom: string;
    action: (name: string) => Part[];
    fromRoomTitle: (name: string, room: string) => Part[];
    inRoomNow: (name: string, room: string) => Part[];
    notInRoomNow: (name: string, room: string) => Part[];
    keepsRooms: (rooms: readonly Part[]) => Part[];
    onlyRoom: (room: string) => Part[];
    fromInstanceTitle: (name: string) => Part[];
    inRoomsNow: (name: string, rooms: readonly Part[]) => Part[];
    notInAnyRoom: (name: string) => Part[];
    losesRooms: (rooms: readonly Part[]) => Part[];
    noRoomToLose: string;
    devicesForgotten: (count: number) => string;
    notSharing: (inOneRoom: boolean) => string;
    sharingEnds: (groups: readonly RemovalShareGroup[], inOneRoom: boolean) => Part[];
  };
}
