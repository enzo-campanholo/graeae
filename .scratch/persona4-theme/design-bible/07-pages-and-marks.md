# 7. Surface map: Pages and marks

| Surface | Component(s) | Persona 4 treatment |
|---|---|---|
| Rooms list | `Rooms` (plain) | Channel directory: the field ground; rows as slab plates with a channel tile, name, an "On air n" tag and present names; hover is the ink slash with yellow |
| Plain pages | `PlainPage`, `NothingHere`, `Invite`, `Setup` | Night backdrop (`#2400B8`→`#0E007E`) with a static-tinted scanline layer; a centred yellow card with an ink offset; the title in outlined M PLUS Rounded; a primary slab button. Nothing here shows SMPTE bars in a small bezel above the title |
| Mark | `Mark` | "TV" mark: a rounded ink TV body with a white outline (on ink the body lifts to `--p4-ink-3`, `--p4-mark-body`, so the set stays solid there; the outline is drawn 1.5px wide at sm and md, 2.1px at lg, never a grey hairline), a yellow screen with three SMPTE bars, a control panel at the right, two uneven antennae and splayed legs. md and lg lean 7° off the axis (R46's stance, not its outline); sm (tab icon, a row's loader) stays upright and simple. Never the game's logo |
| Loading | `Loading` | Same hold-back timing and `role="status"`. The TV mark's screen cycles three frames of Midnight Channel static (R34: fine horizontal streaks of varied length in three teal tones, soft over `--p4-static`, with a few bright streaks; never blocks), then a red screen flash (R36), 120ms each. Frames are drawn once from a fixed seed. Reduced motion: a still mark |
| Favicon | `index.html` | A 32×32 SVG of the upright TV mark, swapped while Persona 4 is active |
| Avatars | `Avatar` | Party badge ([§2.5](02-colour.md#25-party-palette-eight-accents)) |
| Page title / headings | `PageTitle` | Outlined display face from 26px up |
