<script lang="ts">
  // A room: the bar of people on the left and the stage filling the rest. Who is here
  // and what is live come over the tab's socket; your own shares sit at the bar's foot.
  // A share's icon on its sharer's row puts it on this tab's stage or takes it off.
  import { tick, untrack } from "svelte";
  import { sample, SampleScene } from "$sample";
  import type { Scene } from "../sample/types.ts";
  import BarHeader from "$lib/components/room/BarHeader.svelte";
  import BudgetStrip from "$lib/components/room/BudgetStrip.svelte";
  import Bar from "$lib/components/room/Bar.svelte";
  import OwnShare from "$lib/components/room/OwnShare.svelte";
  import PeopleHeading from "$lib/components/room/PeopleHeading.svelte";
  import PersonRow from "$lib/components/room/PersonRow.svelte";
  import Rail from "$lib/components/room/Rail.svelte";
  import SharePreview from "$lib/components/room/SharePreview.svelte";
  import HandOverOffer from "$lib/components/room/HandOverOffer.svelte";
  import ScreenNotice from "$lib/components/room/ScreenNotice.svelte";
  import SharerNote from "$lib/components/room/SharerNote.svelte";
  import ShareButtons from "$lib/components/room/ShareButtons.svelte";
  import Shortcuts from "$lib/components/room/Shortcuts.svelte";
  import Stage from "$lib/components/room/Stage.svelte";
  import StageEmpty from "$lib/components/room/StageEmpty.svelte";
  import StageShares, { type LiveChoice } from "$lib/components/room/StageShares.svelte";
  import type { PanelPlace } from "$lib/components/room/FootPanel.svelte";
  import StageTile from "$lib/components/room/StageTile.svelte";
  import WatchedPicture from "$lib/components/room/WatchedPicture.svelte";
  import YouMenu from "$lib/components/YouMenu.svelte";
  import Loading from "$lib/components/Loading.svelte";
  import PageTitle from "$lib/components/PageTitle.svelte";
  import Problem from "$lib/components/Problem.svelte";
  import { capturesScreens, narrow, noHover } from "$lib/abilities.svelte.js";
  import { Announcer } from "$lib/announce.svelte.js";
  import { Hearing } from "$lib/hearing.js";
  import { language, t, textOf } from "$lib/i18n/index.svelte.js";
  import { keepAwake } from "$lib/keep-awake.js";
  import { isShortcut } from "$lib/keys.js";
  import { cameraChoice } from "$lib/media/index.js";
  import { RoomClient } from "$lib/room-client.svelte.js";
  import { roomNews, type RoomLook } from "$lib/room-news.js";
  import { readStored, writeStored } from "$lib/stored.js";
  import { holdUntil, viewShown } from "$lib/swap.svelte.js";
  import { day } from "$lib/words.js";
  import type { LiveShare, Person, ShareKind } from "../../shared/socket/index.ts";
  import { sameShare } from "../../shared/socket/watching.ts";
  import type { Sharing } from "$lib/share.js";
  import { focusByKeys, focusDrawn } from "$lib/focus.js";
  import { pictureFullscreen } from "$lib/fullscreen.svelte.js";
  import { keyShortcuts } from "$lib/shortcuts.svelte.js";
  import { theme } from "$lib/theme.svelte.js";
  import type { Params } from "../router/router.svelte.ts";
  import NothingHere from "./NothingHere.svelte";

  let { params }: { params: Params } = $props();

  const room = sample?.room ?? null;

  // The tab's one connection to the room, for as long as the page is mounted. Leaving the
  // page closes it once the next page swaps in, at most 300ms later (see
  // `$lib/swap.svelte.ts`), which ends this tab's presence.
  let client = $state<RoomClient | null>(null);

  $effect(() => {
    if (sample) return;
    const opened = new RoomClient(params.room ?? "");
    client = opened;
    return () => opened.close();
  });

  const view = $derived(client?.view ?? null);
  const refused = $derived(client?.refused ?? false);
  // Removed, or let in no more: the page shows "nothing here", and nothing stays captured behind it.
  $effect(() => {
    if (refused) untrack(() => client?.close());
  });
  const name = $derived(room?.name ?? view?.room.name ?? null);
  const owner = $derived(room?.gear ?? view?.people.you.owner ?? false);
  holdUntil(() => !!sample || refused || view !== null);

  // The bar's people: those present first, then, dimmed, those with access who are not.
  // Each group is in alphabetical order, and your own row closes the present ones.
  const byName = (a: Person, b: Person) => a.name.localeCompare(b.name, language.locale);
  const people = $derived.by(() => {
    if (!view) return null;
    const present = new Set(view.presence.present);
    const reconnecting = new Set(view.presence.reconnecting);
    const others = view.people.members.filter((person) => person.id !== view.people.you.id);
    return {
      you: view.people.members.find((person) => person.id === view.people.you.id)?.name ?? "",
      here: others
        .filter((person) => present.has(person.id))
        .map((person) => ({ ...person, reconnecting: reconnecting.has(person.id) }))
        .toSorted(byName),
      away: others.filter((person) => !present.has(person.id)).toSorted(byName),
    };
  });
  // Your own name, for the avatar in the header and at the rail's foot.
  const me = $derived(room?.me ?? (people?.you || null));

  // Whether a member has a live share of a kind. Each live share is an icon on its
  // sharer's row, lit while this tab watches it.
  const isLive = (member: string, kind: ShareKind) =>
    !!view?.shares.live.some((share) => share.member === member && share.kind === kind);
  const rowShare = (member: string, kind: ShareKind) =>
    isLive(member, kind)
      ? {
          watched: !!client?.wants({ member, kind }),
          reconnecting: !!view?.shares.live.some(
            (share) => share.member === member && share.kind === kind && share.reconnecting,
          ),
        }
      : null;
  const toggle = (member: string, kind: ShareKind) => client?.toggle({ member, kind });

  const nameOf = (id: string) => view?.people.members.find((person) => person.id === id)?.name ?? "";

  // Who comes and goes, whose share goes live and who starts watching yours, read out by a
  // screen reader from a region kept for it: the bar shows each, but says none of them.
  const said = new Announcer();
  let looked: RoomLook | null = null;
  // Everyone's names as of that look. One who has left is read from it: by the time their
  // leaving is seen, the members may no longer hold them (a member removed goes from both).
  let lookedNames = new Map<string, string>();
  $effect(() => {
    if (!view) {
      looked = null;
      lookedNames = new Map();
      return;
    }
    const names = new Map(view.people.members.map((person) => [person.id, person.name]));
    const before = lookedNames;
    lookedNames = names;
    const nameIn = (id: string, first: Map<string, string>, then: Map<string, string>) => first.get(id) ?? then.get(id) ?? "";
    const you = view.people.you.id;
    const look: RoomLook = {
      present: new Set(view.presence.present.filter((id) => id !== you)),
      live: new Set(view.shares.live.filter((share) => share.member !== you).map((share) => `${share.member}:${share.kind}`)),
      watching: Object.fromEntries(
        view.watching.watchers
          .filter((entry) => entry.share.member === you)
          .map((entry) => [entry.share.kind, new Set(entry.members.filter((id) => id !== you))]),
      ),
    };
    const news = looked ? roomNews(looked, look) : [];
    looked = look;
    if (news.length === 0) return;
    const words = untrack(() => t().room.news);
    said.say(
      news
        .map((item) =>
          item.type === "left"
            ? words.left(nameIn(item.member, before, names))
            : item.type === "here"
              ? words.here(nameIn(item.member, names, before))
              : words[item.type](nameIn(item.member, names, before), item.kind),
        )
        .join(". "),
    );
  });

  // Your own shares from this tab, at the bar's foot once they are live.
  const mine = $derived((client?.mine ?? []).filter((share) => share.state !== "starting"));
  const starting = (kind: ShareKind) =>
    !!client?.mine.some((share) => share.kind === kind && share.state === "starting");
  // A share of yours sent from this tab. One of each kind per member at a time: a share
  // of that kind live from another tab or device can be handed over to this one.
  const liveHere = (kind: ShareKind) =>
    room ? room.mine.some((share) => share.kind === kind) : mine.some((share) => share.kind === kind);
  const liveElsewhere = (kind: ShareKind) => !!view && !liveHere(kind) && isLive(view.people.you.id, kind);
  const shareButtons: Sharing = $derived({
    capturesScreens,
    screenLive: liveHere("screen"),
    screenStarting: starting("screen"),
    webcamLive: liveHere("webcam"),
    webcamStarting: starting("webcam"),
  });

  // Pressing a share button while that kind of yours is live elsewhere offers to stop it
  // there and share from here. The offer goes once that share ends by itself.
  let offer = $state<ShareKind | null>(null);
  $effect(() => {
    if (offer && !liveElsewhere(offer)) offer = null;
  });

  // "Share screen" goes straight to the browser's picker. The first time on this device a
  // short notice comes first, once; going on from it is the click that opens the picker.
  const NOTICE_KEY = "graeae:screen-notice";
  let notice = $state(false);
  /** What the notice leads to: a new screen share, one that hands over the one live elsewhere, or a change of the live one. */
  let picksFor: "share" | "handover" | "change" = "share";

  // The notice and the offer open where the button pressed was: in the bar (or beside the
  // rail), or on the empty stage while it offers sharing. A key press asks in the bar.
  let pressedOn = $state<"bar" | "stage">("bar");

  /** A share button was pressed: what came of the last press is over. */
  function pressed(from: "bar" | "stage") {
    pressedOn = from;
    client?.dismissFailed();
  }

  function shareScreen(from: "bar" | "stage" = "bar") {
    if (!client || !capturesScreens || shareButtons.screenLive || shareButtons.screenStarting) return;
    pressed(from);
    if (liveElsewhere("screen")) {
      notice = false;
      offer = "screen";
    } else pickScreen("share");
  }

  /** Change was pressed on your live screen share: the picker again, asked as for a new one. */
  function changeScreen() {
    pressed("bar");
    offer = null;
    pickScreen("change");
  }

  function shareWebcam(from: "bar" | "stage" = "bar") {
    if (!client || shareButtons.webcamLive || shareButtons.webcamStarting) return;
    pressed(from);
    if (liveElsewhere("webcam")) {
      notice = false;
      offer = "webcam";
    } else void client.shareWebcam();
  }

  function pickScreen(what: typeof picksFor) {
    picksFor = what;
    if (readStored(NOTICE_KEY) === "seen") openPicker();
    else notice = true;
  }

  function openPicker() {
    // Stopped with the notice open, there is nothing left to change: what is picked is a new share.
    if (picksFor === "change" && liveHere("screen")) void client?.changeScreen();
    else void client?.shareScreen({ handOver: picksFor === "handover" });
  }

  function noticeRead() {
    notice = false;
    writeStored(NOTICE_KEY, "seen");
    openPicker();
  }

  function handOver() {
    const kind = offer;
    offer = null;
    if (kind === "screen") pickScreen("handover");
    else if (kind === "webcam") void client?.shareWebcam({ handOver: true });
  }

  // Your own live shares sent from another tab or device, which this tab can watch.
  const ownRowShare = (kind: ShareKind) =>
    !!view && !mine.some((share) => share.kind === kind) ? rowShare(view.people.you.id, kind) : null;

  // The stage: the shares this tab watches, while they are live, in the order it began
  // watching them. A share is on it from the click that chose it, connecting until its
  // picture arrives, and off it from the click that let it go.
  // The sample's made-up shares stand in for them under `?sample`.
  interface Tile {
    key: string;
    name: string;
    kind: ShareKind;
    /** A screen share with no screen audio. */
    videoOnly?: boolean;
    /** A screen share with screen audio, which this tab hears. */
    sound?: boolean;
    /** A share at two qualities: the viewer may choose which they watch it at. */
    twoQualities?: boolean;
    /** It arrives at the lower of its two qualities. */
    lower?: boolean;
    /** Chosen, and on its way: the instance has not pulled it to this tab yet. */
    arriving?: boolean;
    share?: LiveShare;
    stream?: MediaStream | null;
    scene?: Scene;
  }
  const tiles: Tile[] = $derived(
    room
      ? room.stage.map((share) => ({ key: share.id, name: share.name, kind: share.kind, scene: share.scene }))
      : (client?.staged ?? [])
          .filter((share) => isLive(share.member, share.kind))
          .map((share) => {
            const listed = view?.shares.live.find((live) => sameShare(live, share));
            const picture = client?.pictures.find((candidate) => sameShare(candidate.share, share));
            const twoQualities = listed?.twoQualities === true;
            return {
              key: `${share.member}:${share.kind}`,
              name: nameOf(share.member),
              kind: share.kind,
              videoOnly: listed?.audio === false,
              sound: listed?.audio === true,
              twoQualities,
              lower: twoQualities && picture?.received === "720p",
              arriving: !picture,
              share,
              stream: picture?.stream ?? null,
            };
          }),
  );

  // The shares drawn on the stage (StageTile's `drawn`): a tile that remounts as it moves
  // between the grid, the focus and the strip is already among them, so it does not grow in
  // again. One that leaves the stage is forgotten, so watched again it grows in again.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: each tile reads it once, as it mounts
  const drawn = new Set<string>();
  $effect(() => {
    const on = new Set(tiles.map((tile) => tile.key));
    for (const key of drawn) if (!on.has(key)) drawn.delete(key);
  });

  // The focused share, large above a strip of the others, while it is on the stage.
  let focusedKey = $state<string | null>(null);
  const focusedTile = $derived(tiles.find((tile) => tile.key === focusedKey) ?? null);
  $effect(() => {
    // A focused share that leaves the stage is forgotten, so it comes back into the grid.
    if (focusedKey && !focusedTile) focusedKey = null;
  });

  // The tile whose own Focus or Back control just moved it, pressed from the keyboard: that
  // control takes the focus in its new place. A tile that remounts drops the focus otherwise.
  let claimKey = $state<string | null>(null);

  // What can take the focus: in a radio group, only its checked option.
  const CONTROLS = 'button:not([tabindex="-1"]), a[href], input:not([tabindex="-1"])';

  /**
   * Stops watching from the tile. From the keyboard, the focus goes to the share's icon on its
   * row. With the bar folded there is none, so it goes to the nearest tile's control that is
   * drawn (skipping those a small tile hides): the first of the tile after it, else the last of
   * the one before it, and so on outwards. Tiles are found again by share (`data-tile`), so the
   * order holds when they remount in another place. Then any control on the stage, or the stage
   * itself once nothing is left on it. The tile is the one whose Stop was pressed (`gone`), not
   * the focus: a screen reader can press a control without moving the focus to it.
   */
  async function stopWatching(share: LiveShare, gone: string, byKeyboard: boolean) {
    if (!byKeyboard) {
      client?.unwatch(share);
      return;
    }
    const keys = [...document.querySelectorAll<HTMLElement>("#stage figure[data-tile]")].map((figure) => figure.dataset.tile ?? "");
    const at = keys.indexOf(gone);
    const after = at === -1 ? [] : keys.slice(at + 1);
    const before = at === -1 ? [] : keys.slice(0, at).reverse();
    client?.unwatch(share);
    await tick();
    const row = document.getElementById(`watch-${share.member}-${share.kind}`);
    if (row && focusDrawn(row)) return;
    const controlsOf = (key: string) => [
      ...(document.querySelector(`#stage figure[data-tile="${CSS.escape(key)}"]`)?.querySelectorAll<HTMLElement>(CONTROLS) ?? []),
    ];
    for (let step = 0; step < Math.max(after.length, before.length); step++) {
      const next = after[step];
      const previous = before[step];
      if (next !== undefined && controlsOf(next).some(focusDrawn)) return;
      if (previous !== undefined && controlsOf(previous).reverse().some(focusDrawn)) return;
    }
    if ([...(document.getElementById("stage")?.querySelectorAll<HTMLElement>(CONTROLS) ?? [])].some(focusDrawn)) return;
    document.getElementById("stage")?.focus();
  }

  // What happened to a share of yours: "Now sharing from your other device", or why one did not
  // start. A screen reader hears each once, from `said`: the line itself may move, as the bar
  // folds or the stage stops offering sharing.
  $effect(() => {
    const failed = client?.failed;
    if (failed) said.say(untrack(() => t().room.ownShare.failed(failed.kind, failed.why)));
  });
  let handedBefore = 0;
  $effect(() => {
    const handed = client?.handedOver.length ?? 0;
    if (handed > handedBefore) said.say(untrack(() => t().room.ownShare.handedOver));
    handedBefore = handed;
  });

  // Each goes with its close button: pressed from the keyboard, the focus goes on to the button
  // that shares that kind again from here.
  async function dismissNews(event: MouseEvent, kind: ShareKind | undefined, dismiss: () => void) {
    dismiss();
    if (event.detail !== 0) return;
    await tick();
    const now = document.activeElement;
    if (kind && (now === null || now === document.body))
      document.getElementById(`${newsOnStage ? "stage-" : ""}share-${kind}`)?.focus();
  }
  const dismissHandedOver = (event: MouseEvent) => dismissNews(event, client?.handedOver[0], () => client?.dismissHandedOver());
  const dismissFailed = (event: MouseEvent) => dismissNews(event, client?.failed?.kind, () => client?.dismissFailed());

  // What this tab hears of the watched shares with screen audio: all of them at once, each
  // at its member's volume, kept on this device, unless muted for this watch.
  const hearing = new Hearing();
  const sounding = $derived(tiles.filter((tile) => tile.sound).map((tile) => tile.key));
  $effect(() => hearing.keep(tiles.map((tile) => tile.key)));
  const audioOf = (tile: Tile) =>
    tile.sound && tile.share
      ? {
          volume: hearing.volume(tile.share.member),
          muted: hearing.isMuted(tile.key),
          only: sounding.length > 1 ? hearing.isOnly(tile.key, sounding) : null,
          onvolume: (volume: number) => tile.share && hearing.setVolume(tile.share.member, tile.key, volume),
          onmute: (muted: boolean) => hearing.setMuted(tile.key, muted),
          ononly: () => hearing.hearOnly(tile.key, sounding),
        }
      : null;

  // On a phone the screen stays on while this tab watches a share or sends one. Where the
  // pointer can hover, the monitor sleeps as it is set to.
  const awake = $derived(noHover.current && (tiles.length > 0 || mine.length > 0));
  $effect(() => {
    if (awake) return keepAwake();
  });

  // The names of the members watching one of your own shares, for its preview.
  const watchersOf = (share: LiveShare) =>
    (view?.watching.watchers.find((entry) => sameShare(entry.share, share))?.members ?? []).map(nameOf);

  // Whether the bar is folded into the rail is kept on this device. Under 40rem there is no
  // rail, whose names show only in tooltips, which a touch never opens, and which would take
  // its width from the pictures: the choice kept waits for a wider window.
  const FOLDED_KEY = "graeae:rail";
  let foldedChoice = $state(readStored(FOLDED_KEY) === "1");
  const folded = $derived(foldedChoice && !narrow.current);
  /** How much of the window's top the stage keeps while the page scrolls under it. */
  let covers = $state(0);

  // The toggle pressed goes as the other side comes. Pressed from the keyboard, the focus goes
  // to the toggle that took its place; so it does after "[" when the focus was on the toggle,
  // which went. A click leaves it, as a click anywhere does (on the new toggle, its tooltip
  // would open and stay under no pointer).
  async function fold(value: boolean, by: "keyboard" | "key" | "pointer") {
    const before = document.activeElement;
    foldedChoice = value;
    // The bar's You menu goes with it, and does not open again at the rail's.
    menuOpen = false;
    writeStored(FOLDED_KEY, value ? "1" : "0");
    if (by === "pointer") return;
    await tick();
    const now = document.activeElement;
    const lost = now !== before && (now === null || now === document.body);
    if (by === "keyboard" || lost) document.getElementById(value ? "bar-show" : "bar-hide")?.focus();
  }

  // A room still on its way to the screen leaves keys to the page that is, and one under an
  // overlay leaves them to the overlay. Under a fullscreen picture they would open something
  // behind it, where nobody sees it. None works while they are turned off on "You".
  const shown = viewShown();
  function onkeydown(event: KeyboardEvent) {
    if (!shown() || !keyShortcuts.on || pictureFullscreen()) return;
    if (event.key === "[" && !narrow.current && isShortcut(event)) {
      event.preventDefault();
      void fold(!folded, "key");
    } else if (event.key.toLowerCase() === "s" && capturesScreens && !event.altKey && !event.repeat && isShortcut(event)) {
      // In an open menu a letter goes to the item it starts.
      if (event.target instanceof Element && event.target.closest("[role=menu]")) return;
      event.preventDefault();
      shareScreen();
    } else if (event.key === " " && !event.altKey && !event.repeat && isShortcut(event) && stageOffers && !asking && !gameOn) {
      // A Space on a control is that control's press.
      if (event.target instanceof Element && event.target.closest(`${CONTROLS}, [role=menu], [role=dialog]`)) return;
      event.preventDefault();
      void openGame();
    }
  }

  // Escape closes what a share button asked, wherever the focus is, and else goes from the focused
  // share back to the grid. A fullscreen picture leaves fullscreen by it first, and the You menu
  // and a panel with the focus in it close by their own. Heard before anything else hears it,
  // while all of those still say what the press found; so a tooltip open under the pointer, as on
  // the Focus just pressed, does not take it either.
  function onkeydowncapture(event: KeyboardEvent) {
    if (event.key !== "Escape" || event.repeat || event.defaultPrevented || !shown() || pictureFullscreen() || menuOpen) return;
    if (event.target instanceof Element && event.target.closest("[role=menu], [role=dialog]")) return;
    if (asking) {
      notice = false;
      offer = null;
      // Nothing open any more, a game under it would take the same press for its own.
      event.stopImmediatePropagation();
    } else if (focusedTile) {
      // The tiles remount: the one the keyboard was on keeps the focus.
      const on = document.activeElement?.closest<HTMLElement>("#stage figure[data-tile]");
      claimKey = (focusByKeys() && on?.dataset.tile) || null;
      focusedKey = null;
    } else return;
    event.preventDefault();
  }

  // How far the month has gone into the usage budget, as you are told it: the owner from
  // 80%, everyone from 95%. A warning runs across the stage's top; once it is used up
  // the empty stage says so.
  const budget = $derived(view?.usage.budget ?? null);
  /** Used up, watching has stopped until the month resets, at this moment. */
  const backAt = $derived(view?.usage.budget === "used up" ? view.usage.resetsAt : null);
  // The budget running out while you are in the room is said: the warning above the shares
  // goes without a word, and the empty stage that says it is not a region. Not on arriving,
  // when the stage already says it as the page is read, nor again on reconnecting to a budget
  // already used up. "below" (under the warning, or no budget) is kept apart from `undefined`
  // (no view yet), so a budget lowered past what is used, straight from below the warning, is
  // said too.
  let budgetBefore: NonNullable<typeof budget> | "below" | undefined = undefined;
  $effect(() => {
    const now = view ? (view.usage.budget ?? "below") : undefined;
    if (now === "used up" && budgetBefore !== undefined && budgetBefore !== "used up") {
      const words = untrack(() => t().room.stage.empty);
      const [owner, back] = untrack(() => [view?.people.you.owner ?? false, day(backAt ?? 0)]);
      said.say(`${words.budgetUsedUp} ${(owner ? words.budgetUsedUpOwner : words.budgetUsedUpMember)(back)}`);
    }
    budgetBefore = now;
  });

  // Shares others have live, which you could watch, by name, a screen before a webcam.
  // The empty stage offers each of them, or sharing while there are none.
  const others: LiveChoice[] = $derived(
    (room
      ? room.people.flatMap((person) =>
          (["screen", "webcam"] as const)
            .filter((kind) => person[kind])
            .map((kind) => ({ member: person.id, name: person.name, kind })),
        )
      : (view?.shares.live ?? [])
          .filter((share) => share.member !== view?.people.you.id)
          .map((share) => ({ member: share.member, name: nameOf(share.member), kind: share.kind }))
    ).toSorted((a, b) => a.name.localeCompare(b.name, language.locale) || a.kind.localeCompare(b.kind)),
  );
  // A share of yours is live, from this tab or another.
  const yoursLive = $derived(
    room ? room.mine.length > 0 : !!view && (isLive(view.people.you.id, "screen") || isLive(view.people.you.id, "webcam")),
  );
  // So is every kind you can share: there is nothing left for the stage to ask of you.
  const allLive = $derived(
    yoursLive && (["screen", "webcam"] as const).every((kind) => (kind === "screen" && !capturesScreens) || liveHere(kind) || liveElsewhere(kind)),
  );
  // The share that last left the stage by itself, for the empty stage to name.
  const gone = $derived(
    client?.gone
      ? { ...client.gone, kind: client.gone.share.kind, name: client.gone.share.member === view?.people.you.id ? null : client.gone.name }
      : null,
  );
  // Said once: `gone` is made anew at every change in the room, the client's only when a share goes.
  $effect(() => {
    if (!client?.gone) return;
    untrack(() => {
      const { shareEnded, didNotOpen } = t().room.stage.empty;
      if (gone) said.say(textOf((gone.why === "ended" ? shareEnded : didNotOpen)(gone.name, gone.kind)));
    });
  });
  // The stage has nothing to show or to say, so the dino game may be on it.
  const gameMayStay = $derived(!!(room || view) && tiles.length === 0 && !client?.following && budget !== "used up");
  // The empty stage offers sharing, so what a press of its buttons asks opens there. This
  // is the branch of StageEmpty that shows its share buttons; should the stage stop
  // showing them meanwhile, what was asked moves to the bar, still open.
  const stageOffers = $derived(gameMayStay && others.length === 0);
  const askOnStage = $derived(pressedOn === "stage" && stageOffers);
  // Whether a press of a share button is asking first, and where: over the share buttons in the
  // bar or beside the rail, whose tooltips then stay shut, or on the empty stage.
  const asking = $derived((notice && !!client) || offer !== null);
  const askInBar = $derived(!askOnStage && asking);

  // The dino game, which Space or its row opens while the stage offers sharing. Its code comes
  // the first time it is opened, and the choices stay until it is here. Shares that go live
  // meanwhile, yours or anyone's, leave it be; it goes once there is anything to watch, or
  // to say, on the stage.
  let StageGame = $state.raw<typeof import("$lib/dino/StageGame.svelte").default | null>(null);
  let playing = $state(false);
  let night = $state(false);
  let gameFailed = $state(false);
  /** Its row was pressed from the keyboard. */
  let gameByRow = false;
  /** The You menu is open, over the room. */
  let menuOpen = $state(false);
  const gameOn = $derived(playing && StageGame !== null && gameMayStay);
  // What happened to a share is said where it was started too: on the empty stage while it
  // offers sharing, else in the bar or beside the rail.
  const newsOnStage = $derived(askOnStage && !gameOn);
  const news = $derived(!!client && (client.failed !== null || client.handedOver.length > 0));
  $effect(() => {
    if (!playing || gameMayStay) return;
    playing = false;
    night = false;
  });

  // The room's leaderboard of the game, as the instance has said it.
  const leaderboard = $derived({
    you: room?.leaderboard.you ?? view?.people.you.id ?? null,
    entries:
      room?.leaderboard.entries ??
      (view?.leaderboard.entries ?? []).map(({ member, score }) => ({ member, name: nameOf(member), score })),
  });

  async function openGame(event?: MouseEvent) {
    gameByRow = event?.detail === 0;
    gameFailed = false;
    if (newsOnStage) client?.dismissFailed();
    notice = false;
    offer = null;
    try {
      StageGame ??= (await import("$lib/dino/StageGame.svelte")).default;
    } catch {
      gameFailed = true;
      return;
    }
    // The room may have moved on while it loaded.
    if (!stageOffers || !shown() || asking || menuOpen) return;
    playing = true;
    // Off the row, which goes, so the next Space is a jump.
    document.getElementById("stage")?.focus();
  }

  async function closeGame() {
    // From the row's keyboard press or on the game's Close, the focus goes back to the row.
    const giveBack = gameByRow || document.activeElement !== document.getElementById("stage");
    playing = false;
    night = false;
    await tick();
    const now = document.activeElement;
    if (!giveBack || (now !== null && now !== document.body && now.id !== "stage")) return;
    // With a share live to watch, the row is not there.
    (document.getElementById("stage-surprise") ?? document.getElementById("stage"))?.focus();
  }
</script>

{#if !refused}<PageTitle title={name ? t().common.pageTitle(name) : "graeae"} />{/if}

<svelte:window {onkeydown} {onkeydowncapture} />

{#if refused}
  <NothingHere />
{:else}
  <p class="sr-only" role="status">{said.text}</p>
  <!-- Past the bar's people and shares to the stage, for the keyboard; shown while it has
       the focus. The router would make it a move of its own, so it only moves the focus. -->
  <a
    href="#stage"
    class="bg-raised text-fg shadow-lift fixed top-3 inset-s-3 z-50 rounded-md px-3 py-2 text-sm font-medium not-focus:sr-only forced-colors:border"
    onclick={(event) => {
      event.preventDefault();
      document.getElementById("stage")?.focus();
    }}>{t().room.stage.skipTo}</a
  >
  <!-- Under 40rem (Tailwind's `sm`: a phone held upright, a narrow window, or the room at 400%
       zoom) the bar would leave the stage no room: the stage goes above it, each its own
       height, and the page scrolls. CSS alone moves it (`Stage.svelte`), so the keyboard still
       reaches the bar first. -->
  <div class="touch-sizes flex h-dvh py-2 pe-2 max-sm:h-auto max-sm:flex-col max-sm:px-2 max-sm:pt-0">
    {#if folded}
      <!-- Folded, the bar takes the room's name with it: it stays the page's heading, unseen. -->
      {#if name}<h1 class="sr-only"><bdi>{name}</bdi></h1>{/if}
      <Rail
        people={room
          ? room.people.map((person) => ({
              id: person.id,
              name: person.name,
              followed: person.followed,
              sharing: !!(person.screen || person.webcam),
              reconnecting: !!person.reconnecting,
            }))
          : (people?.here ?? []).map(({ id, name, reconnecting }) => ({
              id,
              name,
              followed: client?.following === id,
              sharing: isLive(id, "screen") || isLive(id, "webcam"),
              reconnecting,
            }))}
        onexpand={(event) => fold(false, event.detail === 0 ? "keyboard" : "pointer")}
        onfollow={(id) => client?.follow(id)}
      >
        {#snippet beside()}
          {#if !askOnStage}{@render askFirst("rail")}{/if}
        {/snippet}
        {#snippet news()}
          {#if !newsOnStage && !askInBar}{@render shareNews("rail")}{/if}
        {/snippet}
        {#snippet buttons()}
          <ShareButtons compact {...shareButtons} asking={askInBar} onscreen={() => shareScreen()} onwebcam={() => shareWebcam()} />
        {/snippet}
        {#snippet foot()}
          <div class="mt-3"><YouMenu name={me} {owner} side="right" large bind:open={menuOpen} /></div>
        {/snippet}
      </Rail>
    {:else}
      <Bar {covers}>
        {#snippet header()}
          <BarHeader
            {name}
            {me}
            home={room?.home ?? (view ? view.people.you.rooms > 1 : false)}
            gear={owner}
            bind:menuOpen
            oncollapse={narrow.current ? undefined : (event) => fold(true, event.detail === 0 ? "keyboard" : "pointer")}
          />
        {/snippet}

        {#if people}
          <section aria-label={t().room.bar.here}>
            <PeopleHeading label={t().room.bar.here} count={people.here.length + 1} actions={shortcuts} />
            {#each people.here as person (person.id)}
              <PersonRow
                name={person.name}
                reconnecting={person.reconnecting}
                id="watch-{person.id}"
                followed={client?.following === person.id}
                stopped={backAt !== null}
                screen={rowShare(person.id, "screen")}
                webcam={rowShare(person.id, "webcam")}
                onfollow={() => client?.follow(person.id)}
                ontoggle={(kind) => toggle(person.id, kind)}
              />
            {/each}
            <PersonRow
              id={view ? `watch-${view.people.you.id}` : undefined}
              name={people.you}
              you
              stopped={backAt !== null}
              screen={ownRowShare("screen")}
              webcam={ownRowShare("webcam")}
              ontoggle={(kind) => view && toggle(view.people.you.id, kind)}
            />
          </section>
          {#if people.away.length}
            <section class="mt-4" aria-label={t().room.bar.notHere}>
              <PeopleHeading label={t().room.bar.notHere} count={people.away.length} />
              {#each people.away as person (person.id)}
                <PersonRow name={person.name} away />
              {/each}
            </section>
          {/if}
        {:else if room}
          <section aria-label={t().room.bar.here}>
            <PeopleHeading label={t().room.bar.here} count={room.people.length + 1} actions={shortcuts} />
            {#each room.people as person (person.id)}
              <PersonRow
                name={person.name}
                reconnecting={person.reconnecting}
                followed={person.followed}
                screen={person.screen}
                webcam={person.webcam}
              />
            {/each}
            <PersonRow name={room.me} you />
          </section>
          {#if room.away.length}
            <section class="mt-4" aria-label={t().room.bar.notHere}>
              <PeopleHeading label={t().room.bar.notHere} count={room.away.length} />
              {#each room.away as name (name)}
                <PersonRow {name} away />
              {/each}
            </section>
          {/if}
        {/if}

        {#snippet foot()}
          {#each room?.mine ?? [] as share (share.kind)}
            <OwnShare kind={share.kind} watchers={share.watchers} notes={share.notes}>
              <SampleScene scene={share.scene} />
            </OwnShare>
          {/each}
          {#each mine as share (share.kind)}
            <OwnShare
              kind={share.kind}
              watchers={view ? watchersOf({ member: view.people.you.id, kind: share.kind }) : []}
              audio={share.audio}
              camera={share.camera && client ? cameraChoice(share.camera, client.cameras) : null}
              switching={share.switching}
              unswitched={share.unswitched}
              oncamera={(wanted) => client?.switchCamera(wanted)}
              onchange={share.kind === "screen" ? changeScreen : undefined}
              onunswitched={() => client?.dismissUnswitched(share.kind)}
              another={share.another}
              onanother={() => client?.dismissAnother()}
              notes={share.notes}
              stopping={share.state === "stopping"}
              onstop={() => client?.stop(share.kind)}
              onaudio={(on) => client?.setScreenAudio(on)}
            >
              <SharePreview kind={share.kind} stream={share.capture?.stream ?? null} camera={share.camera} switching={share.switching} />
            </OwnShare>
          {/each}
        {/snippet}
        {#snippet actions()}
          <!-- What happened to a share and what is asked before one stay by the buttons, out
               of the foot's scroll. -->
          {#if !newsOnStage}{@render shareNews("foot")}{/if}
          {#if !askOnStage}{@render askFirst("foot")}{/if}
          <ShareButtons {...shareButtons} asking={askInBar} onscreen={() => shareScreen()} onwebcam={() => shareWebcam()} />
        {/snippet}
      </Bar>
    {/if}

    <Stage
      count={tiles.length}
      focused={focusedTile ? focusedShare : undefined}
      {strip}
      warning={budget === "80%" || budget === "95%" ? budgetWarning : undefined}
      reconnecting={client?.reconnecting ?? false}
      bind:covers
      look={!gameOn ? undefined : !night ? "same" : theme.dark ? "light" : "dark"}
    >
      {#each tiles as tile (tile.key)}
        {@render stageTile(tile, "grid")}
      {/each}
      {#snippet empty()}
        <!-- Until the room is known, the stage says only that it is loading. -->
        {#if gameOn && StageGame}<StageGame
            active={shown() && !asking && !menuOpen}
            shares={others.length ? sharesToWatch : undefined}
            leaderboard={leaderboard.entries}
            you={leaderboard.you}
            onended={(score) => (room ? room.leaderboard.ended(score) : (client?.runEnded(score) ?? false))}
            onnight={(value) => (night = value)}
            onclose={closeGame} />{:else if room || view}<StageEmpty
            shares={others.length ? sharesToWatch : undefined}
            {yoursLive}
            {allLive}
            {gone}
            sharing={shareButtons}
            following={client?.following ? nameOf(client.following) : null}
            {backAt}
            owner={view?.people.you.owner ?? false}
            onscreen={() => shareScreen("stage")}
            onwebcam={() => shareWebcam("stage")}
            onsurprise={openGame}
            surpriseFailed={gameFailed}
            panel={askOnStage && asking ? askFirstOnStage : undefined}
            news={newsOnStage && news && !asking ? shareNewsOnStage : undefined} />{:else}<Loading />{/if}
      {/snippet}
    </Stage>
  </div>
{/if}

<!-- What a press of a share button asks first: the first-time notice before the picker, or
     the offer to hand a share over. -->
{#snippet askFirst(place: PanelPlace)}
  {#if notice && client}
    <ScreenNotice {place} browser={client.browser} oncontinue={noticeRead} oncancel={() => (notice = false)} />
  {:else if offer}
    <HandOverOffer {place} kind={offer} oncontinue={handOver} oncancel={() => (offer = null)} />
  {/if}
{/snippet}

<!-- What happened to a share of yours, by the button that started it. Over the stage, beside
     the rail, a problem has a panel and a close button, as nothing else would take it away. -->
{#snippet shareNews(place: PanelPlace)}
  {#if client?.handedOver.length}<SharerNote floats={place === "foot" ? null : place} label={t().common.dismiss} ondismiss={dismissHandedOver}>{t().room.ownShare.handedOver}</SharerNote>{/if}
  {#if client?.failed}
    {const problem = $derived(t().room.ownShare.failed(client.failed.kind, client.failed.why))}
    {#if place === "rail"}<SharerNote floats="rail" label={t().common.dismiss} ondismiss={dismissFailed} {problem} />
    {:else}<Problem class={place === "foot" ? "arrive-up px-0.5 pb-2" : "arrive-down px-2.5"} text={problem} />{/if}
  {/if}
{/snippet}

{#snippet shareNewsOnStage()}{@render shareNews("stage")}{/snippet}

{#snippet askFirstOnStage()}{@render askFirst("stage")}{/snippet}

<!-- On the empty stage, and under the dino game once a run is over. -->
{#snippet sharesToWatch()}
  <StageShares shares={others} oneverything={() => client?.pick("everything")} onwatch={(share) => toggle(share.member, share.kind)} />
{/snippet}

<!-- The watch shortcuts, at the right of the "Here" heading. -->
{#snippet shortcuts()}
  <Shortcuts picked={room ? room.picked : (client?.picked ?? null)} stopped={backAt !== null} onpick={(what) => client?.pick(what)} />
{/snippet}

{#snippet budgetWarning()}
  {#if budget === "80%" || budget === "95%"}<BudgetStrip level={budget} owner={view?.people.you.owner ?? false} />{/if}
{/snippet}

{#snippet focusedShare()}
  {#if focusedTile}{@render stageTile(focusedTile, "focused")}{/if}
{/snippet}

{#snippet strip()}
  {#each tiles.filter((tile) => tile !== focusedTile) as tile (tile.key)}
    <li>{@render stageTile(tile, "strip")}</li>
  {/each}
{/snippet}

{#snippet stageTile(tile: Tile, place: "grid" | "focused" | "strip")}
  <StageTile
    name={tile.name}
    kind={tile.kind}
    videoOnly={tile.videoOnly}
    audio={audioOf(tile)}
    quality={tile.twoQualities && tile.share && client?.watches(tile.share)
      ? { value: client.quality(tile.share), onchoose: (quality) => tile.share && client?.chooseQuality(tile.share, quality) }
      : null}
    lower={tile.lower}
    {place}
    tile={tile.key}
    {drawn}
    onstop={tile.share ? (byKeyboard) => tile.share && stopWatching(tile.share, tile.key, byKeyboard) : undefined}
    onfocus={(byKeyboard) => {
      claimKey = byKeyboard ? tile.key : null;
      focusedKey = tile.key;
    }}
    onunfocus={(byKeyboard) => {
      claimKey = byKeyboard ? tile.key : null;
      focusedKey = null;
    }}
    claim={claimKey === tile.key && place !== "strip"}
    onclaimed={() => (claimKey = null)}
  >
    {#if tile.scene}
      <SampleScene scene={tile.scene} />
    {:else}
      <WatchedPicture
        name={tile.name}
        kind={tile.kind}
        stream={tile.stream ?? null}
        arriving={tile.arriving}
        onframe={() => tile.share && client?.shown(tile.share)}
        volume={tile.share ? hearing.volume(tile.share.member) : 100}
        muted={hearing.isMuted(tile.key)}
        small={place === "strip"}
      />
    {/if}
  </StageTile>
{/snippet}
