// Persona 4's owner band sets the current section's name large, and a long one ("Pessoas",
// "Convites", "Invites") would run past the band's warm centre into its cool stripes
// (Design Bible §7, Owner). This squeezes a name across, never down, just enough to end
// GAP px inside the warm centre, which the band's ::before draws. A name that fits is left
// alone. Only Persona 4 attaches it: under any other appearance the band has no warm
// centre, and nothing is measured.

const GAP = 8;

/** A Svelte attachment for an owner band label: keeps `--fit` (its horizontal scale) up to date, and takes it away when detached. */
export function fitToWarmCentre(label: HTMLElement) {
  const nav = label.closest<HTMLElement>("[data-slot=owner-nav]");
  if (!nav) return;

  const fit = () => {
    const warmEnd = nav.getBoundingClientRect().right - parseFloat(getComputedStyle(nav, "::before").right) - GAP;
    // Scaled from its left edge, so where it starts is where it starts unscaled.
    const room = warmEnd - label.getBoundingClientRect().left;
    const scale = Math.min(1, room / label.offsetWidth);
    if (Number.isFinite(scale) && scale < 1) label.style.setProperty("--fit", scale.toFixed(3));
    else label.style.removeProperty("--fit");
  };

  // The label grows as it becomes the current one (its font size eases), the band changes
  // width with the window, and the label slides a few px as it becomes current.
  const resized = new ResizeObserver(fit);
  resized.observe(label);
  resized.observe(nav);
  const link = label.parentElement;
  link?.addEventListener("transitionend", fit);
  fit();

  return () => {
    resized.disconnect();
    link?.removeEventListener("transitionend", fit);
    label.style.removeProperty("--fit");
  };
}
