// Persona 4's 30 icons (design Bible §6), drawn fresh for graeae on a 24px grid: heavy,
// blunt, filled shapes like P4G's skill tiles, never traced from the game. Every part is
// painted in `currentColor`, so a control's colour is the icon's state (watching cyan,
// reconnecting red, destructive white on red…); icons never swap glyphs for a state.
//
// `Icon.svelte` draws these under Persona 4 and the matching Lucide icon otherwise. The
// approved draft is the prototype's sprite (.scratch/persona4-theme/prototype/index.html);
// judging round 1 of ticket 04 tuned it for 16px and evened its weight:
// - every gap that must survive 16px is at least 2.4 units (1.6px there);
// - bracket arms are 3.6 units on 9-unit legs, the copy's back sheet 4, the gauge's arc
//   4.2, so the open glyphs weigh what the solid ones do;
// - one signature trait, the pop slant of P4G's plates: a chamfer off the top right
//   corner of every rectangular body, 3.2 units on copy, monitor and video so it shows at
//   16px, 2.5 on the panels, whose panes leave no room for more.

import type { IconName } from "$lib/icons.js";

/** One shape: filled, or a stroke of the given width when `stroke` is set. */
interface Part {
  d: string;
  /** Even-odd cut-outs (a hole in a solid body). */
  evenodd?: true;
  /** A stroke of this width, in grid units, with no fill. */
  stroke?: number;
  /** Cut by the glyph's `cut` line. */
  cut?: true;
}

export interface Glyph {
  parts: Part[];
  /** A gap knocked through the parts marked `cut`: a line of this width along `d`. */
  cut?: { d: string; width: number };
}

/** A circle as a path, so every part is one element type. */
const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

const ALMOND = "M1 12C4 6.5 8 4.5 12 4.5S20 6.5 23 12C20 17.5 16 19.5 12 19.5S4 17.5 1 12Z";
const EYE = `${ALMOND} ${circle(12, 12, 4.5)} ${circle(12, 12, 2)}`;
/** The eye under eye-off's slash: the almond and one round hole, so it survives the cut at 16px. */
const EYE_OFF = `${ALMOND} ${circle(12, 12, 4.6)}`;
// The speaker stops at x 10.6, so the arcs and the mute cross stand 2.6 units clear of it,
// and the two arcs 3 units apart.
const SPEAKER = "M1.5 8.5h4.2l4.9-4.6v16.2l-4.9-4.6H1.5z";
const NEAR_ARC = "M13.6 8.6a4.83 4.83 0 0 1 0 6.8";
const FAR_ARC = "M18.4 5.8a8.69 8.69 0 0 1 0 12.4";
const PANEL = "M1.5 3h18.5l2.5 2.5V21h-21z M9 5.8h10.5v12.4H9z";

/** A blunt ×, one 12-point polygon: centre, half size, and the arm's half width times √2. */
const cross = (cx: number, cy: number, h: number, a: number) =>
  `M${cx - h + a} ${cy - h}L${cx} ${cy - a}L${cx + h - a} ${cy - h}L${cx + h} ${cy - h + a}L${cx + a} ${cy}L${cx + h} ${cy + h - a}` +
  `L${cx + h - a} ${cy + h}L${cx} ${cy + a}L${cx - h + a} ${cy + h}L${cx - h} ${cy + h - a}L${cx - a} ${cy}L${cx - h} ${cy - h + a}Z`;

/**
 * A point on the link's 45° axis, as grid coordinates: `x` along the axis towards the
 * top right, `y` across it towards the bottom right, both from the centre. A rotation, so
 * arcs keep their radius and sweep.
 */
const onAxis = (x: number, y: number) => `${round(12 + Math.SQRT1_2 * (x + y))} ${round(12 + Math.SQRT1_2 * (y - x))}`;
const round = (n: number) => Math.round(n * 100) / 100;

/** A chain link's hook: a U of stroke along the axis, its round end `far` out, its arms ending `near` out, opening on the centre. */
function hook(side: 1 | -1, near: number, far: number, r: number) {
  const [x1, x2] = [side * near, side * far];
  return `M${onAxis(x1, -side * r)}L${onAxis(x2, -side * r)}A${r} ${r} 0 0 1 ${onAxis(x2, side * r)}L${onAxis(x1, side * r)}`;
}

export const GLYPHS: Record<IconName, Glyph> = {
  check: { parts: [{ d: "M2.5 12.5L5.5 9.5L9.5 13.5L18.5 4.5L21.5 7.5L9.5 19.5Z" }] },
  "circle-alert": {
    parts: [{ d: `${circle(12, 12, 10)} M10.2 5.5h3.6l-.7 8.2h-2.2Z ${circle(12, 17.1, 1.8)}`, evenodd: true }],
  },
  copy: {
    parts: [{ d: "M2.5 2.5h12.5v4H6.5v8.5h-4z" }, { d: "M8.9 8.9h9.4l3.2 3.2v9.4H8.9z M12.4 12.4h5.6v5.6h-5.6z", evenodd: true }],
  },
  "door-open": {
    parts: [
      { d: "M3 2.5h11v3.2H6.4V20H3z" },
      { d: `M13 2.5l8 2.6v16.4l-8-2.2z ${circle(16, 12.3, 1.6)}`, evenodd: true },
      { d: "M1.5 20h8.5v2.5H1.5z" },
    ],
  },
  eye: { parts: [{ d: EYE, evenodd: true }] },
  // A flatter, heavier lid and three blunt lashes fanned under it: the outer two long and
  // splayed, the middle one a short stub, so at 16px it reads as a closed eye, never a "Ж".
  "eye-closed": {
    parts: [
      { d: "M2.5 9.5C5.8 13.4 8.8 15 12 15S18.2 13.4 21.5 9.5", stroke: 3.4 },
      { d: "M12 14.6v4", stroke: 3 },
      { d: "M6.3 13.2L3.6 18", stroke: 3 },
      { d: "M17.7 13.2L20.4 18", stroke: 3 },
    ],
  },
  "eye-off": {
    parts: [{ d: EYE_OFF, evenodd: true, cut: true }, { d: "M4.2 1.8L22.2 19.8L20 22L2 4z" }],
    cut: { d: "M2.5 1.5L22.5 21.5", width: 5.6 },
  },
  gauge: {
    parts: [
      { d: "M3.6 17.5a8.4 8.4 0 0 1 16.8 0", stroke: 4.2 },
      { d: "M10.7 16.41L16.21 11.24L17.43 12.26L13.3 18.59Z" },
      { d: circle(12, 17.5, 2.7) },
      { d: "M1.5 20h21v2.5h-21z" },
    ],
  },
  headphones: {
    parts: [{ d: "M4 14.5V12a8 8 0 0 1 16 0v2.5", stroke: 3.2 }, { d: "M2 13.5h6v8.5H2z M16 13.5h6v8.5h-6z" }],
  },
  house: { parts: [{ d: "M12 2L1.2 11.5h3.3V22H10v-6h4v6h5.5V11.5h3.3Z", evenodd: true }] },
  "key-round": {
    parts: [
      { d: `${circle(8, 8, 6)} ${circle(8, 8, 2.2)}`, evenodd: true },
      { d: "M10.6 13.4l2.6-2.6l9.3 9.3l-2.6 2.6z" },
      { d: "M15.4 15.6l2.5-2.5l2.2 2.2l-2.5 2.5z" },
      { d: "M18.2 18.4l2.3-2.3l1.8 1.8l-2.3 2.3z" },
    ],
  },
  "layout-grid": { parts: [{ d: "M2.5 2.5h8.5v8.5H2.5z M13 2.5h8.5v8.5H13z M2.5 13h8.5v8.5H2.5z M13 13h8.5v8.5H13z" }] },
  "layout-panel-top": { parts: [{ d: "M2.5 2.5h16.5l2.5 2.5v9h-19z M2.5 16h8.8v5.5H2.5z M12.7 16h8.8v5.5h-8.8z" }] },
  // Two chain links on the 45° axis, hooks opening on each other, and the bar that joins
  // them: two shapes and a bar, 3 units apart, at 16px as at 36.
  link: {
    parts: [
      { d: hook(1, 1.5, 6.3, 4.4), stroke: 3.2 },
      { d: hook(-1, 1.5, 6.3, 4.4), stroke: 3.2 },
      { d: `M${onAxis(-2.5, 0)}L${onAxis(2.5, 0)}`, stroke: 3.2 },
    ],
  },
  maximize: {
    parts: [{ d: "M1.5 1.5h9v3.6H5.1v5.4H1.5z M13.5 1.5h9v9h-3.6V5.1h-5.4z M1.5 13.5h3.6v5.4h5.4v3.6h-9z M18.9 13.5h3.6v9h-9v-3.6h5.4z" }],
  },
  minimize: {
    parts: [{ d: "M6.9 1.5h3.6v9h-9V6.9h5.4z M13.5 1.5h3.6v5.4h5.4v3.6h-9z M1.5 13.5h9v9H6.9v-5.4H1.5z M13.5 13.5h9v3.6h-5.4v5.4h-3.6z" }],
  },
  monitor: { parts: [{ d: "M1.5 2.5h17.8l3.2 3.2v11.8h-21z M4.8 5.8h14.4v8.4H4.8z", evenodd: true }, { d: "M8.8 18.5h6.4l1.3 3.5h-9z" }] },
  // A narrow solid panel and a wide pane the arrow fills, so close and open tell apart at 16px.
  "panel-left-close": { parts: [{ d: PANEL, evenodd: true }, { d: "M17.8 7.2v9.6l-6.9-4.8z" }] },
  "panel-left-open": { parts: [{ d: PANEL, evenodd: true }, { d: "M10.7 7.2v9.6l6.9-4.8z" }] },
  pencil: { parts: [{ d: "M15.5 2.2L21.8 8.5L8.8 21.5H2.5V15.2Z M13.1 7.4l1.5-1.5l3.5 3.5l-1.5 1.5z", evenodd: true }] },
  plus: { parts: [{ d: "M10 2.5h4v7.5h7.5v4H14v7.5h-4V14H2.5v-4H10z" }] },
  settings: {
    parts: [
      {
        d:
          "M9.54 3.97L10.09 1.17L13.91 1.17L14.46 3.97L15.94 4.58L18.31 2.99L21.01 5.69L19.42 8.06L20.03 9.54L22.83 10.09L22.83 13.91L20.03 14.46L19.42 15.94L21.01 18.31L18.31 21.01L15.94 19.42L14.46 20.03L13.91 22.83L10.09 22.83L9.54 20.03L8.06 19.42L5.69 21.01L2.99 18.31L4.58 15.94L3.97 14.46L1.17 13.91L1.17 10.09L3.97 9.54L4.58 8.06L2.99 5.69L5.69 2.99L8.06 4.58Z " +
          circle(12, 12, 3.8),
        evenodd: true,
      },
    ],
  },
  "user-round": { parts: [{ d: circle(12, 7.5, 5.3) }, { d: "M2.5 22.5c0-5.4 4.2-8.7 9.5-8.7s9.5 3.3 9.5 8.7z" }] },
  users: {
    parts: [
      { d: circle(8.8, 8, 4.4) },
      { d: "M1 21.5c0-4.6 3.4-7.4 7.8-7.4s7.8 2.8 7.8 7.4z" },
      { d: circle(16.8, 6.6, 3.6) },
      { d: "M14.8 12.9c.6-.1 1.3-.2 2-.2c3.9 0 6.7 2.5 6.7 6.6h-4.8c-.5-2.6-1.8-4.8-3.9-6.4z" },
    ],
  },
  video: { parts: [{ d: "M1.5 5.5h10.8l3.2 3.2v9.8h-14z" }, { d: "M16.8 10l5.7-3.6v11.2L16.8 14z" }] },
  volume: { parts: [{ d: SPEAKER }] },
  "volume-1": { parts: [{ d: SPEAKER }, { d: NEAR_ARC, stroke: 3 }] },
  "volume-2": { parts: [{ d: SPEAKER }, { d: NEAR_ARC, stroke: 3 }, { d: FAR_ARC, stroke: 3 }] },
  "volume-off": { parts: [{ d: SPEAKER }, { d: cross(17.6, 12, 4.4, 2.1) }] },
  x: { parts: [{ d: "M4 6.5L6.5 4L12 9.5L17.5 4L20 6.5L14.5 12L20 17.5L17.5 20L12 14.5L6.5 20L4 17.5L9.5 12Z" }] },
};
