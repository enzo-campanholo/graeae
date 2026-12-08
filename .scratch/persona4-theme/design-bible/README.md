# Persona 4 Design Bible

This folder is the visual contract for graeae's **Persona 4** appearance. It turns Persona 4 Golden's interface into tokens, recipes and a surface-by-surface map. Waves 2–4 build from it.

- **Prototype**: [`../prototype/`](../prototype/). Open `prototype/index.html` directly, with no build. Its query parameters are listed at the top of `prototype/prototype.js`. `prototype/p4.css` is the runnable version of every recipe in these files.
- **References**: `.references/persona4/` in the main checkout (gitignored). Its `INDEX.md` lists 46 frames and close-ups and their sources. Reference numbers (R01…R46) point there.
- **Screenshots of the prototype**: re-shoot with `prototype/capture.mjs` (see the head of the file).

## Files

Each file is one numbered section; code and tickets cite them as "Bible §N". Read the two short rule files on every visual ticket, then only the files your ticket touches.

| File | Holds | Read it for |
|---|---|---|
| [01-ground-rules.md](01-ground-rules.md) | §1: no Atlus assets, P4G not P5, video is sacred, no transformed portal ancestors, reduced motion, same behaviour | Every visual ticket |
| [09-donts.md](09-donts.md) | §9: the hard don'ts, including the cursor-on-hover rule | Every visual ticket |
| [02-colour.md](02-colour.md) | §2: core tokens, contrast and focus rings, candy-stripe band, SMPTE bars, the eight party accents and badge states | Tokens, contrast, focus rings, avatars and party colours |
| [03-type.md](03-type.md) | §3: the four OFL faces, the scale at 1920×953, the 12px floor, the outline recipe | Fonts, sizes, outlined lettering |
| [04-geometry.md](04-geometry.md) | §4: recipes (slab, slash selection, nameplate, ribbons, offsets, CRT bezel, channel static, standby CRT, skill and alert tiles, party plate, caption HUD, textures, rotated prompt, inspector card), disabled and hover states | Any new shape or control state |
| [05-motion.md](05-motion.md) | §5: measured timings, the CRT wipe, reduced motion | Animation and the wipe |
| [06-icons.md](06-icons.md) | §6: the drawing rules, state colours, the 30 icon briefs | Icons |
| [07-room.md](07-room.md) | §7, Room: bar, header, room name, people, shortcuts, person rows, share toggles, tags, own share, share buttons, screen notice, folded rail | The room bar and rail |
| [07-stage.md](07-stage.md) | §7, Stage: stage, tiles, captions, hover controls, focused strip, empty stage, budget strip, off air, reconnecting pill | The stage and its alerts |
| [07-overlays.md](07-overlays.md) | §7, Overlays: overlay frame, You, avatar menu, tooltips, Owner and its sections, inspector, confirm dialogs | Menus, overlays, dialogs |
| [07-pages-and-marks.md](07-pages-and-marks.md) | §7, Pages and marks: rooms list, plain pages, mark, loading, favicon, avatars, page titles | Plain and entry pages, the mark and loading |
| [08-copy.md](08-copy.md) | §8: the Persona 4 copy table in en and pt-BR, stamps | Copy and stamps |
| [10-prototype-index.md](10-prototype-index.md) | §10: the prototype's query parameters and the state each shows | Comparing a surface with the prototype |

§7's tables list every graeae surface, its component, and what it becomes. `data-slot` names follow the [spec](../spec.md).

When a ticket or a judge round changes a rule, edit the file that holds it, so this folder stays the single source of truth.
