# 71: Stopped shares and watches stop emitting zero-bitrate stats lines

Status: ready-for-agent

Blocked by: none

**What was seen:** `graeae-test` logs from `2026-12-01T21:00Z` to `2026-12-02T12:00Z` (`.logs/graeae-test-1796158800000-1796212800000.jsonl`, build `f8a8169`). During a 2h14m session with 3 members:
- **12,727 of 14,751** `stats` events (**86.3%**, or **69%** of all 18,424 log lines for the entire evening) had `bitrate: 0` from already-stopped shares and watches [measured].
- Enzo's `mid=0` share ran for 3 minutes (`01:00:36`–`01:03:47Z`) and emitted **516** dead `bitrate: 0` lines over the next 2 hours [measured].
- Guilherme toggled watching Enzo's screen 8 times in 34 seconds (`02:16:34`–`02:17:08Z`), creating mids `6`–`21`, which then emitted **~3,000** dead `bitrate: 0` lines over the remaining 45 minutes [measured].

**Why:** A tab keeps its sending and receiving `RTCPeerConnection`s open across shares and watches (ADR 0005). When a share stops or a watch ends, its transceiver stays on the connection (as `inactive` or idle until reused), and `RTCPeerConnection.getStats()` keeps returning an `outbound-rtp` or `inbound-rtp` report for it with frozen byte counters. In `src/app/lib/media/browser.ts` (`made`, lines 176–186), the 15-second timer calls `streamSummaries(stats.values(), counted, this.capturesNow())` and logs every RTP report unconditionally [source].

`src/shared/log.ts` budgets ~85,000 lines for a 6-person, 5-hour evening to stay safely under Workers Logs' 200,000/day free allowance. With zombie transceivers logging every 15 s for the rest of a tab's lifetime, normal share/watch switching multiplies log volume and risks silently dropping real logs on busy evenings [inferred].

## Agent Brief

**Category:** bug
**Summary:** Stop logging `stats` lines for stopped/inactive shares and watches while keeping `stats` for every currently live share and watch (even when a live stream stalls at 0 bps).

**Current behavior:**
- Every 15 s, `BrowserMediaClient` logs a `stats` event for every `outbound-rtp` and `inbound-rtp` entry returned by `connection.getStats()`, regardless of whether that mid/transceiver still carries a live share or active watch.
- Stopped shares and ended watches keep emitting `bitrate: 0` lines until the tab closes or the connection is replaced.

**Desired behavior:**
- Only streams belonging to currently live shares (on the sending connection) or currently active watches (on the receiving connection) emit periodic `stats` lines.
  - **Do not filter solely on `bitrate === 0`**: a *live* share or watch that stalls at 0 bps (e.g. a broken stream, paused capture, or network outage) must still log `stats` so failures remain visible in Workers Logs.
  - Track active mids/transceivers explicitly on `BrowserMediaClient` (e.g. active sending captures' mids/tracks, and active watched mids from `pull()` until `unwatch()` / section stop / reuse), or filter against active transceivers (`currentDirection !== "inactive"` / active set). Check how `unwatch()` / `stop()` updates transceiver state on both Chrome and Firefox so a closed pull whose `setRemoteDescription` hasn't marked it `inactive` is still excluded once unwatched.
- When a stream stops, also clean up or handle `counted` for reused mids cleanly so reusing a mid for a later share or watch does not compute a bogus bitrate delta against the old stream's counters (verify how `entry.id` behaves on reused transceivers in Chromium/Firefox).
- When a connection carries **zero** active shares (sending) or **zero** active watches (receiving), skip the `getStats()` work or emit zero `stats` lines (still keep `logPair()` behavior if needed, or only while active).
- Update `src/shared/log.ts`'s comment/budget note if anything changes.

**Tests:**
- Unit tests (`test/stats.test.ts`):
  - `streamSummaries` omits inactive/untracked streams when an active mid set (or filter) is passed.
  - A stream that IS in the active set still emits a summary even when `bitrate === 0` (stalled live stream).
  - Reusing a mid after a previous stream stopped produces clean deltas.
- Loopback (`test/loopback/`):
  - Start a share and watch it, verify `stats` lines are emitted for both.
  - Stop the share / unwatch it, keep the connections open across a stats tick, and verify **no** `stats` lines are emitted for the stopped share or ended watch.
  - Start a second share / watch on the same connections and verify `stats` resumes for the new active stream only (not the earlier inactive mid).
- Real media check on `graeae-test`:
  - Deploy with `pnpm run deploy --name graeae-test --wait`, run a short share → stop → share cycle with a watcher, pull Workers Logs, and confirm stopped mids emit no further `stats` lines.

## Comments
