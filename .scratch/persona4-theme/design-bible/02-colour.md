# 2. Colour

The colours were sampled from the 1080p and 4K references (3×3 averages). Tokens are named by colour, not by character. The theme sets `color-scheme: dark` (the stage is dark), while the chrome is mostly yellow.

# 2.1 Core tokens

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
| `--p4-ink-3` | `#3C3C3C` | Bezel hairline (disabled controls are olive, [§4](04-geometry.md)) |
| `--p4-ink-soft` | `#5E4B00` | Secondary text on yellow (7.4:1 on `--p4-yellow`) |
| `--p4-dim` | `#7A6A10` | Disabled controls (4.6:1 on yellow; only 3.8:1 on the field's deepest yellow, `#FFC906`, so never text on the bar) |
| `--p4-absent` | `#5E5000` | Absent members and "Not here" on the bar (5.2:1 on `#FFC906`, the field's deepest yellow) |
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

# 2.2 Contrast (WCAG 2.2)

| Pair | Ratio |
|---|---|
| ink on yellow | 15.3 |
| yellow on ink | 15.3 |
| white on ink | 18.2 |
| `--p4-ink-soft` on yellow | 7.4 |
| `--p4-dim` on yellow | 4.6 |
| `--p4-absent` on the field's deepest yellow | 5.2 |
| red `#D40100` on yellow | 4.65 (used only at ≥ 18px bold) |
| white on red | 5.5 |
| nameplate brown on orange | 4.7 |
| white on khaki | 5.2 minimum |
| cyan on ink | 11 |

Focus rings are 3px: ink on yellow and paper, yellow on ink and on the stage. A ring never touches a neighbouring control: loose groups keep a gap of at least the ring plus 3px (watch chips 8px apart with a 1px offset, You segments 12px apart), and tight clusters draw the ring at or inside the control's edge (header skill tiles at −1px, the caption hover strip at −3px, You's tabs at −6px).

- **Slab ring (outside).** On a slab ([§4](04-geometry.md)) the ring is a parallelogram with the slab's own slant, 3px wide and 7px out, so the gap around it is even and it clears the plate's hard offset by 3px. It is never a browser outline. It is the button's own box-shadow, cut by the button's clip-path to the ring band plus the plate and its offset, with no transform on any ancestor. The shadow reaches past the ring's slanted corners (inset as well, where the slant brings the ring inside the button's box), so the cut alone draws the ring and no corner of it is squared off. A stage choice card's offset is 6px, so its ring stands 9px out ([§7, Empty stage](07-stage.md)). The focused slab rises over its neighbours (`z-index: 1`), and a loose group keeps its slabs at least 14px apart for it. Ghost and icon slabs get the same ring.
- **Slab ring (inside).** A tight cluster of slabs (closer than 14px, as the bar's share buttons 6px apart; `data-ring="inside"` on the group) draws the ring inside the focused slab, following the slant: the slab's box in the ring's colour, a 2px gap in the ground's colour, then the face. The slab **keeps its hard offset** while focused, so focus never reads as pressed. Any key cap on the face clears the ring.
- **Everything else** (inputs, checkboxes, segments, links) takes a rectangular 3px outline: 2px out by default, 3px out on links and segments.
- **A set on the stage** (a strip thumbnail) is the exception to yellow on the stage: yellow on a set means **followed**, so the keyboard's ring there is **white**, 3px, standing 3px off the set or off its follow ring, the ground showing between. The follow ring hugs the set; the pointer's mark is a thinner white ring that hugs it too. A followed thumbnail under the keyboard shows both, and any two of the three read apart by shape as well as colour.

# 2.3 Candy-stripe band

These are the sampled stripes, left to right across R01's pause band, as percentages of the band width:

```
#D40100 0–3  #F5EBEF 3–6  #908706 6–8  #B0D500 8–12  #627808 12–14  #FFEB51 14–18
#F6AF03 18–22  #FED30A 22–35  #FCAE05 35–39  #FEB414 39–43  #FAA30F 43–46  #FE7D01 46–51
#FC6E00 51–54  #DFF500 54–57  #00A635 57–60  #FFEB51 60–63  #FD6901 63–66  #F5EBEF 66–68
#FEF118 68–73  #31DCFD 73–76  #ACCE00 76–80  #006D01 80–83  #F5EBEF 83–85  #6C4678 85–89
#FE91B8 89–93  #D40100 93–100
```

The band appears as `--candy` (90°) in `p4.css`. It appears in exactly three places:
- the Owner band, full height from the screen's left edge, with a warm centre ([§4](04-geometry.md));
- the avatar menu separator;
- a 14px edge where the bar meets the stage, in 2px stripes (red, cream, yellow, orange, green, cyan, pink), so it reads as R01's band and not as a hairline.

The You foot is **not** this band: it takes R14's own config stripes, `--you-foot` (top to bottom: orange 12%, grey `#C9C5C3` 7%, yellow 6%, a 25% white-to-grey sheen, mauve `#B9A3AA` 13%, then violet, orange, yellow, lilac and yellow pinstripes), so the config screen does not repeat the pause menu's palette.

# 2.4 SMPTE colour bars (EG 1-1990, 75%)

| Row | Values |
|---|---|
| Top, 67% of the height, 7 equal columns | `#C0C0C0` grey, `#C0C000` yellow, `#00C0C0` cyan, `#00C000` green, `#C000C0` magenta, `#C00000` red, `#0000C0` blue |
| Castellations, 8% | `#0000C0`, `#131313`, `#C000C0`, `#131313`, `#00C0C0`, `#131313`, `#C0C0C0` |
| Bottom, 25%, columns 5:5:5:5:1⅔:1⅔:1⅔:5 | −I `#00214C`, white `#FFFFFF`, +Q `#32006A`, black `#131313`, PLUGE sub-black `#090909`, `#131313`, super-black `#1D1D1D`, `#131313` |

Use the bars only on "no signal" surfaces: the empty stage, the loading slot, Nothing here, and a starting share before its first frame. They never go behind or over a live picture.

# 2.5 Party palette: eight accents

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
- **Reconnecting member:** a broken red ring 3px outside the badge (outside the follow rings when followed): four arcs of 54° with 36° gaps. It reads in a still frame and without hue, so it never passes for a red or rose accent. It ticks round 90° in two steps every 1.2s ([§5](05-motion.md)); under reduced motion it holds still, still broken.
