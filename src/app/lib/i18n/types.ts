// Shape of every locale's message catalog. Every catalog satisfies this interface, so
// missing keys, extra keys, or mismatched parameters fail typecheck.

import type { ShareKind } from "../../../shared/socket/shares.ts";

/** A piece of a sentence about members: a display name, or the words between names. */
export interface Part {
  text: string;
  name: boolean;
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
    copyAgain: string;
    copyLink: string;
    remove: string;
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
  };
  invite: {
    joinAs: (name: string) => string;
    remember: string;
  };
  setup: {
    missingTitle: string;
    missingHeading: string;
    missingBodyBefore: (count: number) => string;
    missingBodyAfter: string;
    missingListLabel: string;
    goToRooms: string;
    goToRoom: string;
  };
  rooms: {
    title: string;
    noOneHere: string;
    /** A member with access to no room, on the list (shown under Persona 4 only for now). */
    none: string;
    sharesLive: (count: number) => string;
  };
  you: {
    title: string;
    /** Persona 4's config screen only: its tabs (the first named `nameTab`), and the help line for the current one. */
    sectionsLabel: string;
    nameTab: string;
    help: { name: string; devices: string; appearance: string; language: string };
    displayName: {
      title: string;
      description: string;
      failed: (max: number) => string;
    };
    devices: {
      title: string;
      description: string;
      listLabel: string;
      thisDevice: string;
      lastUsed: (ago: string) => string;
      confirmThis: string;
      forgetThis: string;
      add: string;
      addFailed: string;
      linkRegionLabel: string;
      linkLabel: string;
      expiredHeading: string;
      expiredBody: string;
      copiedHeading: string;
      readyHeading: string;
      copiedBody: (expires: string) => string;
      readyBody: (expires: string) => string;
    };
    appearance: {
      title: string;
      options: Record<"dark" | "light" | "system" | "persona4", string>;
    };
    language: {
      title: string;
      matchBrowser: string;
    };
  };
  room: {
    bar: {
      peopleLabel: string;
      hide: string;
      show: string;
      here: string;
      notHere: string;
      youTag: string;
      reconnectingTag: string;
      follow: (name: string, reconnecting: boolean) => string;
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
    }) => string;
    ownShare: {
      stop: string;
      stopLabel: (kind: ShareKind) => string;
      audioToggle: (kind: ShareKind, on: boolean) => string;
      previewLabel: (kind: ShareKind, hasPicture: boolean) => string;
      handedOver: string;
      failed: (kind: ShareKind) => string;
      note48Dismiss: string;
      note48: string;
      noteUploadDismiss: string;
      noteUpload: (quality: "720p" | "720p30") => string;
      noteVideoOnly: string;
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
      reconnecting: string;
      otherShares: string;
      empty: {
        budgetUsedUp: string;
        budgetUsedUpOwner: string;
        budgetUsedUpMember: string;
        raiseInUsage: string;
        followingIdle: (name: string) => string;
        followingHint: string;
        notWatching: string;
        onlyYouSharing: string;
        noOneSharing: string;
        pickShareHint: string;
        startSharingHint: string;
        watchShareLabel: (name: string, kind: ShareKind) => string;
        watchEverything: string;
        /** How many shares Watch everything brings, as a count under it. */
        everythingCount: (count: number) => string;
      };
      budgetStrip: {
        past: (level: "80%" | "95%") => string;
        stopsWhenOut: string;
        usageLink: string;
      };
      tile: {
        focus: (name: string, kind: ShareKind) => string;
        backToGrid: string;
        leaveFullscreen: string;
        fullscreen: (name: string, kind: ShareKind) => string;
        stopWatching: (name: string, kind: ShareKind) => string;
        videoOnlyTag: string;
        mutedTag: string;
        receivedAtSr: string;
        pictureLabel: (name: string, kind: ShareKind, state: "live" | "connecting" | "noPicture") => string;
        clickForSound: string;
        clickForSoundLabel: (name: string, kind: ShareKind) => string;
      };
      audio: {
        mute: (name: string, kind: ShareKind) => string;
        unmute: (name: string, kind: ShareKind) => string;
        volumeOf: (name: string, kind: ShareKind) => string;
        volumeValue: (volume: number, muted: boolean) => string;
        hearEvery: string;
        hearOnly: (name: string, kind: ShareKind) => string;
      };
      quality: {
        groupLabel: (name: string, kind: ShareKind) => string;
        /** The folded chip's name: the group's, then the quality it shows ("Auto", "720p"). */
        chip: (name: string, kind: ShareKind, quality: string) => string;
        auto: string;
      };
    };
  };
  owner: {
    navLabel: string;
    /** Each section: its name, its lead, and `help`, the one line on what it is that Persona 4's band shows above the meter (never the lead again). */
    sections: {
      people: { label: string; description: string; help: string };
      invites: { label: string; description: string; help: string };
      rooms: { label: string; description: string; help: string };
      usage: { label: string; description: string; help: string };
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
      /** A member's remembered devices, counted, on a Persona 4 row: "2 devices". */
      deviceCount: (count: number) => string;
      ownerTag: string;
      stillStopping: (name: string) => string;
      removedNote: (name: string) => string;
      nobodyElse: string;
      onlyYouSoFar: string;
      summary: (total: number, hereNow: number) => string;
      pickHint: string;
      ownerSubtitle: string;
      notInAnyRoom: string;
      presentIn: (rooms: string) => string;
      hereTag: string;
      devicesHeading: string;
      noDeviceLeft: string;
      forgetOwnWarning: string;
      letBackIn: string;
      removeFromGraeae: string;
      letBackInCopied: (name: string) => string;
      letBackInReady: (name: string) => string;
      letBackInHint: (expires: string) => string;
      inviteLinkLabel: string;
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
      copiedStatus: (name: string, expires: string) => string;
      readyStatus: (name: string, expires: string) => string;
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
      onlyYouAccess: string;
      renameFormLabel: (name: string) => string;
      renameFailed: string;
      addressStays: (address: string) => string;
      addressLabel: string;
      rename: string;
      access: string;
    };
    usage: {
      thisMonth: string;
      /** Persona 4's big usage bar: the flag on where use is now, and its legend's two keys. */
      now: string;
      legendUsed: string;
      legendProjected: string;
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
        addsBefore: string;
        addsAfter: string;
        addsDetail: (
          includedGb: string,
          perGbCost: string,
          currentCostPositive: boolean,
          amount: string,
          maxCost: string,
        ) => string;
        addsZeroBefore: string;
        addsZeroAfter: (includedGb: string) => string;
      };
    };
  };
  words: {
    watchersLine: (names: readonly string[]) => Part[];
    gigabytes: (value: number) => string;
    wholeNumber: (value: number) => string;
    andList: (names: readonly string[]) => string;
    timeLeft: (until: number, now: number) => string;
    timeRemaining: (until: number, now: number) => string;
    timeAgo: (at: number, now: number) => string;
    deviceLabel: (browser: string, os: string) => string;
    dollars: (value: number) => string;
    day: (ms: number) => string;
  };
  removal: {
    fallbackRoom: string;
    fromRoomTitle: (name: string, room: string) => string;
    inRoomNow: (name: string, room: string) => string;
    notInRoomNow: (name: string, room: string) => string;
    keepsRooms: (rooms: string) => string;
    onlyRoom: (room: string) => string;
    fromInstanceTitle: (name: string) => string;
    inRoomsNow: (name: string, rooms: string) => string;
    notInAnyRoom: (name: string) => string;
    losesRooms: (rooms: string) => string;
    noRoomToLose: string;
    devicesForgotten: (count: number) => string;
    notSharing: (inOneRoom: boolean) => string;
    sharingEnds: (groups: readonly RemovalShareGroup[], inOneRoom: boolean) => string;
  };
}
