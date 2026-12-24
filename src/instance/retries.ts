// The failed forced closes the instance tries again (ADR 0003): each on a backoff of
// 1 s, 2 s, 4 s, up to 30 s between tries, then every 5 minutes, until it succeeds or a
// sweep shows the track gone. The tries to come are kept in the instance's key-value storage, all under one key
// (there are few, and briefly), so they outlast a restart.

import type { Track } from "./media/index.ts";
import { log } from "./log.ts";

/** Where retries are kept. */
const RETRIES_KEY = "shares:retries";

/** How long closes may go on failing before the owner hears a cut-off could not be confirmed. */
export const UNCONFIRMED_AFTER_MS = 60_000;

/** How many tries fail, over some ten minutes, before the next ones come only every `SLOW_RETRY_MS`. */
const SLOW_AFTER_TRIES = 24;
const SLOW_RETRY_MS = 5 * 60_000;

/**
 * The wait before the next try once `tries` tries have failed: 1 s, then doubling, at most
 * 30 s for the first ten minutes or so, and 5 minutes from then on. The media server never
 * answers for a session no browser joined (`docs/media-server.md`), and a try every 30 s for
 * ever, each waiting 10 s, would keep the instance awake all day, on the free plan's hours.
 */
export function retryDelay(tries: number): number {
  return tries > SLOW_AFTER_TRIES ? SLOW_RETRY_MS : Math.min(1000 * 2 ** (tries - 1), 30_000);
}

/**
 * The member a cut-off was for, when the owner should hear that it could not be
 * confirmed: a removal, or a forgotten device. `at` is when it began.
 */
export interface Subject {
  member: string;
  name: string;
  at: number;
}

/** What a forced close that failed closes: a share or watch record, by its id, or a track no record names. */
export type Closing =
  | { kind: "share" | "watch"; id: string }
  | {
      kind: "track";
      /** Its media connection and mid. */
      id: string;
      /** Where it is and what it is. */
      connection: string;
      track: Track;
    };

/** A forced close that failed, and when it is tried next. */
export type Retry = Closing & {
  /** How many tries have failed so far. */
  tries: number;
  next: number;
  subject?: Subject;
};

export class Retries {
  /** `schedule` is called whenever the next try (`next`) may have changed, so the instance can set its alarm. */
  constructor(
    private readonly kv: SyncKvStorage,
    private readonly schedule: () => void,
  ) {}

  /** A close failed: tries it again after the next wait of the backoff. */
  failed(what: Closing, subject?: Subject) {
    const retries = this.all();
    const before = retries.find((retry) => retry.id === what.id);
    const tries = (before?.tries ?? 0) + 1;
    const closing: Closing =
      what.kind === "track" ? { kind: what.kind, id: what.id, connection: what.connection, track: what.track } : { kind: what.kind, id: what.id };
    const retry: Retry = {
      ...closing,
      tries,
      next: Date.now() + retryDelay(tries),
      ...((before?.subject ?? subject) ? { subject: before?.subject ?? subject } : {}),
    };
    this.save([...retries.filter((other) => other.id !== what.id), retry]);
    log.warn("retry.scheduled", { kind: retry.kind, id: retry.id, tries, next: retry.next, ...(retry.subject ? { subject: retry.subject.member } : {}) });
  }

  /**
   * The try of `id` is due, and is made now or finds another close of the same thing under
   * way: the next waits as long again, and this counts as no try, since the close under way
   * settles it either way. Left due, it would have the alarm run again at once until that
   * close returned.
   */
  putOff(id: string) {
    this.save(this.all().map((retry) => (retry.id === id ? { ...retry, next: Date.now() + retryDelay(retry.tries) } : retry)));
  }

  /** A close succeeded, or a sweep showed its track gone: it is tried no more. */
  confirmed(id: string) {
    const retries = this.all();
    const retry = retries.find((candidate) => candidate.id === id);
    if (!retry) return;
    log.info("retry.confirmed", { kind: retry.kind, id, tries: retry.tries });
    this.save(retries.filter((other) => other.id !== id));
  }

  /** Whether a close of `id` has failed and waits to be tried again. */
  waits(id: string): boolean {
    return this.all().some((retry) => retry.id === id);
  }

  /** The closes of tracks no record names, on the media connection `connection`, that wait to be tried again. */
  strayCloseWaits(connection: string): Extract<Retry, { kind: "track" }>[] {
    return this.all().filter((retry): retry is Extract<Retry, { kind: "track" }> => retry.kind === "track" && retry.connection === connection);
  }

  /** The retries whose time has come. */
  due(): Retry[] {
    const now = Date.now();
    return this.all().filter((retry) => retry.next <= now);
  }

  /** When the next failed close is due to be tried again, or null when none is. */
  next(): number | null {
    const moments = this.all().map((retry) => retry.next);
    return moments.length > 0 ? Math.min(...moments) : null;
  }

  /**
   * The members whose cut-off has had a close failing for a minute or more, each once:
   * the owner hears that it could not be confirmed.
   */
  unconfirmed(): { member: string; name: string }[] {
    const now = Date.now();
    const members = new Map<string, string>();
    for (const { subject } of this.all()) {
      if (subject && now - subject.at >= UNCONFIRMED_AFTER_MS) members.set(subject.member, subject.name);
    }
    return [...members].map(([member, name]) => ({ member, name }));
  }

  private all(): Retry[] {
    return this.kv.get<Retry[]>(RETRIES_KEY) ?? [];
  }

  private save(retries: Retry[]) {
    if (retries.length > 0) this.kv.put(RETRIES_KEY, retries);
    else this.kv.delete(RETRIES_KEY);
    this.schedule();
  }
}
