# 5. Motion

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
| Reconnecting badge | 1.2s | `steps(2)` | The broken red ring ([§2.5](02-colour.md#25-party-palette-eight-accents)) turns 90°, so its gaps tick round; the badge itself never fades. Reduced motion: the ring holds still, still broken |
| Loading screen | 480ms loop | `steps(1)` | Three frames of static, then the red flash, 120ms each ([§7, Pages and marks](07-pages-and-marks.md)). Reduced motion: the still mark |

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

**Lists (ticket 08):** a section's rows (owner rows, the usage statement, You's rows) come in one after another as the section mounts, each over 180ms (`--p4-ease-snap`) from `translateX(-16px)` and transparent, 24ms behind the one above, the first eight only; an owner row's hover is a white band with a 6px ink tab wiping in from the left (`scaleX`, 140ms; a yellow band on the yellow sheet did not show, gate round 1). Both go under reduced motion.
