---
name: graeae
description: The grey ones. An interface of greys alone, where the only colour is the eye.
colors:
  ground: "#0b0b0c"
  stage: "#111113"
  raised: "#18181b"
  raised-2: "#232326"
  fg: "#ececee"
  soft: "#b9b9bf"
  muted-text: "#9a9aa1"
  dim: "#8b8b92"
  faint: "#717178"
  track: "#3a3a3f"
  primary-fill: "#ececee"
  primary-text: "#0b0b0c"
  eye: "#62d2de"
  stop: "#f87372"
  warn: "#f0b45a"
  letterbox: "#050506"
  letterbox-icon: "#717178"
  mark-dot: "#2e2e33"
  ground-light: "#f4f4f5"
  stage-light: "#ffffff"
  raised-light: "#e9e9eb"
  raised-2-light: "#dcdcdf"
  fg-light: "#0b0b0c"
  soft-light: "#3a3a3f"
  muted-text-light: "#4f4f56"
  dim-light: "#5f5f66"
  faint-light: "#7a7a81"
  track-light: "#bfbfc3"
  primary-fill-light: "#0b0b0c"
  primary-text-light: "#f4f4f5"
  eye-light: "#00717d"
  stop-light: "#9b1f1d"
  warn-light: "#985400"
  letterbox-light: "#0b0b0c"
  letterbox-icon-light: "#7a7a81"
  mark-dot-light: "#d4d4d8"
typography:
  headline:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 500
    lineHeight: "calc(32 / 24)"
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 500
    lineHeight: "calc(24 / 17)"
  body:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: "calc(22 / 15)"
  body-strong:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: "calc(22 / 15)"
  label:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: "calc(19 / 13)"
  mark-tag:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: "calc(16 / 12)"
  key-hint:
    fontFamily: "Geist Mono Variable, ui-monospace, monospace"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  menu: "10px"
  xl: "12px"
  2xl: "20px"
  full: "9999px"
spacing:
  hair: "2px"
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.primary-fill}"
    textColor: "{colors.primary-text}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "36px"
  button-secondary:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.soft}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "36px"
  button-secondary-hover:
    backgroundColor: "{colors.raised-2}"
    textColor: "{colors.fg}"
  button-ghost:
    textColor: "{colors.muted-text}"
    rounded: "{rounded.md}"
    padding: "0 6px"
    height: "28px"
  button-ghost-hover:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.fg}"
  icon-button:
    textColor: "{colors.muted-text}"
    rounded: "{rounded.md}"
    size: "32px"
  input:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.fg}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "36px"
  input-focus:
    backgroundColor: "{colors.raised-2}"
  person-row:
    textColor: "{colors.soft}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.md}"
    padding: "0 8px"
    height: "40px"
  person-row-followed:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.fg}"
  avatar:
    backgroundColor: "{colors.raised-2}"
    textColor: "{colors.soft}"
    rounded: "{rounded.full}"
    size: "26px"
  stage:
    backgroundColor: "{colors.stage}"
    rounded: "{rounded.xl}"
    padding: "12px"
  stage-tile-picture:
    backgroundColor: "{colors.letterbox}"
    rounded: "{rounded.lg}"
  tooltip:
    backgroundColor: "{colors.raised-2}"
    textColor: "{colors.fg}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "4px 8px"
---

# Design System: graeae

## Overview

**Creative North Star: "The Grey Ones"**

graeae is named for the three sisters who share one eye, and the interface is built the same way: everything is grey, and the single colour in it is the eye, which means "watching" and nothing else. It is Linear/Vercel minimalism taken all the way. Nothing is decorated; the order, spacing and cohesion of plain elements carry the identity, and the shares (the pictures people are showing each other) supply every other colour on the screen.

The density is that of a desktop tool left open for hours beside a game or as a watch party: a 15px body, 40px rows, a 316px bar of people and an inset stage that takes everything else. Surfaces separate by tone, never by lines. Motion is short and quiet (150ms colour changes, a 220ms eye that lights, a 240ms tile arrival); under reduced motion nothing moves, grows or loops, and what arrives only fades.

**The Arrival Rule.** Motion says that something came; nothing animates as it goes. Whatever arrives on its own or at a press (a tile, a float, a note, a dialog, a menu) eases out (`--ease-out`, `cubic-bezier(0.16, 1, 0.3, 1)`) from opacity 0 over 180–240ms, with one small move that points to where it came from: 4px down for what sits at the top of the stage (`arrive-down`), 4px up for what sits above the bar's foot (`arrive-up`), from 98.5% for a panel or a tile (`arrive-grow`), from 97% at its button for a menu (`arrive-pop`), none for a mark or the dim (`arrive-fade`); these five utilities in `app.css` are the arrivals, so two things that come the same way move the same way. Two things come their own way: the eye lights from a point over 220ms (its own `light` keyframe in `Avatar.svelte`), and a tooltip, the one thing that also animates as it goes, fades in and out over 100ms, except one shut by a panel opening where it shows (the screen notice) or by another tooltip opening, which goes at once. A tile arrives only when it is new on the stage, not when it moves between the grid, the focus and the strip. What goes, goes at once: a dialog, a menu, a note, a tile, so the focus moves at the press and nothing is left to wait on. A panel that takes the focus as it opens (a confirm, what is asked before a share) is there at once when what it focuses shows a focus ring (as when a key opened it: the browser’s `:focus-visible`), and only the dim fades, so that ring is whole from the first frame. Under reduced motion each arrival keeps its fade over the same time and drops the move, and so does the eye, the hold-back's fade and an icon's swap; what loops (the mark, a reconnecting avatar) holds still. Switching reduced motion on or off changes only how far an arrival moves, never which animation it is, so nothing on screen arrives again. Colour changes take 150ms, except between themes, which change in one frame with every transition held off (`switching-theme`). A figure that changes in place (a usage meter's fill and projection) slides to it over 300ms, easing out, and jumps under reduced motion. An icon that swaps for another in place (Copy to the check, `CopyIcon.svelte`) cross-fades over 300ms on `--ease-swap` (`cubic-bezier(0.2, 0, 0, 1)`), the one going shrinking to 25% and blurring 4px; under reduced motion it only cross-fades. Nothing scales at a press.

Dark is first and the default; a light mode is offered on the "You" page (Dark / Light / Match system), stored per device and applied before first paint. Language follows the browser by default (English and Brazilian Portuguese) and can be pinned on the "You" page (Match browser / English / Português (Brasil)), stored per device with `<html lang>` set before first paint. A theme is one block of the semantic tokens under its own selector; components never name a colour directly. A second theme ("Midnight Broadcast", `.impeccable/reference/later-theme-midnight-broadcast.html`) is planned for later and is not built; it must arrive as another token block, not as component changes.

Rejected by the owner: squarish shapes, decorative drawings that do no job, cursive or "fake creativity" type, and a brand accent sprayed over every control.

**Key Characteristics:**
- Greys for every surface and every word; three colours, each with exactly one meaning.
- Tone, not borders: ground, inset stage, raised rows and controls.
- Geist for everything; Geist Mono for keyboard hints and literal code or addresses.
- Rounded everywhere: 6px controls, 8px shares, 12px stage, circles for avatars and the mark.
- One filled button per surface.
- The mark: three grey dots, the middle one lit with the eye.

## Colors

A neutral grey scale from near-black to near-white, with one cyan eye and two reserved signal colours. Frontmatter keys are the dark values (the default); `-light` keys are the same tokens in the light theme.

### Primary
- **The Eye** (`eye`, clear cyan; `eye-light` a deep teal for contrast on white): "watching", and nothing else. It lights the share icons of shares you watch (on the lit shortcut's raised-2 pill inside the dim edge, so watching never rests on colour alone), the dot on the avatar of the member you follow, and the middle dot of the mark (which is the eye). Never a button fill, link colour, focus ring or selection.

### Secondary
- **Stop Red** (`stop`): ending or removing only. Destructive actions rest grey and turn red on hover (Stop, Forget; the removal modal's "Remove Bia" rests in the tint), at 14% tint behind red text, 22% when pressed. The usage meter turns red at 95%. Red text on its 22% tint holds 4.5:1 over ground, stage and raised, not over raised-2, so a button resting in the tint never sits on raised-2: a row asking "Keep" or "Forget" inside the inspector stays on the inspector's raised. A device row's Forget, which sits on raised-2 while its row is hovered, takes lighter steps there instead: 8% under the pointer, 15% pressed.
- **Warning Amber** (`warn`): warnings only. The usage meter turns amber at 80%, and the People list names in amber, with a circled "!", a cut-off the instance could not yet confirm.

### Neutral
- **Ground** (`ground`): the page itself, the bar, the rail and the owner navigation.
- **Stage** (`stage`): the one-step-lighter inset panel: the room's stage, the owner page's content.
- **Raised** (`raised`): a hovered or chosen row, a secondary button, an input, skeleton bars, an owner section's inspector, the empty stage's panel of choices, a share's unit at the bar's foot.
- **Raised Two** (`raised-2`): avatars, tooltips, a hovered secondary button, a focused input, the chosen option of a segmented control, a lit watch shortcut and a watched share icon's pill, a ghost button hovered on a raised surface (the inspector, a confirm, the tile's pill, a share's unit at the bar's foot), a hovered row of the empty stage's choices (its avatar going to raised), Stop resting on its share's unit, the live tag under a hovered room row, the rules between the rooms and before "Watch everything", inside the inspector its inputs, secondary buttons, hovered rows and rules, and in the You Menu its highlighted item and its rule.
- **Raised Two hover** (`raised-2-hover`, raised-2 mixed 6% toward `fg`): a control that already rests on raised-2 under the pointer (a lit shortcut, a watched share icon, "Hear only" while on, the inspector's inputs and secondary buttons, the foot panel's action, You's Copy). A state, not a fourth surface.
- **Foreground** (`fg`): names, headings, values, hovered text.
- **Soft** (`soft`): names at rest in the bar, secondary text, the usage meter's fill below warning.
- **Muted Text** (`muted-text`): labels, captions, ghost buttons, descriptions, placeholders.
- **Dim** (`dim`): members not here, counts, the focus ring, the edge of a field, of an unticked box and of a watched share icon's pill or a lit shortcut (`--edge`), and a muted share's speaker and volume (and your own audio switch while off).
- **Faint** (`faint`): share icons of shares you are not watching, and the watch shortcuts that are not lit.
- **Track** (`track`): the empty part of the usage meter and of a share's volume, which shows the scale at 0%.
- **Primary Fill / Primary Text** (`primary-fill`, `primary-text`): the one filled button: near-white on dark, near-black on light.
- **Letterbox** (`letterbox`): behind a share's picture, near-black in either theme.
- **Letterbox Icon** (`letterbox-icon`): a share's kind on the letterbox while its picture has not arrived. It is faint's grey in each theme, but it is measured against the letterbox, so under more contrast it lightens in both themes where faint darkens in light.
- **Mark Dot** (`mark-dot`): the mark's two unlit sisters.
- Selection is `fg` mixed at 22% (dark) / 14% (light) into transparent, and selected words turn `fg` whatever grey they were.

**Contrast.** In both themes every word holds 4.5:1 on what it sits on, and every icon, field edge, the watched pill's edge and the focus ring 3:1, tints, selected text and the tile's pill over a white or black picture included, with no exception; a new pair is measured in both themes before it ships. Two things are measured but held to no ratio: the raised-2 pill against the row around it (the edge carries that), and the trough of a reconnecting avatar's breath (the share dot's trough holds 3:1, as it can be the only sign). Under `prefers-contrast: more` each role moves further from the surfaces, each theme its own way: the greys and the foreground by 0.15 of OKLCH lightness (dark soft by 0.12, short of the foreground; dark fg stops at white), the track away from the surfaces (by 0.08 in light; in dark only as far as its amber and red fills still gain contrast), and the eye, warn and stop by as much as each still reads as its hue (0.06 to 0.15; dark's signals turn pastel past that), so they stay above the greys around them; their order holds on every surface.

### Named Rules
**The One Eye Rule.** The eye colour means "you are watching this" and appears nowhere else. If an element is not something being watched or the member being followed, it is grey.

**The One Meaning Rule.** Red is only ending or removing; amber is only a warning. A colour never decorates.

**The One Block Rule.** A theme is one block of the semantic tokens under its own selector. Components read tokens (`--ground`, `--raised`, `--eye`...), never hex values, so a new theme changes no component. The one literal is plain black in a `mask-image` (the bar's and the strip's fades), which carries alpha only and never shows as a colour. A theme carries its own `prefers-contrast: more` variant: the variants of light and dark are scoped to them (`:root:not(.dark, [data-theme])`, `.dark:not([data-theme])`) and never reach another. Tokens written from other tokens (`--raised-2-hover`, `--edge`, `--ring`, `--selection`) are worked out where they are declared, so a block on an element below the root that sets `--raised-2`, `--fg` or `--dim` (a part of the page in another theme) declares them again; a block on the root itself needs not.

## Typography

**Display Font:** none; the system has no display face.
**Body Font:** Geist Variable (with ui-sans-serif, system-ui, sans-serif)
**Label/Mono Font:** Geist Mono Variable (with ui-monospace, monospace), for keyboard hints and literal code or addresses

**Character:** One neutral grotesque at tool-like sizes that read at a glance on a 1080p screen, weight 400 and 500 only (600 only for avatar initials). Hierarchy comes from weight and grey, not from size jumps.

### Hierarchy
- **Headline** (500, 1.5rem / 24px at 16px root, line-height `calc(32 / 24)` / 32px, -0.01em): the page heading of a plain page and the owner page, the room's name under the bar's tools, and "Owner" at the head of the owner page's navigation.
- **Title** (500, 1.0625rem / 17px, line-height `calc(24 / 17)` / 24px): the "Nothing here" heading, the invite page's heading, a confirm's title, the heading of an owner section's inspector, the empty stage's heading.
- **Body** (400, 0.9375rem / 15px, line-height `calc(22 / 15)` / 22px): the app's body size; descriptions, empty-stage lines.
- **Body Strong** (500, 0.9375rem / 15px, line-height `calc(22 / 15)` / 22px): member names, room names in lists, section titles, button labels.
- **Label** (400, 0.8125rem / 13px, line-height `calc(19 / 13)` / 19px): "Here" / "Not here" headings, counts, captions, share kind under a tile, small buttons, tooltips (500), notes and footnotes.
- **Mark Tag** (500, 0.75rem / 12px, line-height `calc(16 / 12)` / 16px, tabular): the "720p" mark on a caption, the one size between label and key hint.
- **Key Hint** (Geist Mono 500, 0.6875rem / 11px, line-height 1): the key in a tooltip ("S", "["), in muted text (`text-key` is a size, so `cn()` keeps the muted colour beside it; see Buttons). A key never sits inside a button, where it would push the label off centre.

Type sizes are in `rem` with unitless line heights so a member's browser font-size setting applies while spacing stays on the 16px rem at the default root. Counts, timers and usage figures use tabular numerals. Headings balance their wrap; multi-line hints and descriptions use `text-wrap: pretty`. Names typed by people sit in `<bdi>`. Copy uses typographic quotes, apostrophes and ellipses, with non-breaking spaces between numbers and units. The scale is sized for a 1080p screen seen from a desk: the space a wide window has goes to type, rows and controls that read at a glance, not to margins.

### Named Rules
**The Mono Is For Keys Rule.** Geist Mono appears only on keyboard hints and literal code or addresses (`.secrets`, missing secret names, invite and device links, room addresses), always with `translate="no"`. Numbers and prose use Geist with tabular figures.

**The One Scale Rule.** What is read and pressed takes its size from the scale block in `app.css` (`--body`, `--label`, `--row`, `--control`, `--icon`, `--avatar`, `--bar`, `--caption`, `--plain` and the rest; in classes `text-sm`, `h-row`, `h-control`, `size-icon`, `w-bar`, `max-w-plain`), never from a literal, so most of a change of scale is one block, as a theme is. A few sizes are set by hand to match it and change with it: the mark's dots, the eye dot, the checkbox, the volume control, the placeholder bars, the icon on an empty picture and on the empty stage's choices, the today tick on the Usage meter, the width of the You Menu, and the width of a confirm and of setup's and "nothing here"'s lines. Spacing between things stays on the rem.

**The Plain Words Rule.** No day of the week anywhere; only glossary terms (instance, owner, member, device, invite, room, access, present, share, live, watch, stage, usage, usage budget); no exclamation marks. Never user, account, stream, channel or session.

## Layout

The app is desktop only; no phone layout exists.

**The room.** A full-height row inset 8px from the top, bottom and right. On the left, the bar: 316px wide with 8px side padding; a header of two rows: a 52px row of tools (bar toggle and home on the left, and on the right your avatar, the You Menu, with the owner's gear before it, nothing between them; the gear and the menu's "You" open over the room (see Overlay), as the usage strip's and the stopped stage's links to Usage do, so that only home leaves the room), then under it the room's name as the page's heading, at the headline step, on the line the people's heading starts from (a long name wraps, balanced, rather than being cut, a word too long for the line breaking inside it; names are at most 40 characters, so two lines for most; while it loads, a placeholder bar holds the heading's line); then the people ("Here" with its count beside it and, at the heading's right over the rows' share icons, the watch shortcuts as three faint 28px icon buttons named by their tooltips: "Watch every webcam" (video), "Watch everything" (eye) and "Watch nothing" (eye-closed, not the tile's eye-off), the one whose pick the stage holds resting lit on raised-2 in foreground, from the click on; then 40px rows of 26px avatars, then "Not here" dimmed), and at its foot your own shares, each a raised unit (see Own Share), above the two share buttons side by side (a kind live from this tab leaves them, its share in the foot saying what is live). The people scroll on their own between header and foot, under a 16px fade at whichever edge has more, so a row cut there reads as more beyond it, and while you share they keep their heading and three rows (about 180px), that much kept even with fewer people (with no share of yours they keep nothing, so on a short window what is asked by the share buttons stays in view): past that it is your own shares that give way, scrolling on their own above the share buttons, which never scroll (with what is asked before a share and what happened to one, such as a share handed over, above them), under a 16px fade at whichever edge has more. When your shares at full width would leave the people fewer than five rows, or fewer than they have (the bar measures it, so a note that comes counts: both your screen and webcam at 1366x768, where at 1920x953 they stay whole unless their notes run long), each steps down inside its unit: a 112x63 thumbnail (narrow enough that "Your screen", the audio switch and Stop share a line) with, beside it, "Your screen" and the audio switch and Stop on one line and who is watching under them, wrapping to at most three lines and breaking inside a name too long for the line, about the thumbnail's height in all, its notes the unit's width under both. Units are 8px apart, and 8px before the share buttons (or what is said by them), a space that is the buttons' row's, so it never scrolls the foot; with both shares live and nothing by the buttons, the last unit's foot is where the buttons' would be. The foot keeps the first share whole down to its notes, which scroll before the people give up their floor (at 683x384, the room at 200% zoom, the people keep their heading and three rows while the notes scroll); on a window too short for even that beside the people's floor, the people give way instead, so the first share and its Stop stay in view. The rail's people, and the empty stage's choices on a short window, scroll under the same fade. A control the keyboard reaches in any of these is scrolled 20px clear of the edge, so neither it nor its focus ring sits under the fade. 316px is chosen so both share buttons fit and a single 16:9 share stays height-limited at 1920x953 (1566x881 in a 1572x913 stage area; the bar may be at most 321px under the 32px caption). The bar folds into a 64px rail of 32px avatars in 44px buttons (while a member shares, their initial turns foreground inside a 1.5px foreground ring held 2px off the circle in the colour behind it, and their tooltip and name add "sharing": "Bia · sharing", "Follow Bia, sharing"), with the share buttons stacked as icons at its foot (a live one stays, resting with no fill, its icon muted, where the bar's leaves) and your avatar under them, 12px down, holding the same You Menu, which opens to the right; `[` toggles bar and rail (while the keyboard shortcuts are on, see "You"), and the choice is stored per device; the toggle pressed from the keyboard hands the focus to the one that takes its place. Folded, the room's name stays the page's heading, unseen. Before the bar, a "Skip to the stage" link is unseen until the keyboard reaches it, then shows at the top start corner as a raised 6px-radius label in foreground with the soft drop. A watchers line cut to three lines opens whole in a tooltip on hover or on keyboard focus (it takes the focus only while cut), and Stop is described by it in full; a name cut short in a row or a list does the same. Under 40rem (a window that narrow, or the room at 400% zoom, WCAG 1.4.10) the open bar goes above the stage instead, each as tall as the window, and the page scrolls from one to the other; the folded rail stays beside the stage.

**The stage** fills the rest: an inset panel with 12px padding. Its grid is 1 column for one share, 2 for up to four, 3 for up to six, 4 beyond, or fewer where a tile would be narrower than 160px (10rem at the default font size, the room its controls need in two rows: the stage at 200% zoom, squeezed by the bar in a narrow window, or more than 20 shares at 1024x768); where even those rows would leave a picture under 160px wide, the tiles fill their columns and the grid scrolls under the edge fades. Tiles are 16:9 frames, with the picture at its own aspect inside them on the letterbox colour (a portrait window or a 4:3 webcam sits between bars; a tile never takes its picture's shape). They are sized from the whole stage (as wide as the column allows or as tall as the row allows, whichever is less, with 12px gaps and 32px of caption under each picture) and are packed together in the stage's centre; a short last row sits centred under the rows above it. With a share focused, it takes the stage alone (sized the same way, as one column and one row) and the others drop to a centred strip beneath it: pictures 96px high, 12px apart, scrolling sideways when they overflow, under a 16px fade at whichever end has more, with a picture Tab reaches scrolled 20px clear of it, as the bar’s people are.

**Plain pages** (the list of rooms alone): one centred column, 720px max, 24px side padding, 20px from the top, 40px between header and content. The header holds the mark on the left and, on the right, the owner's gear and then your avatar with the You Menu, as at the top of the bar, which open over the list as they do over the room; the rooms sit on one inset panel on the stage's tone (12px corners, 4px padding, a 1px border under forced colours), reaching 16px past the column so the names stay on the heading's line. Rows are at least 64px with 8px corners, raised under the pointer, 2px apart with a 1px raised-2 rule in the gap, inset 12px, which a row hides at its edges under the pointer or the keyboard's focus so its fill and ring are whole. A room's name leads in body-strong, and its live count ("2 shares live") sits beside it on the same line as a quiet tag (raised, 4px corners, soft label, raised-2 while its row is hovered; under forced colours plain text after a dot, status rather than a control), following a long name onto its next line, so the count is read with the room it belongs to; who is present runs under both in muted label text ("No one here" dimmed). While the list loads, three placeholder rows hold the same panel, so nothing moves when it comes.

**"You"**: in its overlay panel (see Overlay), 640px wide on the stage tone, 32px side padding (16px under 40rem, where a segmented option whose words wrap grows to hold them), 24px from the top and 32px from the foot: "You" at the headline step on the close button's line, then its sections 32px apart, each titled in body-strong over a muted line (Keyboard shortcuts, after Language, turns the room's one-key shortcuts, `[` and `S`, on or off for this device: on by default; off, the keys do nothing and no hint or `aria-keyshortcuts` names them); device rows are at least 56px, bleeding 12px past the column, and a device's label and its "last used" line wrap rather than cut, so a narrow panel or a long label still reads whole. It has no avatar of its own: its menu would lead to where you are.

**The owner page**: in its overlay panel (see Overlay) on the ground tone, at most 1280×880. On the left, a navigation 240px wide (`w-owner-nav`) with the bar's header shape (an empty 52px row where the bar has its tools, then "Owner" under it at the headline step, not a heading, since each section's name is the page's heading; no house, since closing goes back to the page under it), 40px links and the usage meter always in view at its foot; beside it the inset content panel, 8px from the panel's top, bottom and right as the stage is from the window's, with the close button (X, "Close" and the Esc key in its tooltip) 8px in from its top right, inside the content's side padding so nothing runs under it however narrow the panel, staying there as the content scrolls (content 1000px max, centred in the panel, 40px side padding; where it is under 640px wide beside the navigation, 56px at its end, so the rows, reaching 12px into the padding, end 4px short of the button). The content starts 36px down. Every section lays out the same way (`owner-page`, with the section's own `owner-columns`): on the left its name and, under it, its intro (at most 35rem wide, one line or two as it needs, with no empty line kept for a shorter one), then 24px down what there is, taking what is left; on the right a 360px side column (`--owner-side`), 48px apart, which starts beside the name, 8px down so its top is level with the name's letters, whatever the intro's length. So the side column starts at one place in all four sections and both languages, and moving between sections moves nothing; it sticks where it rests as the content scrolls, and the panel's scroll stops as far down (`scroll-pt-9`). Where the content is under 640px wide (the page at 150% zoom and up), the side column goes under the list instead, in reading order, so nothing overlaps. Every section works the same way in it: a short list on the left, one 40px line each, and in the side column the **inspector** (`Inspector.svelte`), a raised panel with 12px corners and 20px padding that holds the thing picked in full, under its name in the title step (Usage's holds its two settings instead, titled as the "You" page's sections are). People: a line per member (26px avatar, name, last visit), and the member picked: their rooms as ticks, their devices, then under a raised-2 rule "Let back in" and "Remove from graeae", whose labels wrap rather than run past a narrow card (Portuguese at 640); with nobody picked, how many members and how many are here. Invites and Rooms: "New invite" and "New room" head their lists (plus icon, muted until picked) and are picked as the section opens, so the inspector holds the form; what is made then takes its place. An invite picked shows its link, its rooms, Copy and Cancel invite; a room picked shows its address with Copy link and Rename, and who has access to it as ticks, "here" by whoever is in it. Usage: this month as a statement, then the usage budget over the reset day. Under 40rem (400% zoom, or a window that narrow) the navigation goes above the section and the panel scrolls as one; the close button then sits in the navigation's empty top row, and the content keeps 16px each side.

**Centred pages** (invite, "nothing here"): one small stack in the middle of the viewport, the large mark above. The invite page says what it is above Join, "Your invite to graeae" at the title step, its page heading. The invite is the one way in, so only the instance's refusal (its 404) turns the page to "Nothing here". Loading it with no answer (offline, a dropped connection, an error on the way such as a 5xx) shows the problem line ("Couldn’t reach graeae. Check your connection and try again.") under a "Try again" button, the stack's one filled action, which asks again; a press of Join that gets no such answer leaves Join where it was, with the same line under it. The line empties while Try again or Join asks again, so a second failure is said again as it comes back; once said, it keeps its place while empty (a hidden copy of it under the live one), so nothing moves under the focused button. The stack stays in its padded column at any width: Join's label ("Join as …") wraps as one block with the name isolated (`<bdi>`), and Join grows to hold it, so a long name never pushes it past the window (320 with a 40-character name).

**Addresses:** `/`, `/r/<room>`, `/you`, `/invite/<code>`, `/owner` (to `/owner/people`), `/owner/people|invites|rooms|usage`; anything else is the one "nothing here" page. `/you` and the owner page's addresses draw over the page under them (see Overlay), whose address their history entry keeps, so a reload keeps both; opened fresh, they draw over whatever `/` shows, a member's one room included, and their address stays.

Spacing rhythm: 2px between stacked rows, 6px inside controls and between paired buttons, 8px frame inset and row padding, 12px stage padding and tile gaps, 24px and 40px for page-level spacing.

## Elevation & Depth

Flat, layered by tone. Depth is three steps of grey: ground, the lighter inset stage, raised rows and controls. There are no borders between surfaces. The only shadow in the system is the soft drop (the `--lift` token, `shadow-lift` in classes), which lifts what floats off whatever it covers, set per theme. In dark, `0 4px 16px -4px rgb(0 0 0 / 0.5)` inside a 1px ring of white at 8%, as a shadow alone is lost on near-black and the ring keeps a float's edge over the dimmed page, a grey picture or the stage. In light, softer and in two layers, `0 1px 2px rgb(0 0 0 / 0.06), 0 4px 16px -4px rgb(0 0 0 / 0.16)`, since the dark theme's 40% drop read as a smudge on white. Everything that floats takes it: tooltips, the You Menu, the confirms, the overlay's panel, the floating screen notice, the tile's pill, "Reconnecting…" and "Click for sound". Forced colours drop shadows and fills, so every float and every inset panel (the stage, the owner content panel, an inspector, the usage strip, a sharer's note panel, the empty stage's choices and each of its rows, a share's unit at the bar's foot, the list of rooms) draws a 1px border there and nowhere else (`forced-colors:border`), and so does a filled button (primary, secondary, and the stop-tinted remove of a confirm or a device row's Forget once asked), which would otherwise be a bare label. Pictures and previews take a 1px inset edge of black at 10% in light and white at 10% in dark (`picture-edge`, drawn on a layer over the picture, so a mirrored webcam does not cover it, and under the strip's picture button and the pill, so it does not paint over the button's focus), so a picture as light or as dark as the surface around it keeps its corners; it goes in fullscreen.

### Named Rules
**The Tone Not Lines Rule.** Surfaces separate by tone, never by borders. The inset rings in the build sit on controls, not surfaces: the outline of an absent member's avatar (absence drawn as an empty circle), the eye dot's 2px cut-out ring in the colour behind it, the rail's ring around a sharing member's avatar (1.5px of foreground drawn 2px off the circle as a spread around an empty pseudo-element under the eye, since a 1.5px border floors to 1px on a 1x screen, the gap left empty, so the row's own tone shows through it at rest, hovered or followed, and the eye's cut-out sits over the ring rather than a moat of another grey around it), the edge of a field (1px), of an unticked box (1.5px) and of a watched share icon's pill, a lit shortcut or a segmented control's chosen option (1px) in dim (`--edge`), because tone alone leaves a field at 1.06 to 1.21:1 against what holds it and a control's boundary needs 3:1. These edges are shadows, which forced colours drop, so there a field, a box, a watched share icon and a lit shortcut draw a border of the same width instead, and a chosen option a 1px edge drawn just inside it on a pseudo-element (`chosen-edge`), which takes no room, so the options do not shift as the choice moves, and leaves the outline to the focus, still the 2px ring; the owner navigation's current section and the row picked in People, Invites and Rooms, told apart by the raised fill forced colours drop, draw the same edge. The borders forced colours draw on floats, panels and filled buttons (see Elevation) are the same: there only, because the system drops the tone that separates them. Inside one surface, a 1px raised-2 rule may divide what is read in order, never one surface from another: the lines of the Usage statement, the inspector's actions from what they act on, the You Menu's appearance from the way to "You", the rooms on the list of rooms, and the empty stage's "Watch everything" from the shares above it.

## Shapes

Everything is rounded; nothing is square. Controls, rows, inputs and tooltips take 6px; share pictures, own-share previews, the empty stage's rows, a room on the list of rooms and the tile's pill 8px; the stage, the owner content panel, an owner section's inspector, and the panels holding 8px rows or a preview 4px in (the empty stage's choices, the list of rooms, a share's unit at the bar's foot) 12px; skeleton bars and the segmented control's inner options 4px; avatars, the eye dot, the mark's dots and the usage track are full circles or pills. **Nested corners are concentric:** a surface holding another a few pixels in takes the inner radius plus that inset, so the gap between the two curves is even: the owner page's panel 20px around its 12px content panel 8px in, the You Menu 10px around its 6px items 4px in, the tile's pill 8px around its 6px buttons 2px in, a segmented track 6px around its 4px options 2px in, and the empty stage's choices, the list of rooms and a share's unit at the bar's foot 12px around their 8px rows or preview 4px in. Where the inset is wider than about 8px (the stage's 12px around its 8px pictures), or uneven, the tokens hold as they are, and so does the tile's pill in its picture's corner (8px in, 4px in the strip): its 8px is set by the 6px buttons inside it, and pinning it into the corner would put its controls on the picture's edge. Icons are Lucide line icons at 18px (16px in the 28px icon buttons: a row's share icons, the watch shortcuts, the own share's audio switch, a note's close; 28px on an empty picture; on the empty stage's rows 18px leading, in the avatar's place, and 16px at a share's end), their strokes drawn at a fixed width whatever their size, zoom or screen density (`vector-effect: non-scaling-stroke`): 1.5px beside regular text and alone in an icon button, 2px beside a medium label (a labelled button, a navigation row, the empty stage's choices, the usage strip's "Usage" link), so an icon weighs what the words beside it weigh. A scaled stroke drew a 28px icon twice as heavy as a 14px one. A labelled button with a leading icon keeps 2px less padding on the icon's side, as the blank inside an icon's box reads as padding.

## Components

### Buttons
Quiet and literal; one filled button per surface.
- **Shape:** gently rounded (6px); heights 28 / 32 / 36 / 44px.
- **Primary:** near-white fill with near-black text in dark (inverted in light), 36px high, 12px side padding, at 88% on hover. In the room it is Share screen, its key S in its tooltip as on the rail (while this tab's screen is live it leaves the bar, the share in the foot saying what is live, and "Share webcam" alone stays, secondary; the rail keeps it as an icon resting with no fill); on the invite page it is Join.
- **Secondary:** raised grey with soft text; raised-2 and foreground text on hover. Where it rests on raised-2 (inside the inspector, the foot panel's action, You's Copy), it hovers to raised-2-hover.
- **Ghost:** muted text with no fill; raised fill and foreground text on hover, raised-2 where the surface under it is already raised (the inspector, a confirm, the tile's pill, a share's unit at the bar's foot with its notes, the foot panel). Used for icon buttons, the watch shortcuts among them, and quiet actions such as Cancel. A ghost resting lit on raised-2 (a lit shortcut, a watched share icon, "Hear only" while on) hovers to raised-2-hover.
- **Destructive:** the `destructive` variant rests as a ghost button (Stop adds a fill to rest as a secondary: raised-2, on its share's raised unit, dimmed to 40% while the share stops, with an edge under forced colours; on hover its tint replaces that fill, over the unit's raised) and turns stop-red on hover: 14% stop tint behind stop text, 22% when pressed. Stop and Forget. In a confirm whose one job is to remove (the removal modal, and Forget once a device row asks "Keep" or "Forget" before forgetting a device), the destructive action rests in the stop tint instead (14% behind stop text, 22% on hover), with a ghost Cancel beside it holding the focus.
- **Focus / Disabled:** a 2px outline in the dim grey (`--ring`), offset 2px; rows, list entries, segmented options and fields draw it at their edge (offset 0), and the strip's whole-picture button 2px inside it, as the picture fills its frame, with a 2px letterbox band inside the outline so that one of its two tones holds against any picture (`Highlight` under forced colours). It is an outline, never a shadow, so forced colours keep it in the system's focus colour. A heading or the stage that takes the focus after a move or the skip link shows none: they are not controls. Disabled at 40% opacity; a button that turns off while it may hold the focus (Save, Create, Join, Forget and its Keep while a device is forgotten, a share button while starting, and on the rail and the empty stage while live, Stop while stopping) stays focusable and under the pointer (`aria-disabled`, its press ignored, and no hover fill or colour), so the focus is not dropped and its tooltip still opens. Off or starting, it dims what it shows but never its focus ring, which stays whole at 3:1 (`dim-off`): the primary button's fill dims to 40% under words kept whole (at 40% over a 40% fill they would fade twice), and any other's fill, words and icons dim to 40%; under forced colours, which force the text's colour, its words, icons and edge turn GrayText instead (a focused button's edge takes the system's focus colour, beside its ring). The empty stage's rows dim the same way while starting, their contents at 40% (they have no fill at rest); under forced colours their contents and edge turn GrayText, as an off button's do. Live, a share button on the rail or a row on the empty stage is not dimmed: it states what is live, in muted text with no fill (ButtonText under forced colours). The bar's share button leaves once its share is live, and the keyboard's focus on it goes on to that share's Stop, never to the page (after a click the focus is let go, as a click anywhere lets it go, never parked on Stop); Stop pressed from the keyboard ends the share and hands the focus back to the share button that returns. What a press did is said to a screen reader in a hidden status line ("Link copied", "Saved"), as a label that changes on the focused button is not reliably read; the owner Rooms section's icon-only "Copy link" keeps its name.
- **A label that holds a name:** a confirm's action ("Remove …", "Raise to …"), Join and the inspector's actions wrap their words onto more lines (anywhere, for a name with no spaces) and the button grows to hold them from its height up, rather than cutting the name or running past its card. That growth is `h-auto` over the height token (`h-control`), which works because `cn()` knows the app's own tokens: `merge.ts` extends tailwind-merge with the spacing, container, text, radius, shadow and easing names of `@theme` in `app.css` (`themeTokens`), so a later class replaces the token it conflicts with. A token added to `@theme` is added there too.
- **Icon buttons:** 32px ghost buttons with 6px corners holding an 18px icon, always named by a tooltip that shows the key when one exists.

### Inputs / Fields
- **Style:** raised fill inside a 1px dim edge (`--edge`), 6px radius, 36px high, 10px side padding, muted placeholder. Inside the inspector the fill is raised-2.
- **Focus:** fill steps to raised-2 (raised-2-hover inside the inspector) and the dim outline appears around the edge.
- **Error / Disabled:** invalid, the edge and a 2px outline outside it turn stop red, and the line under the field says what it needs ("Give the room a name.", "Type their name.", "Pick at least one room."), tied to it as its description. A create button stays pressable while its form is incomplete: a press says what is missing and puts the focus in the first field it names. 40% opacity when disabled.
- **Problems:** a line that says what went wrong or what a form still needs (the lines above; "Couldn’t save your name. Try again."; a share that failed to start) is a label in soft text after a 14px circle-alert in foreground (an icon about the height of its 12px words) (`Problem.svelte`), so it differs from a hint, muted with no icon, by its shape rather than by red, which stays for removing and for the invalid field's edge. A warning that something will happen (watching stops, a member still stopping, the usage strip) keeps its amber icon.
- **Forced colours:** the edge is a shadow, which forced colours drop, so there a field draws a 1px border and a box a 1.5px one; neither shows otherwise.
- **Ticks:** an 18px raised-2 box with 4px corners inside a 1.5px dim edge; ticked, it fills with the foreground and shows the check in ground.

### Navigation
Rows, not tabs: 40px, 6px radius, icon and label in body-strong. Rest in muted text; hovered or current takes the raised fill and foreground text. The segmented controls on "You" (Appearance: Dark / Light / Match system; Language: Match browser / English / Português (Brasil); Keyboard shortcuts: On / Off) are raised tracks with 4px-radius options, the chosen one on raised-2 inside a 1px dim edge (`--edge`, 3.94:1 or more against both; under forced colours a 1px edge drawn inside it, which takes no room and leaves the 2px focus ring whole), since raised-2 on raised is 1.13:1, one stop in the tab order with arrow keys moving the choice.

### Person Row (signature)
A 40px row: a 26px grey avatar with the initial, the name, and a ghost icon for each live share, 2px apart. Clicking the name follows the member: the row takes the raised fill and an eye dot lights on the avatar (scales in over 220ms; under reduced motion it fades in where it is). Each share icon watches one share: faint at rest; while watched, the eye colour on a raised-2 pill inside a 1px dim edge (the lit watch shortcut's), so watching is not told by colour alone: the edge holds 3:1 against the pill and against the row at rest, hovered or followed, and beside a share not watched, which hovers to raised-2 with no edge (under forced colours, which drop the pill and its edge, a border draws it, as on the lit shortcut); from the click on, however long the picture takes to arrive. A double-click on it counts as one click. Your own row opens "You" over the room, with a dim "· you", so the room keeps its shares and watching under it. Members not here are dimmed, their avatar an empty outlined circle, with nothing to click. **Reconnecting:** after about 10 seconds of silence a member with no device left in the room gets a dim "· reconnecting" after the name and an avatar that breathes slowly between full and 40% opacity (still at 55% under reduced motion); a share whose sending device is the silent one keeps its icon whole (glyph, pill and edge at full strength) and gets a 5px soft dot in the icon's top-right corner that breathes between full and 65% opacity (where it still holds 3:1, as it can be the only sign) and stays solid under reduced motion, with ", reconnecting" in its name and tooltip, even while another device of the member keeps the name unmarked. No colour: the eye means watching and amber a warning. Under forced colours, which drop an avatar's fill and every ring, the circle is a 1px line in the text colour (GrayText for a member not here), a sharing member's on the rail adds a 1.5px line 2px outside it, and the eye keeps its fill in the system's highlight, laid on the canvas (the highlight can be translucent, and the lines under the dot must not show through it) and cut out of it; the follow also reaches the text, as the row and the rail's button are pressed.

### Stage Tile (signature)
A 16:9 frame with 8px corners, the picture at its own aspect inside it on the letterbox colour (`object-contain`, so a portrait window or a 4:3 webcam sits between bars), and a caption beneath (name in soft body-strong, kind in a dim label; a screen share with no sound reads "screen · video only"; where the caption is narrow "video only" or "muted" gives way first, then the name, whole in its tooltip, and the kind stays, so two shares of one member still tell apart). Tiles arrive by fading in from 98.5% scale over 240ms (`arrive-grow`, only fading under reduced motion), at the click that chose the share; a tile that only moves (to the focus, back to the grid, into the strip, or as a focused share leaves) comes up in its new place as it was, with no arrival. Until the first frame of its picture the tile is the bare letterbox with the loading mark in its middle, held back as every loading state is, so a share that arrives within 300ms of the click shows no mark. A click that lets a share go takes its tile off at once. On hover (fading in over 150ms), on keyboard focus (at once, so the ring Tab draws is never faint) or always on a touch screen, an opaque raised pill with 8px corners, 2px padding and the soft drop sits in the picture's top-right corner, so its controls read over any picture, with 32px ghost icon buttons (raised-2 under the pointer): Focus (layout-panel-top; "Show watched shares", layout-grid, on the focused share), Fullscreen (maximize / minimize) and Stop watching (eye-off). A share with screen audio leads the pill with what you hear of it: a mute button whose speaker shows the volume (volume-2 from half up, volume-1 below, volume at nought, volume-off in dim grey while muted), a 72px volume control (a 4px pill track in the track grey inside a 1px dim edge (`--edge`, as the track alone is about 1.5:1 on the pill), filled in soft up to the volume, a 14px foreground knob that grows slightly under the pointer, both dim while muted, which still reads over a bright picture; 48px on a picture narrower than 400px; on one narrower than 240px, two side by side at 200% zoom, the volume and the quality choice go as in the strip, and the rest wrap from the end, so nothing runs off the picture; under forced colours it draws in the system's colours, its focus ring in Highlight), and, while another watched share has sound too, "Hear only" (headphones), which sits on raised-2 in foreground inside the 1px dim edge a chosen segment takes (and its forced-colours edge) while it is the one share heard and then reads "Hear every share again". A muted share's caption reads "screen · muted". Every share with sound plays at once and nothing is turned down by itself. The volume is the member's, kept on the device; mute is never kept. When the browser refuses sound on a page nobody has clicked (a reload that brings the stage back), the picture plays without it and a "Click for sound" pill (raised, 32px, soft label, volume-off, the tooltip's soft drop; an icon alone in the strip) sits on its bottom-left corner, arriving as the screen notice does in the bar's foot (180ms, rising 4px), until the first click or key press anywhere lets the sound in. Next comes, for a share that goes out at two qualities (a Chromium screen share, while two qualities are switched on; off since build ticket 17), the quality choice: "Auto", "1080p" and "720p" as a segmented control of 32px text options in 13px labels with tabular figures, the chosen one on raised-2 with foreground text inside the 1px dim edge "You"'s segmented controls take, the others muted, one stop in the tab order with the arrow keys moving the choice; it starts at Auto. While such a share arrives at 720p its caption ends with a small mark, "720p" in a 12px label on a raised 4px-radius tag, fading in over 180ms. A share with one quality (a Firefox screen share, a webcam) has neither. In the strip the whole picture is a button that focuses it, with a 6% foreground wash on hover, and the pill shrinks to 28px buttons without Focus, the quality choice, the volume or "Hear only" (mute and the mark stay). A double-click on any picture toggles fullscreen, where the picture fills the screen on the letterbox with square corners. The empty stage is described under its own heading below. **Reconnecting…:** when the room's own connection has been lost for about 3 seconds, the stage keeps playing and a raised pill (32px high, 6px corners, the tooltip's soft drop) sits at its top centre with the small loading mark and "Reconnecting…" in a soft label; it arrives in 180ms, settling 4px down from above as things at the top of the stage do, and goes once the room is back. While it shows, the empty stage keeps 40px clear above and below what it holds (still centred where there is room), and a grid that scrolls starts 40px down, so the note covers nothing of either until the grid is scrolled. **The usage budget:** from 80% for the owner and 95% for everyone, a strip at least 36px high runs across the stage's top, above the shares, which make room for it, wrapping when needed: an amber circled "!" (circle-alert, 14px), "Usage is past 95% of this month’s usage budget." in soft, at 95% "Watching stops for everyone when it runs out." in muted, and for the owner a ghost "Usage" link with a chevron (chevron-right, 14px) at its right; amber at 8% fills it, 8px corners, arriving in 180ms, settling 4px down from above. Once the budget is used up the empty stage says "This month’s usage budget is used up." with who can raise it, and the owner gets a secondary "Raise it in Usage".

### The Empty Stage
The stage before you watch anything, which is how every tab opens: a heading at the title step in foreground, one muted line under it, then the choices (`StageChoice.svelte`) as 40px rows on one raised panel, in the bar's row grammar. The panel is 22rem wide, never wider than the stage holding it, with 12px corners, 4px padding and a 1px border under forced colours; its rows have 8px corners, 6px by 10px padding and 10px between what they hold, rest with no fill in soft text and take raised-2 and foreground under the pointer (a sharer's avatar then steps back to raised, to stay a circle). Rows sit 4px apart, so a row's focus ring, drawn at its edge, keeps clear of the next; under forced colours, which drop the panel's tone, each row draws a 1px edge of its own inside its ring. Where the stage is too small for the panel, as at 200% zoom, it scrolls inside the stage from its top.
- **No one else sharing:** "No one is sharing yet." ("Only you are sharing." while a share of yours is live), "Share your screen or webcam, and whoever is here can watch it.", and two rows, Share screen and Share webcam, each an 18px icon in the avatar's place before its label. They are the bar's buttons in another place: the same names and states ("Starting…", what it shows dimmed to 40% as the bar's button is then, then "Screen live" or "Webcam live", resting with no fill in muted text, not dimmed, where the bar's button leaves), the same flow and click counts, and Share screen's S in its tooltip, which opens above it, clear of Share webcam, into 12px more space above this panel than the shares' panel has, so it is clear of the hint too. Rows, not filled buttons, so the bar's Share screen stays the room's one filled button. What a press asks first, the screen notice or the hand-over offer, opens under the panel.
- **Shares live:** "You’re not watching anything yet.", "Pick a share to watch it, or watch everything.", a row for each share others have live (the sharer's avatar, the name in body-strong, " · screen" after it in a muted label, the share's 16px icon in muted at the row's end), named "Watch Bia, screen", its visible words after "Watch" so a voice-control user can say what they see. A sharer's rows sit together, 4px apart, with 8px between sharers, in the order of the list (by name, a screen before a webcam). Then, under a 1px raised-2 rule inset 10px, "Watch everything" (eye) is the panel's last row, part of the same list. A row watches that one share, as the row's icon in the bar does. The stage offers no sharing here: the bar has it.
- **Following a member who shares nothing:** says so instead, as the heading over a muted line. **The usage budget used up:** see the usage budget above; its line leads as the heading too. Every state of the empty stage leads with its heading, so a screen reader can find it.

### Own Share
Each of your live shares at the foot of the bar is one raised unit (`OwnShare.svelte`): 12px corners around its 16:9 preview's 8px, 4px in, and under the preview its caption, starting 10px in, under the preview's corner: what it is in soft body-strong ("Your screen", "Your webcam", so it is named in words where forced colours wash the picture out), "Bia and Caio watching" under it in a muted label (names in soft), and at the line's end a small Stop resting on raised-2 (its dimmed fill kept while stopping), which the keyboard reaches with who is watching as its description. Under forced colours the unit draws a 1px border, so a share and its notes stay one thing. A screen sits at its own aspect on the letterbox colour (`object-contain`), so a portrait window or an ultrawide screen shows all of what is shared; a webcam fills the preview (`object-cover`), mirrored as a mirror would show you. A screen share with sound has a 28px audio switch beside Stop (volume-2 while on; volume-off in dim grey while off), raised-2 under the pointer, as raised would not show on the unit. A screen share that ended up with no sound has one muted label line under the caption: "Video only. No one hears this share."

**Notes to the sharer** sit inside the same unit, under the caption, seen by the sharer alone and driven by the share's statistics, as label lines 4px apart. A note the sharer may dismiss (capture stuck at 48 fps; an upload that cannot carry 1080p, naming the 720p or 720p-and-30-fps it goes out at) is a line of soft label text with a 28px ghost close button (x) at its end, raised-2 under the pointer; a close pressed from the keyboard hands the focus to the share's Stop. A dismissed note comes back only if it goes away by itself and later holds again. The note on the upload is switched off with the step-down (ticket 18), and stays built behind the switch. A quiet note (encoded in software) is a muted label line like "Video only", with nothing to dismiss. No colour: these are not warnings in amber, and never block anything. Each arrives in 180ms, rising 4px, as the screen notice does, and is read out politely to a screen reader.

### Screen Notice
The first-time notice before the browser's picker, shown once per device. Not a modal: a raised panel with 8px corners and 12px padding above the share buttons in the bar's foot, or floating beside the folded rail (as wide as the bar's inside, 300px, lifted with the tooltip's soft drop). Pressed on the empty stage, it floats instead 12px under the stage's choices, centred, the same width and drop, so it opens where the click was and moves nothing. "Before you pick" in body-strong, one line of soft body text, then a ghost Cancel and a secondary "Choose what to share" on raised-2, which takes the keyboard's focus. Escape closes it. It arrives in 180ms, rising 4px in the bar's foot and beside the rail, and on the stage settling 4px down, away from the choices above it; it goes at once. While this tab sends a screen share, the bar's "Share screen" leaves, as "Share webcam" does, its share in the foot saying what is live; on the rail and the empty stage it reads "Screen live" and is off, resting as "Webcam live" does (no fill, muted text, not dimmed), since it states what is live rather than offering an action.

### Hand-over Offer
Pressing "Share screen" or "Share webcam" while that kind of yours is live from another tab or device (one of each per member) does not share at once: the same panel as the screen notice (`FootPanel.svelte`) asks first, in the same place (under the empty stage's choices when one of those was pressed). "Your screen is already live" (or webcam) in body-strong, "It’s live from another tab or device. Stop it there and share from here?" in soft body, then a ghost Cancel and a secondary "Share from here", which takes the keyboard's focus. Going on hands the share over: a screen share then goes to the picker as usual, with the first-time notice if it is due. The panel goes by itself if the other share ends meanwhile. Whoever watches in the same room keeps the share on their stage after a short gap; nothing on their side says so. On the tab that lost the share, its preview goes and a dismissible note takes its place at the foot (the sharer's note panel: raised, 8px corners, soft label, a 28px close): "Now sharing from your other device." It goes when dismissed or when that tab shares again. No colour: a hand-over is not a warning.

### Tooltip
Raised-2 fill, foreground label text, 6px radius, 4px 8px padding, the soft drop shadow, a 400ms delay; holds the label and its key hint. It fades in and out over 100ms, but one that closes because another opened (a quick Tab or pointer along a row of controls) goes at once, so only one ever shows. A closing tooltip takes no pointer, so what is under it is pointed at already (an `!important` rule, as bits-ui sets `pointer-events: auto` on it inline). It is at most 320px wide and never wider than the room the window leaves it beside its control, less 8px, and wraps its words, anywhere for a name with no spaces, as one block: on the rail a long name and its tags ("· sharing · reconnecting") wrap together, the key hint never squeezed.

### You Menu
Your own avatar as a menu, the one way to "You" besides your own row: in the bar's header (26px avatar in a 32px button), at the rail's foot (32px in 44px) and on the list of rooms, the same for the owner and a member, named "You" by its tooltip. Open, its button takes the raised fill, and a 224px raised panel with 10px corners (its 6px items 4px in), 4px padding and the soft drop opens 6px off it, aligned to its end: your avatar and name in body-strong over a dim "Owner" or "Member", then "You" (user-round), then under a 1px raised-2 rule a dim "Appearance" over Dark / Light / Match system, the chosen one ticked; picking one applies it at once and leaves the menu open. It grows in from 97% at its button over 180ms (`arrive-pop`) and goes at once, the focus going back to the button, or on to "You", at the press. Language and the keyboard shortcuts are on "You" alone. Items are at least 32px, soft, 6px corners, and take raised-2 and foreground under the pointer or keys. The owner page is not in it: the owner's gear stays beside it, one click.

### Overlay
The frame the owner page and "You" open in (`Overlay.svelte`), over the page they were opened from, the room or the list of rooms, which stays as it was under it: a room keeps its shares, watching and sound, and its keys do nothing until it closes. The page under is dimmed by the letterbox colour at 60% across the whole window, and is inert. The dim is the same 60% in light mode: it takes the white page under to `#6d6d6d` against the panel's `#f4f4f5`, so the panel stands out more there than in dark mode, where the page under goes from `#111113` to `#09090b` and the soft drop does the rest. A stronger dim would only hide more of the room you are still in. The panel sits centred over it, at least 32px from the window's edges (8px in a window under 40rem, or at 400% zoom), with the soft drop: the owner page's at most 1280×880 on the ground tone with 20px corners, holding its own inset content panel (12px, 8px in); "You"'s 640px wide on the stage tone with 12px corners, as tall as what it holds up to the window, scrolling inside. It is a modal dialog named "Owner" or "You"; focus moves into it, and back to what opened it as it closes (the You Menu's button when it was opened from the menu). It appears only once the page in it is whole, as any move does: the dim fades in over 180ms and the panel scales in from 98.5% with its opacity over 220ms, both easing out (`cubic-bezier(0.16, 1, 0.3, 1)`), and under reduced motion both only fade, over the same times. The confirms (removing a member or a room, raising the usage budget) arrive the same way and go at once, stay 24px inside the window on every side, and on a short window keep their title and both buttons whole while what the action means scrolls between them (a member in twelve rooms at 683×384 or 320×568). While it has more than shows, what it means is a stop in the tab order before Cancel (it holds nothing else the keyboard could reach), so Tab, the arrow keys, Page Down and End read it; inset 12px with its text still 20px in, it draws the focus ring then, its fade dropped while it does, as the fade would cut the ring, and it is no stop once it all fits. It keeps four lines (or all of it, when that is less than a line more) however short the window: on one too short for that, the title and the buttons (400% zoom, 342×192), all of it scrolls inside the panel, which stays whole and opaque round it (its tone, corners, shadow and forced-colours border), opening scrolled only as far as shows the focused Cancel whole; each control Tab reaches comes whole into view with its ring, clear of the 16px fade at an edge with more beyond it (`scroll-fade`, on what scrolls, so the page under never shows through), and after a resize the focused control comes back into view if the resize cut it off, though not if it was scrolled away on purpose (Home, a wheel). Cancel and the action sit side by side while the action's label fits on one line beside Cancel; past that (a long name on a narrow window, Portuguese at 400%), they stack, Cancel above, each the row's whole width, the label wrapping across it. From the press of their action to their going they keep saying what they asked, while what they name changes under them. It closes at once on Escape (a confirm or a menu open inside it closes first), on the close button, on a click on the dim, and on Back; closing goes back past every move made in it at once, so Back from the page under never opens it again and Forward does.

### Usage Meter
A 4px pill track in the track grey with "Usage" and "x of y" above in labels; the fill is soft, amber from 80% and red from 95%. In the navigation it reads under 10 GB to a tenth ("0.4 GB"), whole above. The owner page's Usage section gives the same track full width under "This month" (a muted label, like the owner page's list headings, with the month's first and last day in dim), with a dashed stretch in soft, or amber when the projection passes the budget (4px dashes, 3px of track between) running on to the projected figure past a 2px gap of track where the fill ends, so the month so far, where it is heading and what is left differ by shape, each in full colour against the track, and a 2px foreground tick 16px tall across the track at today, as far along it as the month is gone, so a fill short of the tick is a budget that lasts. Under forced colours, which would drop the track and the fill, both meters keep them in the system's colours: the track in the canvas inside a 1px text-colour line, the fill, the dashes and the tick in the text colour (the tick cut out of the canvas), so the month, its projection and today still read by shape. When a figure changes (a new budget, the figures every 15 seconds), the fill and the dashed stretch slide to it over 300ms, easing out, in the navigation's meter too; under reduced motion they jump. Under it, in a muted label, "41% of the usage budget used, on day 19 of 30." Beneath, the month as a statement: lines at least 56px split by raised-2 rules, a muted name on the left and a soft tabular value on the right. "Used so far" leads, its name in body-strong and its value in foreground at the title step. Then "Projected by the month’s end" (amber once it passes the budget), "Usage budget", "Included by Cloudflare" (1,000 GB, muted), "Cost so far" and "Projected cost" (what is past the 1,000 GB at $0.05 per GB, the projection capped at the budget, where watching stops), and "Next reset". The two settings in the inspector beside it, "Usage budget" and "Reset day", are titled in body-strong foreground as the "You" page's sections are, each over its muted field label. At the inspector's top, the usage budget: a 112px right-aligned number field ("GB a month") with a secondary Save and its dollar equivalent under them in soft tabular figures, as the next reset is under the reset day ("$0.00 a month", "Up to $50.00 a month": $0.05 per GB past 1,000), an amber line when the typed budget is no more than is used ("watching stops for everyone once it is saved"), and a dim line of help. Raising it opens a confirm like the removal one, titled "Raise the usage budget to 2,000 GB?", that names the most it can add a month in foreground medium, with Cancel and the one filled "Raise to 2,000 GB"; lowering saves at once. Under the usage budget, the reset day: a 64px centred number field with a secondary Save, "Next reset 1 December, at midnight UTC." in soft, and a dim line of help.

### The Mark and the Loading Slot
Three circles, the outer two in mark-dot grey and the middle in the eye (7px dots with 5px gaps; 5px/3px small; 14px/11px large). As the loader it passes the lit dot along, each dot holding the eye for a third of a 1.2s loop. Under forced colours, which would drop its fills, the outer dots take the text colour and the lit one the highlight, so the mark, the loader and the "Reconnecting…" pill's mark stay. `Loading.svelte` is the one loading slot in the app; the owner's friend's eye-passing animation replaces the mark there and the app draws no version of its own. The mark and every skeleton placeholder are held back (`src/app/lib/hold-back.ts`): out of sight for the first 300ms of the person's move, then fading in over 250ms, easing in (under reduced motion too, as a fade moves nothing), so a short wait shows nothing rather than a flash. A new placeholder takes `{@attach heldBack}` too. Pages appear whole: a move keeps the page on screen until the next one has its data, then swaps it in one frame (`src/app/lib/swap.svelte.ts`, for pages and the owner page's sections). Past the hold-back the next page shows anyway, its placeholders fading in. A new page says what it waits for with `holdUntil`, and sets the tab's title with `PageTitle`, which waits for the page to be on screen. The favicon and the README icon are the same bare three dots with no tile behind them; there the outer dots are the dark muted-text grey (`#9a9aa1`) and the middle the dark eye (`#62d2de`), since mark-dot grey would vanish on a dark browser tab; under a light system (`prefers-color-scheme: light` inside the SVG) the outer dots take the light faint grey (`#7a7a81`) and the middle the light eye (`#00717d`), since the dark eye is 1.78:1 on a white tab.

## Do's and Don'ts

### Do:
- **Do** keep every surface and every word grey; let the shares carry the colour.
- **Do** use the eye only for what is being watched and the member being followed.
- **Do** separate surfaces by tone: ground, inset stage (12px radius), raised rows and controls.
- **Do** keep one filled button per surface.
- **Do** read colours from the semantic tokens so a new theme is one block under its own selector.
- **Do** name every icon-only button with a tooltip, including its key when it has one, and show a labelled button's key in its tooltip too, never beside its label.
- **Do** keep only the fade of what arrives under reduced motion: nothing moves, grows or loops (The Arrival Rule).
- **Do** use glossary terms only, plain labels ("Forget", "Let back in", "Nothing here"), and no exclamation marks.

### Don't:
- **Don't** use the eye colour for buttons, links, focus, selection or decoration.
- **Don't** use red for anything but ending or removing, or amber for anything but a warning.
- **Don't** draw borders between surfaces.
- **Don't** use square corners or squarish shapes.
- **Don't** add decorative drawings that do no job.
- **Don't** use cursive or novelty type, or any face besides Geist and Geist Mono.
- **Don't** show a day of the week anywhere.
- **Don't** draw a loading animation of your own; use `Loading.svelte`.
