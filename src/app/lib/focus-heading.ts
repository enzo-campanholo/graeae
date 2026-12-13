// After a move to another page, or another section of the owner page, the keyboard's focus
// goes to the new view's heading: the press that moved took the old view, and its focus,
// away, so a screen reader hears where it now is and Tab carries on from the top of it.
// The heading takes the focus for this alone (`tabindex="-1"`), with no ring (`app.css`).
import { tick } from "svelte";

/**
 * Focuses the first `h1` in `within` once the view on its way is in the page. With
 * `ifLost`, only when the focus is on nothing by then: the element that had it went with
 * the view it was in.
 */
export async function focusHeading(within: ParentNode | null, { ifLost = false }: { ifLost?: boolean } = {}): Promise<void> {
  await tick();
  const active = document.activeElement;
  if (ifLost && active !== null && active !== document.body && active.isConnected) return;
  const heading = within?.querySelector("h1");
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}
