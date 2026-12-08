# 1. Ground rules

1. **Nothing of Atlus's ships.** That covers no Fontworks fonts (FOT-Skip, FOT-Chiaro, FOT-Rodin, FOT-Matisse), no sprites, portraits, Persona renders, logos, UI textures or audio. Every shape here is drawn in CSS or as fresh SVG, and every font is SIL OFL. References marked † in `INDEX.md` show portraits or logos and are for reading only.
2. **Persona 4 Golden, not Persona 5.** P4G is warm, round and pop. It uses canary yellow fields, candy-stripe bands, rounded heavy lettering with a white outline, orange nameplates, khaki dialogue boxes and analog TV. P5's grammar must not creep in:

   | P4G (do) | P5 (don't) |
   |---|---|
   | Rounded, heavy, upright labels with a white outline | Ransom-note letters, mixed cases and fonts |
   | Yellow field, ink selection bar | Red/black/white only, a red stab highlight |
   | Gentle 5–14px slants on plates; labels stay level | Everything tilted 10–20° |
   | Rotations up to 8°, kept to one decorative plate per screen | Jagged starbursts, torn paper, halftone splats everywhere |
   | Static, colour bars, CRT bezel | Comic speed lines, calling cards |

3. **Video is sacred.** A watched picture or preview never gets a skew, rotate, filter, scanline or overlay. The 16:9 box is rectangular, letterboxed `#000`, and keeps graeae's sizes: bar 316px, caption 32px, and the 1080p single-share height limit. Slants go on `::before`/`::after` or on `clip-path` of non-video elements.
4. **Never transform an ancestor of a portal or a fixed overlay.** Bits UI menus, tooltips and dialogs portal to `body`. Their triggers' ancestors must not carry `transform`, `filter` or `contain` (each creates a containing block for `position: fixed`). Rotations live on decorative pseudo-elements, never on wrappers.
5. **Reduced motion means no motion.** Under `prefers-reduced-motion: reduce`, every P4 animation and transition is removed, and the CRT wipe does not mount. States still change instantly.
6. **Same behaviour as the default theme.** The roles, names, focus order, shortcuts (`[`, `S`), Escape and the radio arrow keys are untouched. The theme only reskins through `[data-theme="persona4"]` and `data-slot` hooks.
