// Where the keyboard's focus goes once a press has been answered.
import { tick } from "svelte";

let byKeys = false;
document.addEventListener("focusin", (event) => (byKeys = event.target instanceof Element && event.target.matches(":focus-visible")), { capture: true });

/**
 * Whether the keyboard brought the focus where it is, not a press of the mouse. `:focus-visible`
 * alone does not tell: a key pressed later, whatever it does, turns it on where the mouse left
 * the focus.
 */
export const focusByKeys = () => byKeys;

/**
 * After a press finds a field wanting: the focus goes to it once its invalid state and the
 * line saying what it needs are on the page, so a screen reader reads them with it. When the
 * focus is in it already (Enter pressed there), moving it says nothing, so the line is said
 * instead, through the page's `Announcer`.
 */
export async function focusInvalid(field: HTMLElement | null | undefined, say: (text: string) => void, text: string): Promise<void> {
  await tick();
  if (!field) return;
  if (document.activeElement === field) say(text);
  else field.focus();
}

/**
 * Before a request the page waits on: notes where the focus is, at the press. The function it
 * returns, called once the answer is on the page, sends the focus to `target()` only if it is
 * still there, or on nothing (the control pressed went with the answer). Anywhere else, even
 * another control in the same panel, the person has gone on while it was sent, and it stays.
 */
export function holdFocus(): (target: () => HTMLElement | null | undefined) => Promise<void> {
  const pressed = document.activeElement;
  return async (target) => {
    await tick();
    const active = document.activeElement;
    if (active === null || active === document.body || active === pressed) target()?.focus();
  };
}

/**
 * Focuses `element` if it is drawn (none of it inside something hidden), and says whether the
 * focus landed there, so a caller can go on to the next.
 */
export function focusDrawn(element: HTMLElement): boolean {
  // Safari before 17.4 has no `checkVisibility`: there, a control is taken as drawn.
  if (!element.isConnected || !(element.checkVisibility?.() ?? true)) return false;
  element.focus();
  return document.activeElement === element;
}
