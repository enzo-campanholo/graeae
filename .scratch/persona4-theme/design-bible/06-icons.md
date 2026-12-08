# 6. Icons: 30 briefs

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
- skill tile (white on the orange tile, [§4](04-geometry.md));
- hover (the ghost's white plate, ink-edged on an ink offset, [§4](04-geometry.md));
- pressed (the selection pair);
- watching (cyan on ink with a cyan keyline);
- reconnecting, both phases (red, then ink, on a red-tint cell with a 2px red keyline);
- warning (ink on amber) and destructive (white on red), each a 3px-rounded tile with a white inner keyline and an ink edge;
- disabled (olive on a pale wash, [§4](04-geometry.md)).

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
