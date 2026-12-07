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
| `--p4-ink-3` | `#3C3C3C` | Bezel hairline (disabled controls are olive, §4) |
| `--p4-ink-soft` | `#5E4B00` | Secondary text on yellow (7.4:1 on `--p4-yellow`) |
| `--p4-dim` | `#7A6A10` | Absent members, "Not here" (4.6:1 on yellow) |
| `--p4-white` | `#FFFFFF` | Outlines, labels on ink |
| `--p4-paper` | `#FFFDF0` | Inspector card |
| `--p4-orange` | `#FF7A00` | Nameplate start, active tab, present-row foot and avatar ring, the inspector's hard offset on the dark ground (R16, R12) |
| `--p4-orange-deep` | `#F95900` | Hard offset shadows on yellow, the caption HUD's offset |
| `--p4-tile` | `linear-gradient(180deg, #FFA448, #FF8A2A 13%, #D95C00 13%, #CD5200 55%, #C04900)`: a bright rim on the top 13%, deep tangerine everywhere a glyph can sit (hue 54° in CIE LCh, at the luminance of round 3's burnt orange) | Skill-tile backing (R41): header commands (`.ib.skill`), choice-card glyphs, the icon sheet's skill state |
| `--p4-chev-olive` | `#B8B000` | Channel-switch wipe stroke (R29) |
| `--p4-chev-maroon` | `#8E0B3A` | Channel-switch wipe stroke (R29) |
| `--p4-chev-cream` | `#F6EFA8` | Channel-switch wipe stroke (R29) |
| `--p4-chev-amber` | `#FFB300` | Channel-switch wipe leading stroke (R29) |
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
| `--p4-help` | `#C43E00` | You's help line (R14's red-orange caption over the foot). Large text only: 4.4:1 on yellow, 3.7:1 on the warm bottom |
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

Focus rings are 3px: ink on yellow and paper, yellow on ink and on the stage. A ring never touches a neighbouring control: loose groups keep a gap of at least the ring plus 3px (watch chips 8px apart with a 1px offset, You segments 12px apart), and tight clusters draw the ring at or inside the control's edge (header skill tiles at −1px, the caption hover strip at −3px, You's tabs at −6px).

- **Slab ring (outside).** On a slab (§4) the ring is a parallelogram with the slab's own slant, 3px wide and 7px out, so the gap around it is even and it clears the plate's hard offset by 3px. It is never a browser outline. It is the button's own box-shadow, cut by the button's clip-path to the ring band plus the plate and its offset, with no transform on any ancestor. The shadow reaches past the ring's slanted corners (inset as well, where the slant brings the ring inside the button's box), so the cut alone draws the ring and no corner of it is squared off. A stage choice card's offset is 6px, so its ring stands 9px out (§7, Empty stage). The focused slab rises over its neighbours (`z-index: 1`), and a loose group keeps its slabs at least 14px apart for it. Ghost and icon slabs get the same ring.
- **Slab ring (inside).** A tight cluster of slabs (closer than 14px, as the bar's share buttons 6px apart; `data-ring="inside"` on the group) draws the ring inside the focused slab, following the slant: the slab's box in the ring's colour, a 2px gap in the ground's colour, then the face. The slab **keeps its hard offset** while focused, so focus never reads as pressed. Any key cap on the face clears the ring.
- **Everything else** (inputs, checkboxes, segments, links) takes a rectangular 3px outline: 2px out by default, 3px out on links and segments.
- **A set on the stage** (a strip thumbnail) is the exception to yellow on the stage: yellow on a set means **followed**, so the keyboard's ring there is **white**, 3px, standing 3px off the set or off its follow ring, the ground showing between. The follow ring hugs the set; the pointer's mark is a thinner white ring that hugs it too. A followed thumbnail under the keyboard shows both, and any two of the three read apart by shape as well as colour.

### 2.3 Candy-stripe band

These are the sampled stripes, left to right across R01's pause band, as percentages of the band width:

```
#D40100 0–3  #F5EBEF 3–6  #908706 6–8  #B0D500 8–12  #627808 12–14  #FFEB51 14–18
#F6AF03 18–22  #FED30A 22–35  #FCAE05 35–39  #FEB414 39–43  #FAA30F 43–46  #FE7D01 46–51
#FC6E00 51–54  #DFF500 54–57  #00A635 57–60  #FFEB51 60–63  #FD6901 63–66  #F5EBEF 66–68
#FEF118 68–73  #31DCFD 73–76  #ACCE00 76–80  #006D01 80–83  #F5EBEF 83–85  #6C4678 85–89
#FE91B8 89–93  #D40100 93–100
```

The band appears as `--candy` (90°) in `p4.css`. It appears in exactly three places:
- the Owner band, full height from the screen's left edge, with a warm centre (§4);
- the avatar menu separator;
- a 14px edge where the bar meets the stage, in 2px stripes (red, cream, yellow, orange, green, cyan, pink), so it reads as R01's band and not as a hairline.

The You foot is **not** this band: it takes R14's own config stripes, `--you-foot` (top to bottom: orange 12%, grey `#C9C5C3` 7%, yellow 6%, a 25% white-to-grey sheen, mauve `#B9A3AA` 13%, then violet, orange, yellow, lilac and yellow pinstripes), so the config screen does not repeat the pause menu's palette.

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
| `silver` | `#94C7EA` | Leader |
| `orange` | `#FF8A1F` | Yosuke |
| `green` | `#4CC21C` | Chie |
| `rose` | `#FF8CBC` | Yukiko |
| `blue` | `#1F80FF` | Kanji |
| `orchid` | `#E23BE0` | Rise |
| `teal` | `#10BF9C` | Teddie |
| `violet` | `#6528EC` | Naoto |

The eight are spread by hue and by lightness, so two neighbours in a row tell apart at 1×. Hues: orange 29°, green 103°, teal 168°, blue 214°, violet 259°, orchid 301°, rose 335°; silver is the light, low-chroma one (L* 78 and C* 24 against blue's 55 and 73), a pale steel blue on a white disc, ΔE00 21 from blue and 22 from the absent ring, never the grey scanlined disc of an absent member. The closest pair is rose and orchid at ΔE00 20 (the round-2 set's was blue and violet at 14). Rose is a pale pink and orchid a deep magenta; violet is deep (L* 38) and blue a bright azure. No accent sits on the field's yellow (45–70°) or the alert red (rose is ΔE00 37 from `--p4-red`). The initial is always ink on the white disc (17:1), whatever the accent.

- **Assignment:** `palette[fnv1a32(memberId) % 8]`, keyed by member id, never by display name, so a rename keeps the colour. The function must be deterministic and pure, with a unit test (spec, Testing). Every view keys it the same way: a room by `people`, and a page outside a room by the member id that `/api/me`, `/api/rooms` and the list's `you` carry.
- **Avatar ("party badge"):** a white disc, the ink initial in M PLUS Rounded 1c 800, a 4px ring in the accent inside a 1.5px ink keyline. The accent never changes with a state; each state adds its own shape in its own role colour.
- **Absent members:** static grey, opaque, so the ground never tints it: a `#D9D9D9` disc with faint scanlines, a `#8D8D8D` ring, a `--p4-ink-3` keyline and the initial in `#555555` (6.0:1 on the disc, 4.5:1 on a scanline). No filter and no opacity.
- **Followed member:** rings out from the badge: 2px ink, 3px yellow, 1.5px ink (the selection pair, keylined so the yellow holds on the field as on ink), and a cyan pip (8px in a row, 11px on the rail) with a 1.5px ink ring, on the badge's edge at the bottom right, clear of the initial.
- **Live share** (the rail): a red dot (7px, 9px on the rail) ringed white then ink, on the edge at the top right.
- **Reconnecting member:** a broken red ring 3px outside the badge (outside the follow rings when followed): four arcs of 54° with 36° gaps. It reads in a still frame and without hue, so it never passes for a red or rose accent. It ticks round 90° in two steps every 1.2s (§5); under reduced motion it holds still, still broken.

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
| Selected nav label (it is the Owner page's title; the sheet repeats no title) | 66 (62 in pt-BR, so "Pessoas" stays on the warm centre), 900, outlined, nudged 6px right (R01's "Skill" is about 1.8× "Item") |
| Nav labels | 40, in fixed 70px slots |
| You title | 96, on the foot band |
| Party heading | 30/1, 900, outlined, title case |
| Choice-card name (empty stage) | 24, 900 |
| You row labels and tabs | M PLUS Rounded 800, 21 and 30, title case; row descriptions M PLUS 1p 14; segments and the name field 17 |
| You help line | M PLUS Rounded 800, 24, `--p4-help` |
| Room ribbon | Barlow 27, 800 italic |
| Headings | Barlow 18–19, 800 italic, uppercase, +0.04em |
| Body | M PLUS 1p 15/1.35 |
| Row names | 15–17, 700 |
| Tags and keys | Chakra 12–13, 600, +0.06em, uppercase |

Nothing reads below 12px: secondary lines are 13px, Chakra scales and tags 12px.

At 768px height (`@media (max-height: 800px)`), the titles drop about 15–20%: selected 54 (51 in pt-BR), nav labels 32 (in 58px slots), You title 78; You's tabs 24, row labels 18, segments 15, help line 20.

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

- **Slab (an outlined parallelogram):** `clip-path` cuts borders and inset shadows on the slanted sides. So the outline is an outer plate `::before { background: var(--o) }` under an inner plate `::after { inset: 2px 2.5px; background: var(--f) }`, with `isolation: isolate` on the element. Buttons, chips, Stop and the text buttons use it. Segments do not: they are rounded blocks (§7, You).
  - **Variants.** Primary is ink with yellow (yellow with ink on ink) over an orange-deep offset. Secondary is white with an ink keyline and an ink offset (orange on ink). Destructive is a red text slab, filled red under the pointer or the keyboard. Forget is the ink-keyed white text slab: red stays for removing someone and for alerts. Ghost is bare at rest; under the pointer a white plate wipes in with ink on it (the skill tile's hover), edged in 2px ink and lifted on a 2px ink offset so it separates from the field; pressed, or holding its menu open, it is the selection pair (ink with yellow, yellow with ink on ink), as the watch chips are. A link stays body text with a 2px underline that thickens to 4px orange under the pointer; it never becomes a plate.
  - **Sizes.** Control heights stay the grey ones'. Small plates take a shorter run (sm 5px, xs and icons 4px), added to their side padding so the lettering stays inside the slant. No label goes under the 12px floor (§3): xs is 14px, sm 15px.
  - **Disabled** (one recipe for every control): no offset and no motion, never faded and never grey. The control keeps its shape in olive (`--p4-dim`, on ink a 55% yellow-on-ink mix, 5.3:1) on a pale wash; the filled button is an olive plate with pale lettering. On paper and white panels (You, the confirm dialog, the inspector) the wash is the paper and the filled button is outlined like the rest, so a disabled control is never more colourful than its ground. On ink a disabled field has no wash at all: olive lettering and keyline on the ink, as the disabled buttons' lettering. A disabled link loses its underline, so its state is not carried by colour alone. A button that marks a state rather than a dimmed action ("Webcam live") keeps its own look.
- **Slash selection** (the followed row and the selected owner row): an ink `::before` plate, ribbon-cut at the right. For the followed member, a 7px yellow slash sits at the left end. The text turns white and secondary text turns `--p4-hp`.
- **Nameplate:** a ribbon with `linear-gradient(90deg, #FF7A00, #F7A200 35%, #FFD60F 70%, #FDF01C)`, brown 800 text and 14px left padding. It is used on tile captions, the inspector header and the dialogue title.
- **Location ribbon** (the room name): an ink ribbon with white Barlow 800 italic text. Under it, a 5px orange→yellow strip offset 6px. A "CH-01" stamp, white with a 2px ink shadow and rotated −6°, sits at its top right. The stamp is decorative (`aria-hidden`) and its number is the room's 1-based position in the list.
- **Hard offset shadow:** `6px 6px 0` in `--p4-orange-deep` on yellow, and in ink on paper and on white. For slanted plates it is a second plate translated `4px 4px` (a box-shadow would be clipped). On hover the element lifts `-2px,-2px` and the shadow grows to 6px; on press it sinks `+3px`.
- **CRT bezel** (around stage pictures): an 8px chassis lifted off the dark stage so it reads as a TV set, with a legible shoulder like R21's drawn boundary. Radius `22px 22px 14px 14px` (rounder on top); `linear-gradient(176deg, #6C6C78, #4A4A54 16%, #2C2C33 58%, #1D1D22 86%, #2E2E35)`, so the top band is clearly lighter; a 1px `#8A8A96` inner hairline, a 3px white-at-36% top highlight, a 3px black-at-45% bottom shade, a 3px black keyline and a `0 12px 0 -4px` drop under the chin. The picture inside keeps `border-radius: 3px` and a 2px near-black edge. A followed tile adds a 4px yellow ring outside the keyline and a 2px ink keyline outside that (a `7px` yellow spread under the keyline's 3px, then `9px` ink). A single share in the grid, whose gutter can give way (§7, Stage), is followed **on its frame** instead: the bezel's outer 4px turn yellow inside the keyline, over a 1px ink line, so nothing stands outside the set. The bezel wraps the picture alone (its height is the picture's, worked out from the tile's width), so a caption that grows to two lines never stretches the set.
- **Channel static** (`--p4-no-signal`, R34): the loading mark's Midnight Channel static at screen size. Soft horizontal streaks of varied length, a few pixels tall, dark and light (`feTurbulence` at `baseFrequency .0035 .34` and `.0028 .27`, mapped to `#123` teal shadows and `#C2EBEB` highlights) over a teal ground (`#3F7378`→`#2F5F65`), with fine dark scanlines and a darker curve at the glass edge. No grain dots: it reads as interference, never as snow.
- **Standby CRT** (the empty stage only, R34): a round-shouldered set, radius `46px 46px 34px 34px`, the same lifted grey. The screen is curved (`border-radius: 38px / 30px`) and holds the SMPTE bars, with the channel's streaks (above) thickening towards the glass edge through a radial mask; untuned (following someone idle, or off air) the whole glass is the channel static. A 40px chin carries the channel (`CH-01`, yellow Chakra on ink) and two round knobs. Watched pictures never get this treatment.
- **Candy band** (Owner): `background: var(--candy)` running full height from x=0, no frame but a 4px ink rule against the sheet. A `::before` warm centre (16%–74% of the width; the labels start on it, never on the edge stripes) holds a yellow→orange gradient and one curved white accent stroke, so the outlined labels sit on calm colour; `isolation: isolate` keeps it under them.
- **Equalizer** (R01, R11): wide rounded pills (120×38, `rx` 14) stacked in five columns of 2–5, drawn as one inline SVG in `--p4-pale` at 75%, faded in from the left with a mask, at the bottom right of a sheet. Decorative, `pointer-events: none`.
- **Skill tile** (R41): a rounded square (`border-radius: 6px`) in `--p4-tile`, a 2px white inner keyline, a 2px ink outer edge and a darker 4px foot; a white glyph. The tile's bright rim ends at 13% of its height with a hard stop, and the glyph (centred, at most 60% of the tile, so its top is at least 20% down) always sits on the deep orange: every glyph pixel is at least 3:1 against the tile behind it. Measured on the final icon sheets, the worst is 3.86:1 (white on `#D55E0A`, both sizes; round 3's burnt orange measured the same by the same method), against 2.62:1 when the round-2 gradient ran the glyph's top over `#F87B1A`. A hue change to the tile keeps its luminance: white must stay at least 3.5:1 on it. Only a glyph's antialiased edge pixels, half white and half orange, fall below that. The alert tiles measure 5.26:1 (white on red) and 7.77:1 (ink on amber). Hover turns it white with an ink glyph; press turns it ink with a yellow glyph. Used for the bar header's commands and as a static backing (`.itile`) on choice cards. The header class is `.ib.skill`, never `.tile`: the stage's `.tile` is a flex column and would push the glyph off centre.
- **Alert tiles** (warning, destructive, R41's grammar at a smaller scale): a 3px-rounded square in amber or red, a 1.5px white inner keyline and a 1.5px ink edge; an ink glyph on amber, a white one on red.
- **Party plate** (present rows, R21/R25): a pale plate behind the row that starts under the avatar's centre, white→`--p4-pale-2`, with a 3px orange foot and a parallelogram cut. Hover is white with an orange-deep foot. The avatar carries a 4px orange outer ring. Absent rows stay flat and grey.
- **Caption HUD** (R21/R25): one ink ribbon hanging off the bezel's chin (`margin-top: -5px`, 14px in from the bezel's sides, above it in z-order) so it reads as part of the set. It holds the nameplate, the kind (white Barlow with its icon) and Chakra tags, with a 2px black inner keyline. Its orange-deep offset is `drop-shadow(4px 4px 0)` on a `.hudw` wrapper, since `clip-path` would cut a box-shadow. The nameplate here is 18px on yellow with only a 7px orange tab and a 3px amber step at its left, so the name holds 8.7:1 or more. Nothing else sits on the caption row except the hover strip (§7), and nothing touches the picture.
- **Halftone:** `radial-gradient(circle, rgb(249 89 0 / .32) 1.1px, transparent 1.7px) 0 0 / 7px 7px`, masked to fade in towards the bottom of the bar.
- **Scanlines** (stage ground only): `repeating-linear-gradient(0deg, rgb(255 255 255 / .028) 0 1px, transparent 1px 3px)`.
- **Rotated prompt** (R43, the game's "× Back"): a round white Chakra key cap and an outlined Barlow label, rotated −8° from the bottom right. It is a real button (Close/Back). Only one Esc prompt is ever visible: while a confirm is open, the surface's prompt behind it hides.
- **Inspector card:** upright paper, a 3px ink keyline and an 8px orange hard offset (it sits on the dark ground). There is no tilted plate behind it any more.

## 5. Motion

Measured at 10 fps off R28, R29 and R39, and the 1080p60 menu capture:
- stripe and chevron wipes: about 200–300ms;
- pause band entrance: about 200ms;
- submenu chevron: about 200ms.

| Motion | Duration | Easing | Notes |
|---|---|---|---|
| Hover wipe (ink chip, menu highlight) | 110–140ms | `cubic-bezier(.2,.9,.1,1)` | `transform: scaleX(0→1)` from the left on a pseudo-element |
| Button lift / press | 140ms | same | transform only |
| Confirm panel in | 240ms | `cubic-bezier(.16,1,.3,1)` | `translateX(-28px)` and opacity. You and Owner do not slide: they enter by the wipe's reveal |
| Avatar menu in | 160ms | snap | `translate(-6px,-6px)` |
| Confirm band in | 220ms | out | `scaleX(0→1)` from the left on the unrotated band |
| **CRT channel-switch wipe** | **240ms** total | `cubic-bezier(.45,0,.35,1)` | Nested chevrons (R29) pointing the way they travel sweep left→right, from `translateX(-64vw)` to `100vw`. Back to front: a 24vw yellow field, then olive 4vw, maroon 1.6vw, cream 4.4vw and amber 4.4vw strokes (`x` 0, 25, 29, 30.6 and 35vw), each a chevron with a 34vh point. The one gap is the 1vw between the field and the olive, as in R29; olive, maroon, cream and amber butt, so no slice of the old screen shows between them. **No ink.** The entering surface is revealed behind the chevrons by a **chevron-edged** clip on the same timing: `polygon(-100vw 0, X 0, X+34vh 50%, X 100%, -100vw 100%)` with `X` from −58vw to 106vw, which is the yellow field's own trailing profile 6vw inside the field. So the old screen stays visible ahead of the strokes, the new one trails them, and the field's trailing notch always sits over the new screen (a straight reveal edge would leave the old screen showing through the notch). One Midnight Channel static burst (R34: a teal `#2E5359`→`#3D6C73` screen, horizontal streak noise from `feTurbulence` at `baseFrequency .004 .55`, dark scanlines) rides **inside the sweep**, right behind the yellow field: eight nested 2.5vw chevron slices with the same 34vh point, covering the 20vw behind the field, at opacity 1, 0.86, 0.72, 0.58, 0.44, 0.31, 0.18 and 0.07 towards the tail, so its edges follow the chevron and feather with no straight seam. The static's own box starts 20vw behind the sweep's box (`inset: 0 0 0 -20vw`, slices at `--x` 17.5vw down to 0): a slice's `clip-path` can only show its own background, so a box that stopped at the sweep's edge would cut every slice on one vertical line. It plays in 6 steps at opacity 1 at the start, 0.95 at 40%, 0.6 at 70% and 0 from 85%, so the settled screen is clean |
| Live dot blink | 1.6s | `steps(2)` | Opacity only |
| Reconnecting share glyph | 1.2s | `steps(2)` | The glyph's colour only (red, then ink), never opacity; the cell does not animate |
| Reconnecting badge | 1.2s | `steps(2)` | The broken red ring (§2.5) turns 90°, so its gaps tick round; the badge itself never fades. Reduced motion: the ring holds still, still broken |
| Loading screen | 480ms loop | `steps(1)` | Three frames of static, then the red flash, 120ms each (§7, Pages and marks). Reduced motion: the still mark |

**CRT wipe rules:**
- It is a single fixed layer at the top of the app with `pointer-events: none`.
- It is mounted when a transition starts and removed after 260ms.
- It never delays rendering or focus: the overlay or section renders underneath at once.
- It never registers as a loading state for `pnpm perf`.
- Triggers: opening You, opening Owner, switching an owner section, entering a room.
- Not on: tooltips, menus, confirms, or the stage changing. A confirm brings its own band-in instead.
- The static never covers the bar's preview or a watched picture: it lives behind the yellow field inside the sweep (`.chev .static`), so it only ever covers screen the chevrons have already passed, which is the new surface.
- The reveal (`.ov.wiping.entering`) runs only when a surface opens; switching an owner section keeps the sheet in place and plays the chevrons and static over it.
- Each chevron is one `clip-path` polygon: `(x,0) (x+t,0) (x+t+d,50%) (x+t,100%) (x,100%) (x+d,50%)`, with `x` and `t` from the table above and `d = 34vh`.
- Review stills: `wipe=start|mid|end` freezes it at 30%, 50% and 70% (a negative `animation-delay`, paused), and the capture adds the settled frame and the reduced-motion frame beside them.

**Reduced motion:** every animation and transition goes to `none` and the wipe never mounts.

## 6. Icons: 30 briefs

The drawing rules:
- a 24px grid, filled shapes in `currentColor` (no hairline strokes, with a minimum stroke of 3px);
- square ends;
- even-odd cut-outs rather than overlays;
- 1.5px clearance at the edges;
- built for 16px: a gap that must survive 16px is at least 2.4 units, bracket arms are 3.6 units on 9-unit legs, open shapes (the gauge's arc, the copy's back sheet) carry the solid icons' weight (4–4.2 units), and a 16px glyph stays one readable shape, never a smudge or a row of dots;
- one signature trait: a chamfer at the top right of a rectangular body, the pop cut of P4G's tiles: 3.2 units on `copy`, `monitor` and `video`, so it still shows at 16px (2px), and 2.5 on the `panel-*` frames and `layout-panel-top`, whose panes leave no room for more.

The glyphs read like P4G's skill and element tiles (R41): heavy, blunt and slightly pop. They are drawn fresh; none is traced. `src/app/themes/persona4/icons.ts` holds them.

The review sheet (`?sample`, then the icons sheet) shows each icon at 36, 20 and 16px and in nine states:
- base;
- skill tile (white on the orange tile, §4);
- hover (the ghost's white plate, ink-edged on an ink offset, §4);
- pressed (the selection pair);
- watching (cyan on ink with a cyan keyline);
- reconnecting, both phases (red, then ink, on a red-tint cell with a 2px red keyline);
- warning (ink on amber) and destructive (white on red), each a 3px-rounded tile with a white inner keyline and an ink edge;
- disabled (olive on a pale wash, §4).

| Icon | Used for | Brief |
|---|---|---|
| `check` | Checkboxes, copied | One thick tick, a short arm and a long arm, square ends |
| `circle-alert` | Errors, notes | A solid disc with "!" knocked out (a tapered bar and a dot) |
| `copy` | Copy link / address | A back sheet as a 4-unit L-bracket, a front sheet as a chamfered solid square with a square hole |
| `door-open` | Remove from graeae | A 3.4-unit frame with an open leaf in perspective, a knob hole and a floor bar |
| `eye` | Watch everything, watching | An almond, an iris ring cut out, a solid pupil |
| `eye-closed` | Watch nothing | A heavy lid arc (3.4) and three blunt lashes fanned under it: the outer two long and splayed, the middle one a short stub, so at 16–20px it reads as a closed eye, never a "Ж" |
| `eye-off` | Hide preview | An almond with one round hole (no iris ring, which muddies at 16px), cut by a 5.6-unit gap along a diagonal slash |
| `gauge` | Usage | A 4.2-unit 180° arc, a needle at about 40°, a hub and a base bar |
| `headphones` | Hear only this | A band arc and two solid rectangular cups |
| `house` | Rooms | A gabled house with a door cut out of a solid body |
| `key-round` | Devices, sign-in | A round bow with a hole, a diagonal shaft, two teeth |
| `layout-grid` | Back to the grid | Four solid squares with a 2px gutter |
| `layout-panel-top` | Focus | A wide chamfered top panel and two small panels below |
| `link` | Invite link, create link | Two blunt U-hooks facing each other on a 45° axis with a bar between them, 3.2 strokes. Interlocked rings fuse at 16px at this weight, so the links are open hooks |
| `maximize` | Fullscreen | Four outward corner brackets, 3.6-unit arms on 9-unit legs |
| `minimize` | Leave fullscreen | Four inward corner brackets, the same arms and legs |
| `monitor` | Screen share, devices | A chamfered solid bezel with a screen hole, a trapezoid stand |
| `panel-left-close` | Hide the bar `[` | A chamfered frame with a narrow solid left panel and a wide pane a big ◀ fills |
| `panel-left-open` | Show the bar `[` | The same with ▶, so the pair tells apart at 16px |
| `pencil` | Rename | A blunt pencil body with a ferrule slot, flat end |
| `plus` | New room, add a device, new invite | A heavy plus with a 4px bar |
| `settings` | Owner page | A 12-tooth gear with square teeth and a 3.8px-radius hub hole |
| `user-round` | You | A round head and a rounded shoulder plate |
| `users` | People | Two figures, the back one smaller and offset |
| `video` | Webcam share | A chamfered solid camera body and a trapezoid lens |
| `volume` | Volume (no level) | A solid speaker |
| `volume-1` | Volume low | Speaker plus one 3-unit arc |
| `volume-2` | Volume high | Speaker plus two 3-unit arcs, at least 2.4 units apart |
| `volume-off` | Muted | Speaker plus a blunt ×, one 12-point polygon, clear of the speaker by 2.4 units |
| `x` | Close, stop, cancel invite | A blunt ×, one 12-point polygon |

**States are colour only.** Icons never swap glyphs for state. Watching is cyan; reconnecting is red and blinks with `steps(2)`.

## 7. Surface map

Every graeae surface, its component, and what it becomes. `data-slot` names follow the spec.

### Room

| Surface | Component(s) | Persona 4 treatment |
|---|---|---|
| Bar | `Bar`, `data-slot=bar` | Field gradient with halftone fading in at the foot; a 14px candy edge against the stage (§2.3). Width stays 316px |
| Bar header | `BarHeader` | The same four controls. The three icon commands are skill tiles (§4, class `.skill`, glyph centred): orange, white glyph; hover white with an ink glyph; pressed ink with a yellow glyph. The avatar trigger adds a white halo |
| Room name | `BarHeader` h1 | Location ribbon plus a CH-nn stamp (§4). Long names ellipsize inside the ribbon |
| People heading | `PeopleHeading` | "Party" in outlined M PLUS Rounded 900 at 30px, title case (it is the bar's one display heading). The count is Chakra yellow-on-ink in a slanted pill. "Not here" stays Barlow 800 italic uppercase in `--p4-dim` |
| Watch shortcuts | `Shortcuts` | Three slab chips (34×28). Pressed is an ink fill with a yellow glyph. They sit 8px apart. The tooltip shows the label and opens **to the right, out on the stage** (24px past the bar's candy edge, level with the chip): above, it would butt against the room ribbon, and below, it would cover the first row's "YOU" tag |
| Person row | `PersonRow` | 42px. Present members sit on a party plate with an orange-ringed avatar (§4); hover whitens the plate. Followed is the slash selection (§4) with the badge's follow rings and cyan pip (§2.5). A reconnecting member's badge carries the broken red ring (§2.5). Absent rows are flat, with the static grey badge |
| Share toggles on a row | `PersonRow` | A 30×28 cell, always drawn as a button. Live but unwatched: a full-ink glyph on a pale (`--p4-pale-2`) cell with a 1.5px ink keyline (on the followed row's ink bar it adds a 1.5px white outer ring); hover is white with a 3px orange foot. Watched: a cyan glyph on an ink tile with a cyan keyline. On the followed row: an ink glyph on a cyan tile. Reconnecting: a red glyph on white with a 2px red keyline. The cell, keyline and fill stay at full opacity; only the glyph blinks, between red and ink at full strength, so a still in either phase reads as a live share in trouble. A faded glyph (38%, as on the icon sheet's last column) means unavailable and is never used for a live share |
| Tags | `PersonRow` | Chakra uppercase boxed tags. "reconnecting" is white on red |
| Own share | `OwnShare`, `SharePreview`, `ShareAudio` | An ink card with an orange offset shadow. Its head holds the "On air" red stamp (the dot blinks), the kind in Chakra, mini icon buttons and Stop (a grey slab, red on hover). The preview is 16:9 and unskewed. The watchers line is white names on grey |
| Sharer note | `SharerNote` | The same card, with an amber Barlow heading and a dismiss `x` mini button |
| Share buttons | `ShareButtons` | Slab buttons, 42px tall, with an offset shadow. Primary is ink with yellow text and a yellow `S` key cap; secondary is white with an ink keyline and an ink key cap. The bar's Share screen prints its `S` cap on the face at rest, hovered and focused; the cap is `aria-hidden` (the accessible name stays the label, `aria-keyshortcuts` carries the key) and clears the inside focus ring (§2.2). The pair stacks, one per row, in both locales ("Transmitir tela" fits at 316px) |
| Screen notice, hand-over offer | `ScreenNotice`, `HandOverOffer` | A dialogue box (§7, Overlays): nameplate title, khaki body, choice bar |
| Folded rail | `Rail` | 64px. Same field and candy edge; avatars as party badges, with the followed ring and the watching pip; compact share buttons as square slab chips; the avatar menu as in the room |

### Stage

| Surface | Component(s) | Persona 4 treatment |
|---|---|---|
| Stage | `Stage` | `--p4-stage` with scanlines and a vignette, out to the window's top, right and bottom. Its gutter puts every set **40px clear of the bar's candy edge and of the window's right edge** (48px of padding, a set's bezel standing 8px out of its tile), with 20px of stage between the budget strip's face and the sets' keylines (31px of row gap, as a set stands 11px out of its tile; 20px over the empty stage). The gutter gives way only to the 1080p promise, and only for a **single** share in the grid: where it is limited by height and would shrink (1920×953), the gutter narrows to what is spare, down to 18px, and its follow ring moves onto its frame (§4). A grid of two or more always keeps 48px at the sides, and with nothing over it starts **29px down**, so a followed set's ring (17px out of its tile) stands 12px clear of the window's top; its tiles centre in what is left (`safe center`), and a grid taller than its room runs on downwards, never up past that gutter. Tiles keep the existing layout maths |
| Tile | `StageTile`, `WatchedPicture` | Lifted CRT bezel around the picture (§4). The picture stays rectangular, `object-fit: contain`, `#000` letterbox. A followed tile gets a 4px yellow ring with a 2px ink keyline, whole inside the stage at both sizes; a single share is followed on its frame |
| No picture yet | `WatchedPicture` | A share before its first frame, or with none arriving, shows the channel static (§4) with its kind's glyph in white, never a black box. It goes the moment a frame arrives; nothing static ever sits behind or over a picture with a frame |
| Caption | `StageTile` | At least 32px, hanging off the bezel's chin (5px overlap, 14px in) with an orange-deep offset, so caption and set read as one object. One caption HUD (§4): nameplate (name, 18px on yellow), the kind in white Barlow with its icon, Chakra tags (`muted`, `video only`, resolution) at 12px. Lower quality uses an amber tag. On a narrow tile the **name** shortens first; the kind's word and the tags stay whole. Every line of the caption hangs from its **top**, never centred, so the ribbons in a row stand level whatever sits beside them (a volume, a sound prompt); the ribbon holds the left and what follows it packs to the right |
| Hover controls | `StageTile`, `QualityChoice`, `ShareAudio` | In the caption, **never over the picture or a word of the caption**: a plate in the bezel's grey (`#2C2C33`) inside a 1px `#8A8A96` hairline, with a slanted left edge (10px), a 3px yellow foot that ends where the slant does, and a 3px orange-deep offset, so it stands off the stage's ground as the set does. Its plates are pseudo-elements cut by the slant, the offset a drop-shadow on the strip. It is in the caption's flex flow (always laid out, only its opacity changes, so hovering moves no tile): beside the HUD, 14px from it, where both fit, and on **one** line of its own under the HUD where not (the caption wraps); the controls never take a second line of their own, so a row of captions reserves at most the HUD's line and one more. Nothing is dropped: a narrow tile (four columns at 1366) keeps mute, the volume, hear only, the quality chip, focus, fullscreen and stop watching on that one line, with 24px minis and a 28px volume, the line running out to the tile's right edge and, if it must, over the caption's left padding. The volume is 26px tall, as the minis, so a strip with sound is no taller than one without. Under 1600px wide the strip tightens (27px minis, `AUTO` with 5px padding) and the HUD's tail shortens to 20px. Its buttons touch, so their yellow focus ring sits 3px inside each. Mini buttons go yellow on hover. Quality reads `AUTO` in Chakra; the chosen value is chartreuse with ink, as every chosen value. On a tile 600px wide or more the three values are segments; **under 600px** (two columns at 1366, three or four anywhere) they fold into one chartreuse chip naming the chosen value with a caret (`AUTO ▾`, 26px, Chakra 12px, ink; yellow on hover and while open), which opens them in a menu: an ink plate keyed in 2px white on the orange-deep offset, 30px rows in Chakra 13px, a yellow bar with ink under the cursor, the chosen value marked by a chartreuse diamond. Dark and Light keep the segments. Fades in (opacity only, no transform) over 140ms on hover or focus-within |
| "Click for sound" | `WatchedPicture`, `ClickForSound`, `StageTile` | An ink slab button with a white keyline, a yellow foot and speaker glyph, a **5px slant on its right edge** (4px on the strip's icon-only one) and an orange offset, as the stage's other plates. Never dims the picture. On a wide tile (600px or more: focused, one or two columns at 1920, one at 1366) it sits low on the picture's **left** (14px in). On a **narrow tile in the grid** (under 600px: two columns at 1366, three or four anywhere) it leaves the picture for the caption, at the ribbon's height after it (on its line where both fit, else on its own line over the controls'), so it never covers the scene's own HUD. The strip keeps its icon on the picture. Not centred: a centred slab sat over the scenes' own HUDs and read as a plate behind it |
| Focused tile and strip | `Stage` | Same tile. Strip thumbnails are 104px tall in a 5px bezel, 32px apart under 21px of top padding, so a thumbnail's rings never reach its neighbour's or the strip's clipped top. The followed one has the grid's 4px yellow ring; the pointer adds 2px of white hugging the set (or its ring); the keyboard's cursor is a 3px **white** ring standing 3px off it (§2.2), never yellow. Each strip caption is two lines, the same on every thumbnail: the ribbon (name, the kind's **icon** always, tags at 12px), then the controls' line. The strip pads 52px at each end under a 48px fade, so an overflowing strip fades where it continues and a strip with room shows none; the fade is still, never tied to the scroll. Scroll stays native |
| Empty stage | `StageEmpty`, `StageChoice` | Standby channel: SMPTE bars in the standby CRT (§4; 760px max, 600px at 768 high), sized so the cards under it keep room above the window's bottom. With shares live, the heading counts them ("3 shares on air", Barlow 800 italic) over grey hint text and choice cards (236×136; 218×116 at 768 high) as yellow slanted plates with an orange offset shadow: a skill-tile glyph and the kind in Chakra 14px, the name in M PLUS Rounded 900 at 24px. Hover never moves a card (its rows stay level with its neighbours'): the plate turns paper and keeps its offset. The keyboard rings a card as a slab (§2.2): 3px yellow, **9px out**, clearing its 6px offset by 3px, and the card keeps its offset, so it never reads as pressed. With no shares, the heading is "No signal yet.", the hint says no one is sharing, and there are no cards. The chin always reads the plain room channel ("CH-01"), with no dash or share count |
| Watch everything | `StageEmpty`, `StageChoice` (`primary`) | The stage's main action, so it is the one **ink** card: yellow lettering and a yellow skill tile on ink, keyed in yellow (3px), on a 6px orange-deep offset. Hover turns it yellow with ink. The keyboard rings it as any card, 3px yellow **14px out** (its key and offset reach 9px out at the right and foot, slanted a little less than the face, and the ring clears them by 3px or more), and it keeps both its key and its offset, the ground showing between: ring, key and offset never stack or cross. It sits in the picks' row (five to a row at 1920, four at 768 high) and never wraps alone: once the picks fill the row, it becomes a compact slab (54px; 48px at 768 high) on its own line under them, the label then the count, 24px under the picks' offsets so its ring stays clear of them |
| Budget strip | `BudgetStrip` | A broadcast ribbon on a hard ink offset, led by a stamp plate the strip's height: **80%** is an amber ribbon with ink text and an ink `CAUTION · 80%` stamp in amber; **95%** is a red ribbon with white text and a white `WARNING · 95%` stamp in red. Stamps in Barlow 800 italic; the action link underlined (yellow at 95%). Over a grid it spans the sets, bezel to bezel |
| Off air | `Standby` | Once the month's budget is used up, the standby set's whole glass is the channel static with an `OFF AIR` card: stop's red with white lettering, keyed in white, on an ink offset. Never yellow on ink |
| Reconnecting pill | `Stage` | A red ribbon in broadcast lettering (Barlow 800 italic, 19px, uppercase), a white keyline, a white square ticking in steps, on a hard ink offset. It has its own lane at the stage's top: over the shares, which keep playing, and above the standby set, which steps down 56px for it, so it never overlaps the set |
| Sample scenes | `SampleScene` | Unchanged; these are pictures |

### Overlays

| Surface | Component(s) | Persona 4 treatment |
|---|---|---|
| Overlay frame | `Overlay` | You and Owner: opaque and full screen, no frame; nothing of the room shows. You is the yellow field; Owner is the stage ground (scanlines, vignette). Both enter by the CRT wipe's reveal. Confirm: no scrim; its panel slides in over 240ms. No `transform` stays on the panel after the animation (it ends at `none`), so portals inside are safe |
| You | `You`, `data-slot=overlay-panel` | Config screen (R12–R14), full screen on the yellow field, top to bottom: a full-width 64px ink tab strip of section jump links (54px at 768 high); flipped equalizer lozenges at the top left; the rows, right-aligned (`min(1180px, 100% − 96px)`, 48px from the right; 940px at 768 high); a help line; then a 92px foot of R14 config stripes (`--you-foot`, §2.3) under a 4px ink rule, with "You" outlined in violet at 96px overlapping it at the left and the "Esc Back" prompt at the right. The DOM keeps the title first; CSS `order` puts it at the foot. **Nothing is focused on open**, so no row is ink until the keyboard moves |
| You tabs | `You` | Square-cornered grey blocks (`#45454C`, radius 3) that fill the strip's height (4px in from its edges) and sit 8px apart (6px at 768 high), in M PLUS Rounded 800 30px (24px at 768 high), title case, as R14's tab blocks. The current one is orange with a white keyline. The focus ring is drawn 6px inside the tab: yellow on grey, ink on the orange tab. "Current" follows the keyboard: focus entering a section's row (or a tab click) moves `aria-current` to that section's tab, so the tab and the ink row always agree. With nothing focused, Name is current |
| You help line | `You` | One line right-aligned above the foot, M PLUS Rounded 800 24px in `--p4-help` (R14's caption). It says what the current section does ("Type a new name, then save it.", "Pick how graeae looks in this browser.") and changes with the current tab |
| You rows | `Section` | Uniform pale rounded bands (radius 5), 12px apart with 26px of vertical padding (6px and 11px at 768 high); a 300px right-aligned label column (240px at 768) with labels in M PLUS Rounded 800 21px and 14px descriptions, wrapped with `text-wrap: balance` so no word sits alone on a line. Only the row holding the **keyboard** cursor (`:has(:focus-visible)`) turns ink, with an orange left rule, white text and `--p4-hp` descriptions; a mouse click never paints it. The focused control inside it gets its own 3px yellow ring, 3px out, so the row says where you are and the ring says which control. It stays inside the panel's edge |
| Segmented controls | `You` (Appearance, Language) | Rounded blocks (radius 6, 40px tall) in M PLUS 1p 700 17px, title case, with a 2px ink keyline. They sit 12px apart, so the focus ring keeps a 6px gutter. Hover is white and lifts 2px over an ink step, with a 4px orange foot above its keyline, so it reads on the paper panel where the blocks already rest near-white. The chosen one is ink with chartreuse text; while the keyboard is in the group (inside the focused ink row), it is chartreuse with ink text, and the focused one adds the yellow ring. Appearance lists **Dark, Light, Match system, Persona 4** |
| Display name, device link | `You` | White field with a 2px ink keyline, Save text slab. The device-link panel is a paper card with an ink offset and the link in Chakra |
| Devices | `You` | Rows with a 3px ink left rule on white at 55%; Forget is a text slab |
| Avatar menu | `YouMenu` | Ink popup with a white keyline and an orange offset. The name block has a yellow Chakra role. The keyboard cursor (`:focus-visible`) is a yellow slanted bar with ink text, wiping in; pointer hover is lighter, yellow lettering underlined (§9), so the menu never shows two cursors. The separator is a 5px candy band. "Appearance" label is in `--p4-hp`. Radio checks are diamonds at the item's right: hollow grey, taking the lettering's colour under the pointer and ink on the cursor's bar; the chosen one is filled yellow and stays filled wherever the cursor is (a filled ink diamond on the bar). While it is open, the room ribbon's CH-01 stamp hides, so no clipped stamp peeks above the menu's top keyline. It opens 6px under the avatar with 34px items, so its offset shadow ends clear of the "Not here" heading below the party (never half over it) |
| Tooltips | `tooltip-content` | Ink chip ribbon-cut on the right (a 9px cut), white 13px text, yellow slanted key cap, a 2px yellow keyline all round and a 3px orange-deep hard offset. The chip is drawn by two pseudo-element plates (yellow `::before` at `inset: 0`, ink `::after` at `inset: 2px 3px 2px 2px`, both with the ribbon-cut `clip-path`); the element itself carries only a `filter` and **no clip-path**, since a clip-path on it would cut away its own shadows. The filter is a 2px ink rim outside the yellow keyline (four chained 2px ink drop-shadows, right, left, down, up, each growing the shape by 2px all round), then `drop-shadow(3px 3px 0 #F95900)`. The rim closes the cut on the yellow field; on the dark stage it melts in and the yellow keyline carries the edge, keeping it apart from ink ribbons. 8px from its trigger, below by default, above when it would leave the screen. The watch chips' and Broadcast screen's tips open to the right, out on the stage (24px past the candy edge, level with the trigger): below Broadcast screen there is no room, and above it the tip would cover the own share's watchers line. Portalled; never inside a transformed ancestor |
| Owner | `Owner`, `data-slot=owner-nav` | Pause menu (R01–R04), full screen: a 352px candy band (`--owner-band`; 300px at 768 high) runs full height from x=0 and holds the section labels, stacked and outlined, starting 68px in (56px at 768) so they sit on the warm centre rather than the edge stripes, each in a fixed 70px slot (58px) so selecting one never moves the others (40px, 32px at 768; the current one 66px, 54px at 768, nudged 6px right, with a 24×30 ink chevron cursor at x=34). The inspector column is `--owner-side`, 400px (330px). A help zone anchored low on the band, right above the usage HUD, holds R01's short line on what the current section is ("Everyone you have let in, and what they can reach.", "Let someone new into graeae.", "The rooms everyone meets in."): an ink box with a white offset in M PLUS 1p 700 17px (15px at 768), balanced, sized to its text and anchored to its bottom so it grows upward. It never repeats the sheet's lead, which says what to do there. Then the yellow sheet (no visible title: the selected label is the title, a visually hidden heading keeps the name) and the inspector right beside it. The Esc prompt sits at the bottom right |
| Usage meter (nav) | `UsageMeter` | HUD bar (R42): an ink plate with "Usage" in Barlow and "62 / 100 GB" in Chakra. The bar is beveled and ribbon-cut, with a fill gradient: chartreuse under 80%, amber from 80%, red from 95%. An amber tick marks 80% |
| People | `People` (owner) | Two-line rows (name, then rooms, devices, last visit), alternate banding, and a Chakra "here" mark with a green dot. The selected row is the ink slash bar, with `--p4-hp` secondary text |
| Inspector | `Inspector` | An upright paper card with an ink keyline and an 8px orange offset (§4); no tilted plate. The header holds avatar plus nameplate. Sections have dashed rules and Barlow headings with an orange diamond. Checkboxes are ink squares with a yellow check. A device row keeps its name on one line: the Forget slab is padded 9px, so "Chrome no Windows" fits beside ESQUECER at the 330px laptop width (an ellipsis is the last resort). Actions sit at the foot ("Remove from graeae" as a red text slab, red fill on hover/focus) |
| Invites | `Invites`, `Invite` | Rows show pending invites with "Copy link" and an `x` red slab. The inspector holds "New invite": a name field, room checks, and a primary slab "Create and copy link" |
| Rooms | `Rooms` (owner) | Rows with a channel-number tile (ink/yellow Chakra), the name and address, and a red "On air" tag with the live count when shares are live. The inspector holds rename, address (Chakra in a pale well, copy) and access checks |
| Usage | `Usage` | A big HUD bar (26px) on a GB axis. Solid is used so far; hatched is the projection to month's end. The hatch is drawn across the whole track in the band colours (chartreuse, amber from 80%, red from 95%) and clipped to used→projected, so a forecast that crosses a line changes colour where it crosses. A white "Now" pole with a flag stands exactly where solid meets hatch (it is current use, not the calendar). 80% and 95% ticks in amber and red on the bar, each with a pole up to a flag centred exactly on its tick, on the Now flag's row: "80 GB" ink on amber (9:1) and "95 GB" white on red (5.5:1), Chakra 700 12px. Under the bar the GB axis has both ends, "0" at the left and the budget ("100 GB") at the right. Then a legend (solid chartreuse "Used 62 GB", hatched "Projected 91 GB") at the right. Statement rows alternate bands (label in M PLUS 700, value in Chakra). The inspector holds budget and reset-day fields with notes |
| Removal / raise confirm | `ConfirmDialog`, `RemovalConfirm`, `RaiseConfirm` | Dialogue box (R16, R19), no scrim and no wipe: behind it, one opaque amber band with a 7px ink edge, cut on a diagonal by `clip-path` (never rotated), running in from the screen's left edge to 40px past the box and scaling in from the left, so it never reaches the inspector. The box is centred over the sheet (the overlay pads by `--owner-band` and `--owner-side`). While it is open, the background is quieted: the sheet's head and the inspector's contents drop to 28% opacity, and the sheet's rows and usage statement go out entirely (0), since the band's diagonal edge would otherwise cut a row in half; and the nav's chevron cursor hides, so the only cursor and the only bright action are the dialogue's. Nameplate title; khaki body with white 17px text and an orange continue ring (decorative); a yellow choice bar offset right. **Cancel is focused on open** (the keyboard cursor: an ink plate with yellow text and a ▶). Hover follows the cursor rule (§9): an underline and a light tint in the choice's colour, no ▶. Remove/Raise is red text; with the cursor on it, a red fill with white text. ←/→ move between choices; Escape cancels. The surface's own Esc prompt hides while the confirm is open |

### Pages and marks

| Surface | Component(s) | Persona 4 treatment |
|---|---|---|
| Rooms list | `Rooms` (plain) | Channel directory: the field ground; rows as slab plates with a channel tile, name, an "On air n" tag and present names; hover is the ink slash with yellow |
| Plain pages | `PlainPage`, `NothingHere`, `Invite`, `Setup` | Night backdrop (`#2400B8`→`#0E007E`) with a static-tinted scanline layer; a centred yellow card with an ink offset; the title in outlined M PLUS Rounded; a primary slab button. Nothing here shows SMPTE bars in a small bezel above the title |
| Mark | `Mark` | "TV" mark: a rounded ink TV body with a white outline (on ink the body lifts to `--p4-ink-3`, `--p4-mark-body`, so the set stays solid there; the outline is drawn 1.5px wide at sm and md, 2.1px at lg, never a grey hairline), a yellow screen with three SMPTE bars, a control panel at the right, two uneven antennae and splayed legs. md and lg lean 7° off the axis (R46's stance, not its outline); sm (tab icon, a row's loader) stays upright and simple. Never the game's logo |
| Loading | `Loading` | Same hold-back timing and `role="status"`. The TV mark's screen cycles three frames of Midnight Channel static (R34: fine horizontal streaks of varied length in three teal tones, soft over `--p4-static`, with a few bright streaks; never blocks), then a red screen flash (R36), 120ms each. Frames are drawn once from a fixed seed. Reduced motion: a still mark |
| Favicon | `index.html` | A 32×32 SVG of the upright TV mark, swapped while Persona 4 is active |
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
| No one is sharing yet. (no shares) | No signal yet. | Sem sinal ainda. |
| Pick one to watch (n shares live) | n shares on air | n transmissões no ar |
| Starting | Tuning signal… | Sintonizando… |
| Rooms (list title) | Channels | Canais |
| Budget used up (stamp) | OFF AIR (visual stamp, `aria-hidden`) | — |
| Budget past 80% / 95% (stamps) | CAUTION · 80% / WARNING · 95% (visual stamps, `aria-hidden`) | — |

Stamps (`CH-01`, `ON AIR`, `OFF AIR`, `CAUTION · 80%`, `WARNING · 95%`, `TV`) are decorative and `aria-hidden`. Accessible names keep the baseline meaning.

"No signal yet." is only true when nobody shares; with shares live the empty stage counts them instead. In pt-BR every visible string is localized, including meta lines (device counts, "há 3 dias", "faltam 6 dias", amounts as "US$ 0,00" and "1.000 GB").

## 9. Don'ts

- Don't skew, rotate, filter or overlay a `<video>` or its box, or tint its letterbox.
- Don't put `transform`, `filter`, `perspective` or `contain` on an ancestor of a portal trigger or a fixed layer. Pseudo-elements only.
- Don't use the outline lettering under 26px, or set body text in the display or condensed face.
- Don't use yellow as a party colour or as a "watching" signal.
- Don't use more than one rotated plate per screen. The pause band stays vertical.
- Don't let animation gate interaction. The wipe is `pointer-events: none` and the content underneath is live at once.
- **Don't draw the cursor on hover.** The ▶ triangle, the chevron cursor and the filled selection plate mark the keyboard cursor and the current item only (`:focus-visible`, `aria-current`, `aria-selected`). Pointer hover is lighter: an underline, a tint in the item's own colour, a lift or a whitened plate. A screen never shows two cursors.
- Don't put hover controls, tags or static over a watched picture; they live in the caption row.
- Don't show two Esc prompts at once.
- Don't add any Atlus asset, any traced shape, any character name in UI or samples (the prototype uses Bea, Cal, Dee…), or the game's logo.
- Don't let Persona 5 in: no red-black ransom collage, no hard 15° tilts on text.

## 10. Prototype index

Each state comes from `prototype/index.html?…`:

| Query | State |
|---|---|
| *(none)* | Room: bar, two watched tiles (Cal's screen followed, Dee's webcam muted at 720p), own webcam on air |
| `stage=empty` | Empty stage: standby CRT, "3 shares on air" and choice cards |
| `stage=empty&feeds=0` | Empty stage with nobody sharing: "No signal yet.", no cards |
| `reconnecting=1&budget=1` | Stage alerts; Eli reconnecting |
| `menu=avatar` | Avatar menu open |
| `view=owner` (`&sec=invites|rooms|usage`) | Owner pause menu and its sections |
| `view=you` | You config menu |
| `view=confirm` | Removal confirm over Owner |
| `view=icons` | Icon sheet, all 30 in six states (captured full page) |
| `wipe=start\|mid\|end` | CRT wipe frozen at 30%, 50% or 70% (with `view=owner`) |
| `lang=pt` | Brazilian Portuguese |
| `motion=0` | No entrance animation (stills) |

`capture.mjs` shoots all of these at 1920×953 and 1366×768, with the hover, focus and press states (including `you-focus-name` and `you-focus-segment`, a keyboard focus on the chosen Appearance segment), plus a contact sheet per size and a wipe strip per size (reduced motion, start, mid, end, settled after a real click), cropped to the thumbnails.
