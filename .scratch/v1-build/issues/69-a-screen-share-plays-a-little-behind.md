# 69: A watched screen share plays a little behind, picture and sound together

**What to build:** each watcher plays a screen share's picture and screen audio a fixed delay behind, the same for both, so a late frame arrives before it is due instead of freezing the picture. Start at 400 ms. One MONSTRAO run then picks the smallest value that removes the freezes, under 500 ms. Webcam shares are not delayed.

**Why:** on Chrome 159, a watcher still froze for 1.2–2.2 s in a 5-minute match of CS2 ([A watcher freezes on a real game](../../share-reliability/issues/17-a-watcher-freezes-on-a-real-game.md)). The cause ([research](../../../docs/research/large-frames-chrome-159.md)):

- Chrome's D3D12 H.264 encoder has no per-frame size cap. The first frame of a scene cut after calm content comes out at 200–500 KB, against a median of 14 KB.
- The pacer sends it at 1.1 × the estimate, so it arrives 170–445 ms late. Every frame behind it waits.
- The watcher's jitter buffer stays at about 37 ms, so a gap of about 167 ms or more counts as a freeze.

The fix belongs in Chrome. A [bug is drafted](../../share-reliability/chromium-bug-d3d12-large-frames.md) for the owner to file. No sender setting caps one frame. The delay is the one lever a page has, and it costs latency. The owner set the limits:

- the sound stays in sync with the picture, so it is delayed too;
- the delay stays under half a second;
- the smallest value that removes the hitches wins;
- the change stays small, since the real fix is Chrome's. It is one constant, set in one place.

Each frame's lateness in the three 159 matches had a p99 of 221–241 ms and a worst of 370, 437 and 519 ms. About 350–400 ms should leave only the worst cut or two, and those hitch for less time than today. That is inferred from per-frame send times. The run measures it.

Spec: [Encoding and quality](../spec.md#encoding-and-quality).

Status: ready-for-agent

Blocked by: none

- [ ] **The delay (`src/app/lib/media/`).**
  - A constant `WATCH_DELAY_MS` (400 until the run below says otherwise), with a comment linking this ticket and ticket 17.
  - `pull()` in `browser.ts` sets `receiver.jitterBufferTarget = WATCH_DELAY_MS` on **both** receivers of a screen share, the video one and the audio one when there is audio. A webcam share's receivers keep `null`. `pull` learns the share's kind from `takePull` in `room-client.svelte.ts`, which has it on the `LiveShare`. `MediaClient.pull` and `fake.ts` take the same argument.
  - Set both receivers, not only the video one. With only the video delayed, Chrome moves the audio by at most 80 ms a second, and only when the media server's offer groups the two in one sync stream ([research](../../../docs/research/large-frames-chrome-159.md), "A/V sync, settled").
  - Set them right after `setRemoteDescription`, before the first frame. A reused transceiver must not keep a previous share's value: set it, or set it back to `null`, on every pull.
  - Guard with `"jitterBufferTarget" in receiver`. Firefox has it since 115.
- [ ] **The log.** The watcher's `stats` line gives the received sound's mean `jitterBufferMs` too, as video's already does. Then a deployed run shows both sides sitting near the delay. Update `src/shared/log.ts`'s list and its daily estimate if the line grows.
- [ ] **Tests on the fakes.** In the loopback (`test/loopback`, the real media client in Chromium):
  - after watching a screen share with screen audio, both receivers' `jitterBufferTarget` is `WATCH_DELAY_MS`;
  - after watching a webcam share, it is `null`;
  - after a webcam share reuses a transceiver that carried a screen share, it is `null` again;
  - a `stats` line carries the audio's `jitterBufferMs`.
- [ ] **`scripts/real-media/`: a `delay <ms>` command.** It sets `jitterBufferTarget` on every receiver of the member's receiving connection, live, and `delay` with no value puts back graeae's own. `page.js` already wraps the connections for `sample`. The run below uses it to try values on one share without a new build.
- [ ] **The spec.** Add a line to [Encoding and quality](../spec.md#encoding-and-quality) saying that a watched screen share plays `WATCH_DELAY_MS` behind, picture and sound together, and why (ticket 17), and that a webcam share does not.
- [ ] **On `graeae-test`.** Deploy, then on this server: Linux A watches a `scripts/real-media/` share with sound. Its `stats` lines show video and audio `jitterBufferMs` both near the delay. Its `sample` shows `jitterBufferMinimumDelay` at the delay on both receivers. Log the media server's offer `a=msid` lines once, by hand, to record whether audio and video share a stream id. This tells whether Chrome's own A/V sync is in play. It does not change the build, since both receivers are set either way.
- [ ] **The MONSTRAO run (`ready-for-human` for this step).** Write its prompt in this ticket's comments, from [ticket 17's prompt](../../share-reliability/issues/17-a-watcher-freezes-on-a-real-game.md#prompt-for-monstrao), with Linux A watching as there. The run:
  - one share of the same CS2 demo in Chrome 159, run 1 as today (no options);
  - Win Watcher replays the match from the marker four times, with `delay 0`, `250`, `350` and `450` in turn, 5 minutes each;
  - per value: freezes, freeze seconds, and the watcher's video and audio `jitterBufferMinimumDelay`;
  - a clap test by eye at the chosen value, for sync: a gunshot heard against its flash on screen;
  - `chrome://version`'s variations;
  - if `450` still freezes, one more pass at `500`;
  - each pass pushed as its own start folder, laid out as `scripts/evidence/read.ts` says (`timing.json` with the pass's `motionStart`, both members' samples, the event log), so `pnpm evidence freezes` and `frames` read it here.

  Then set `WATCH_DELAY_MS` to the smallest value with no counted freeze. If none clears them, use the value that leaves the fewest freeze seconds, and record that the worst cuts still hitch. Deploy, and comment here with the table.
- [ ] **Firefox, only if it costs nothing extra.** A Linux Firefox watcher of a `scripts/real-media/` share reads back `jitterBufferTarget` as the delay on both receivers. This is recorded only, as Firefox off Windows is best effort.

**Out of this ticket:**

- An adaptive delay (start low, rise after a freeze, decay later). Every change stretches the sound, and it saves latency only on calm shares.
- Any sender change: bitrate, codec or frame rate. None caps a frame (ticket 17).
- A note to watchers about the delay.

Take the delay out once a Chrome fix lands for the drafted bug. Ticket 17 keeps the link.

## Comments
