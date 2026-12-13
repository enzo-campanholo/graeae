// Where the keyboard's focus goes once a press has been answered.
import { tick } from "svelte";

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
 * After a request the page waited on: the focus goes to `target()` only if it is still where
 * the press left it, on nothing (the control pressed went) or inside the element `within`
 * selects (the panel the press was in, an owner section's `data-inspector`). Anywhere else,
 * the person has moved on while it was sent, and stays there. Both are looked up once the
 * answer is on the page.
 */
export async function focusIfStill(target: () => HTMLElement | null | undefined, within = "[data-inspector]"): Promise<void> {
  await tick();
  const active = document.activeElement;
  const panel = document.querySelector(within);
  const free = active === null || active === document.body || !active.isConnected || (panel?.contains(active) ?? false);
  if (free) target()?.focus();
}
