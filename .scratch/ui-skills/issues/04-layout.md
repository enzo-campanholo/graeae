# Layout: grouping, alignment, reading order

Type: task
Status: resolved
Blocked by: 03
Spec: ../spec.md

Skill: `better-layout` (`~/.claude/skills/better-layout/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p4-layout`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

Grouping, alignment, spacing rhythm, reading order, how each surface holds when resized and when pt-BR's longer strings fill it, against the skill. Take the layout findings from ticket 00's map.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments

### Carried from 03

- Switching owner sections moves the inspector: a two-line section intro (pt-BR People, 94 characters, wrapped at the 35rem measure) starts the inspector 22px lower than a one-line one (Usage). Sol (round 2) wants the measure dropped; the measure stays, so fix it in the layout (for example, the inspector aligned to a fixed line, not to the intro's end).

### Handoff (worker, 04)

Commit: see `git log` on `feat/ui-skills` ("UI skills 04: ..."). Captures: `p4-layout` against `p3-typography-r3`.

**What changed, by area**

- **Owner page, the carried inspector shift (`pages/Owner.svelte`, `owner/Inspector.svelte`)**: each section's intro keeps two lines (`min-h-[2lh]`, the 35rem measure kept), which pt-BR People's takes, so the list and the inspector start on one line in every section and both languages (y 196 at 1366x768 in `owner--pt-BR-people-member` and `owner--pt-BR-usage`). The heading-to-columns gap went from 32px to 24px so the reserved line costs little. The content now starts 52px down (`pt-header`), so the section's name sits on the line "Owner" sits on (it was 16px above it) and the sticky close button is centred in its own clear 52px band. `<main>` has `scroll-pt-header`, and the inspector sticks at `top-header`, not under the bare X (M32's "room kept clear for it").
- **Room bar with two own shares on a short window (M31, `room/OwnShare.svelte`, `room/Bar.svelte`, `pages/Room.svelte`)**: under 800px tall with screen and webcam both live, each share is a row: a 160x90 thumbnail with who is watching beside it (wrapping, at most three lines, full text in its title) and the audio switch and Stop at the row's bottom end; its notes run the bar's width beneath. The figcaption takes both columns as a subgrid so the notes stay inside it. The 112px-high thumbnails with about 100px empty beside them are gone. The people list keeps a floor of its heading and three rows (`min-h`, about 180px). Past that, the own shares give way: they scroll in their own region above the share buttons. The buttons, the screen notice or hand-over offer, "handed over" and the failure line moved into a new `actions` snippet that never scrolls. At 1366x768 all five people now show beside both shares with notes open (`room--sharer`, `room--sharer-notes`). The sample room passes `paired` too. Nothing changes at 1080p.
- **The foot's fade (`room/Bar.svelte`)**: the foot fades 16px only at an edge it can scroll past. This is static `mask-image` classes toggled by a ResizeObserver on the scroller and its content, plus a scroll listener. My first version used a scroll-driven CSS animation (`animation-timeline: scroll(self)`). Such an animation never finishes, so `document.getAnimations()` kept it running forever, and the `settled` helpers in `moves.spec.ts` and `stage.spec.ts` timed out (4 failures in my first run). Per the orchestrator, the fix is in the app: there is no animation now. Neither `settled` helper was changed; both still wait for every animation they waited for before.
- **Scroll containment (M32)**: `overscroll-contain` on the You panel (`Overlay.svelte`), the owner `<main>`, the bar's people, the rail's list, the new foot scroller, and `overscroll-x-contain` on the stage strip, so scrolling past one no longer scrolls the room beneath.
- **Usage budget row (M33, `owner/Usage.svelte`)**: the dollar equivalent ("Up to $50.00 a month") moved from beside Save to the first line under the field. That is where "Next reset …" sits under Reset day, so the two settings now share one layout, and it no longer breaks "month" onto its own line (`owner--raise-confirm`). It keeps its id, `aria-describedby` and `aria-live`.
- **Rail (M34, `room/Rail.svelte`)**: the list has the bar's 16px bottom fade, `pb-4` so the last avatar scrolls clear, and `overscroll-contain`.
- **Logical properties (cheap RTL readiness, no RTL mode)**: start/end in place of left/right where it was free: `pe-2` on the room and owner frames, the owner X's `pe-2.5`, SharerNote, StageTile's pill (`inset-e-*`, `me-1`), WatchedPicture's sound pill (`inset-s-2`), FootPanel (`text-start`, the rail panel's `inset-s-[…]`), BudgetStrip, PeopleHeading, PersonRow (paddings, `-ms-1` tags, `text-start`, the reconnecting dot's `inset-inline-end`), ShareAudio, Avatar's eye badge, PlainPage's back link, You, owner People, Invites and Rooms (`text-start`, `ms-*`), and Usage (meter fill, projection and today tick on `inset-inline-start`, the field `text-end`). Left alone on purpose: centring (`left-1/2 -translate-x-1/2`), the stage strip's symmetric mask, the volume slider's fill gradient and SampleScene's drawings. ConfirmDialog's width is `min(440px, 100% - 48px)` instead of `100vw`, so a scrollbar is never counted.
- **Tests**: `moves.spec.ts`'s "every owner section puts its side column at the same place" now compares `y` too, and runs in English and pt-BR (it compared only `x` and width, which is how the 22px shift got through).
- **Docs**: DESIGN.md's room paragraph (people floor, scrolling own shares, fixed buttons, the 160x90 row, the rail's fade), owner page (52px band, scroll padding, two-line intro) and Usage (cost under the field). `.impeccable/design.json` and `surfaces/src-app.md` hold nothing at this level.

**Map findings**

- M31: fixed as above, with a third route beside the map's two (side by side at half width, or a one-line row). Half width left about 140px per caption for watchers, sound and Stop. A one-line row lost the picture, which is how the sharer checks what goes out.
- M32: fixed (five scrollers plus the new foot; scroll padding and a clear band for the X).
- M33: fixed.
- M34: fixed.

**Skill findings not fixed, and why**

- No RTL mode, mirrored icons or `dir` handling: graeae ships no RTL locale (ticket scope).
- Container queries for the bar and inspector: both have fixed widths (316px, 360px), so the only responsive axis that matters is window height, which M31's media query covers.
- Changes forced outside layout: none to colour, copy or type. The new `actions` snippet moves the hand-over note and failure line out of the scroll. Their markup and live regions are unchanged.

**Direction changes**

- None. These are layout changes within DESIGN.md's identity.

**Not verified**

- The foot's fade on a foot that actually overflows: no captured state has enough notes to overflow it at 1366x768, and screenshots cannot scroll. The masks are static classes, measured on resize and scroll.
- A long pt-BR watchers line ("Bia, Caio e mais 3 assistindo") in the 128px caption column: it wraps and clamps at three lines by construction, but has no capture.

**Verification**

- `pnpm typecheck`: wrangler types up to date, `tsc -b` 0 errors, `svelte-check --fail-on-warnings` 0 errors, 0 warnings. `pnpm lint`: clean.
- `pnpm test` (clean run after the fade fix): 40/40 Vitest files (591/591 tests), 86/86 Playwright browser tests.
- `pnpm perf`: 1/1 passed, 20/20 moves ok, no loading flashes.
- `GRAEAE_CAPTURE=p4-layout GRAEAE_CAPTURE_AGAINST=p3-typography-r3 pnpm capture`: 5/5 passed, 244 PNGs. Inspected `room--sharer` and `room--sharer-notes` (1366 dark and light, 1920 light), `owner--pt-BR-people-member`, `owner--pt-BR-usage`, `owner--usage-past-80` (light 1366), `owner--raise-confirm` (1920), `room--rail`, `room--sample-one` and `you--owner`. The byte-level differences in the room captures are behind the stage (the bar's foot is now its own scroller), and the pictures are the same to the eye. Nothing regressed.

### Handoff (worker, 04, round 2)

**Blocking**

- **B1**: the side column no longer hangs under the intro. `owner-page` (app.css) is one grid for the section: the name and intro at row 1, column 1, the list or statement at row 2 (24px down), and the section's `owner-columns` is `display: contents`, so its `aside` takes column 2 from row 1. The inspector is `mt-2`, so its top is level with the name's letters and clear of the X. The X is now 8px in, so it sits inside the content's 40px side padding at any panel width. The content starts 36px down (`pt-9`, as in p3), the inspector sticks at 44px (`top-11`), and the scroll padding is `scroll-pt-9`. `min-h-[2lh]` is gone, so no empty line is kept. moves.spec's (x, y, width) check across sections in English and pt-BR is unchanged and passes. owner--usage-past-80 at 1366x768 fits in both themes, the footnote's last line about 20px above the panel's edge. A trade-off: the intro's column is now 512px, not 560px, so pt-BR People's intro takes two lines and its list starts a line lower than in English; the side column does not move. DESIGN.md's owner page paragraph is rewritten to match.
- **B2**: no media query any more. Bar's `fit` attachment measures the foot's shares at full width each time (it drops `data-compact`, reads the height, and sets it back if needed) and marks the foot `data-compact` when full width would leave the people fewer than five rows, or fewer than they have. It runs on the next frame after any resize of the aside, the people, the foot, the foot's content or the actions. Doing it inside the ResizeObserver callback would resize what is being observed, raising "ResizeObserver loop" errors, which the tab logs. OwnShare follows `:global([data-compact]) > .share`, for any number of shares, so the `paired` prop is gone.
  - Why five rows rather than the three-row floor: with three, room--sharer at 1366x768 went back to full previews with the people cut at three and a half rows, hiding your own row, which is worse than round 1.
  - Checked on the `?sample=sharing` fixture (two shares, a "Video only" note), in English and pt-BR:
    - full at 1920x953 and at 1366x860, with all five people in view; rows at 1366x840 and below;
    - back to full on the way up;
    - no sideways overflow, no window errors.
  - With one share (pt-BR's stacked buttons): full down to 700px, rows from 600px.
- **B3**: `overflow-wrap: anywhere` on the compact watchers. New `?sample=sharing` (both own shares live, one watcher `AlexandrinaVasconcelosCavalcantiNogueira`, who is in the room) with shoots `room--sample-sharing` and `room--pt-BR-sample-sharing`. The name breaks inside itself in the row and is cut with an ellipsis at full width.
- **Found while checking B2**: at full width, a long watchers line (`truncate`, so no wrapping) set the share's `auto` grid column to its min-content, and the preview grew to 431px with the foot scrolling sideways. Any long enough watchers line already did this. The foot's grid, the share and its caption are now `grid-cols-1` (`minmax(0, 1fr)`).

**Should**

- **S1**: `margin-block-end: 0` on any last note; the padding reset only on `p.note:last-child`, so a dismissible note keeps its own panel padding.
- **S2**: the foot is `-mx-2 px-2`, into the bar's side padding, so Stop's ring shows in full; the mask follows the box.
- **S3**: the compact preview is `align-self: start`, and the compact head's gap is 4px. A three-line caption head is 90px, and the preview stays 160x90.
- **S4**: 12px after a compact share that is not the last, 8px after the last.
- **S5**: while the foot holds a share it keeps at least the first share's height (`min-height` set by `fit`). When the bar is too short for that beside the people's floor, the people give way (`--people-min`, down to 0). Checked at 1366x420 with one share and in pt-BR (people 132px, then 92px at 380px; the first share's row and its Stop stay in view), and with two shares at 500 and 420 (the first Stop stays in view, the second scrolls).
- **S6**: in the inspector ticks (People, Rooms), the name is `min-w-0 flex-1` and "here" is `shrink-0`. The trailing time or count is `shrink-0` in People, Invites and Rooms. A new journey in people.spec checks it with a 40-character unbroken name: in People's list next to "Here now", and in the Rooms inspector's ticks next to "here".
- **S7**: settled by B1. owner--usage at 1366x768 ends its footnote about 40px above the edge.

**Nits**

- The bar's actions are `shrink-0`.
- SwapLayer uses `inset-inline-start: 0`.
- DESIGN.md says "above" for the hand-over and failure lines, and that the people's floor is kept even with fewer people.

**Not verified**

- The 48 fps and upload notes coming and going at the threshold. Only the capture's sharer-notes state (rows at 1366x768) and the sample's "Video only" note were seen. The re-measure on a note's arrival is the same code path as a resize.
- One frame of the old layout when a share or note arrives: sizing waits a frame to avoid the ResizeObserver loop error. No screenshot can see it.

### Handoff (worker, 04, round 3)

- **Coordinator's nit edits, kept and committed**:
  - Bar's comment rewrapped;
  - `floor` read inside `size()` after dropping `--people-min`;
  - Invites' tick name `min-w-0 flex-1`;
  - the moves.spec comment;
  - the 05 carried item.
  - Review of the Bar change: sound. One side effect: dropping `--people-min` lets `.people` grow back to the floor for that layout, which can clamp its `scrollTop`. `size()` now keeps the people's scroll position and puts it back if it moved.
- **1 (blocking)**: the people's 180px floor now applies only while the foot holds a share: `aside:has(> .foot > .grid > :global(*)) > .people`. Otherwise the people fall back to a scroll container's `min-height: auto` (0) and shrink.
  - Checked with a scratch journey on the fakes, 5 people here and no share of yours: the screen notice and the hand-over offer, at 1366x768 and 1366x384, in English and pt-BR. In all 8 cases:
    - there is no document scroll;
    - every button of the prompt ("Choose what to share" / "Escolher o que compartilhar", "Share from here" / "Compartilhar por aqui", Cancel) is inside the window;
    - at 384px the people shrink to 90px (English) or 28px (pt-BR) and scroll.
  - The round-2 fit check with shares gives the same numbers as before: full at 860, rows from 840, one share full to 700, the people giving way at 420 and 380.
  - DESIGN.md: the floor holds "while you share".
- **2 (should)**: a MutationObserver on `.people` (childList, subtree) feeds the same next-frame sizing as the ResizeObserver, and is disconnected on teardown. No wrapper was added. It watches no attributes, so `size()` setting `--people-min` cannot loop it.
  - Checked live on the fakes: the owner shares webcam and screen with three members here, then the window is sized so full previews leave the people 240px (four rows need 220, five need 260). Eli joining at that fixed 814px height steps the shares down to rows with no resize.
  - Negative control: with the observer commented out, the same journey stays at full width (Sol's bug).

**Not verified**

- Browser zoom itself: the 384px cases are a 384px-tall viewport at 1x, which is what 1366x768 at 200% gives in CSS pixels. Text rasterisation at 200% was not looked at.

### Closed (orchestrator)

Round 1 reviews:
- Sol: changes required. `owner--usage-past-80` at 1366x768 was worse. The 800px compact cutoff brought back full previews at 801px and dropped Stop. The compact caption cut unbroken names.
- Neon: changes required. It flagged the same Usage regression and the 46px gap from the reserved intro line. A three-line caption stretched the preview out of 16:9, and paired shares had weak spacing.
- Opus code review: two should-fixes, a lost note padding and Stop's clipped focus ring.

Round 2 (3b673894):
- The owner side column now starts beside the section's name, with no reserved line.
- The compact switch follows measured fit.
- Compact captions break long names.
- The should-fixes are done.
- Neon and the Opus code review approved. Sol found that the people's floor pushed the share prompts off a 384px-tall window with no local share, and that a person arriving did not re-check the fit.

Round 3 (873ac312) fixed both: the floor applies only while you share, and a MutationObserver re-checks the fit. Sol and the Opus code review approved.

Not taken: Opus's optional `|| 0` guard on the floor read, which only matters without `:has()` support.

Carried:
- 05: keyboard-reachable full watchers text, and the people list's focus ring.
- 08: captures of an overflowing foot and rail at both scroll ends.
- 09: a backing band behind the owner close button.

Final gate on 873ac312:
- typecheck and lint clean;
- 591 Vitest and 87 browser tests pass;
- perf passes;
- 252 captures (`p4-layout-r3` against `p3-typography-r3`).

Merged into main at 873ac312 and deployed to graeae-test, Current Version ID 1bc4e48b-0486-493b-a7a1-655841b58b34. The deployed instance serves its pages. No real-media check applies: the media path is unchanged.
