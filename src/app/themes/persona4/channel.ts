// Persona 4 numbers each room as a channel, by its 1-based place in your list of rooms: the
// list's tiles, the owner's room cards, the bar's ribbon and the empty stage's standby set
// all print the same two digits. Decoration only, never part of a room's name.

/** A room's channel number, two digits at least: 1 is "01". */
export function channelNumber(place: number): string {
  return String(place).padStart(2, "0");
}
