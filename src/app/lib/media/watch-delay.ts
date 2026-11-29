// How far behind a watched share plays. A watched screen share's picture and its screen
// audio play `WATCH_DELAY_MS` behind, the same for both so the sound stays with the
// picture; a webcam share plays as soon as it can.
//
// Why: Chrome's D3D12 H.264 encoder has no per-frame size cap, so the first frame of a
// scene cut in a game comes out at 200–500 KB and arrives up to half a second late, and a
// watcher whose jitter buffer holds about 37 ms freezes behind it (share-reliability
// ticket 17, `.scratch/share-reliability/issues/17-a-watcher-freezes-on-a-real-game.md`,
// and `docs/research/large-frames-chrome-159.md`). Holding every frame this long lets a
// late one arrive before it is due. Build ticket 69 sets it
// (`.scratch/v1-build/issues/69-a-screen-share-plays-a-little-behind.md`): the smallest
// value under 500 ms that removed the freezes in a CS2 match, of 0, 250, 350, 450 and 500
// (`docs/evidence/windows-2026-11-29.md` on `evidence/windows-2026-11-29`). Take it out
// once Chrome fixes the drafted bug, which ticket 17 links.

import type { ShareKind } from "../../../shared/socket/index.ts";

/** Milliseconds a watched screen share plays behind, picture and sound together. */
export const WATCH_DELAY_MS = 250;

/** The `jitterBufferTarget` each receiver of a watched share of `kind` gets: null is the browser's own. */
export function watchDelay(kind: ShareKind): number | null {
  return kind === "screen" ? WATCH_DELAY_MS : null;
}
