// What a page says to a screen reader once, for an outcome that changes nothing else it
// would read: "Link copied", "Saved". The page keeps one `role="status"` element, always
// there and visually hidden, holding `text`. Saying the same thing twice empties it first,
// so the second time is heard too; it empties again a few seconds on, so reading the page
// later does not come across it. Two things said within the same moment are both heard,
// joined, rather than the second taking the first's place before it is read.

export class Announcer {
  text = $state("");
  #timer: ReturnType<typeof setTimeout> | undefined;
  /** What is about to be said, while the region is held empty for a moment. */
  #pending: string | null = null;

  say(text: string) {
    // Joined as sentences: a full stop between them, unless the first ends a sentence itself.
    if (this.#pending) this.#pending = `${this.#pending}${/[.!?…]$/.test(this.#pending) ? "" : "."} ${text}`;
    else this.#pending = text;
    this.text = "";
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => {
      this.text = this.#pending ?? "";
      this.#pending = null;
      this.#timer = setTimeout(() => (this.text = ""), 5_000);
    }, 50);
  }
}
