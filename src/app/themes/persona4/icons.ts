// Persona 4's 30 icons (design Bible §6), drawn fresh for graeae on a 24px grid: heavy,
// blunt, filled shapes like P4G's skill tiles, never traced from the game. Every part is
// painted in `currentColor`, so a control's colour is the icon's state (watching cyan,
// reconnecting red, destructive white on red…); icons never swap glyphs for a state.
//
// `Icon.svelte` draws these under Persona 4 and the matching Lucide icon otherwise. The
// approved draft is the prototype's sprite (.scratch/persona4-theme/prototype/index.html).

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

const EYE = `M1 12C4 6.5 8 4.5 12 4.5S20 6.5 23 12C20 17.5 16 19.5 12 19.5S4 17.5 1 12Z ${circle(12, 12, 4.5)} ${circle(12, 12, 2)}`;
const SPEAKER = "M1.5 8.5h4.8L12 3.2v17.6l-5.7-5.3H1.5z";
const NEAR_ARC = "M15 8.4a5 5 0 0 1 0 7.2";
const FAR_ARC = "M18 5.2a9.2 9.2 0 0 1 0 13.6";
const PANEL = "M1.5 3h21v18h-21z M10.5 6h9v12h-9z";

export const GLYPHS: Record<IconName, Glyph> = {
  check: { parts: [{ d: "M2.5 12.5L5.5 9.5L9.5 13.5L18.5 4.5L21.5 7.5L9.5 19.5Z" }] },
  "circle-alert": {
    parts: [{ d: `${circle(12, 12, 10)} M10.2 5.5h3.6l-.7 8.2h-2.2Z ${circle(12, 17.1, 1.8)}`, evenodd: true }],
  },
  copy: {
    parts: [{ d: "M2.5 2.5h12.5v3.3H5.8v9.2H2.5z" }, { d: "M8 8h13.5v13.5H8z M11.2 11.2h7.1v7.1h-7.1z", evenodd: true }],
  },
  "door-open": {
    parts: [
      { d: "M3.5 2.5h10.5v3H6.5V20h-3z" },
      { d: `M13 2.5l8 2.6v16.4l-8-2.2z ${circle(15.6, 12.3, 1.3)}`, evenodd: true },
      { d: "M1.5 20h8.5v2.5H1.5z" },
    ],
  },
  eye: { parts: [{ d: EYE, evenodd: true }] },
  "eye-closed": {
    parts: [
      { d: "M1.5 8.5C4.8 13.6 8.3 15.6 12 15.6S19.2 13.6 22.5 8.5", stroke: 3.2 },
      { d: "M10.4 15h3.2v5.5h-3.2z" },
      { d: "M4.2 12.3l2.8 1.6l-2.5 4.4l-2.8-1.6z" },
      { d: "M19.8 12.3l-2.8 1.6l2.5 4.4l2.8-1.6z" },
    ],
  },
  "eye-off": {
    parts: [{ d: EYE, evenodd: true, cut: true }, { d: "M4.2 1.8L22.2 19.8L20 22L2 4z" }],
    cut: { d: "M2.5 1.5L22.5 21.5", width: 6 },
  },
  gauge: {
    parts: [
      { d: "M3 17.5a9 9 0 0 1 18 0", stroke: 3.6 },
      { d: "M10.6 16.2L17.4 8.2L13.4 18z" },
      { d: circle(12, 17.2, 2.6) },
      { d: "M1.2 20h21.6v2.5H1.2z" },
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
  "layout-panel-top": { parts: [{ d: "M2.5 2.5h19v11.5h-19z M2.5 16h8.8v5.5H2.5z M12.7 16h8.8v5.5h-8.8z" }] },
  link: {
    parts: [
      { d: "M10.2 13.8L13.8 10.2", stroke: 3.2 },
      { d: "M8.6 9.2L10.8 7a4.2 4.2 0 0 1 6 0l.2.2a4.2 4.2 0 0 1 0 6l-2.2 2.2", stroke: 3.2 },
      { d: "M15.4 14.8L13.2 17a4.2 4.2 0 0 1-6 0l-.2-.2a4.2 4.2 0 0 1 0-6l2.2-2.2", stroke: 3.2 },
    ],
  },
  maximize: {
    parts: [{ d: "M2.5 2.5h7.5v3.3H5.8v4.2H2.5z M14 2.5h7.5V10h-3.3V5.8H14z M2.5 14h3.3v4.2H10v3.3H2.5z M18.2 14h3.3v7.5H14v-3.3h4.2z" }],
  },
  minimize: {
    parts: [{ d: "M6.7 2.5H10V10H2.5V6.7h4.2z M14 2.5h3.3v4.2h4.2V10H14z M2.5 14H10v7.5H6.7v-4.2H2.5z M14 14h7.5v3.3h-4.2v4.2H14z" }],
  },
  monitor: { parts: [{ d: "M1.5 2.5h21v15h-21z M4.8 5.8h14.4v8.4H4.8z", evenodd: true }, { d: "M8.8 18.5h6.4l1.3 3.5h-9z" }] },
  "panel-left-close": { parts: [{ d: PANEL, evenodd: true }, { d: "M17.5 8v8l-5-4z" }] },
  "panel-left-open": { parts: [{ d: PANEL, evenodd: true }, { d: "M12.5 8v8l5-4z" }] },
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
  video: { parts: [{ d: "M1.5 5.5h14v13h-14z" }, { d: "M16.8 10l5.7-3.6v11.2L16.8 14z" }] },
  volume: { parts: [{ d: SPEAKER }] },
  "volume-1": { parts: [{ d: SPEAKER }, { d: NEAR_ARC, stroke: 3 }] },
  "volume-2": { parts: [{ d: SPEAKER }, { d: NEAR_ARC, stroke: 3 }, { d: FAR_ARC, stroke: 3 }] },
  "volume-off": {
    parts: [
      { d: SPEAKER },
      { d: "M14.4 9.9l2.1-2.1l2.1 2.1l2.1-2.1l2.1 2.1l-2.1 2.1l2.1 2.1l-2.1 2.1l-2.1-2.1l-2.1 2.1l-2.1-2.1l2.1-2.1z" },
    ],
  },
  x: { parts: [{ d: "M4 6.5L6.5 4L12 9.5L17.5 4L20 6.5L14.5 12L20 17.5L17.5 20L12 14.5L6.5 20L4 17.5L9.5 12Z" }] },
};
