// What a page says to a screen reader once, for an outcome that changes nothing else it
// would read: "Link copied", "Saved". The page keeps one `role="status"` element, always
// there and visually hidden, holding `text`. Saying the same thing twice empties it first,
// so the second time is heard too; it empties again a few seconds on, so reading the page
// later does not come across it.

export class Announcer {
  text = $state("");
  #timer: ReturnType<typeof setTimeout> | undefined;

  say(text: string) {
    this.text = "";
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => {
      this.text = text;
      this.#timer = setTimeout(() => (this.text = ""), 5_000);
    }, 50);
  }
}
