# 74: The room on a phone

Status: resolved

Blocked by: none

The owner's request (2026-12-23): phone support goes up a notch, without a round of testing on phones. A friend joined from a phone and shared their camera with no trouble.

**What was seen (2026-12-23, `35bfd06`).** Two sources: Chromium emulating a phone, on the samples, and the logs `graeae-test` kept of an iPhone in a room on 2 December (Safari 26.6, build `f8a8169`).

| Situation | What happens |
|---|---|
| The room held upright (390x664) | It fits, but the bar takes the whole first screen. The one watched picture starts 874px down [measured] |
| Held sideways (750x342) | It fits. One picture is 402x226 beside the bar, 480x270 beside the rail [measured] |
| "Share screen" on the iPhone | Pressed twice, failed twice. The browser has no screen capture, and graeae said "Try again" [measured] |
| The camera on the iPhone | Live about 2 seconds after the press, 30 fps, watched by two people [measured] |
| That camera's size | 405 lines, not 720, though the capture was 1280x720. It stayed so after the phone was turned sideways [measured] |
| Fullscreen on an iPhone | iPhones have no fullscreen for page elements ([compatibility data](https://github.com/mdn/browser-compat-data)) [doc]. With it removed in Chromium, the button throws `requestFullscreen is not a function` and does nothing [measured] |
| A tile's controls on a touch screen | Always shown, over the picture. On two tiles side by side, two buttons already cover about a sixth of each picture [measured], and a share with sound has more [source] |
| Watching on a real phone | Never seen: that iPhone watched nothing [measured] |

**Why:** the narrow layout was made for a desktop window at 400% zoom, not for a phone. Three things are faults on any phone rather than missing layout:

1. **`StageTile.svelte` calls `requestFullscreen` without checking that it exists** [source].
2. **"Share screen" is offered where the browser cannot capture a screen** [source]. No Android browser can. iPhones can from iOS 27 [doc].
3. **`sendEncodings` limits a webcam by its height** [source]. An upright 720x1280 picture is scaled down until it is 720 high, so 405 wide. The scale is set once, as the share starts, so turning the phone does not mend it.

## Agent Brief

**Category:** enhancement
**Summary:** On a phone the pictures come first, every control can be tapped, nothing is offered that the phone cannot do, and an upright camera is sent at full size. Desktop windows of 40rem or wider, used with a mouse, stay as they are.

**Nothing asks which device it is.** Layout follows the window's width, touch follows `hover: none` and `pointer: coarse`, and each missing ability is asked of the browser itself. The spec's rule that no browser is blocked stands.

### Part 1: under 40rem, the stage comes first

- **The stage sits at the top, only as tall as what it holds.** One share is the full width at 16:9 with its caption, and the bar follows at once.
- **It stays in view while the people scroll under it.** It takes at most about 60% of the window's height; past that its grid scrolls inside, as it does today.
- **The bar takes its own height** and the page scrolls. Its people and foot no longer scroll inside it.
- **An empty stage is as tall as its choices.** The dino game keeps the height it needs.
- **There is no rail under 40rem.** Its names show only in tooltips, which touch does not open, and it takes 64px from the picture. The toggle and `[` go; the choice kept on the device is left alone, for when the window is wider.
- **Turning the phone never restarts a picture.** That crosses 40rem, so the stage must keep its place in the document and move by CSS alone. The keyboard still reaches the bar first; "Skip to the stage" already covers that. Say so in `DESIGN.md`.

A throwaway stylesheet on the samples showed the idea holds at 390x664: with one share, the picture starts 20px down at 350px wide, and the bar's tools and everyone present fit on the same screen. The pictures and the script are in `.review/phone/`, on the owner's machine only.

### Part 2: touch

- **Tile controls are out of the way at rest.** Where the pointer cannot hover, a tap on the picture shows them; another tap, or about 3 seconds, hides them. They never hide while in use or while one has the focus, and a tap that shows them never presses one. A screen reader can always reach them.
- **In the strip,** a tap focuses the share, as today, and there are no controls.
- **On a picture under 15rem wide,** touch gets Focus, Fullscreen and Stop on one line. The rest come with Focus.
- **Under a coarse pointer, every control in the room answers a touch across 44x44px,** and no two of these areas overlap. Use the size tokens where the layout has room.
- **A double tap on a picture does not zoom the page.**

### Part 3: what the phone cannot do

- **No screen capture** (`getDisplayMedia` missing): no "Share screen" in the bar, the rail or the empty stage, and `S` does nothing. "Share webcam" becomes the filled button, and the empty stage's hint speaks of the webcam alone. Nothing explains the absence.
- **No fullscreen for elements** (`document.fullscreenEnabled` not true): the same button fills the window with the picture instead, on the letterbox colour, and the same button or Esc leaves. The picture must not restart. The tile sits inside containers and a scroll fade, so check that nothing clips it; a manual popover may do it, as it needs no move in the document [unverified].
- **No volume control** (iPhones keep a video's volume at 1 [doc]): the slider goes, and mute and "Hear only" stay. Find out by setting a volume on a spare video element and reading it back.

### Part 4: the camera and the screen

- **A webcam is limited by its shorter side,** so 720x1280 goes out whole, as 1280x720 does. The bitrate stays at 1.5 Mbps. Screen shares keep their rule.
- **The screen stays on** while this tab watches a share or sends one, only where the pointer cannot hover: a screen wake lock, asked for again when the page comes back into view. A refusal is ignored. Desktop monitors sleep as they do now.

All new words go in both catalogs (ADR 0006).

### Part 5: what graeae says about phones

- **`README.md` and `README.pt-BR.md`:** "No phone layout, no sharing from a phone" goes. Phones get a row of their own under Platforms: **best effort**, laid out for phones and tested in an emulated one only; watching, and sharing the camera; sharing the screen only where the browser can. Add that a 1080p60 screen share can use about 5.4 GB an hour of mobile data (12 Mbps).
- **`PRODUCT.md`, `DESIGN.md` and the spec** say "desktop only" or "no phone layout". Desktop stays what graeae is designed for first; the room also has a phone layout. `DESIGN.md` describes it.
- **`docs/design/decided.md`** gets the choices below, and `CHANGELOG.md` an entry.

**Why the promise stays at best effort:** "Limited" means it works with named gaps, and nobody has yet watched on a phone where the logs could show it. When they do, the row can go up for that browser (see "Not yet known").

### Not these ways

- **Starting with the rail on a phone:** one line of code, but the picture is 294px wide instead of 350, and nobody has a name.
- **The iPhone's own video player for fullscreen** (`webkitEnterFullscreen`): one project [reports](https://github.com/rafaelcg/pqp/pull/508) a black picture with live video [doc], and nobody here would see it.
- **Checking for "iPhone" or "Android" by name:** already wrong for screen capture since iOS 27.
- **Tiles in the camera's own shape:** decided against for every tile (`docs/design/decided.md`). An upright camera sits between bars.

## Done when

- [x] At 390x664 and 360x560 with one share, the whole picture and the first person's row are in the first screen. With seven, the stage keeps to its limit and scrolls inside, and the bar can still be reached.
- [x] Going from 390x664 to 750x342 and back keeps the same video elements, playing.
- [x] At 320 wide (a desktop window at 400% zoom) nothing scrolls sideways, every control is reachable by keyboard, and the focus is never hidden under the stage. The journeys that hold the old layout at 320 are rewritten, not deleted.
- [x] With touch emulated: controls are hidden at rest, shown by a tap that presses nothing, and hidden again. A journey measures every control's touch area in the room and finds none under 44px and no overlap.
- [x] With `getDisplayMedia` removed before the page loads, "Share screen" is nowhere and `S` does nothing. With it present, all is as before.
- [x] With element fullscreen removed, the button fills the window and leaves again, at both phone sizes, from the grid, the focused share and a grid that has scrolled, with no error on the page.
- [x] With a video volume that cannot be set, there is no slider, and mute works.
- [x] Seam 1 tests: a 720x1280 webcam and a 1280x720 one are both sent unscaled, and a screen share's encodings are unchanged.
- [x] A journey with a stand-in wake lock sees it asked for, let go of, and asked for again on return; and never asked for with a mouse.
- [x] `pnpm capture` also takes the room at 390x664 and 750x342 with touch: one share, seven, empty, and your webcam live. At 1920x953 and 1366x768, a comparison with a set taken before the work shows no change.
- [x] English and Brazilian Portuguese; dark, light, more contrast, forced colours and reduced motion.
- [x] Both READMEs, `PRODUCT.md`, `DESIGN.md`, the spec and `CHANGELOG.md` agree.
- [x] Typecheck, lint, `pnpm test` and `pnpm perf` pass. Deployed to `graeae-test` and checked there in an emulated phone.

**No phone is needed to close this ticket.** Do not ask the owner to test on one.

**Out of scope:** a button to switch to the back camera (worth its own ticket, and the first thing to add next), a lower quality for mobile data (ticket 29's two qualities), a phone layout for the owner page and "You" (both fit at 320 already), and an installable app.

## Not yet known

The logs answer these the next time a friend joins from a phone. Pull that evening with `pnpm logs` within 7 days (`docs/logs.md`); the owner's token has expired, and `pnpm logs` prints how to make a new one. None of them holds this ticket open.

- **Whether a phone plays a 1080p60 screen share well.** Read `watch.shown`, then `fps`, `framesDropped` and `freezes` in `stats`. Good numbers are the reason to move that browser to Limited.
- **What watchers see when a phone sharing its camera is locked or switches app.** Read `page.hidden` and `capture.muted`.
- **Whether an iPhone on iOS 27 shares its screen usefully.** One [report](https://github.com/mdn/browser-compat-data/issues/30654) has it working for video [doc]; it says nothing of sound.
- **Whether an invite opened inside another app is lost.** The iPhone in the logs used one invite, left after 4 seconds, and needed a second one 100 seconds later [measured]. An app's built-in browser that keeps its cookies apart from Safari's would do that [inferred]. If it happens again, the invite page needs a ticket.

## Comments

> *This was generated by AI during triage.*

The other session's edits to both READMEs were uncommitted when this was written, so the lines to change are quoted above rather than numbered.

> *This was generated by AI during implementation.*

**Implementation (2026-12-23): done, and checked on `graeae-test` in an emulated phone.** Nobody has tried it on a real phone, as the ticket says to leave it.

**What changed.**

- **Layout** (`Stage.svelte`, `Bar.svelte`, `Room.svelte`): under 40rem the stage sits above the bar, moved by CSS alone. `src/app/lib/abilities.svelte.ts` holds each question asked of the window, the pointer and the browser.
- **Touch** (`StageTile.svelte`, `touch-sizes` and `touch-pill` in `app.css`): controls on a tap, and 44px controls in the room.
- **What the phone lacks:** no "Share screen" without `getDisplayMedia`; fullscreen as a manual popover that fills the window; no volume slider where a video's volume cannot be set.
- **Camera and screen:** `limitedLines` in `encodings.ts` limits a webcam by its shorter side; `keep-awake.ts` holds the wake lock.
- **Tools:** `pnpm capture` takes the room on a phone, and `pnpm real-media --phone` imitates one on a deployed instance.
- **Docs:** as Part 5 lists. `DESIGN.md` has "The room on a phone" under Layout.

**How it was checked** [measured].

- **Tests.** Typecheck and lint pass. `pnpm test` passes on `ec1ac262`: 623 in Vitest, 173 in the browser. Three are new in `test/encoding.test.ts` and 16 in `test/browser/phone.spec.ts`; the journeys at 320 in `viewport.spec.ts` are rewritten.
- **`pnpm perf`** passes, with no loading flash.
- **Desktop unchanged.** 276 shots at 1920x953 and 1366x768 from before the work against the same after it: 228 are the same pixel for pixel. Of the rest:
  - 4 are a setup page that ticket 73 replaced.
  - 32 are the owner page's invite codes, room addresses and clock marks.
  - 4 are the dino game's own frames.
  - 2 are a row lit by where the pointer was left, which ticket 73's setup page moved.
  - 6 have 6 to 38 pixels off, by at most 30 of 255, in one theme and size only, which is drawing noise [inferred].
- **Phone shots looked at:** 390x664 and 750x342, dark and light, more contrast, forced colours, reduced motion, English and Brazilian Portuguese.
- **On `graeae-test`,** version `08638863-07e1-41dd-b4cb-bca3a9f265db` (`d9dda0c7`, the tested code with one changelog edit), two members in Chromium on the real media server, one with `--phone`:
  - The phone's 720x1280 camera reached the desktop at 720x1280 and 30 fps. It went out at 540x960 for the first seconds, while the browser found its bandwidth.
  - The phone watched a 1350x798 screen share at 30 fps with 0 frames dropped and 0 freezes. Its picture was 351x197, 20px from the top.
  - Turning it to 750x342 and back, and filling the window and leaving, kept the same video playing.
  - "Share screen" was not on the page. The controls were hidden at rest and shown by a tap. The wake lock was held while sharing and let go after.

**Choices the ticket left open.**

- In a window under 40rem wide and also under 30rem tall, the stage may take the whole window and scrolls away with the page. There is no room to keep it in view.
- An empty stage scrolls away with the page too, and what a choice asks first pushes the bar down.
- The strip's pictures are 64px high under 40rem, not 96. The usage warning counts inside the stage's 60%.
- A double tap does not toggle fullscreen as a double-click does: showing and hiding the controls quickly would set it off.
- The focus a tap leaves on a button does not keep the controls shown; the keyboard's does. Otherwise they would stay over a picture shown fullscreen.
- Under a finger, a picture under 17rem wide has no quality choice either.
- Filling the window ends when the focus moves to something it covers. A browser with neither fullscreen nor popovers gets no button.
- 44px is for the room alone. The owner page and "You" keep their sizes; the You menu's items grow wherever it opens.
- A watched share's pill is drawn 36px across inside its 44px, or the pills of neighbouring rows merge.
- "Click for sound" also tries on the click, as a touch's `pointerdown` does not let sound in.

**Left.** What "Not yet known" lists, for the next evening a friend joins from a phone. Both members invited for the check are removed.

**The review's fixes (2026-12-23),** on `t3/fix-v1-phone-deploy-review-findings`, `02fa1f59` and `0161d2aa`.

- **The focus could end up under the stage.** `scroll-margin-block` acts only as the focus moves, so a stage that grew afterwards (a first picture, another row) covered the icon just pressed [measured]. `Bar.svelte` now scrolls the keyboard's focus clear again when the stage grows. The new journey in `phone.spec.ts` failed first, by 25px.
- **"You" said a key shares your screen** where the browser cannot capture one. Its line there leaves that out, in both languages.
- **The changelog names the Safari:** fullscreen on an iPhone needs popovers, so Safari 17 ([compatibility data](https://github.com/mdn/browser-compat-data)) [doc]. An older one has no button for it.
- **Tidied, with no change to what it does:** fullscreen is a module of its own (`fullscreen.svelte.ts`), and what imitates a phone is in `test/browser/app.ts`, for the journeys, the captures and `pnpm real-media --phone`. "Reconnecting…" takes its height from the scale (`--note`).
- **Left as built:** a tile's controls fade 3 seconds after a tap, though the button tapped keeps the focus.

How it was checked [measured]:

- Typecheck and lint pass. `pnpm test` passes on `02fa1f59`: 623 in Vitest, 175 in the browser, 2 of them new. `pnpm perf` passes, with no loading flash.
- `pnpm capture` against the set taken after this ticket: 344 of 376 shots are the same pixel for pixel, all 64 of the phone's among them. 8 are the setup page's own change (ticket 73). The rest are the invite codes and room addresses (8), the dino game's frames (4), and 12 with 2 to 38 pixels off, by at most 30 of 255, which is drawing noise or the time of day [inferred].
- **On `graeae-test`,** version `0403d59b-879d-4b99-8af0-c6278a1042e2` (`0161d2aa`), two members in Chromium on the real media server, one with `--phone`:
  - The phone's 720x1280 camera reached the desktop at 720x1280 and 30 fps, with 0 frames dropped and 0 freezes.
  - The phone watched a 1282x624 screen share at 30 fps with 0 frames dropped and 0 freezes. Its picture was 351x197, 20px from the top.
  - Filling the window and leaving, and turning to 750x342 and back, kept the same video playing. "Share screen" was not on the page, and the controls were hidden at rest and shown by a tap.
  - Both members are removed.
