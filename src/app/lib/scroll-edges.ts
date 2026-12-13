// Which edges of a scrolling list have more beyond them, for `scroll-fade` in app.css.

import type { Attachment } from "svelte/attachments";

/**
 * On an element that scrolls up and down: `data-above` while it is scrolled down from its top,
 * `data-below` while there is more under what shows. Kept as it scrolls, as it or anything in
 * it changes size, and as rows come and go.
 */
export const scrollEdges: Attachment<HTMLElement> = (element) => {
  const mark = () => {
    element.toggleAttribute("data-above", element.scrollTop > 0);
    element.toggleAttribute("data-below", element.scrollTop + element.clientHeight < element.scrollHeight - 1);
  };
  const sizes = new ResizeObserver(mark);
  const watch = () => {
    sizes.disconnect();
    sizes.observe(element);
    for (const child of element.children) sizes.observe(child);
  };
  // Only its own children come and go here: a row added or taken deeper in (a share's note,
  // someone arriving in a section) changes the size of the child it is in, which `sizes` sees.
  const rows = new MutationObserver(() => {
    watch();
    mark();
  });
  rows.observe(element, { childList: true, subtree: false });
  watch();
  mark();
  element.addEventListener("scroll", mark, { passive: true });
  return () => {
    sizes.disconnect();
    rows.disconnect();
    element.removeEventListener("scroll", mark);
  };
};
