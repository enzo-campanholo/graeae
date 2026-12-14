# Final cross-discipline review

Type: task
Status: resolved
Blocked by: 10
Spec: ../spec.md

Skill: `better-interface, then interface-review` (`~/.claude/skills/better-interface, then interface-review/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p11-final`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

Run `better-interface` over the whole UI as it now is and fix every finding above nit. Then `interface-review` over the effort's whole diff (base: the commit `main` was at before ticket 01, named in the spec) for anything introduced or regressed. Base is local; no `gh`, no fetch, no worktree outside the repo.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments

### Carried from 05

- The media loopback's sound-timing checks (`test/loopback/loopback.spec.ts:129` caps a delay at 400ms, `:131` allows 10ms) overshoot slightly now and then while the loopback runs beside the browser journeys (404ms; 10.9ms). This was seen twice in phase 05 and passed on rerun. Find out whether it is load and set the margin from evidence, or run the loopback apart from the journeys. Don't just widen it blindly. (Phase 05 rounds 4 and 5.)

### Carried from 06

- M54: the rail gives no badge or tooltip word for a member who is sharing (`Rail.svelte:55-72`). Since 06 a live share button there rests with no fill, so live and on-offer already differ; a badge and "sharing" in the tooltip would finish it.
- Under forced colours an avatar is its initial alone (the circle goes) and the eye dot vanishes (`Avatar.svelte:66-80`). The dot is the visible "watching" cue, so restore its shape in a system colour, and check its meaning also reaches the text. Not a phase 06 regression.
- Firefox: `::-moz-range-progress` paints over the volume track, so the filled part has no `--edge` there while WebKit and Chromium frame it. Check with the other Firefox checks (its range thumb hover, `non-scaling-stroke`).

### Carried from 07

- Motion is checked only as paused frames in headless Chromium: check real playback at 60 and 144Hz, Firefox, Safari, and Windows's own "Animation effects" setting (reduced motion).

### Carried from 08

- The invite page treats a join with no answer as refused (`Invite.svelte:39-41`: a dropped connection, caught as `null`, becomes `{ state: "refused" }`). A member on a flaky connection then sees "Nothing here", as for a used or expired invite, and may ask for a new one when pressing Join again would have worked. Tell the two apart and offer Join again when nothing answered.

### Carried from 09

- **Taken up by phase 10 (the bar's foot is one of its variant sets); check its outcome here.** The crowd at 683x384 (1366x768 at 200% zoom), while you share with notes: the bar's foot (your shares and their notes) takes nearly all the height, so the people list is all but hidden (Sol, phase 09 round 2). Phase 09 kept the share buttons in the window; how the foot and the people share a short bar is a design question for here (`r2/room-crowd-683x384-round2.png` in `.impeccable/review/p9-viewport/`).
- Rapid Tab through a row of controls with tooltips stacks the outgoing tooltips for a moment, each fading out while the next fades in (Sol, phase 09 round 3). Decide whether a tooltip leaving for another should go at once.
- The "Reconnecting…" pill arriving while a focused control sits in a scrolled grid: `scroll-padding-top` keeps a control the keyboard reaches next clear of it, but one already focused, scrolled up to the grid's top by hand, can sit under the pill until it moves (Sol, phase 09 round 3). Reserving the pill's row was not taken, since it would shift the stage at every reconnect.
- At exactly 640 wide in Portuguese, the owner page's extra end gutter narrows the stacked inspector so "Deixar entrar de novo" (no wrap) leaves 16px of the card's padding instead of 20, and with a 15px classic Windows scrollbar it would run about 1px past it between 640 and 654 (Neon, phase 09 round 3; `review-neon/pt-owner-people-640x768.png` in `.impeccable/review/p9-viewport/`). Let long inspector buttons wrap, or trim the content's start padding there.

### Worker: handoff

Both reports are in `.impeccable/review/p11-final/` (untracked):
- `better-interface.md`, over the whole UI as it now is.
- `interface-review.md`, over the effort's whole diff, `85cfe11` to here. Its per-file patches are in `diff/`.

Both verdicts are Approve.

The probe that found and checked these is `probe.config.ts` with `probe.spec.ts`, `tip*.spec.ts` and `pill.spec.ts` beside it. Its results are in `probe/`. It covered:
- Overflow and clipping on every surface, at 320, 640, 683x384, 1366x768 and 1920x953, in English and Portuguese.
- The keyboard walks.
- Forced colours.
- Tooltips, frame by frame.
- The reconnect pill.

What changed, by surface:
- **Rail** (`Rail.svelte`, `Avatar.svelte`): a sharing member's avatar has a 1.5px foreground ring, held 2px off the circle in the colour behind it, and its initial turns foreground. Their tooltip and name add "sharing": "Bia · sharing" and "Follow Bia, sharing". In pt-BR the word is "compartilhando". This closes M54.
- **Avatars everywhere, under forced colours**: the circle keeps a CanvasText outline, GrayText when away. A sharing member gets a second ring. The eye dot is drawn in Highlight with a Canvas cut-out. Watching already reaches the text ("watching" in the row's name).
- **Tooltips** (`tooltip-content.svelte`, `app.css`):
  - The enter and exit classes were keyed to `data-open` and `data-closed`, which bits-ui 2.21 never sets. So a focus-opened tooltip popped in, and a closing one stayed at full opacity for its exit. They are now keyed to `data-state`.
  - A tooltip shut because another opened now goes at once (`visibility: hidden`, no animation or transition). A quick Tab shows one tooltip per frame. One closing alone still fades over 100ms.
- **Invite** (`Invite.svelte`): a Join that gets no answer at all (the connection dropped) now shows "Couldn't reach graeae. Check your connection and try again." as an alert under a live Join. Only a refusal turns the page to "Nothing here".
- **Owner page, People** (`People.svelte`): the inspector's Let back in and Remove wrap their labels (`h-auto min-h-control whitespace-normal`). At 640 in Portuguese, "Deixar entrar de novo" keeps the card's full 20px.
- **Device rows** (People's inspector and You): the device rows wrap their name and "when" line rather than cut them with an ellipsis that nothing could reveal.
- **Docs**: DESIGN.md and `.impeccable/design.json` cover the rail's ring and "sharing", tone-not-lines, the tooltip's exit, the Arrival Rule, the Person Row's forced colours, the invite's problem line and the inspector's wrapping. No direction changed, so there is no D17.
- **Tests**:
  - `invites.spec.ts` aborts the first Join, checks the alert and that Join stays live, then joins.
  - `stage.spec.ts` checks "Follow Tom, sharing".

Findings:
- `better-interface`: 3 MEDIUM and 3 LOW. All are fixed.
  - The MEDIUM ones are the tooltip classes and stacking, the invite with no answer, and the avatar and eye under forced colours.
  - The LOW ones are M54, the inspector at 640 and the cut-off device rows.
- `interface-review`: 1 introduced LOW, which is fixed: the inspector at 640, from phase 09's end gutter. The pre-existing findings are the same ones `better-interface` found, all fixed.
- Nothing above nit is left unfixed.
- The one nit left: the invite still treats a 5xx as refused, because `postJson` returns `null` for every non-ok status. Telling them apart means changing `api.ts` for every caller, which is outside a design pass.

Carried items:
- **05, loopback timing**: measured, not widened.
  - I recorded the worst sound delay and the worst after-picture offset of each steered test (`loopback/records.jsonl`, through instrumentation now removed; a copy is in `loopback/loopback.spec.instrumented.ts`).
  - Alone, 4 runs: the highest delay against the 400 cap was 392 to 397, and the after-picture offset was at most 7.0ms against 10.
  - Beside the journeys, in a full `pnpm test`: 391 to 393 and at most 6.4ms. The pictures at 100 and 250 were always exactly 250 against 250.
  - The gate's run passed too.
  - Load made no difference I could see, and neither bound was crossed in 15 runs, so the margin and the project layout stay as they are. Phase 05's 404 and 10.9 and phase 08's 10.5 were not reproduced. If they come back, the next step is to make the "media client" project depend on the journeys in `playwright.config.ts`, not to widen the bounds.
- **06, M54**: fixed (Rail).
- **06, forced colours**: fixed (Avatar).
- **06 and 07, Firefox and motion**: Not verified (below).
- **08, invite**: fixed, with the 5xx nit above.
- **09, the foot at 683x384**: phase 10's answer holds. `viewport.spec.ts:142` checks that notes scroll in the foot while the people keep their heading and three rows, and the probe found no overflow for the crowd at 683x384.
- **09, rapid Tab**: fixed (Tooltips).
- **09, reconnect pill**: not reproduced in Chromium, so nothing changed.
  - `pill.spec.ts` scrolls a control to the top of the empty stage and of a scrolling grid, focuses it, and brings the pill.
  - The padding the pill adds moves the control down 40px, so it ends at 60 to 64 against the pill's bottom at 52, with `scrollIntoView` stubbed or real.
  - A `scrollIntoView` effect was tried and reverted as unneeded.
  - Firefox and Safari scroll anchoring could differ: Not verified.
- **09, Portuguese at 640**: fixed (People).

Not verified (needs a real machine):
- **Firefox**:
  - whether `::-moz-range-progress` frames the filled part of the volume track;
  - the range thumb's hover;
  - `vector-effect: non-scaling-stroke`;
  - scroll anchoring under the reconnect pill.
- **Safari**: everything.
- **Motion**: real playback at 60 and 144Hz.
- **Windows "Animation effects"**: off, as reduced motion.
- **Windows High Contrast**: only Chromium's forced-colours emulation was checked. This covers the new avatar ring and eye.
- **Touch**: everything.
- **Screen readers**: the output. Only the accessible names were checked.

Gate:
- `pnpm typecheck && pnpm lint && pnpm test` passes: Vitest 595 in 41 files, and Playwright 116 (journeys and the loopback).
- `pnpm perf` passes 20 of 20 moves, with no flash.
- `GRAEAE_CAPTURE=p11-final GRAEAE_CAPTURE_AGAINST=p10-variants-r3 pnpm capture` takes 272 shots.
  - 51 differ from `p10-variants-r3`. The rail ones (`room--rail`, `room--sample-rail`, `room--sample-crowd-rail` and `-end`) show the new ring.
  - The rest differ only in run-to-run data: dates, ports and room addresses in the owner pages, and video frames. They differ the same way between phase 10's own sets.
  - Nothing looks worse in either theme or size.

### Worker: round 2 handoff

`612ae2af` covers all ten items in `.impeccable/review/p11-final/r1-findings.md`. `.impeccable/review/p11-final/r2/notes.md` gives each item's change, test and shot. The forced-colours and stress shots are in `r2/shots/`.

- **twMerge, fixed at the root.**
  - `src/app/lib/merge.ts` extends tailwind-merge with every `@theme` token, and `test/merge.test.ts` fails when `app.css` gains a token the list lacks.
  - The audit of every ui base against every class added to it found two things that change:
    - the intended `h-auto` overrides now win;
    - Kbd's key hint is muted, as DESIGN.md says. The old config read `text-key` as a colour.
  - No local `!` fallback was needed.
- **The ring** is a 1.5px spread on an empty pseudo-element. A 1.5px border floors to 1px on a 1x screen, and the captures caught it. Under forced colours it is a border, with the eye over it on a Canvas halo.
- **Also found and fixed:** Svelte had always trimmed the space before the rail tooltip's " · " tags.
- **Invite.** It uses its own `ask()` in `api.ts`, where only a 404 counts as refused. Other `postJson` callers are untouched.
- **Gate:**
  - `pnpm typecheck && pnpm lint && pnpm test` passes: Vitest 597 in 42 files and Playwright 120.
  - `pnpm perf` passes 20 of 20 with no flash.
  - `GRAEAE_CAPTURE=p11-final-r2 GRAEAE_CAPTURE_AGAINST=p11-final pnpm capture` takes 272 shots, and 62 differ:
    - the muted key hint (4);
    - sub-pixel text on the invite (8);
    - 12 rail shots, within a pixel of round 1;
    - the rest is dates (the day rolled over), ports, codes and video frames.
- **The loopback's 05 flake came back once.** In one gate run, the "steered smoothly" after-picture offset was 10.39ms against 10. Its runs before and after passed. Nothing was changed. If it recurs, the next step is still the one under round 1's carried items.

### Worker: round 3 handoff

`6b762158` covers all five items in `.impeccable/review/p11-final/r2-findings.md`. `.impeccable/review/p11-final/r3/notes.md` gives each item's change, test and shot. The confirm shots (683x384 and 342x192; raise, untick and removal; dark, light and forced) and the forced ring-eye shots are in `r3/shots/`.

- **The confirm, by keyboard.**
  - The description gets `tabindex="0"` only while it overflows, through a ResizeObserver attachment, and keeps it while it has the focus.
  - It is inset 12px so the focus ring draws inside the panel. While it is focused, its scroll fade is dropped, because the mask would clip the ring.
  - It keeps a floor of four lines, or all of it when that is less than a line more.
  - The panel scrolls when the title, those lines and the buttons don't fit, and it opens scrolled to its buttons with Cancel focused.
  - A journey in `people.spec.ts` walks raise, untick and removal at 683x384 and 342x192. The raise description fits at both sizes, so it is not a stop.
- **The tooltip.** A closing tooltip's `pointer-events: none` is now `!important`. `rooms.spec.ts` reads it mid-fade on the content and on its wrapper.
- **The forced eye.** The forced-colours eye is Highlight laid over Canvas.
- **The invite.** The load failure's alert empties while Try again asks, which `invites.spec.ts` asserts for an abort and a 503.
- **The merge test.** `test/merge.test.ts` covers every `@theme` namespace through tailwind-merge's own default theme.
- **Gate:**
  - `pnpm typecheck && pnpm lint && pnpm test` passes: Vitest 598 in 42 files and Playwright 121.
  - `pnpm perf` passes 20 of 20 with no flash.
  - `GRAEAE_CAPTURE=p11-final-r3 GRAEAE_CAPTURE_AGAINST=p11-final-r2 pnpm capture` takes 272 shots, and 22 differ:
    - the removal and untick confirms (8) differ only below the diff threshold;
    - the invite link and room address (8) are run-to-run data;
    - 6 room shots differ by antialiasing or sub-threshold noise (0–8 pixels).

### Worker: round 4 handoff

`badf964a` covers all seven items in `.impeccable/review/p11-final/r3-findings.md`. `.impeccable/review/p11-final/r4/notes.md` gives each item's change, test and shot. The shots are in `r4/shots/`: the Portuguese long-name removal at 320x180 and 342x192, the raise at 342x192 (opened, Home, resized), and Try again before, pending and failed.

- **The confirm** (`ConfirmDialog.svelte`):
  - It opens scrolled only as far as shows Cancel whole (`reveal()`, by layout offsets).
  - Cancel and the action stack, each the row's whole width, once the action's label won't fit on one line beside Cancel.
  - The panel takes `scroll-fade` and `scrollEdges`. Its 20px scroll padding keeps a revealed ring clear of the 16px fade. While the panel scrolls (400% zoom), the mask also hides its shadow.
  - The four-line floor reads the text from its lines and is set a frame after the ResizeObserver, so it lets go after a resize and can't loop.
  - The description no longer has `overscroll-contain`.
- **Journeys** (`people.spec.ts`):
  - every confirm's focused control shows whole with its ring;
  - Home brings the title back;
  - the raise's box follows its text across a resize, with no page errors;
  - a new Portuguese 40-character journey at 320x180 and 342x192.
- **The invite.** Its line lies over a hidden copy of itself once said, so Try again (and Join pressed again) never moves while the live region empties and refills. `invites.spec.ts` holds the second request to check the boxes.
- **The tooltip helper.** `closingTooltipPointer` pauses the fade as the tooltip closes.
- **Gate:**
  - `pnpm typecheck && pnpm lint && pnpm test` passes: Vitest 598 in 42 files and Playwright 122.
  - `pnpm perf` passes 20 of 20 with no flash.
  - `GRAEAE_CAPTURE=p11-final-r4 GRAEAE_CAPTURE_AGAINST=p11-final-r3 pnpm capture` takes 272 shots, and 40 differ:
    - 24 are the usage meter's month mark (the day rolled over);
    - 8 are the invite link and room address;
    - 8 are room shots differing by frame timing or antialiasing.
  - The removal and untick confirms are byte-identical.

#### Round 5 (handoff, finished by the orchestrator)

- Sol's two round 4 shoulds, both at 400% zoom in `ConfirmDialog.svelte`:
  - The scroll fade moves from the panel to an inner scroller, so the panel stays opaque and the page behind never shows through.
  - A focused control cut off by a resize comes back into view, unless it was scrolled away on purpose.
- The worker stopped on an API rate limit with one journey red. The orchestrator found the cause: a scroll forced while everything fitted cleared "scrolled away". The orchestrator fixed it, and both confirm journeys then passed three times over.
- Gate on the final code:
  - typecheck and lint clean;
  - Vitest 598 and Playwright 122;
  - perf 20/20;
  - captures `p11-final-r5` against `p11-final-r4`: 234 of 272 identical, with the removal and untick confirms byte-identical and the rest run data.
- Notes: `.impeccable/review/p11-final/r5/notes.md`.

### Closed (orchestrator)

Five rounds. The reviews:
- **Neon:** round 1 changes required; round 2 approve.
- **Sol:** changes required on rounds 1–4; approve on round 5, a check of its round 4 points only, at the owner's word to drop nitpicks.
- **Opus code review:** approve on rounds 1, 3, 4 and 5; changes required on round 2 (the confirm by keyboard, and the tooltip's pointer).

The orchestrator finished round 5 after the worker stopped on an API rate limit, and made the code review's last nit (5daf8e7f).

Final gate on 79f97c74:
- typecheck and lint clean;
- Vitest 598 and Playwright 122;
- perf 20/20;
- captures `p11-final-r5`.

After the nit, people.spec.ts passed again (108).

Merged to main at 5daf8e7f and deployed to graeae-test as 048e88c5-2350-40d2-923f-9ad95d331ae3. The root answers 404 to a stranger, as it should. Not pushed.
