// English catalog: the baseline copy for graeae.

import { fill, plain } from "./parts.ts";
import type { Messages, Part } from "./types.ts";

function joinWords(words: readonly string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

function andList(names: readonly string[]): Part[] {
  const parts: Part[] = [];
  names.forEach((name, i) => {
    if (i > 0) parts.push({ text: i === names.length - 1 ? " and " : ", ", strong: false });
    parts.push({ text: name, strong: true });
  });
  return parts;
}

function joinParts(items: readonly (readonly Part[])[]): Part[] {
  const parts: Part[] = [];
  items.forEach((item, i) => {
    if (i > 0) parts.push({ text: i === items.length - 1 ? " and " : ", ", strong: false });
    parts.push(...item);
  });
  return parts;
}

function span(left: number): string {
  const days = Math.round(left / 86_400_000);
  if (days >= 2) return `${days}\u00A0days`;
  const hours = Math.round(left / 3_600_000);
  if (hours >= 2) return `${hours}\u00A0hours`;
  const minutes = Math.round(left / 60_000);
  return minutes >= 2 ? `${minutes}\u00A0minutes` : "a minute";
}

function shareWord(kind: "screen" | "webcam"): string {
  return kind;
}

// Given the slot "{name}" in place of a name, these make a sentence for `fill()`, which
// sets the name apart (a button names it in full; its tooltip isolates it in `<bdi>`).
function sharePhrase(name: string, kind: "screen" | "webcam"): string {
  return `${name}’s ${shareWord(kind)}`;
}

export const en: Messages = {
  common: {
    close: "Close",
    cancel: "Cancel",
    save: "Save",
    saved: "Saved",
    copy: "Copy",
    copied: "Copied",
    linkCopied: "Link copied",
    copyAgain: "Copy again",
    copyLink: "Copy link",
    forget: "Forget",
    keep: "Keep",
    dismiss: "Dismiss",
    loading: "Loading",
    owner: "Owner",
    member: "Member",
    you: "You",
    ownerPage: "Owner page",
    rooms: "Rooms",
    pageTitle: (page) => `${page} · graeae`,
    ownerSectionTitle: (section) => `${section} · Owner · graeae`,
  },
  nothingHere: {
    title: "Nothing here",
    body: "If someone sent you a link, ask them for a new one.",
    before: "Been here before?",
    goToGraeae: "Go to graeae",
  },
  invite: {
    title: "Invite",
    heading: "Your invite to graeae",
    joinAs: (name) => fill("Join as {name}", { name }),
    remember: "graeae will remember this browser as yours.",
    unreached: "Couldn’t reach graeae. Check your connection and try again.",
    tryAgain: "Try again",
  },
  setup: {
    title: "Setup",
    heading: "Set up graeae",
    body: "Paste the setup secret you deployed graeae with, and this browser becomes the owner’s.",
    secret: "Setup secret",
    nameHint: "The name everyone in your rooms sees. Left empty, it’s “Owner”.",
    submit: "Set up",
    secretEmpty: "Paste the setup secret.",
    secretWrong: "That’s not the setup secret. Copy it again from where you keep it.",
    secretUnusable: (secret, file) =>
      fill(
        "No secret works yet: this instance’s {secret} is missing or shorter than 32\u00A0characters. In the Cloudflare dashboard, open this Worker’s Settings › Variables and Secrets, press Rotate (or add it), paste a longer one and press Deploy. Or put it in {file} and deploy again. Then try again.",
        { secret, file },
      ),
    mediaTitle: "Secrets to fix",
    mediaHeading: "This browser is yours, but sharing won’t work yet",
    parts: { "media server": "Media server", relay: "Relay" },
    secretsLabel: "Secrets",
    unset: (count) => (count === 1 ? "This secret isn’t set." : "These secrets aren’t set."),
    refused: {
      "media server": "Cloudflare refuses these. Check that both come from the same application.",
      relay: "Cloudflare refuses these. Check that both come from the same key.",
    },
    takesAMinute: "If you just created the application, Cloudflare can take a minute to recognize it: wait, then check again.",
    openPage: (page) => `Open ${page} in the dashboard`,
    whereToFix: (file) =>
      fill(
        "Fix them in the Cloudflare dashboard: open this Worker’s Settings › Variables and Secrets, press Rotate on each (or add it), paste the right value and press Deploy. If you deploy from the command line, you can put them in {file} and deploy again instead.",
        { file },
      ),
    checkAgain: "Check again",
    stillWrong: "Checked again. Sharing still won’t work.",
    goToRooms: "Go to the rooms",
    goToRoom: "Go to the room",
  },
  rooms: {
    title: "Rooms",
    noOneHere: "No one here",
    sharesLive: (count) => `${count} ${count === 1 ? "share" : "shares"} live`,
    emptyTitle: "No rooms yet",
    emptyBody: "Ask the owner for access to a room. Once you have it, it opens here.",
  },
  you: {
    title: "You",
    displayName: {
      title: "Display name",
      description: "The name everyone in your rooms sees.",
      failed: "Couldn’t save your name. Try again.",
    },
    devices: {
      title: "Devices",
      description: "The browsers graeae remembers as yours.",
      listLabel: "Your devices",
      thisDevice: "This device",
      lastUsed: (ago) => `Last used ${ago}`,
      confirmThis: "Coming back on this browser takes a new invite.",
      confirmOther: "Using it again takes a new invite.",
      forgetThis: "Forget this device",
      forgetLabel: (device) => `Forget ${device}`,
      add: "Add a device",
      addFailed: "Couldn’t make the link. Try again.",
      forgetFailed: "Couldn’t forget the device. Try again.",
      linkRegionLabel: "Link for another browser",
      expiredHeading: "That link has expired",
      expiredBody: "Click Add a device for a new one.",
      copiedHeading: "The link is on your clipboard",
      readyHeading: "Your link is ready",
      copiedBody: (expires) => `Open it in your other browser. It works once and expires ${expires}.`,
      readyBody: (expires) => `Copy it and open it in your other browser. It works once and expires ${expires}.`,
    },
    appearance: {
      title: "Appearance",
      options: {
        dark: "Dark",
        light: "Light",
        system: "Match system",
      },
    },
    language: {
      title: "Language",
      matchBrowser: "Match browser",
    },
    shortcuts: {
      title: "Keyboard shortcuts",
      description: "In a room, single keys hide or show the bar, share your screen and open a surprise.",
      descriptionNoScreen: "In a room, single keys hide or show the bar and open a surprise.",
      options: { on: "On", off: "Off" },
    },
  },
  room: {
    news: {
      here: (name) => `${name} is here`,
      left: (name) => `${name} left`,
      live: (name, kind) => `${sharePhrase(name, kind)} is live`,
      watching: (name, kind) => `${name} is watching your ${shareWord(kind)}`,
    },
    bar: {
      peopleLabel: "People",
      hide: "Hide the bar",
      show: "Show the bar",
      here: "Here",
      notHere: "Not here",
      youTag: "you",
      reconnectingTag: "reconnecting",
      sharingTag: "sharing",
      follow: (name, { sharing, reconnecting }) =>
        fill(["Follow {name}", sharing && "sharing", reconnecting && "reconnecting"].filter(Boolean).join(", "), { name }),
    },
    shortcuts: {
      groupLabel: "Watch",
      webcams: "Watch every webcam",
      everything: "Watch everything",
      nothing: "Watch nothing",
    },
    shareKind: shareWord,
    shareButtons: {
      shareScreen: "Share screen",
      shareWebcam: "Share webcam",
      starting: "Starting…",
      screenLive: "Screen live",
      webcamLive: "Webcam live",
      startingScreen: "Starting screen share…",
      startingWebcam: "Starting webcam share…",
    },
    watchToggle: ({ name, kind, own, watched, reconnecting }) => {
      const whose = own ? "your" : "{name}’s";
      return fill(`${watched ? `Stop watching ${whose} ${kind}` : `Watch ${whose} ${kind}`}${reconnecting ? ", reconnecting" : ""}`, { name });
    },
    ownShare: {
      stop: "Stop",
      stopLabel: (kind) => `Stop sharing your ${kind}`,
      audioToggle: (kind, on) => (on ? `Turn your ${kind} audio off` : `Turn your ${kind} audio on`),
      previewLabel: (kind, hasPicture) => (hasPicture ? `Your ${kind}` : `Your ${kind}, with no picture`),
      handedOver: "Now sharing from your other device.",
      failed: (kind, why) => {
        if (why === "refused") return "graeae isn’t allowed to use your camera. Allow it in the address bar, then share again.";
        if (why === "missing") return "No camera found. Plug one in, then share again.";
        if (why === "held") return "Another program may be using your camera. Close it, then share again.";
        if (why === "system")
          return kind === "screen"
            ? "Your system doesn’t let this browser capture the screen. Allow it in the system settings, then share again."
            : "Your system doesn’t let this browser use the camera. Allow it in the system settings, then share again.";
        return kind === "screen" ? "Your screen share didn’t start. Try again." : "Your webcam share didn’t start. Try again.";
      },
      camera: {
        turn: (to) => (to === "front" ? "Switch to the front camera" : "Switch to the back camera"),
        switchTo: (name) => `Switch to ${name}`,
        switch: "Switch camera",
        title: "Camera",
        numbered: (number) => `Camera ${number}`,
        failed: (why) => {
          if (why === "refused") return "graeae isn’t allowed to use that camera. Allow it in the address bar, then switch again.";
          if (why === "missing") return "That camera isn’t connected any more. Plug it in, then switch again.";
          if (why === "held") return "Another program may be using that camera. Close it, then switch again.";
          if (why === "system") return "Your system doesn’t let this browser use that camera. Allow it in the system settings, then switch again.";
          return "That camera didn’t start. Try again.";
        },
        another: "The camera you chose isn’t connected, so this is another one.",
      },
      change: "Change what you share",
      changeFailed: (why) =>
        why === "system"
          ? "Your system doesn’t let this browser capture the screen. Allow it in the system settings, then change again."
          : "That didn’t start, so you’re still sharing the same thing. Try again.",
      note48Dismiss: "Dismiss the note on 48\u00A0fps",
      note48: "Capturing at 48\u00A0fps. Windows limits capture on a 144\u00A0Hz monitor. Set it to 120\u00A0Hz for 60\u00A0fps.",
      noteUploadDismiss: "Dismiss the note on your upload",
      noteUpload: (quality) =>
        `Your upload is too slow for 1080p, so this share is at ${quality === "720p30" ? "720p and 30\u00A0fps" : "720p"}.`,
      noteVideoOnly: "Video only. No one hears this share.",
      noteUnsent: "Video only, as this share started without sound. Stop and share again to send its sound.",
      noteSoftware: "Encoded in software, which uses more CPU and can slow your game.",
    },
    screenNotice: {
      title: "Before you pick",
      action: "Choose what to share",
      firefox:
        "In Firefox, a screen share is video only and may be less smooth. A Chromium browser such as Chrome sends sound too.",
      chromium: "A tab or a game’s window sends its sound. A whole screen is video only.",
    },
    handOver: {
      title: (kind) => (kind === "screen" ? "Your screen is already live" : "Your webcam is already live"),
      body: "It’s live from another tab or device. Stop it there and share from here?",
      action: "Share from here",
    },
    stage: {
      label: "Stage",
      skipTo: "Skip to the stage",
      reconnecting: "Reconnecting…",
      otherShares: "Other shares",
      empty: {
        budgetUsedUp: "This month’s usage budget is used up.",
        budgetUsedUpOwner: (day) => `Watching comes back on ${day}, or as soon as you raise the budget. Shares stay live.`,
        budgetUsedUpMember: (day) => `Watching comes back on ${day}, or as soon as the owner raises the budget. Shares stay live.`,
        raiseInUsage: "Raise it in Usage",
        followingIdle: (name) => fill("{name} isn’t sharing anything now.", { name }),
        followingHint: "What they share next appears here.",
        notWatching: "You’re not watching anything yet.",
        onlyYouSharing: "Only you are sharing.",
        noOneSharing: "No one is sharing yet.",
        shareEnded: (name, kind) => (name === null ? fill(`Your ${shareWord(kind)} share ended.`, {}) : fill(`${sharePhrase("{name}", kind)} share ended.`, { name })),
        didNotOpen: (name, kind) => (name === null ? fill(`Your ${shareWord(kind)} didn’t open.`, {}) : fill(`${sharePhrase("{name}", kind)} didn’t open.`, { name })),
        pickAgainHint: "Pick it again to try once more.",
        whoeverCanWatch: "Whoever is here can watch what you share.",
        pickShareHint: "Pick a share to watch it, or watch everything.",
        startSharingHint: "Share your screen or webcam, and whoever is here can watch it.",
        startSharingWebcamHint: "Share your webcam, and whoever is here can watch it.",
        watchShareLabel: (name, kind) => `Watch ${name}, ${shareWord(kind)}`,
        watchEverything: "Watch everything",
      },
      dino: {
        open: "Surprise me",
        failed: "Couldn’t load it. Reload the page to try again.",
        label: "Dinosaur game",
        space: "Space",
        down: "Down arrow",
        jump: "Jump",
        duck: "Duck",
        leaderboard: "Leaderboard",
        place: (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`,
        over: (score, newBest, yours) =>
          [
            `Game over. ${score}\u00A0${score === 1 ? "point" : "points"}${newBest ? ", your new best in this room" : yours ? "" : ", not a new best in this room"}.`,
            ...(yours && !newBest ? [`Your best in this room is ${yours.score}.`] : []),
            ...(yours ? [`Your place on the leaderboard: ${yours.place} of ${yours.of}.`] : []),
          ].join(" "),
      },
      budgetStrip: {
        past: (level) => `Usage is past ${level} of this month’s usage budget.`,
        stopsWhenOut: "Watching stops for everyone when it runs out.",
        usageLink: "Usage",
      },
      tile: {
        focus: (name, kind) => fill(`Focus ${sharePhrase("{name}", kind)}`, { name }),
        unfocus: "Show watched shares",
        leaveFullscreen: "Leave fullscreen",
        fullscreen: (name, kind) => fill(`Show ${sharePhrase("{name}", kind)} fullscreen`, { name }),
        stopWatching: (name, kind) => fill(`Stop watching ${sharePhrase("{name}", kind)}`, { name }),
        videoOnlyTag: "video only",
        mutedTag: "muted",
        receivedAtSr: "Received at",
        pictureLabel: (name, kind, state) => {
          const base = sharePhrase(name, kind);
          if (state === "connecting") return `${base}, connecting`;
          if (state === "noPicture") return `${base}, with no picture`;
          return base;
        },
        clickForSound: "Click for sound",
        clickForSoundLabel: (name, kind) => fill(`Click for the sound of ${sharePhrase("{name}", kind)}`, { name }),
      },
      audio: {
        mute: (name, kind) => fill(`Mute ${sharePhrase("{name}", kind)}`, { name }),
        unmute: (name, kind) => fill(`Unmute ${sharePhrase("{name}", kind)}`, { name }),
        volumeOf: (name, kind) => `Volume of ${sharePhrase(name, kind)}`,
        volumeValue: (volume, muted) => (muted ? `${volume}%, muted` : `${volume}%`),
        hearEvery: "Hear every share again",
        hearOnly: (name, kind) => fill(`Hear only ${sharePhrase("{name}", kind)}`, { name }),
      },
      quality: {
        groupLabel: (name, kind) => `Quality of ${sharePhrase(name, kind)}`,
        auto: "Auto",
      },
    },
  },
  owner: {
    navLabel: "Owner page",
    releasesLabel: (release) => `${release}, graeae’s releases on GitHub`,
    loadFailed: "Couldn’t load this section. Reload the page to try again.",
    sections: {
      people: {
        label: "People",
        description: "Everyone you have let in, with their rooms, devices and last visit.",
      },
      invites: {
        label: "Invites",
        description: "Invite someone by name, and see the invites nobody has used yet.",
      },
      rooms: {
        label: "Rooms",
        description: "Rename a room or make a new one. A room’s address never changes.",
      },
      usage: {
        label: "Usage",
        description: "What members have watched this month, against your usage budget.",
      },
    },
    meter: {
      title: "Usage",
      ariaLabel: "Usage this month",
      of: (budget) => `of ${budget}`,
      valueText: (used, budget) => `${used} of ${budget}`,
    },
    people: {
      membersLabel: "Members",
      hereNowCount: (count) => `${count} here now`,
      hereNow: "Here now",
      noDevice: "No device",
      ownerTag: "owner",
      stillStopping: (name) => fill("Still trying to stop what {name} was sharing and watching.", { name }),
      removedNote: (name) => fill("You removed {name} from graeae. Their devices are forgotten.", { name }),
      nobodyElse: "Nobody else yet. Someone you invite appears here once they click Join.",
      onlyYouSoFar: "Only you so far",
      summary: (total, hereNow) => `${total} members, ${hereNow} here now`,
      pickHint: "Pick someone to change their rooms, see their devices, let them back in or remove them.",
      ownerSubtitle: "The owner, with every room",
      notInAnyRoom: "Not in any room now",
      presentIn: (rooms) => fill("Present in {rooms}", { rooms }),
      hereTag: "here",
      devicesHeading: "Devices",
      noDeviceLeft: "No device left. “Let back in” makes them a new invite.",
      forgetOwnWarning: "This browser will lose access.",
      letBackIn: "Let back in",
      removeFromGraeae: "Remove from graeae",
      letBackInCopied: (name) => fill("{name}’s link is on your clipboard", { name }),
      letBackInReady: (name) => fill("{name}’s link is ready", { name }),
      letBackInHint: (expires) =>
        `Using it forgets their other devices and keeps their name and rooms. It works once and expires ${expires}.`,
      cancelInvite: "Cancel invite",
      inviteFailed: "Couldn’t make the invite. Try again.",
    },
    invites: {
      pendingLabel: "Pending invites",
      notUsedYet: "Not used yet",
      newInvite: "New invite",
      empty: "No unused invites. Someone you invite appears in People once they click Join.",
      namePlaceholder: "Ana",
      createAndCopy: "Create and copy link",
      createFailed: "Couldn’t make the invite. Check the name and rooms, then try again.",
      nameMissing: "Type their name.",
      roomsMissing: "Pick at least one room.",
      copiedStatus: (name, expires) =>
        fill("{name}’s link is on your clipboard. Send it to them. It works once and expires {expires}.", {
          name,
          expires: plain(expires),
        }),
      readyStatus: (name, expires) =>
        fill("{name}’s link is ready. Copy it and send it to them. It works once and expires {expires}.", {
          name,
          expires: plain(expires),
        }),
      unusedStatus: (expires) => `Nobody has used this invite yet. It works once and expires ${expires}.`,
    },
    rooms: {
      everyRoom: "Every room",
      newRoom: "New room",
      countHere: (count) => `${count} here`,
      roomName: "Room name",
      namePlaceholder: "Movie night",
      createRoom: "Create room",
      createFailed: "Couldn’t make the room. Check its name, then try again.",
      nameMissing: "Give the room a name.",
      onlyYouAccess: "Only you have access to a new room at first.",
      renameFormLabel: (name) => `Rename ${name}`,
      renameFailed: "Couldn’t rename the room. Check the name, then try again.",
      addressStays: (address) => fill("The address stays {address}", { address }),
      rename: "Rename",
      access: "Access",
    },
    usage: {
      loadFailed: "Couldn’t load usage. Trying again…",
      thisMonth: "This month",
      period: (since, until) => `${since} to ${until}`,
      progress: (pct, today, days) => `Members have used ${pct}% of the usage budget by day ${today} of ${days}.`,
      usedSoFar: "Used so far",
      projected: "Projected by the month’s end",
      usageBudget: "Usage budget",
      included: "Included by Cloudflare",
      costSoFar: "Cost so far",
      projectedCost: "Projected cost",
      nextReset: "Next reset",
      resetAt: (day) => `${day}, midnight UTC`,
      runsOut: "At this rate the usage budget runs out before the month ends.",
      footnote:
        "The usage budget does not limit your Cloudflare bill. graeae counts watching through Cloudflare’s relay twice toward the budget.",
      settingsLabel: "Usage settings",
      gbPerMonth: "GB a month",
      costPerMonth: (zero, formatted) => (zero ? `${formatted} a month` : `Up to ${formatted} a month`),
      budgetInvalid: "Enter a whole number of GB, 1 or more.",
      budgetFailed: "Couldn’t save the usage budget. Try again.",
      stopsWatching: "Members have already used that much. Saving it stops watching for everyone.",
      pricingNote: (includedGb, perGbCost) =>
        `Cloudflare includes ${includedGb}\u00A0GB a month. Watched media past that costs ${perGbCost} per GB. When usage reaches the budget, watching stops, but shares stay live.`,
      resetDayHeading: "Reset day",
      dayOfMonth: "Day of the month",
      resetDayInvalid: "Enter a day from 1 to 31.",
      resetDayFailed: "Couldn’t save the reset day. Try again.",
      nextResetSentence: (day) => `Next reset ${day}, at midnight UTC.`,
      resetDayHint: "Match it to your Cloudflare billing date. A month without that day resets on its last day.",
      raise: {
        title: (amount) => `Raise the usage budget to ${amount}\u00A0GB?`,
        action: (amount) => `Raise to ${amount}\u00A0GB`,
        adds: (cost) => fill("This can add up to {cost} a month to your Cloudflare bill.", { cost }),
        addsDetail: (includedGb, perGbCost, currentCostPositive, amount, maxCost) =>
          `Watched media past ${includedGb}\u00A0GB costs ${perGbCost} per GB.${currentCostPositive ? ` At ${amount}\u00A0GB, watching can cost up to ${maxCost} a month.` : ""}`,
        addsZero: (cost, includedGb) =>
          fill(`This adds {cost} to your Cloudflare bill. It stays within the ${includedGb}\u00A0GB Cloudflare includes each month.`, {
            cost,
          }),
      },
    },
  },
  words: {
    watchersLine: (names) => {
      if (names.length === 0) return [{ text: "No one watching", strong: false }];
      const shown = names.length <= 3 ? names : names.slice(0, 2);
      const parts: Part[] = [];
      shown.forEach((name, i) => {
        if (i > 0) {
          const last = i === shown.length - 1 && names.length <= 3;
          parts.push({ text: last ? " and " : ", ", strong: false });
        }
        parts.push({ text: name, strong: true });
      });
      if (names.length > 3) parts.push({ text: ` and ${names.length - 2}\u00A0others`, strong: false });
      parts.push({ text: " watching", strong: false });
      return parts;
    },
    namesLine: (names) => {
      const shown = names.length <= 6 ? names : names.slice(0, 5);
      const parts: Part[] = [];
      shown.forEach((name, i) => {
        if (i > 0) {
          const last = i === shown.length - 1 && names.length <= 6;
          parts.push({ text: last ? " and " : ", ", strong: false });
        }
        parts.push({ text: name, strong: true });
      });
      if (names.length > 6) parts.push({ text: ` and ${names.length - 5}\u00A0others`, strong: false });
      return parts;
    },
    gigabytes: (value) => {
      const digits = value < 10 ? 1 : 0;
      return `${value.toLocaleString("en", { maximumFractionDigits: digits })}\u00A0GB`;
    },
    wholeNumber: (value) => value.toLocaleString("en"),
    andList,
    timeLeft: (until, now) => `in ${span(until - now)}`,
    timeRemaining: (until, now) => `${span(until - now)} left`,
    timeAgo: (at, now) => {
      const ago = Math.max(0, now - at);
      const days = Math.round(ago / 86_400_000);
      if (days >= 60) return `${Math.round(days / 30)}\u00A0months ago`;
      if (days >= 14) return `${Math.round(days / 7)}\u00A0weeks ago`;
      if (days >= 2) return `${days}\u00A0days ago`;
      const hours = Math.round(ago / 3_600_000);
      if (hours >= 2) return `${hours}\u00A0hours ago`;
      const minutes = Math.round(ago / 60_000);
      if (minutes >= 2) return `${minutes}\u00A0minutes ago`;
      return minutes === 1 ? "a minute ago" : "just now";
    },
    deviceLabel: (browser, os) => {
      const known = (value: string) => value !== "" && value !== "Unknown";
      if (known(browser) && known(os)) return `${browser} on ${os}`;
      if (known(browser)) return browser;
      if (known(os)) return `A browser on ${os}`;
      return "A browser";
    },
    dollars: (value) => value.toLocaleString("en", { style: "currency", currency: "USD" }),
    day: (ms) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" }),
  },
  removal: {
    fallbackRoom: "a room",
    action: (name) => fill("Remove {name}", { name }),
    fromRoomTitle: (name, room) => fill("Remove {name} from {room}?", { name, room }),
    inRoomNow: (name, room) =>
      fill("{name} is in {room} now. Within about 2\u00A0seconds, their page there will say “Nothing here”.", { name, room }),
    notInRoomNow: (name, room) => fill("{name} is not in {room} now.", { name, room }),
    keepsRooms: (rooms) => fill("They keep {rooms}.", { rooms }),
    onlyRoom: (room) => fill("{room} is their only room. They stay a member with no room until you tick one.", { room }),
    fromInstanceTitle: (name) => fill("Remove {name} from graeae?", { name }),
    inRoomsNow: (name, rooms) =>
      fill("{name} is in {rooms} now. Within about 2\u00A0seconds, every page of theirs will say “Nothing here”.", { name, rooms }),
    notInAnyRoom: (name) => fill("{name} is not in any room now.", { name }),
    losesRooms: (rooms) => fill("They lose {rooms}.", { rooms }),
    noRoomToLose: "They have no room to lose.",
    devicesForgotten: (count) => {
      const forgotten =
        count === 0
          ? "They have no device left to forget."
          : count === 1
            ? "Their device is forgotten."
            : `Their ${count} devices are forgotten.`;
      return `${forgotten} Coming back takes a new invite.`;
    },
    notSharing: (inOneRoom) => (inOneRoom ? "They aren’t sharing anything there." : "They aren’t sharing anything."),
    sharingEnds: (groups, inOneRoom) => {
      const total = groups.reduce((count, group) => count + group.kinds.length, 0);
      const phrase = (kinds: readonly ("screen" | "webcam")[]) =>
        `${joinWords(kinds)} ${kinds.length > 1 ? "shares" : "share"}`;
      const items = inOneRoom
        ? [plain(`${phrase(groups[0]!.kinds)} there`)]
        : groups.map((group) => fill(`${phrase(group.kinds)} in {room}`, { room: group.roomName }));
      return fill(`Their {items} ${total > 1 ? "end" : "ends"} for everyone watching.`, { items: joinParts(items) });
    },
  },
};
