// Which edges of a scrolling list have more beyond them, for `scroll-fade` and
// `scroll-fade-inline` in app.css.

import type { Attachment } from "svelte/attachments";

/**
 * On an element that scrolls: `data-above` while it is scrolled down from its top, `data-below`
 * while there is more under what shows, and across, `data-start` while it is scrolled along from
 * its start and `data-end` while there is more past its end (right to left too, where the
 * browser counts the scroll down from 0). Kept as it scrolls, as it or anything in it changes
 * size, and as rows come and go.
 */
export const scrollEdges: Attachment<HTMLElement> = (element) => {
  const mark = () => {
    element.toggleAttribute("data-above", element.scrollTop > 0);
    element.toggleAttribute("data-below", element.scrollTop + element.clientHeight < element.scrollHeight - 1);
    const along = Math.abs(element.scrollLeft);
    element.toggleAttribute("data-start", along > 0);
    element.toggleAttribute("data-end", along + element.clientWidth < element.scrollWidth - 1);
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
  // A control the keyboard reaches comes whole into view, clear of the fade by the list's
  // `scroll-padding`: the browser leaves one alone that already shows 32px or more (a picture in
  // the strip, half past its end). Not at a click, which would move a row from under the pointer.
  // It assumes a list in a shell that does not scroll and holds no text input: `scrollIntoView`
  // moves every scrolling ancestor too, and a clicked input matches `:focus-visible`. Under 40rem
  // the room's page does scroll (the bar above the stage); with `nearest` it moves only as far
  // as the control needs, which is what a Tab would do anyway.
  const reveal = (event: FocusEvent) => {
    const target = event.target as HTMLElement;
    if (target !== element && target.matches(":focus-visible")) target.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  element.addEventListener("focusin", reveal);
  return () => {
    sizes.disconnect();
    rows.disconnect();
    element.removeEventListener("scroll", mark);
    element.removeEventListener("focusin", reveal);
  };
};
