/**
 * Keeps the screen on until the function it returns is called. The browser lets go of the wake
 * lock by itself while the page is hidden, so it is asked for again when the page comes back
 * into view. A refusal (a low battery) or a browser without wake locks is let be: the screen
 * then sleeps as it would have.
 */
export function keepAwake(): () => void {
  let over = false;
  let asking = false;
  let lock: WakeLockSentinel | undefined;

  const ask = async () => {
    if (asking || document.visibilityState !== "visible" || (lock && !lock.released)) return;
    asking = true;
    try {
      lock = await (navigator.wakeLock as WakeLock | undefined)?.request("screen");
      if (over) await lock?.release();
    } catch {
      // Refused.
    }
    asking = false;
  };
  const onvisibilitychange = () => void ask();
  document.addEventListener("visibilitychange", onvisibilitychange);
  void ask();

  return () => {
    over = true;
    document.removeEventListener("visibilitychange", onvisibilitychange);
    void lock?.release().catch(() => undefined);
  };
}
