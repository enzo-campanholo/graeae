// The instance's side of the signaling connections: every open tab's socket, held as a
// hibernating WebSocket so the instance can sleep while tabs sit open. Who is present in
// a room is read from these sockets (ADR 0002), and from the tabs whose connection was
// lost and which are still in their grace period.
//
// Two kinds of tab hold a socket: a tab showing a room, and a tab showing the list of
// rooms. Only the first makes its member present anywhere.
//
// The grace period. Every tab beats every 5 seconds. A tab whose socket fails, or closes
// with `LOST_CLOSE_CODE`, is kept as a lost tab, and its member stays present until 30
// seconds after it was last heard; a socket that stays open but falls silent is treated
// the same way and closed when its time runs out. A page that reconnects names the tab
// its full state gave it, and takes that tab back, id and all, from the same device:
// whether the tab is lost or its old socket is still open and silent, as a real network
// drop usually leaves it. A page opened afresh names none and is a new tab. After 10
// seconds in which none of a present member's tabs in a room was heard, that room is
// told the member is "reconnecting", and told again when one is heard. Lost tabs and the
// marks the rooms were told are kept in storage, so they outlast the instance sleeping.
// The instance's alarm wakes it for each of these moments; for a tab falling silent, once
// another tab's heartbeat finds it has missed a beat (`nextMoment`).
//
// A restart. A restart of the instance (a graeae update, or Cloudflare moving it) drops
// every socket without the instance hearing them close. So the room tabs whose sockets
// are open are kept in storage too, and an instance that starts and finds one with no
// socket treats it as lost, heard at that moment: everyone is in their grace period, and
// a browser that reconnects in time takes its tab back, shares and watching with it.
//
// The message protocol itself is in `src/shared/socket/`, which the page imports too.

import {
  GRACE_MS,
  HEARTBEAT,
  HEARTBEAT_EVERY_MS,
  LOST_CLOSE_CODE,
  RECONNECTING_AFTER_MS,
  SILENT_CLOSE_CODE,
  TAKEN_BACK_CLOSE_CODE,
} from "../shared/socket/heartbeat.ts";
import type { ClientMessage, MediaState, RoomView, ServerMessage } from "../shared/socket/index.ts";
import type { ListMessage, ListState } from "../shared/socket/list.ts";
import { messageSummary } from "../shared/log.ts";
import { log, type TabTags } from "./log.ts";

/**
 * How long a tab goes unheard before it counts as having missed a heartbeat: one beat,
 * and a second for a beat that is merely late, so a late one does not cost an alarm.
 */
const MISSED_BEAT_AFTER_MS = HEARTBEAT_EVERY_MS + 1_000;

/** What each socket remembers about its tab, kept with it through hibernation. */
export interface Tab {
  /** This tab's own id, unique per socket, and kept by the socket that takes over a lost tab. */
  id: string;
  member: string;
  device: string;
  /** The address of the room the tab is showing. */
  room: string;
  /** When the instance last heard from the tab: its opening or its latest heartbeat. */
  heardAt: number;
  /** Set once the instance has cut the tab off or closed its socket itself, and has already told the room. */
  cutOff?: true;
}

/**
 * Tabs the instance has just cut off, the first step of a cut-off: they are no longer
 * present and nothing they send is read. Their sockets stay open until the cut-off has
 * closed what they were sending and watching, its last step, when `tell` tells each one
 * it is gone and closes it.
 */
export interface Cut {
  /** The room tabs cut off, open and lost, so the instance can end what they were sending and watching. */
  tabs: Tab[];
  tell(): void;
}

/**
 * The close code of a socket whose device the instance no longer remembers, or whose
 * member no longer has access to its room. The page learns nothing more from it than
 * from any refusal: it becomes "nothing here".
 */
export const GONE_CLOSE_CODE = 4404;

/** What a list of rooms' socket remembers about its tab. It shows no room. */
interface ListTab {
  id: string;
  member: string;
  device: string;
  list: true;
  heardAt: number;
  cutOff?: true;
}

// Tags let the instance find sockets without waking every one of them. A device's tag
// finds the tabs to close when it is forgotten; a member's, the tabs to close when they
// are removed from a room or the instance. Both are on list sockets too.
const roomTag = (address: string) => `room:${address}`;
const memberTag = (id: string) => `member:${id}`;
const deviceTag = (id: string) => `device:${id}`;
const tabTag = (id: string) => `tab:${id}`;
const LIST_TAG = "list";

// Storage keys. Lost tabs are rare and short-lived, so each change rewrites the whole list.
const LOST_KEY = "signaling:lost";
const MARKS_KEY = "signaling:reconnecting";
const OPEN_KEY = "signaling:open";
const SILENT_KEY = "signaling:silent-tabs";

/** The members each room has been told are "reconnecting", by address; under `SILENT_KEY`, the tabs. */
type Marks = Record<string, string[]>;

/**
 * Hears that the tab `tab` in the room at `address` has fallen silent (unheard for about
 * 10 seconds) or is heard again, so the room can be told about the shares it sends. The
 * room's tabs but `exceptTab` are to hear of it.
 */
export type TabSilence = (address: string, tab: string, silent: boolean, exceptTab?: string) => void;

export class Signaling {
  /** The socket each request's tab was read from (`received`), for as long as the request is being answered. */
  private readonly sockets = new WeakMap<Tab, WebSocket>();

  /**
   * `presenceChanged` hears the address of each room whose present members just
   * changed, once the change is counted, so the lists of rooms can be told. `schedule`
   * is called whenever the next moment this needs the alarm for (`nextMoment`) may have
   * changed: the instance sets one alarm for the earliest of everything it waits for.
   * `tabSilence` hears each room tab falling silent and being heard again.
   */
  constructor(
    private readonly ctx: DurableObjectState,
    private readonly presenceChanged: (address: string) => void = () => {},
    private readonly schedule: () => void = () => {},
    private readonly tabSilence: TabSilence = () => {},
  ) {}

  /**
   * Run as the instance starts. Every room tab that was open when the instance last ran,
   * and whose socket is gone without its close being heard, was dropped by a restart: it
   * becomes a lost tab heard now, in its grace period like everyone else. So do the tabs
   * in `recorded`, which the instance's records of shares and watching name, if they are
   * neither open nor lost: a restart in the middle of their leaving. Returns the tabs that
   * became lost, none when the instance only woke from sleep with its sockets still open.
   */
  restore(recorded: readonly Omit<Tab, "heardAt">[] = []): Tab[] {
    const open = this.ctx.storage.kv.get<Tab[]>(OPEN_KEY) ?? [];
    const lost = this.lost();
    const known = new Set(lost.map((tab) => tab.id));
    const restored: Tab[] = [];
    for (const tab of [...open, ...recorded]) {
      if (known.has(tab.id) || this.hasSocket(tab.id)) continue;
      known.add(tab.id);
      restored.push({ id: tab.id, member: tab.member, device: tab.device, room: tab.room, heardAt: Date.now() });
    }
    if (restored.length === 0) return [];
    this.saveOpen(open.filter((tab) => !restored.some((other) => other.id === tab.id)));
    this.saveLost([...lost, ...restored]);
    this.schedule();
    return restored;
  }

  /**
   * Opens a socket for a tab of `member` on `device` showing the room at `address`, whom
   * the caller has already checked. Tells the room's other tabs if the member has just
   * arrived, or is heard again after the "reconnecting" mark, then sends the new tab the
   * whole room, as `view` builds it for the tab once it is counted. Returns the answer that hands
   * the browser its end of the socket.
   */
  open(
    member: string,
    device: string,
    address: string,
    view: (tab: string) => { state: RoomView; media: MediaState },
    previous?: string,
    name?: string,
  ): Response {
    const arrived = !this.present(address).has(member);
    if (arrived) {
      log.info("presence.arrived", { member, device, room: address });
      this.toRoom(address, { type: "presence", change: { type: "arrived", member } });
    }
    const resumed = this.resume(device, address, previous);

    const { 0: browserEnd, 1: ours } = new WebSocketPair();
    const tab: Tab = { id: resumed?.id ?? crypto.randomUUID(), member, device, room: address, heardAt: Date.now() };
    // The one line that says whose id this is.
    log.info("ws.open", { ...tagsOf(tab), name, resumed: resumed !== undefined, ...(previous ? { asked: previous } : {}) });
    this.ctx.acceptWebSocket(ours, [roomTag(address), memberTag(member), deviceTag(device), tabTag(tab.id)]);
    ours.serializeAttachment(tab);
    this.saveOpen([...this.openTabs().filter((other) => other.id !== tab.id), tab]);
    this.mark(address, tab.id);
    send(ours, { type: "state", tab: tab.id, ...view(tab.id) });
    if (arrived) this.presenceChanged(address);
    this.schedule();
    return new Response(null, { status: 101, webSocket: browserEnd });
  }

  /**
   * Opens a socket for a tab of `member` on `device` showing the list of rooms, and sends
   * it the whole list. The member becomes present nowhere.
   */
  openList(member: string, device: string, list: ListState, name?: string): Response {
    const { 0: browserEnd, 1: ours } = new WebSocketPair();
    const tab: ListTab = { id: crypto.randomUUID(), member, device, list: true, heardAt: Date.now() };
    log.info("ws.open", { ...tagsOf(tab), name });
    this.ctx.acceptWebSocket(ours, [LIST_TAG, memberTag(member), deviceTag(device)]);
    ours.serializeAttachment(tab);
    send(ours, { type: "state", state: list });
    this.schedule();
    return new Response(null, { status: 101, webSocket: browserEnd });
  }

  /**
   * A tab's socket has closed (with the browser's close `code`) or failed (no code). A
   * clean close ends its presence now, and the room hears that its member left if this
   * was their last tab there. A lost connection keeps the tab for its grace period.
   * Returns the tab when it was showing a room and has left, so the instance can end
   * what it sent; null for a lost one, whose time comes with the alarm.
   */
  closed(socket: WebSocket, code?: number, reason?: string): Tab | null {
    // Finish the closing handshake the browser started.
    try {
      // Codes such as 1005 and 1006 describe a close and may not be sent; answer those with 1000.
      const echo = code !== undefined && (code === 1000 || (code >= 3000 && code < 5000));
      socket.close(echo ? code : 1000, reason);
    } catch {
      // Already closed.
    }
    const tab = attachment(socket);
    const isLost = code === undefined || code === 1006 || code === LOST_CLOSE_CODE;
    const how = !tab ? "unknown" : tab.cutOff ? "closed by the instance" : !isRoomTab(tab) ? "list" : isLost ? "lost" : "left";
    log.info("ws.close", { ...(tab ? tagsOf(tab) : {}), code: code ?? null, reason: reason ?? null, how });
    if (!tab || !isRoomTab(tab) || tab.cutOff) return null;
    this.forgetOpen([tab.id]);
    // A restart may have counted it lost already, before its close came through.
    const lost = this.lost().filter((other) => other.id !== tab.id);
    if (isLost) {
      log.info("grace.start", { ...tagsOf(tab), heardAt: tab.heardAt });
      this.saveLost([...lost, tab]);
      this.schedule();
      return null;
    }
    this.saveLost(lost);
    this.left(tab);
    return tab;
  }

  /**
   * Cuts off every tab of the device `id`, rooms and lists alike, which has just been
   * forgotten, and ends any of its lost tabs' grace periods. See `Cut`.
   */
  cutDevice(id: string): Cut {
    return this.cut(deviceTag(id), () => true);
  }

  /**
   * Cuts off the tabs of `member` showing the room at `address`, who has just lost access
   * to it, and ends any of their lost tabs' grace periods there. Without `address`, cuts
   * off every tab of theirs, rooms and lists alike: they have been removed from the
   * instance. See `Cut`.
   */
  cutMember(member: string, address?: string): Cut {
    return this.cut(memberTag(member), (tab) => address === undefined || (isRoomTab(tab) && tab.room === address));
  }

  /**
   * Cuts off every tab whose socket carries `tag` and which `covers` takes in, and every
   * lost tab with the same tag that it takes in. From this instant each open one is no
   * longer present, nothing it sends is read and it is sent nothing, though its socket
   * stays open until `Cut.tell`. Each room hears that the member left where that was
   * their last tab there.
   */
  private cut(tag: string, covers: (tab: Tab | ListTab) => boolean): Cut {
    const tagged = (tab: Tab) => [roomTag(tab.room), memberTag(tab.member), deviceTag(tab.device)].includes(tag);
    const lost = this.lost();
    const ended = lost.filter((tab) => tagged(tab) && covers(tab));
    if (ended.length > 0) this.saveLost(lost.filter((tab) => !ended.includes(tab)));
    for (const tab of ended) {
      log.info("ws.cut", { ...tagsOf(tab), lost: true });
      this.left(tab);
    }

    const sockets: WebSocket[] = [];
    for (const socket of this.ctx.getWebSockets(tag)) {
      const tab = tabOf(socket);
      if (!tab || !covers(tab)) continue;
      log.info("ws.cut", tagsOf(tab));
      socket.serializeAttachment({ ...tab, cutOff: true });
      sockets.push(socket);
      if (isRoomTab(tab)) {
        this.forgetOpen([tab.id]);
        this.left(tab);
        ended.push(tab);
      }
    }
    return {
      tabs: ended,
      tell() {
        for (const socket of sockets) {
          // Said as well as done: a close frame can be lost on the way, a message is not.
          send(socket, { type: "gone" });
          try {
            socket.close(GONE_CLOSE_CODE, "");
          } catch {
            // Already closed.
          }
        }
      },
    };
  }

  /**
   * A message from a tab. A heartbeat, from a room or a list, is answered here and gives
   * null. Anything else from a tab showing a room comes back with that tab; it is only
   * shaped like a `ClientMessage`, and whoever acts on it checks what it holds. Null too
   * when it is not JSON or comes from a list of rooms.
   */
  received(socket: WebSocket, data: string | ArrayBuffer): { tab: Tab; message: ClientMessage } | null {
    const tab = tabOf(socket);
    if (!tab || typeof data !== "string") return null;
    let message: unknown;
    try {
      message = JSON.parse(data);
    } catch {
      return null;
    }
    if (typeof message !== "object" || message === null) return null;
    const { type } = message as { type?: unknown };
    // A tab's record of what it did: written, and nothing else.
    if (type === "log") {
      if (!log.tabBatch(tagsOf(tab), (message as { request?: unknown }).request, data.length)) {
        log.warn("ws.in", { ...tagsOf(tab), message: { type, malformed: true } });
      }
      return null;
    }
    if (type !== HEARTBEAT.beat.type) {
      log.info("ws.in", { ...tagsOf(tab), message: messageSummary(message, data.length) });
      if (!isRoomTab(tab)) return null;
      this.sockets.set(tab, socket);
      return { tab, message: message as ClientMessage };
    }

    socket.serializeAttachment({ ...tab, heardAt: Date.now() });
    send(socket, HEARTBEAT.answer);
    // A heartbeat can only take a mark away, and only its own member's or its own tab's.
    if (
      isRoomTab(tab) &&
      (this.reconnecting(tab.room).includes(tab.member) || this.silentTabs(tab.room).includes(tab.id))
    ) {
      this.mark(tab.room);
    }
    // Another tab missed its beat: the alarm is to come when it falls silent (`nextMoment`).
    // Every tab beats, so in a room with an audience for the mark this comes in time.
    if (this.missedBeat().length > 0) this.schedule();
    return null;
  }

  /**
   * The instance's alarm: ends the presence of every tab whose grace period has run out,
   * closing its socket if it is still open, and marks the members who have fallen silent.
   * Returns the room tabs whose time ran out, so the instance can end what they were
   * sending. The instance sets the next alarm.
   */
  alarm(): Tab[] {
    const now = Date.now();
    const expired = (tab: Tab | ListTab) => tab.heardAt + GRACE_MS <= now;

    const lost = this.lost();
    const ended = lost.filter(expired);
    if (ended.length > 0) this.saveLost(lost.filter((tab) => !expired(tab)));
    for (const tab of ended) {
      log.info("grace.expired", { ...tagsOf(tab), heardAt: tab.heardAt });
      this.left(tab);
    }

    const silent: Tab[] = [];
    for (const socket of this.ctx.getWebSockets()) {
      const tab = tabOf(socket);
      if (!tab || !expired(tab)) continue;
      log.info("ws.silent", { ...tagsOf(tab), heardAt: tab.heardAt });
      socket.serializeAttachment({ ...tab, cutOff: true });
      try {
        socket.close(SILENT_CLOSE_CODE, "");
      } catch {
        // Already closed.
      }
      if (isRoomTab(tab)) {
        this.forgetOpen([tab.id]);
        this.left(tab);
        silent.push(tab);
      }
    }

    const rooms = new Set([
      ...this.roomTabs().map((tab) => tab.room),
      ...Object.keys(this.marks()),
      ...Object.keys(this.marks(SILENT_KEY)),
    ]);
    for (const address of rooms) this.mark(address);
    return [...ended, ...silent];
  }

  /** Whether the tab `id` still has its socket open. A tab in its grace period does not. */
  isOpen(id: string): boolean {
    return this.ctx.getWebSockets(tabTag(id)).some((socket) => tabOf(socket) !== null);
  }

  /**
   * Whether the socket `tab`'s request came on is still its tab's: open, with no newer one
   * in its place. A page gives up every request still unanswered when it loses its socket.
   */
  heardOn(tab: Tab): boolean {
    const socket = this.sockets.get(tab);
    return socket !== undefined && tabOf(socket) !== null;
  }

  /** Whether the tab `id` still keeps its member present: its socket is open, or it is lost and in its grace period. */
  holds(id: string): boolean {
    return this.isOpen(id) || this.lost().some((tab) => tab.id === id);
  }

  /** Sends `message` to the one tab `id`, if it is still open. */
  toTab(id: string, message: ServerMessage) {
    for (const socket of this.ctx.getWebSockets(tabTag(id))) {
      if (tabOf(socket)) send(socket, message);
    }
  }

  /** The ids of the members present in the room at `address`, each once. */
  present(address: string): Set<string> {
    return new Set(this.tabs(address).map((tab) => tab.member));
  }

  /** The ids of the members the room at `address` has been told are "reconnecting". */
  reconnecting(address: string): string[] {
    return this.marks()[address] ?? [];
  }

  /** Sends `message` to every open tab on the room at `address`, except the tab `exceptTab`. */
  toRoom(address: string, message: ServerMessage, exceptTab?: string) {
    for (const socket of this.ctx.getWebSockets(roomTag(address))) {
      const tab = tabOf(socket);
      if (tab && tab.id !== exceptTab) send(socket, message);
    }
  }

  /** Sends `message` to every open tab of `member` on the room at `address`. */
  toMemberIn(address: string, member: string, message: ServerMessage) {
    for (const socket of this.ctx.getWebSockets(memberTag(member))) {
      const tab = tabOf(socket);
      if (tab && isRoomTab(tab) && tab.room === address) send(socket, message);
    }
  }

  /** Sends `message` to every open tab of `member` that is showing a room, whichever room. */
  toMember(member: string, message: ServerMessage) {
    for (const socket of this.ctx.getWebSockets(memberTag(member))) {
      const tab = tabOf(socket);
      if (tab && isRoomTab(tab)) send(socket, message);
    }
  }

  /** Sends each open tab showing a room, whichever room, the message `messageFor` gives its member, if any. */
  toEveryRoomTab(messageFor: (member: string) => ServerMessage | null) {
    for (const socket of this.ctx.getWebSockets()) {
      const tab = tabOf(socket);
      const message = tab && isRoomTab(tab) ? messageFor(tab.member) : null;
      if (message) send(socket, message);
    }
  }

  /** Sends `message` to every open list of rooms whose member is one of `members`. */
  toLists(members: ReadonlySet<string>, message: ListMessage) {
    for (const socket of this.ctx.getWebSockets(LIST_TAG)) {
      const tab = tabOf(socket);
      if (tab && members.has(tab.member)) send(socket, message);
    }
  }

  /** `tab` is gone: the room hears that its member left if it was their last tab there. */
  private left(tab: Tab) {
    // Its shares end with it, so its own mark goes without a word.
    const silent = this.silentTabs(tab.room);
    if (silent.includes(tab.id)) this.saveMarks(tab.room, silent.filter((id) => id !== tab.id), SILENT_KEY);
    const others = this.tabs(tab.room).filter((other) => other.id !== tab.id);
    if (others.some((other) => other.member === tab.member)) {
      // Their other tabs may all be silent: the mark depends on those alone now.
      this.mark(tab.room);
      return;
    }
    this.unmark(tab.room, tab.member);
    log.info("presence.left", { member: tab.member, device: tab.device, tab: tab.id, room: tab.room });
    this.toRoom(tab.room, { type: "presence", change: { type: "left", member: tab.member } }, tab.id);
    this.presenceChanged(tab.room);
  }

  /**
   * Takes back the tab `previous` of `device` on the room at `address`, which a page
   * reconnecting names as the tab it was, whether that tab is lost or its old socket is
   * still open: a dropped network usually leaves the instance's end open and silent until
   * the grace period runs out, and that socket is closed now without counting as a leave.
   * A page that names none is opened afresh and holds nothing of any tab's, so it is a new
   * tab. Undefined when there is none to take back.
   */
  private resume(device: string, address: string, previous?: string): Tab | undefined {
    if (previous === undefined) return undefined;
    const ours = (tab: Tab | ListTab | null): tab is Tab =>
      tab !== null && isRoomTab(tab) && tab.id === previous && tab.device === device && tab.room === address;
    for (const socket of this.ctx.getWebSockets(tabTag(previous))) {
      const tab = tabOf(socket);
      if (!ours(tab)) continue;
      log.info("ws.taken-back", { ...tagsOf(tab), heardAt: tab.heardAt });
      socket.serializeAttachment({ ...tab, cutOff: true });
      try {
        socket.close(TAKEN_BACK_CLOSE_CODE, "");
      } catch {
        // Already closed.
      }
      return tab;
    }
    const lost = this.lost();
    const resumed = lost.find(ours);
    if (resumed) {
      log.info("grace.end", { ...tagsOf(resumed), heardAt: resumed.heardAt });
      this.saveLost(lost.filter((tab) => tab !== resumed));
    }
    return resumed;
  }

  /**
   * Brings the room at `address`'s "reconnecting" marks up to date: a present member none
   * of whose tabs there was heard in the last 10 seconds is marked, and one who is heard
   * again is not. The room's tabs, but `exceptTab`, hear each change.
   */
  private mark(address: string, exceptTab?: string) {
    const now = Date.now();
    const tabs = this.tabs(address);
    const heard = new Map<string, number>();
    for (const tab of tabs) heard.set(tab.member, Math.max(heard.get(tab.member) ?? 0, tab.heardAt));
    const silent = [...heard].filter(([, at]) => now - at >= RECONNECTING_AFTER_MS).map(([member]) => member);

    const before = this.reconnecting(address);
    const marked = silent.filter((member) => !before.includes(member));
    const back = before.filter((member) => heard.has(member) && !silent.includes(member));
    const gone = before.filter((member) => !heard.has(member));
    if (marked.length > 0 || back.length > 0 || gone.length > 0) {
      this.saveMarks(address, silent);
      for (const member of marked) {
        log.info("presence.reconnecting", { member, room: address });
        this.toRoom(address, { type: "presence", change: { type: "reconnecting", member } }, exceptTab);
      }
      for (const member of back) {
        log.info("presence.reconnected", { member, room: address });
        this.toRoom(address, { type: "presence", change: { type: "reconnected", member } }, exceptTab);
      }
    }

    // The same for each tab, which marks the shares it sends.
    const silentTabs = tabs.filter((tab) => now - tab.heardAt >= RECONNECTING_AFTER_MS).map((tab) => tab.id);
    const tabsBefore = this.silentTabs(address);
    const tabsMarked = silentTabs.filter((tab) => !tabsBefore.includes(tab));
    const tabsBack = tabsBefore.filter((id) => tabs.some((tab) => tab.id === id) && !silentTabs.includes(id));
    const tabsGone = tabsBefore.filter((id) => !tabs.some((tab) => tab.id === id));
    if (tabsMarked.length === 0 && tabsBack.length === 0 && tabsGone.length === 0) return;
    this.saveMarks(address, silentTabs, SILENT_KEY);
    for (const tab of tabsMarked) {
      log.info("tab.silent", { tab, room: address });
      this.tabSilence(address, tab, true, exceptTab);
    }
    for (const tab of tabsBack) {
      log.info("tab.heard", { tab, room: address });
      this.tabSilence(address, tab, false, exceptTab);
    }
  }

  /** Forgets that the room at `address` was told `member` is "reconnecting", without telling it. */
  private unmark(address: string, member: string) {
    const before = this.reconnecting(address);
    if (before.includes(member)) this.saveMarks(address, before.filter((other) => other !== member));
  }

  /** The ids of the tabs in the room at `address` that have not been heard for about 10 seconds. */
  silentTabs(address: string): string[] {
    return this.marks(SILENT_KEY)[address] ?? [];
  }

  /**
   * The next moment a tab's grace period runs out or a tab falls silent, or null when
   * nothing is waiting. Heartbeats only push those moments later, so an alarm set for
   * this before a heartbeat is at worst early: it finds nothing to do.
   *
   * Each alarm set writes a row, of which the free plan allows 100,000 a day (ADR 0004),
   * so the alarm does not chase every heartbeat. For an open tab it comes for the grace
   * period's end, 25 to 30 seconds ahead while the tab beats, and so about twice a
   * minute; for its falling silent only once it has missed a beat, which another tab's
   * heartbeat notices (`missedBeat`). A lost tab is heard no more, so its moments stay put.
   */
  nextMoment(): number | null {
    const now = Date.now();
    const moments: number[] = [];
    for (const tab of this.lost()) {
      moments.push(tab.heardAt + GRACE_MS, tab.heardAt + RECONNECTING_AFTER_MS);
    }
    for (const tab of this.allTabs()) moments.push(tab.heardAt + GRACE_MS);
    const upcoming = moments.filter((moment) => moment > now);
    // Even when its moment has passed, until the alarm has marked it.
    for (const tab of this.missedBeat()) upcoming.push(tab.heardAt + RECONNECTING_AFTER_MS);
    const next = Math.min(...upcoming);
    return Number.isFinite(next) ? next : null;
  }

  /**
   * The open room tabs that have missed a heartbeat and are not yet marked silent: each
   * falls silent 10 seconds after it was last heard, unless it beats first.
   */
  private missedBeat(): Tab[] {
    const now = Date.now();
    const missed = this.roomTabs().filter((tab) => now - tab.heardAt > MISSED_BEAT_AFTER_MS);
    return missed.filter((tab) => !this.silentTabs(tab.room).includes(tab.id));
  }

  /** Whether the tab `id` has a socket at all, open or closing, that the instance has not cut off. */
  private hasSocket(id: string): boolean {
    return this.ctx.getWebSockets(tabTag(id)).some((socket) => {
      const tab = attachment(socket);
      return tab !== null && !tab.cutOff;
    });
  }

  /** The room tabs on record as open, as they were when they opened. */
  private openTabs(): Tab[] {
    return this.ctx.storage.kv.get<Tab[]>(OPEN_KEY) ?? [];
  }

  private forgetOpen(ids: readonly string[]) {
    const open = this.openTabs();
    const kept = open.filter((tab) => !ids.includes(tab.id));
    if (kept.length !== open.length) this.saveOpen(kept);
  }

  private saveOpen(tabs: Tab[]) {
    if (tabs.length > 0) this.ctx.storage.kv.put(OPEN_KEY, tabs);
    else this.ctx.storage.kv.delete(OPEN_KEY);
  }

  /** Every tab that keeps its member present in the room at `address`: open, and lost in its grace period. */
  private tabs(address: string): Tab[] {
    const open = this.ctx
      .getWebSockets(roomTag(address))
      .map(tabOf)
      .filter((tab): tab is Tab => tab !== null && isRoomTab(tab));
    return [...open, ...this.lost().filter((tab) => tab.room === address)];
  }

  /** Every open room tab, whichever room. */
  private roomTabs(): Tab[] {
    return this.allTabs().filter(isRoomTab);
  }

  /** Every open tab, rooms and lists alike. */
  private allTabs(): (Tab | ListTab)[] {
    return this.ctx
      .getWebSockets()
      .map(tabOf)
      .filter((tab): tab is Tab | ListTab => tab !== null);
  }

  private lost(): Tab[] {
    return this.ctx.storage.kv.get<Tab[]>(LOST_KEY) ?? [];
  }

  private saveLost(tabs: Tab[]) {
    if (tabs.length > 0) this.ctx.storage.kv.put(LOST_KEY, tabs);
    else this.ctx.storage.kv.delete(LOST_KEY);
  }

  private marks(key = MARKS_KEY): Marks {
    return this.ctx.storage.kv.get<Marks>(key) ?? {};
  }

  private saveMarks(address: string, ids: string[], key = MARKS_KEY) {
    const others = { ...this.marks(key) };
    delete others[address];
    const marks = ids.length > 0 ? { ...others, [address]: ids } : others;
    if (Object.keys(marks).length > 0) this.ctx.storage.kv.put(key, marks);
    else this.ctx.storage.kv.delete(key);
  }
}

function isRoomTab(tab: Tab | ListTab): tab is Tab {
  return !("list" in tab);
}

/** The tab behind an open socket, or null once it is closing or the instance has cut it off. */
function tabOf(socket: WebSocket): Tab | ListTab | null {
  if (socket.readyState !== WebSocket.OPEN) return null;
  const tab = attachment(socket);
  return tab && !tab.cutOff ? tab : null;
}

/** The tab a socket was opened for, whatever state the socket is in now. */
function attachment(socket: WebSocket): Tab | ListTab | null {
  return (socket.deserializeAttachment() as Tab | ListTab | null) ?? null;
}

/** The ids a line about `tab` is tagged with. */
export function tagsOf(tab: Tab | ListTab): TabTags & { list?: true; [field: string]: unknown } {
  return isRoomTab(tab)
    ? { member: tab.member, device: tab.device, tab: tab.id, room: tab.room }
    : { member: tab.member, device: tab.device, tab: tab.id, list: true };
}

function send(socket: WebSocket, message: ServerMessage | ListMessage) {
  const text = JSON.stringify(message);
  if (message.type !== HEARTBEAT.answer.type) {
    const tab = attachment(socket);
    log.info("ws.out", { ...(tab ? tagsOf(tab) : {}), message: messageSummary(message, text.length) });
  }
  try {
    socket.send(text);
  } catch {
    // Closing as we speak: its close handler deals with it.
  }
}
