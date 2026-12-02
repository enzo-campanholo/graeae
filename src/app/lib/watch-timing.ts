// Timing a watch's arrival from the click (`start`) to each step and its first frame
// (`shown`), for the page's log and the browser's performance timeline. Pure, so it is
// tested on its own.
//
// Each watch holds its own span from `start`, so `step("answer")` and `watch.confirmed`
// always measure from that watch's start even when `shown` fires before the instance's
// `answered` reply returns and clears the share's pending start.

/**
 * A step of a watch's arrival, recorded in the browser's performance timeline as
 * `"graeae watch: <step>"` (read with `performance.getEntriesByType("measure")`):
 * `"media connection"` once the tab has one, `"turn"` once earlier negotiations finish,
 * `"pull"` once the instance has pulled it, `"answer"` once the media server has the tab's
 * answer, and `"first frame"`.
 */
export type WatchStep = "media connection" | "turn" | "pull" | "answer" | "first frame";

/** One watch's own timer, bound to when that watch was asked for. */
export interface WatchSpan {
  /** Records `step` in the performance timeline and returns elapsed milliseconds since `start`. */
  step(step: Exclude<WatchStep, "first frame">): number;
}

/** Records a performance measure for one watch step. */
export type Measure = (name: string, options: { start: number; end: number; detail: string }) => void;

export class WatchTimings {
  /** Pending watch start times awaiting their first frame (`shown`), by share key. */
  private readonly pending = new Map<string, number>();

  constructor(
    private readonly measure: Measure,
    private readonly now: () => number = () => performance.now(),
  ) {}

  /** Starts timing a watch of `key`. The returned span always measures from this start. */
  start(key: string): WatchSpan {
    const asked = this.now();
    this.pending.set(key, asked);
    return {
      step: (step) => {
        const end = this.now();
        this.measure(`graeae watch: ${step}`, { start: asked, end, detail: key });
        return Math.round(end - asked);
      },
    };
  }

  /**
   * The first frame of `key` arrived: records `"first frame"`, clears the pending start so
   * later calls do not measure again, and returns elapsed milliseconds (or undefined if no
   * watch for `key` was awaiting its first frame).
   */
  shown(key: string): number | undefined {
    const asked = this.pending.get(key);
    if (asked === undefined) return undefined;
    this.pending.delete(key);
    const end = this.now();
    this.measure("graeae watch: first frame", { start: asked, end, detail: key });
    return Math.round(end - asked);
  }

  /** Forgets any pending watch for `key` that ended before its first frame arrived. */
  clear(key: string) {
    this.pending.delete(key);
  }
}
