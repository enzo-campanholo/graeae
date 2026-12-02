# 70: A restart sweep forgets empty connections that belong to no present tab

Status: ready-for-agent

Blocked by: none

**What was seen:** `graeae-test` logs from `2026-12-01T21:00Z` to `2026-12-02T12:00Z` (`.logs/graeae-test-1796158800000-1796212800000.jsonl`, build `f8a8169`). Across **21** `instance.start` events — most triggered overnight by automated scanners probing `/.env`, `/.git/config` and `/wp-admin/phpinfo.php` — `afterRestart()` called `media.tracks()` sequentially on the exact same three stale connection IDs (`57bab916…`, `024d7b32…`, `253b19a8…`). Every call took **5.3–5.5 s** and returned **0 tracks**, burning **~16 s** of Durable Object wall-clock time on every cold start without ever removing the rows [measured].

**Why:** In `src/instance/shares.ts`, `Shares.sweep()` loops over `media_connection` rows and calls `this.forgetIfEmpty(row.id)` only in the `else` branch when `media_id` is null:

```ts
for (const row of rows) {
  if (typeof row.media_id === "string") ended.push(...(await this.sweepConnection(row.tab_id, row.id, row.media_id)));
  else this.forgetIfEmpty(row.id);
}
```

Once a row has a `media_id`, `sweep()` never forgets it — even after `sweepConnection()` confirms there are no live shares, no watches, no in-flight calls and no open tracks on the media server, and the tab that owned it is no longer present or in its grace period [source]. By contrast, `retryCloses()` already takes a `present` callback and calls `if (!present(tab)) this.forgetIfEmpty(connection)`, and `cutOff()` calls `this.forgetIfEmpty(connection)` on every touched connection unless it was a budget stop [source].

So any `media_connection` row left behind by a crash, a restart while a tab had an idle connection, or an older release stays in SQLite forever and adds ~5.3 s to every future cold start [inferred].

## Agent Brief

**Category:** bug
**Summary:** After sweeping a connection whose media server tracks are accounted for (none left open, or any stray tracks closed), `sweep()` forgets the `media_connection` row when it carries no share or watch and its tab is not present (connected or in its grace period).

**Current behavior:**
- `Instance.afterRestart()` calls `this.shares.sweep()` with no presence check.
- `Shares.sweep()` calls `this.forgetIfEmpty(row.id)` only when `row.media_id` is null.
- An orphaned `media_connection` row with a `media_id` and no shares/watches remains in SQLite across every restart and is queried against Cloudflare Realtime SFU on every wake (~5.3 s per expired session).

**Desired behavior:**
- `Shares.sweep()` forgets an empty `media_connection` row after `sweepConnection()` succeeds when the owning tab is no longer present (neither connected nor in its grace period) — matching how `retryCloses()` uses `present(tab)` in `src/instance/shares.ts`.
- Connections belonging to a tab that **is** currently present (connected or in its grace period) are **not** forgotten by a sweep if they are still valid idle connections (e.g. a tab still open in a room, or during a budget stop cut-off).
- If `media.tracks(mediaId)` fails (`sweep.skipped`), the row is left alone so the next sweep still checks it for stray tracks.
- If `closeStray` fails and schedules a retry, the row is also kept (or only forgotten once `forgetIfEmpty` sees no remaining shares/watches and no stray tracks left unclosed).
- Check whether `this.relay.forget(...)` or renewal scheduling also holds stale entries for orphaned connections/tabs and clean those up if needed so no stale renewal alarm stays behind.

**Tests:**
- Seam 1 (`test/restart.test.ts`):
  - An orphaned `media_connection` row (with a `media_id`, no shares/watches, tab not connected or in grace) is swept once on restart, then forgotten from SQLite so a second restart makes **zero** `media.tracks()` calls for it.
  - A connection belonging to a tab that IS in its grace period or reconnected before `sweep()` finishes is NOT forgotten.
  - A connection whose `media.tracks()` call fails (`sweep.skipped`) is NOT forgotten, so the next restart tries again.
  - A connection with a stray track whose `close` succeeds is forgotten after the stray track closes; one whose stray `close` fails is kept until retries clear it.
- Real media check on `graeae-test`:
  - Deploy with `pnpm run deploy --name graeae-test --wait`, let the instance wake and sweep, then pull Workers Logs to verify the three existing stale connections (`57bab916…`, `024d7b32…`, `253b19a8…`) are swept once and gone on the next cold start.

## Comments
