# Persona 4 Design Bible

This file is the visual contract for graeae's **Persona 4** appearance. It turns Persona 4 Golden's interface into tokens, recipes and a surface-by-surface map. Waves 2–4 build from it.

- **Prototype**: [`prototype/`](prototype/). Open `prototype/index.html` directly, with no build. Its query parameters are listed at the top of `prototype/prototype.js`. `prototype/p4.css` is the runnable version of every recipe below.
- **References**: `.references/persona4/` in the main checkout (gitignored). Its `INDEX.md` lists 46 frames and close-ups and their sources. Reference numbers below (R01…R46) point there.
- **Screenshots of the prototype**: re-shoot with `prototype/capture.mjs` (see the head of the file).

## 1. Ground rules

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

## 2. Colour

The colours were sampled from the 1080p and 4K references (3×3 averages). Tokens are named by colour, not by character. The theme sets `color-scheme: dark` (the stage is dark), while the chrome is mostly yellow.

### 2.1 Core tokens

| Token | Value | Source / use |
|---|---|---|
| `--p4-yellow` | `#FDF01C` | Menu field centre (R01, R11: `#FDF719`/`#FEF218`). Bar, sheets, choice bars |
| `--p4-yellow-hi` | `#FEF64A` | Field highlight, top of the gradient |
| `--p4-yellow-warm` | `#FFD60F` | Field edge (R01 `#FEE211`→`#FFC906`). Bottom of the gradient |
| `--p4-yellow-deep` | `#FFC906` | Deepest field corner, halftone dots |
| `--p4-pale` | `#FFF98A` | Equalizer lozenges (R11), quiet fills |
| `--p4-pale-2` | `#FFFCB8` | Hover fill on yellow, address wells |
| `--p4-butter` | `#FFEB51` | Stripe band |
| `--p4-ink` | `#161616` | Selection bar, text, rules (R05 `#161616`, R43 `#040404`) |
| `--p4-ink-2` | `#222222` | Config tab bar (R12–14 `#222`/`#464646`) |
| `--p4-ink-3` | `#3C3C3C` | Bezel hairline, disabled plates |
| `--p4-ink-soft` | `#5E4B00` | Secondary text on yellow (7.4:1 on `--p4-yellow`) |
| `--p4-dim` | `#7A6A10` | Absent members, "Not here" (4.6:1 on yellow) |
| `--p4-white` | `#FFFFFF` | Outlines, labels on ink |
| `--p4-paper` | `#FFFDF0` | Inspector card |
| `--p4-orange` | `#FF7A00` | Nameplate start, active tab, the inspector's tilted plate (R16, R12) |
| `--p4-orange-deep` | `#F95900` | Hard offset shadows on yellow, wipe band |
| `--p4-amber` | `#F7A200` | Level plate (R42). The 80% usage warning, the "lower quality" tag |
| `--p4-amber-band` | `#DE9E00` | Diagonal band behind confirms (R19) |
| `--p4-red` | `#D40100` | Stripe red, alerts, destructive (R01 stripe; R21 help strip `#FB0200`) |
| `--p4-stop` | `#E8101A` | Stop hover (a brighter red on ink) |
| `--p4-chartreuse` | `#DEFF00` | Chosen value pill (R14), usage fill under 80% |
| `--p4-violet` | `#5A2EFF` | The "You" title (R14 "Config" title) |
| `--p4-cyan` | `#31DCFD` | **Watching**: watched share glyphs, the follow pip (R01 stripe) |
| `--p4-hp` | `#FFEF7D` | Secondary text on ink (R42 HP fill) |
| `--p4-sp` | `#93FD70` | Reserve, SP fill (R42) |
| `--p4-khaki-a` | `#5D4E2F` | Dialogue body top (R16) |
| `--p4-khaki-b` | `#7E6A43` | Dialogue body bottom. Sampled `#937C50`, darkened so white text holds 5.2:1 |
| `--p4-nameplate-ink` | `#542A04` | Nameplate text (R16). 4.7:1 at the orange end, about 10:1 at the yellow end |
| `--p4-night-a` / `-b` | `#2400B8` / `#0E007E` | Title-screen night (R31). Plain pages' backdrop |
| `--p4-static` | `#2E5359` | Midnight Channel static tint (R34) |
| `--p4-stage` | `#0E0E11` | Stage ground |

**Field gradient:** `linear-gradient(172deg, #FEF64A 0%, #FDF01C 46%, #FFD60F 100%)`.

**Roles that never mix:**
- yellow + ink is the **selection/follow** pair;
- cyan is **watching**;
- red is **alert/destructive/live**;
- amber is **warning**;
- chartreuse is the **chosen value**.

Party colours never mean a state.

### 2.2 Contrast (WCAG 2.2)

| Pair | Ratio |
|---|---|
| ink on yellow | 15.3 |
| yellow on ink | 15.3 |
| white on ink | 18.2 |
| `--p4-ink-soft` on yellow | 7.4 |
| `--p4-dim` on yellow | 4.6 |
| red `#D40100` on yellow | 4.65 (used only at ≥ 18px bold) |
| white on red | 5.5 |
| nameplate brown on orange | 4.7 |
| white on khaki | 5.2 minimum |
| cyan on ink | 11 |

Focus rings are 3px: ink on yellow and paper, yellow on ink and on the stage.

### 2.3 Candy-stripe band

These are the sampled stripes, left to right across R01's pause band, as percentages of the band width:

```
#D40100 0–3  #F5EBEF 3–6  #908706 6–8  #B0D500 8–12  #627808 12–14  #FFEB51 14–18
#F6AF03 18–22  #FED30A 22–35  #FCAE05 35–39  #FEB414 39–43  #FAA30F 43–46  #FE7D01 46–51
#FC6E00 51–54  #DFF500 54–57  #00A635 57–60  #FFEB51 60–63  #FD6901 63–66  #F5EBEF 66–68
#FEF118 68–73  #31DCFD 73–76  #ACCE00 76–80  #006D01 80–83  #F5EBEF 83–85  #6C4678 85–89
#FE91B8 89–93  #D40100 93–100
```

The band appears as `--candy` (90°) and `--candy-y` (180°, a shorter list) in `p4.css`. It appears in exactly four places:
- the Owner band;
- the You header;
- the avatar menu separator;
- a 10px edge where the bar meets the stage.

### 2.4 SMPTE colour bars (EG 1-1990, 75%)

| Row | Values |
|---|---|
| Top, 67% of the height, 7 equal columns | `#C0C0C0` grey, `#C0C000` yellow, `#00C0C0` cyan, `#00C000` green, `#C000C0` magenta, `#C00000` red, `#0000C0` blue |
| Castellations, 8% | `#0000C0`, `#131313`, `#C000C0`, `#131313`, `#00C0C0`, `#131313`, `#C0C0C0` |
| Bottom, 25%, columns 5:5:5:5:1⅔:1⅔:1⅔:5 | −I `#00214C`, white `#FFFFFF`, +Q `#32006A`, black `#131313`, PLUGE sub-black `#090909`, `#131313`, super-black `#1D1D1D`, `#131313` |

Use the bars only on "no signal" surfaces: the empty stage, the loading slot, Nothing here, and a starting share before its first frame. They never go behind or over a live picture.

### 2.5 Party palette: eight accents

These colours are inspired by the Investigation Team and named by colour. The tokens are `--party-*`.

| Token | Value | Inspired by |
|---|---|---|
| `silver` | `#8FA3C8` | Leader |
| `orange` | `#FF8A1F` | Yosuke |
| `green` | `#3CC23C` | Chie |
| `rose` | `#FF4B6E` | Yukiko |
| `blue` | `#3D6BFF` | Kanji |
| `orchid` | `#E05CE8` | Rise |
| `sky` | `#27C3F5` | Teddie |
| `violet` | `#7A5CFF` | Naoto |

- **Assignment:** `palette[fnv1a32(memberId) % 8]`, keyed by member id, never by display name, so a rename keeps the colour. The function must be deterministic and pure, with a unit test (spec, Testing).
- **Avatar ("party badge"):** a white disc, the ink initial in M PLUS Rounded 1c 800, a 3px ring in the accent inside a 1.5px ink keyline.
- **Absent members:** `filter: grayscale(1); opacity: .6`.
- **Followed member:** the avatar adds a 2px yellow outer ring and an 11px cyan pip at the bottom right.

## 3. Type

The app self-hosts these fonts under `src/app/themes/persona4/fonts/`, with an OFL notice and only the latin and latin-ext subsets plus the glyphs pt-BR needs. The prototype loads them from Google Fonts.

| Role | Face (OFL) | Weights | Stands in for |
|---|---|---|---|
| Menu labels, big titles, avatar initials | **M PLUS Rounded 1c** | 800, 900 | P4G's rounded heavy menu lettering (R01, R11) |
| Ribbons, headings, buttons, stamps, tabs | **Barlow Condensed** | 600–800, italic 700/800 | The condensed oblique HUD lettering (R21, R25) |
| Body and UI text | **M PLUS 1p** | 500, 700, 800 | The Japanese grotesk UI text (R05, R16) |
| Key caps, tags, numbers, resolution | **Chakra Petch** | 500–700 | The broadcast/digital readouts (R21, R44) |

The token is `--font-display` (the default is the body sans), overridden to M PLUS Rounded 1c.

**Scale at 1920×953:**

| Use | Style |
|---|---|
| Owner section title | 96/1, weight 900, outlined |
| Selected nav label | 56, 900 |
| Nav labels | 40 |
| You title | 76 |
| Room ribbon | Barlow 27, 800 italic |
| Headings | Barlow 18–19, 800 italic, uppercase, +0.04em |
| Body | M PLUS 1p 15/1.35 |
| Row names | 15–17, 700 |
| Tags and keys | Chakra 11–13, 600, +0.06em, uppercase |

At 768px height (`@media (max-height: 800px)`), the titles drop about 15%: 80, 48, 34 and 64.

**Outline recipe** (the white-edged labels; checked in Chromium):

```css
.out {
  color: var(--p4-ink);                 /* or --p4-violet for You */
  -webkit-text-stroke: .15em #fff;
  paint-order: stroke fill;             /* stroke sits under the fill: no thinning */
  filter: drop-shadow(.05em .06em 0 rgb(22 22 22 / .35));
}
```

Use the outline only from 26px up. Below that, use plain ink.

**Copy:** uppercase only on Barlow and Chakra. Names keep their own case and are never transformed.

## 4. Geometry recipes

The slant run is 5–16px, never a degree value, so every height keeps the same visual angle. Slants lean right: the top edge is longer.

```css
/* Parallelogram plate */
clip-path: polygon(var(--s) 0, 100% 0, calc(100% - var(--s)) 100%, 0 100%);
/* Ribbon (square left, cut right) */
clip-path: polygon(0 0, 100% 0, calc(100% - 16px) 100%, 0 100%);
```

- **Slab (an outlined parallelogram):** `clip-path` cuts borders and inset shadows on the slanted sides. So the outline is an outer plate `::before { background: var(--o) }` under an inner plate `::after { inset: 2px 2.5px; background: var(--f) }`, with `isolation: isolate` on the element. Buttons, chips, segments, Stop and the text buttons all use it.
- **Slash selection** (the followed row and the selected owner row): an ink `::before` plate, ribbon-cut at the right. For the followed member, a 7px yellow slash sits at the left end. The text turns white and secondary text turns `--p4-hp`.
- **Nameplate:** a ribbon with `linear-gradient(90deg, #FF7A00, #F7A200 35%, #FFD60F 70%, #FDF01C)`, brown 800 text and 14px left padding. It is used on tile captions, the inspector header and the dialogue title.
- **Location ribbon** (the room name): an ink ribbon with white Barlow 800 italic text. Under it, a 5px orange→yellow strip offset 6px. A "CH-01" stamp, white with a 2px ink shadow and rotated −6°, sits at its top right. The stamp is decorative (`aria-hidden`) and its number is the room's 1-based position in the list.
- **Hard offset shadow:** `6px 6px 0` in `--p4-orange-deep` on yellow, and in ink on paper and on white. For slanted plates it is a second plate translated `4px 4px` (a box-shadow would be clipped). On hover the element lifts `-2px,-2px` and the shadow grows to 6px; on press it sinks `+3px`.
- **CRT bezel** (around stage pictures): a 7px chassis, `border-radius: 14px`, `linear-gradient(160deg, #2B2B31, #0B0B0D 45%)`, with a 1px `#3C3C44` inner hairline and a 1.5px black keyline. The picture inside keeps `border-radius: 3px`. A followed tile adds a 4px yellow ring to the bezel.
- **Candy band:** `background: var(--candy)` with a 4px inset ink frame.
- **Equalizer lozenges** (R11): pale bars of different heights masked into rounded 14×12 segments, at the bottom right of a sheet. Decorative, `pointer-events: none`.
- **Halftone:** `radial-gradient(circle, rgb(249 89 0 / .32) 1.1px, transparent 1.7px) 0 0 / 7px 7px`, masked to fade in towards the bottom of the bar.
- **Scanlines** (stage ground only): `repeating-linear-gradient(0deg, rgb(255 255 255 / .028) 0 1px, transparent 1px 3px)`.
- **Rotated prompt** (R43, the game's "× Back"): a round white Chakra key cap and an outlined Barlow label, rotated −8° from the bottom right. It is a real button (Close/Back).
- **Tilted plate** (the inspector): `::before` on the wrapper, orange, `rotate(3deg)`, with an ink offset. The card above it is upright.

## 5. Motion

Measured at 10 fps off R28, R29 and R39, and the 1080p60 menu capture:
- stripe and chevron wipes: about 200–300ms;
- pause band entrance: about 200ms;
- submenu chevron: about 200ms.

| Motion | Duration | Easing | Notes |
|---|---|---|---|
| Hover wipe (ink chip, menu highlight) | 110–140ms | `cubic-bezier(.2,.9,.1,1)` | `transform: scaleX(0→1)` from the left on a pseudo-element |
| Button lift / press | 140ms | same | transform only |
| Overlay panel in | 240ms | `cubic-bezier(.16,1,.3,1)` | `translateX(-28px)` and opacity |
| Avatar menu in | 160ms | snap | `translate(-6px,-6px)` |
| Confirm band in | 220ms | out | `scaleX(0→1)` on the rotated band |
| **CRT channel-switch wipe** | **240ms** total | `cubic-bezier(.5,0,.3,1)` | The stripes (ink, yellow, white, orange, ink) sweep left→right, skewed −18°. One static burst (`feTurbulence` noise tinted `#2E5359` plus scanlines) runs in 6 steps, peaking at 0.85 opacity at 30% |
| Live dot / reconnecting blink | 1.2–1.6s | `steps(2)` | Opacity only |

**CRT wipe rules:**
- It is a single fixed layer at the top of the app with `pointer-events: none`.
- It is mounted when a transition starts and removed after 260ms.
- It never delays rendering or focus: the overlay or section renders underneath at once.
- It never registers as a loading state for `pnpm perf`.
- Triggers: opening You, opening Owner, switching an owner section, entering a room.
- Not on: tooltips, menus, confirms, or the stage changing.

**Reduced motion:** every animation and transition goes to `none` and the wipe never mounts.

## 6. Icons: 30 briefs

The drawing rules:
- a 24px grid, filled shapes in `currentColor` (no hairline strokes, with a minimum stroke of 3px);
- square ends;
- even-odd cut-outs rather than overlays;
- 1.5px clearance at the edges.

The glyphs read like P4G's skill and element tiles (R41): heavy, blunt and slightly pop. They are drawn fresh; none is traced.

The prototype's sprite (`index.html`, `<symbol id=…>`) is the working draft. `?view=icons` shows each icon in five states:
- base;
- hover (yellow on an ink parallelogram);
- watching (cyan on ink with a cyan keyline);
- destructive (white on red);
- disabled (38% opacity).

| Icon | Used for | Brief |
|---|---|---|
| `check` | Checkboxes, copied | One thick tick, a short arm and a long arm, square ends |
| `circle-alert` | Errors, notes | A solid disc with "!" knocked out (a tapered bar and a dot) |
| `copy` | Copy link / address | A back sheet as an L-bracket, a front sheet as a solid square with a hole |
| `door-open` | Remove from graeae | A frame with an open leaf in perspective, a knob hole and a floor bar |
| `eye` | Watch everything, watching | An almond, an iris ring cut out, a solid pupil |
| `eye-closed` | Watch nothing | A heavy lid arc and three blunt lashes |
| `eye-off` | Hide preview | The `eye`, cut by a 6px gap along a diagonal slash |
| `gauge` | Usage | A thick 180° arc, a needle at about 40°, a hub and a base bar |
| `headphones` | Hear only this | A band arc and two solid rectangular cups |
| `house` | Rooms | A gabled house with a door cut out of a solid body |
| `key-round` | Devices, sign-in | A round bow with a hole, a diagonal shaft, two teeth |
| `layout-grid` | Back to the grid | Four solid squares with a 2px gutter |
| `layout-panel-top` | Focus | A wide top panel and two small panels below |
| `link` | Invite link, create link | Two rounded chain links on a 45° axis, 3.2px strokes |
| `maximize` | Fullscreen | Four outward corner brackets, 3.3px |
| `minimize` | Leave fullscreen | Four inward corner brackets |
| `monitor` | Screen share, devices | A solid bezel with a screen hole, a trapezoid stand |
| `panel-left-close` | Hide the bar `[` | A frame with a solid left panel and a ◀ in the open pane |
| `panel-left-open` | Show the bar `[` | The same with ▶ |
| `pencil` | Rename | A blunt pencil body with a ferrule slot, flat end |
| `plus` | New room, add a device, new invite | A heavy plus with a 4px bar |
| `settings` | Owner page | A 12-tooth gear with square teeth and a 3.8px-radius hub hole |
| `user-round` | You | A round head and a rounded shoulder plate |
| `users` | People | Two figures, the back one smaller and offset |
| `video` | Webcam share | A solid camera body and a trapezoid lens |
| `volume` | Volume (no level) | A solid speaker |
| `volume-1` | Volume low | Speaker plus one 3px arc |
| `volume-2` | Volume high | Speaker plus two arcs |
| `volume-off` | Muted | Speaker plus a blunt ×, drawn as one polygon |
| `x` | Close, stop, cancel invite | A blunt ×, one 12-point polygon |

**States are colour only.** Icons never swap glyphs for state. Watching is cyan; reconnecting is red and blinks with `steps(2)`.

## 7. Surface map

Every graeae surface, its component, and what it becomes. `data-slot` names follow the spec.

### Room

| Surface | Component(s) | Persona 4 treatment |
|---|---|---|
| Bar | `Bar`, `data-slot=bar` | Field gradient with halftone fading in at the foot; a 10px candy edge against the stage. Width stays 316px |
| Bar header | `BarHeader` | The same four controls. Icon buttons get a hover wipe (an ink parallelogram, yellow glyph); pressed is `--p4-orange-deep` with a white glyph. The avatar trigger adds a white halo |
| Room name | `BarHeader` h1 | Location ribbon plus a CH-nn stamp (§4). Long names ellipsize inside the ribbon |
| People heading | `PeopleHeading` | Barlow 800 italic uppercase heading. The count is Chakra yellow-on-ink in a slanted pill. "Not here" uses `--p4-dim` |
| Watch shortcuts | `Shortcuts` | Three slab chips (34×28). Pressed is an ink fill with a yellow glyph. The tooltip shows the label |
| Person row | `PersonRow` | 42px. Hover is a pale parallelogram. Followed is the slash selection (§4) with a ringed avatar and a cyan pip. Absent rows are grey and desaturated |
| Share toggles on a row | `PersonRow` | A 30×28 cell. Unwatched: ink glyph at 60%. Watched: a cyan glyph on an ink tile with a cyan keyline. On the followed row: an ink glyph on a cyan tile. Reconnecting: a red glyph blinking |
| Tags | `PersonRow` | Chakra uppercase boxed tags. "reconnecting" is white on red |
| Own share | `OwnShare`, `SharePreview`, `ShareAudio` | An ink card with an orange offset shadow. Its head holds the "On air" red stamp (the dot blinks), the kind in Chakra, mini icon buttons and Stop (a grey slab, red on hover). The preview is 16:9 and unskewed. The watchers line is white names on grey |
| Sharer note | `SharerNote` | The same card, with an amber Barlow heading and a dismiss `x` mini button |
| Share buttons | `ShareButtons` | Slab buttons, 42px tall, with an offset shadow. Primary is ink with yellow text and a yellow `S` key cap; secondary is white with an ink keyline and an ink key cap. They wrap in pt-BR ("Transmitir tela" fits one per row at 316px) |
| Screen notice, hand-over offer | `ScreenNotice`, `HandOverOffer` | A dialogue box (§7, Overlays): nameplate title, khaki body, choice bar |
| Folded rail | `Rail` | 64px. Same field and candy edge; avatars as party badges, with the followed ring and the watching pip; compact share buttons as square slab chips; the avatar menu as in the room |

### Stage

| Surface | Component(s) | Persona 4 treatment |
|---|---|---|
| Stage | `Stage` | `--p4-stage` with scanlines and a vignette. Tiles keep the existing layout maths |
| Tile | `StageTile`, `WatchedPicture` | CRT bezel around the picture (§4). The picture stays rectangular, `object-fit: contain`, `#000` letterbox. A followed tile gets a yellow ring |
| Caption | `StageTile` | 32px. Nameplate (name), white slab kind chip with an icon, Chakra tags (`muted`, `video only`, resolution). Lower quality uses an amber tag |
| Hover controls | `StageTile`, `QualityChoice`, `ShareAudio` | An ink strip with a slanted left edge, top right. Mini buttons go yellow on hover. Quality reads `AUTO` in Chakra. Fades in over 140ms on hover or focus-within |
| "Click for sound" | `WatchedPicture` | An ink slab button, centred low, with a yellow speaker glyph. Never dims the picture |
| Focused tile and strip | `Stage` | Same tile. Strip thumbnails get a 2px ink bezel; the current one gets a yellow ring. Scroll stays native |
| Empty stage | `StageEmpty`, `StageChoice` | Untuned channel: SMPTE bars in a bezel (760px max), the heading "No signal yet." in Barlow 800 italic, grey hint text, and choice cards (224×136) as yellow slanted plates with an orange offset shadow, kind in Chakra, name in M PLUS 800 |
| Budget strip | `BudgetStrip` | Red ribbon band, white text, "OFF AIR" white stamp, yellow underlined action link |
| Reconnecting pill | `Stage` | Red ribbon pill, centred, with a white square ticking in steps |
| Sample scenes | `SampleScene` | Unchanged; these are pictures |

### Overlays

| Surface | Component(s) | Persona 4 treatment |
|---|---|---|
| Overlay frame | `Overlay` | Backdrop `rgb(8 8 10 / .55)`. Panel slides in over 240ms with the CRT wipe. No `transform` stays on the panel after the animation (it ends at `none`), so portals inside are safe |
| You | `You`, `data-slot=overlay-panel` | Config menu (R12–R14): a 92px candy header with "You" outlined in violet and an "Esc Back" prompt; an ink tab strip of section jump links (the current one is an orange slab); then rows with a right-aligned Barlow label (and its description) beside the value |
| You rows | `Section` | Row bands alternate `#FFFF7F` at 70% and 35%. The row being edited (`:focus-within`) turns into an ink bar ribbon-cut on the right, with white text and `--p4-hp` descriptions |
| Segmented controls | `You` (Appearance, Language) | Slab segments in Barlow uppercase. The chosen one is a chartreuse pill with ink text. On a yellow row, the chosen one is ink with chartreuse text. Appearance lists **Dark, Light, Match system, Persona 4** |
| Display name, device link | `You` | White field with a 2px ink keyline, Save text slab. The device-link panel is a paper card with an ink offset and the link in Chakra |
| Devices | `You` | Rows with a 3px ink left rule on white at 55%; Forget is a text slab |
| Avatar menu | `YouMenu` | Ink popup with a white keyline and an orange offset. The name block has a yellow Chakra role. The highlighted item is a yellow slanted bar with ink text, wiping in. The separator is a 5px candy band. "Appearance" label is in `--p4-hp`. Radio checks are yellow diamonds |
| Tooltips | `tooltip-content` | Ink chip ribbon-cut on the right, white 13px text, yellow slanted key cap, orange drop shadow. Portalled; never inside a transformed ancestor |
| Owner | `Owner`, `data-slot=owner-nav` | Pause menu (R01–R04): a 296px candy band holds the section labels, stacked and outlined (40px; the current one 56px, nudged right, with an ink chevron cursor), the current description in an ink box with a white offset under it, and the usage HUD at the band's foot. Then the yellow sheet with an outlined 96px title overlapping its top edge, and the inspector |
| Usage meter (nav) | `UsageMeter` | HUD bar (R42): an ink plate with "Usage" in Barlow and "62 / 100 GB" in Chakra. The bar is beveled and ribbon-cut, with a fill gradient: chartreuse under 80%, amber from 80%, red from 95%. A white tick marks 80% |
| People | `People` (owner) | Two-line rows (name, then rooms, devices, last visit), alternate banding, and a Chakra "here" mark with a green dot. The selected row is the ink slash bar, with `--p4-hp` secondary text |
| Inspector | `Inspector` | A paper card with an ink keyline and an 8px ink offset over a tilted orange plate. The header holds avatar plus nameplate. Sections have dashed rules and Barlow headings with an orange diamond. Checkboxes are ink squares with a yellow check. Actions sit at the foot ("Remove from graeae" as a red text slab, red fill on hover/focus) |
| Invites | `Invites`, `Invite` | Rows show pending invites with "Copy link" and an `x` red slab. The inspector holds "New invite": a name field, room checks, and a primary slab "Create and copy link" |
| Rooms | `Rooms` (owner) | Rows with a channel-number tile (ink/yellow Chakra), the name and address, and a red "On air" tag with the live count when shares are live. The inspector holds rename, address (Chakra in a pale well, copy) and access checks |
| Usage | `Usage` | A big HUD bar (26px): the used fill, the projection hatched to month's end, a white "today" tick, 80% and 95% marks in amber and red. Statement rows alternate bands (label in M PLUS 700, value in Chakra). The inspector holds budget and reset-day fields with notes |
| Removal / raise confirm | `ConfirmDialog`, `RemovalConfirm`, `RaiseConfirm` | Dialogue box (R16, R19): an amber diagonal band (ink edged, −7°) behind; nameplate title; khaki body with white 17px text and an orange continue ring (decorative); a yellow choice bar offset right. **Cancel is focused on open** (an ink pill with yellow text and a ▶ cursor). Remove/Raise is red text that turns into a red fill with white text on hover/focus. ←/→ move between choices; Escape cancels |

### Pages and marks

| Surface | Component(s) | Persona 4 treatment |
|---|---|---|
| Rooms list | `Rooms` (plain) | Channel directory: the field ground; rows as slab plates with a channel tile, name, an "On air n" tag and present names; hover is the ink slash with yellow |
| Plain pages | `PlainPage`, `NothingHere`, `Invite`, `Setup` | Night backdrop (`#2400B8`→`#0E007E`) with a static-tinted scanline layer; a centred yellow card with an ink offset; the title in outlined M PLUS Rounded; a primary slab button. Nothing here shows SMPTE bars in a small bezel above the title |
| Mark | `Mark` | "TV" mark: a rounded ink TV body, a yellow screen with three SMPTE bars and two short antennae. Never the game's logo |
| Loading | `Loading` | Same hold-back timing and `role="status"`. The TV mark's screen cycles static (4 steps of 120ms), with a red screen flash on the last step (R36). Reduced motion: a still mark |
| Favicon | `index.html` | A 32×32 SVG of the TV mark, swapped while Persona 4 is active |
| Avatars | `Avatar` | Party badge (§2.5) |
| Page title / headings | `PageTitle` | Outlined display face from 26px up |

## 8. Copy notes (ticket 05)

Persona 4 copy is an opt-in overlay; the default copy and `GLOSSARY.md` stay untouched. The prototype uses:

| Baseline | P4 en | P4 pt-BR |
|---|---|---|
| Here | Party | Equipe |
| Share screen | Broadcast screen | Transmitir tela |
| Share webcam | Broadcast webcam | Transmitir webcam |
| Screen live / Webcam live | On air | No ar |
| No one is sharing yet. | No signal yet. | Sem sinal ainda. |
| Starting | Tuning signal… | Sintonizando… |
| Rooms (list title) | Channels | Canais |
| Budget used up (stamp) | OFF AIR (visual stamp, `aria-hidden`) | — |

Stamps (`CH-01`, `ON AIR`, `OFF AIR`, `TV`) are decorative and `aria-hidden`. Accessible names keep the baseline meaning.

## 9. Don'ts

- Don't skew, rotate, filter or overlay a `<video>` or its box, or tint its letterbox.
- Don't put `transform`, `filter`, `perspective` or `contain` on an ancestor of a portal trigger or a fixed layer. Pseudo-elements only.
- Don't use the outline lettering under 26px, or set body text in the display or condensed face.
- Don't use yellow as a party colour or as a "watching" signal.
- Don't use more than one rotated plate per screen. The pause band stays vertical.
- Don't let animation gate interaction. The wipe is `pointer-events: none` and the content underneath is live at once.
- Don't add any Atlus asset, any traced shape, any character name in UI or samples (the prototype uses Bea, Cal, Dee…), or the game's logo.
- Don't let Persona 5 in: no red-black ransom collage, no hard 15° tilts on text.

## 10. Prototype index

Each state comes from `prototype/index.html?…`:

| Query | State |
|---|---|
| *(none)* | Room: bar, two watched tiles (Cal's screen followed, Dee's webcam muted at 720p), own webcam on air |
| `stage=empty` | Empty stage: SMPTE standby and choice cards |
| `reconnecting=1&budget=1` | Stage alerts; Eli reconnecting |
| `menu=avatar` | Avatar menu open |
| `view=owner` (`&sec=invites|rooms|usage`) | Owner pause menu and its sections |
| `view=you` | You config menu |
| `view=confirm` | Removal confirm over Owner |
| `view=icons` | Icon sheet, all 30 in five states |
| `wipe=mid` | CRT wipe frozen at its midpoint |
| `lang=pt` | Brazilian Portuguese |
| `motion=0` | No entrance animation (stills) |

`capture.mjs` shoots all of these at 1920×953 and 1366×768, with the hover, focus and press states.
