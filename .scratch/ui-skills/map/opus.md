# The map: reviewer `opus`

Ticket 00, `better-interface` run read-only over the whole UI in scope, on `feat/ui-skills` (the
code is `main` at 85cfe11 plus the spec commit; no UI code differs), with the 15-finding cap lifted.

## Scope and coverage

**Scope.** Every page in `src/app/pages/` (Rooms, Room, You, Invite, Setup, NothingHere,
OwnerAddress → Owner and its four sections, Inspector, ConfirmDialog, RemovalConfirm,
RaiseConfirm), every component in `src/app/lib/components/` (room/, plain/, ui/ and the shared
ones), and what the Worker serves: `index.html` (title, meta, favicon, theme and language
script), `src/worker/index.ts` and the instance's answers (`src/instance/answers.ts`: the
refused 404 with `REFUSED_MARK`, JSON, redirects). The copy in `src/app/lib/i18n/en.ts` and
`pt-BR.ts`. The Persona 4 theme is out of scope.

**Stack and conventions.** Svelte 5 runes, Tailwind 4 `@theme inline` over the tokens in
`src/app/app.css` (light on `:root`, dark on `.dark`), shadcn-svelte on bits-ui (Tooltip,
DropdownMenu, AlertDialog, Checkbox), Lucide at 1.75 stroke, Geist Variable and Geist Mono,
tw-animate-css. Desktop only (DESIGN.md, PRODUCT.md). Hold-back for loading (`hold-back.ts`),
Swap/SwapLayer for whole-page swaps, `PageTitle` for titles.

**Convention documents read.** CLAUDE.md, CODING_STANDARDS.md, PRODUCT.md, GLOSSARY.md, DESIGN.md
(the direction; may evolve), `.impeccable/surfaces/src-app.md`, the spec and the worker brief.
Where a skill rule would make graeae clearly better by departing from DESIGN.md, the finding's
Domain carries `direction`.

**Boundary.** Read-only: no servers, browsers, tests or pnpm. Evidence is source, copy, token
arithmetic and the 180 `p0-baseline` captures (45 surface/state names × dark/light × 1920x953 /
1366x768). I opened at least one capture of every one of the 45 names, both themes and both
sizes across the set, and both themes for the key states (see Verification).

| Domain | Evidence inspected | Result |
| --- | --- | --- |
| Accessibility | Every component and page for names, roles, focus, live regions, keyboard, reduced motion; `index.html`; Router; token contrast (computed); captures of every state | 13 findings (3 HIGH: #1, #2, #4) |
| Layout | Bar, rail, stage grid/focus/strip, empty stage, budget strip, foot panel, own shares, plain pages, centred pages, overlay, owner columns; both sizes in captures; pt-BR lengths | 3 findings (1 HIGH: #3) |
| Writing | `en.ts` in full, `pt-BR.ts` scanned for length, voice and glossary; every error, empty state, confirm and title; failure paths in code | 8 findings (3 HIGH: #5, #6, #7) |
| Typography | Token scale, `h1`–`h3` balance, truncation sites, tabular figures, quotes, mono use | 2 findings |
| Colors | Every text and non-text token pair computed in both themes; eye/stop/warn use against the One Eye Rule | 4 findings (and #1, #2 owned by Accessibility are colour failures too) |
| UI | Buttons, inputs, checkbox, segmented controls, tiles, pills, notes, dialogs, inspector, meters | 5 findings |
| Motion | Every `transition`, `animation` and `@keyframes`, each against `prefers-reduced-motion`; hold-back | 1 finding |

Counts are by owning skill; a finding is listed once, under the skill that fixes it.

## Findings

Ranked by severity, then by reach (the room first, then the owner page, then rare pages). IDs
are stable for the merge into `map.md`.

| # | Severity | Domain | Location (surface · file or capture) | Before | After | Why |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | HIGH | better-accessibility · direction | Room bar, person row share icons · `src/app/lib/components/room/PersonRow.svelte:105`; `room--sample-busy.light.*` vs `room--sample-none.light.*` | Watched and unwatched differ only by hue: `text-eye` vs `text-faint`. Luminance between them is ~2.97:1 dark and **~1.38:1 light** (eye-light vs faint-light) | Give "watched" a second, non-colour cue, reusing what the lit watch shortcut already does (`Shortcuts.svelte:32`): the icon sits on a `bg-raised-2` 28px pill (or the eye at 14% behind it) while watched, keeping the eye colour on the glyph. `aria-pressed` stays | Colour alone carries the core state of the app (am I watching this?). In light the two states are nearly the same lightness; colour-blind members cannot tell them apart. DESIGN's "faint at rest, eye while watched" needs one more cue |
| 2 | HIGH | better-accessibility · direction | Owner page, inspector checkboxes (People rooms, Rooms access, Invites rooms) · `src/app/lib/components/ui/checkbox/checkbox.svelte:20`; `owner--rooms.dark.1920x953` ("Bia" row) | Unchecked box is `bg-raised-2` with no edge: 1.13:1 on the raised inspector, and **1.00:1 on a hovered row** (raised-2 hover fill), where it disappears entirely | Unchecked: `bg-transparent` plus a 1.5px inset ring in a token that reaches 3:1 on raised (`shadow-[inset_0_0_0_1.5px_var(--dim)]`; dim on raised is 4.52 dark / 4.77 light). Checked stays `bg-fg` | WCAG 1.4.11: a control's boundary needs 3:1. The owner cannot see which rooms a member lacks, or that a row is a checkbox at all. A control edge is a fair exception to "tone, not lines" |
| 3 | HIGH | better-layout | Stage, budget strip · `src/app/lib/components/room/BudgetStrip.svelte:13-15`; `room--budget-95-member.*`, `room--budget-80-owner.*` | `h-control` (fixed 36px) and `<p class="… truncate">`: the warning is cut with an ellipsis and no way to read the rest | `min-h-control py-2` on the strip, drop `truncate`, let the `<p>` wrap with `text-pretty`; keep the owner's Usage link `self-center shrink-0` | At 1366 with the bar open English at 95% only just fits. pt-BR ("O uso passou de 95% do orçamento de uso deste mês. Quando acabar, ninguém consegue assistir.") plus the owner's link, or a half-width window on the second monitor (PRODUCT), cuts the half that says watching will stop. A warning truncated with no way to the full text is a HIGH trigger |
| 4 | HIGH | better-accessibility | Names everywhere · `PersonRow.svelte:53, 63, 87`; `StageTile.svelte:135`; `pages/Rooms.svelte:64-65`; `pages/owner/People.svelte:249, 286-287`; `pages/owner/Rooms.svelte:251, 316, 322-323, 354`; `pages/owner/Invites.svelte:148, 187` | `truncate` with no `title`, tooltip or other way to the full value. Display names run to 40 characters in a 316px bar; the Rooms list truncates the whole "who is here" line | Truncated names: add `title={name}` (or, on the follow button, the same Tooltip the rail already uses at `Rail.svelte:45-70`). Rooms list presence line: build it with `andList` capped at three names and "and N others" (the `watchersLine` pattern in `en.ts:352-366`) so it never needs to truncate. Room address: `title` with the full URL | Truncation with no way back to the full value is a HIGH trigger. Two members with long names sharing a prefix ("Fernanda S…") become indistinguishable |
| 5 | HIGH | better-writing | Invite page, Setup page · `src/app/pages/Invite.svelte:38`; `src/app/pages/Setup.svelte:34` | `postJson(...).catch(() => null)` and `.catch(() => refused)`: a dropped connection or a 5xx shows **"Nothing here. If someone sent you a link, ask them for a new one."** | Tell a refusal (the server's answer) apart from a failure (no answer). On failure show, in the same centred stack: "Couldn't reach graeae." / "Check your connection, then try again." with a secondary **Try again** that reruns the request | An error with no recovery that also misleads: a friend with a good invite on a flaky connection is told the link is dead, asks for a new one, and the owner makes a second invite. For Setup it sends the owner hunting for a wrong secret |
| 6 | HIGH | better-writing | Owner page, People inspector, Cancel invite · `src/app/pages/owner/People.svelte:201-202` | `await fetch(..., { method: "DELETE" }).catch(() => null)` then carries on as if it worked | Check `response.ok`; on failure keep the invite on screen and show `role="alert"` "Couldn't cancel the invite. Try again." (same voice as `inviteFailed`) | A destructive action reports success when it failed: the owner believes a live, unused invite link is dead |
| 7 | HIGH | better-writing | Any address, when the instance throws · `src/worker/index.ts:32-35` | `catch (error) { …; throw error; }`: the visitor gets Cloudflare's default error page (unbranded, English only, no way forward) | Catch, log as now, and answer 500 with a small HTML page in graeae's voice and both themes: "Something went wrong on graeae's side." / "Reload in a minute." with a Reload link. Keep it free of anything the refused 404 means | An error with no recovery on the one path where the app cannot help; the friend sees a stranger's page |
| 8 | MEDIUM | better-writing | Owner page, People: tick a room, forget a device, remove · `src/app/pages/owner/People.svelte:93-104, 124-139, 149-161` | A failed request only calls `refresh()`; the checkbox snaps back or the device stays, with no word | One `role="status"` line under the inspector, always mounted (as `People.svelte:256` already does for "still stopping"): "Couldn't change Bia's rooms. Try again." / "Couldn't forget that device. Try again." / "Couldn't remove Bia. Try again." | A silent revert reads as the UI ignoring the click; the owner clicks again or assumes it worked |
| 9 | MEDIUM | better-accessibility | Room bar, own shares; You device link; owner copy buttons · `src/app/pages/Room.svelte:426-429, 431-435`; `src/app/pages/You.svelte:280`; owner Rooms copy-link `IconButton` label swap to "Copied" | Live regions mounted together with their text (`{#if}` wraps the `aria-live` / `role="status"` element), and a label swap on a focused button | Keep each region always in the page and render the text into it, exactly as `Stage.svelte:46-58` and `OwnShare.svelte:85` already do. For "Copied", keep the button's name and write "Link copied" into an always-present `role="status"` | A region inserted with its content is often not announced, so "Now sharing from your other device" and "Your screen share didn't start" are silent to a screen reader |
| 10 | MEDIUM | better-accessibility | Room: foot panel, tiles, You and owner device lists · `FootPanel.svelte` (close); `StageTile.svelte` (Focus / Back to the grid / Stop watching); `You.svelte:224-263`; `People.svelte:340-362` | Focus is dropped to `<body>` when: the screen notice or hand-over closes; a tile moves between grid and focused (its controls remount); a watched tile is stopped; "Forget" swaps to Keep / Forget this device and back | Return focus deliberately: FootPanel to the Share button that opened it; a focused/unfocused tile to its own Focus / Back control after the move; a stopped tile to the row's share icon for it; the Forget swap to Keep on open and to Forget on Keep | Keyboard users lose their place mid-task, on the surfaces they use most |
| 11 | MEDIUM | better-accessibility | You, display name · `src/app/pages/You.svelte:189-207` | Input has `aria-label` and `aria-invalid`, but the error `<p role="alert">` is not tied to it, and the Section description isn't either | Give the error an `id` and set `aria-describedby` on the input to the description and, while failed, the error (the pattern `Usage.svelte:194` already uses) | On returning to the field the reason it is invalid is not read |
| 12 | MEDIUM | better-accessibility | You and owner device lists · `You.svelte:256-263`; `People.svelte:352, 361` | Every device's button is named "Forget"; the name lives on the `<li aria-label>`, which does not reach the button. Two devices can share a label ("Chrome on Windows") | `aria-label={\`Forget ${label}\`}` plus `aria-describedby` to the "Last used …" line, so two "Chrome on Windows" are told apart | A screen reader's list of buttons reads "Forget, Forget, Forget" for an action that signs a browser out |
| 13 | MEDIUM | better-ui | You, forget another device; owner People, forget a device · `You.svelte:256-263`; `People.svelte:149` | One click forgets the device at once: no confirm, no undo; the button rests grey and only turns red on hover | Reuse the inline swap already built for this device (`You.svelte:244-254`): "Forget" → Keep / "Forget Helium on Windows" for every device, or a 5-second "Forgotten · Undo" in the row | A destructive, not-cheaply-reversible action (the friend needs a new device link) with only a hover cue |
| 14 | MEDIUM | better-accessibility | Room, rail mode · `src/app/lib/components/room/Rail.svelte`; `room--rail.*`, `room--sample-rail.*` | Folding the bar removes the page's only `h1` (the room name, `BarHeader.svelte:53`) and every cue of who shares, who is followed and who is reconnecting; home and gear go too | Keep the room name as a visually hidden `h1` in the rail. On each rail avatar keep the follow eye dot (Avatar already draws it) and the breathing for reconnecting; a 6px share badge on avatars with a live share | Heading navigation finds nothing; the rail hides state that the bar shows |
| 15 | MEDIUM | better-accessibility | Every page change · `src/app/router/Router.svelte`, `router.svelte.ts` | No focus move and no announcement on navigation (Rooms → Room, Room → Rooms); only overlays handle focus | After a swap, focus the new page's `h1` (`tabindex="-1"`, no outline on programmatic focus); PageTitle already sets the title at the right moment | A screen reader hears nothing after following a room link; keyboard focus sits on a removed node |
| 16 | MEDIUM | better-accessibility | Room, watch controls once the usage budget is used up · `src/app/pages/Room.svelte:459` | Only `StageEmpty` learns `usedUp`; row share icons and the watch shortcuts stay live, and DESIGN lights the eye "from the click on" | While used up, set the share icons and shortcuts `aria-disabled` with the tooltip "Watching is stopped: the usage budget is used up", or keep them and do not light the eye | A click lights "watching" for a picture that can never come (not verified in a browser) |
| 17 | MEDIUM | better-colors · direction | Every input · `src/app/lib/components/ui/input/input.svelte:28, 41`; `you--owner.dark.*`, `owner--usage.*` | `bg-input` (raised) with no edge: 1.06:1 on stage dark (the You panel), 1.21 light; raised-2 inputs in the inspector are 1.13 on raised | Keep the fill, add a 1px inset ring in a token reaching 3:1 against the surface (`dim`), or at least a 1px bottom rule; the focus ring stays | WCAG 1.4.11 for the field's boundary. In dark the name field on the You overlay is barely findable |
| 18 | MEDIUM | better-colors | Inputs and anything dim on raised-2 · `input.svelte:28, 41` (`placeholder:text-dim`, `focus-visible:bg-raised-2`) | dim on raised-2: **4.00:1 dark, 4.23:1 light**; every focused or hovered input, and every inspector input, sits on raised-2 | Placeholders `text-muted-foreground` (4.82 / 5.40 on raised-2), or lift `--dim` so it holds 4.5 on raised-2 in both themes | Placeholder text is text: under 4.5:1 |
| 19 | MEDIUM | better-colors | Room bar, share icons on a hovered or followed row, light · `PersonRow.svelte:105` | faint on raised (light) **2.83:1** | Unwatched icons `text-dim` on raised rows (or lift `--faint` in light to ≥3:1 on raised) | Non-text contrast under 3:1 for the one control that starts watching |
| 20 | MEDIUM | better-layout | Room bar, own shares · `OwnShare.svelte`, `Bar.svelte`; `room--sharer.dark.1366x768`, `room--sharer-notes.light.1366x768` | At 768px high with two own shares, both previews shrink to ~200px wide and sit flush left with ~100px empty beside them; with a note too, the people list shrinks to ~3 rows and your own row scrolls out of sight under the fade | Two own shares: previews side by side at half width (or the second collapses to a one-line row with its Stop). Give the people list a floor of 3 rows; keep notes collapsible | The bar is the room's control surface; at the common laptop size it loses the list it exists to show |
| 21 | MEDIUM | better-writing | Owner page, People list heading · `src/app/pages/owner/People.svelte:230-233, 276`; `owner--people.*` | Heading "5 here now" with "5" at its right (the total), every row "Here now", and the inspector "5 members, 5 here now" | Heading "Members" with the total at its right (as Invites' "Not used yet 1" and Rooms' "Every room 2" do); keep "Here now" per row; inspector unchanged | Two different counts under one label read as the same number twice; the three sections should share one heading pattern |
| 22 | MEDIUM | better-ui · direction | Form errors · `You.svelte:205, 274`; `owner/Invites.svelte:197`; `owner/Rooms.svelte:280, 314`; `owner/Usage.svelte:215, 262`; `Room.svelte:432` | Errors are `text-muted-foreground text-xs`, the same as hints and descriptions; only the field's red ring differs, and some errors have no field | Errors in `text-soft` with a 16px `circle-alert` in `fg` at the start (shape, not colour, so the red-for-stop rule holds) | Sighted members cannot tell an error from a hint at a glance |
| 23 | MEDIUM | better-ui | Owner page, create forms · `owner/Invites.svelte:195`; `owner/Rooms.svelte:278` | Primary disabled (`disabled={!ready}`) until valid, with nothing saying what is missing | Keep it enabled; on submit with nothing ticked or no name, focus the first missing field and say "Pick at least one room" / "Give it a name" | A dead primary with no reason; disabled buttons also drop out of the tab order |
| 24 | MEDIUM | better-writing | Invite page · `src/app/pages/Invite.svelte:45` (title), no `h1`; `invite--fresh.*`, `invite--sample.*` | Title is "graeae"; there is no heading; the page is the mark, "Join as Fê" and one line | `PageTitle` "Invite · graeae"; an `h1` "You're invited to graeae" (or visually hidden) above the button; keep the rest | A screen reader lands on an unnamed page; a friend opening the link sees no word of what this is |
| 25 | LOW | better-motion | Usage meters · `src/app/lib/components/UsageMeter.svelte:28`; `src/app/pages/owner/Usage.svelte:141` | `transition-[width] duration-300`, ungated | `transform: scaleX()` from the left with `motion-reduce:transition-none` | Width animates layout each frame; the only ungated motion in the app |
| 26 | LOW | better-layout | You overlay · `src/app/lib/components/Overlay.svelte:94` | The column panel is `overflow-y-auto` with no `overscroll-behavior` | `overscroll-contain` on the scrolling panel | Scrolling past the panel's end scrolls the room or list beneath |
| 27 | LOW | better-accessibility | Empty stage headings · `StageEmpty.svelte:69, 83` vs `:89` | Used-up and following states use `<p>`, the default uses `<h2>` | `<h2>` for the lead line in every state | The stage's headline is findable in one state only |
| 28 | LOW | better-accessibility | Empty stage choices · `StageChoice.svelte:39` | `aria-label={name}` ("Watch Bia's screen") while the visible text is "Bia / screen" | Drop `aria-label`; compose the name from visible text plus a visually hidden "Watch" prefix | Label in Name (2.5.3): voice control users say what they see |
| 29 | LOW | better-accessibility | Naming on non-interactive elements · `You.svelte:230` and `owner/*` `<li aria-label>`; `People.svelte:382`, `owner/Rooms.svelte:323` `<p aria-label>` | `aria-label` on `li` and `p`, which ARIA prohibits or ignores | Remove; where a label matters, use visible text or `aria-describedby` from the control | Dead attributes that suggest a name exists when none is read |
| 30 | LOW | better-ui | Buttons on non-ground surfaces · `src/app/lib/components/ui/button/button.svelte:7` | `focus-visible:ring-offset-background` paints a ground-coloured 2px gap on stage, raised and the inspector | Drop the ring utilities and let the global `:focus-visible` outline (`app.css:251-254`) draw it, which has a transparent offset | A mismatched seam around the ring on every surface but ground |
| 31 | LOW | better-ui | Share buttons, live state · `ShareButtons.svelte:48-63, 79-80`; `room--sharer.*`, `room--budget-95-member.*` | "Screen live" (disabled) and "Share webcam" (enabled) are the same raised button with slightly different text grey | Live state as a ghost, no fill, `text-soft`, so the available action is the only filled control | Two identical-looking buttons where one does nothing |
| 32 | LOW | better-typography | Copy · `en.ts:267, 268, 401, 407` (and pt-BR) | Straight quotes around "Let back in" and "Nothing here" | Curly quotes: “Nothing here” (pt-BR “Nada por aqui”) | Typographic quotes in prose |
| 33 | LOW | better-typography | Setup and invite links · `Setup.svelte:62, 67`; `People.svelte:382`; `You.svelte` device link; `owner--invites.*` | `.secrets`, `TURN_KEY_ID` and invite URLs in Geist sans; URLs break mid-token | `font-mono` (Geist Mono is already loaded for keys) with `break-all` | Identifiers people copy or type read as code |
| 34 | LOW | better-writing | Usage footnote · `en.ts:323` | "much more for watching through the relay" | "…and much more when watching has to go through Cloudflare's relay (TURN)" or drop the clause | "relay" is not a glossary word and is unexplained |
| 35 | LOW | better-colors | Usage meter tracks · `UsageMeter.svelte`, `Usage.svelte:136-141`; `owner--usage.dark.*` | Track raised-2 on stage: 1.20 dark, 1.37 light; at 0% the meter is invisible bar the tick | Track `bg-faint/40` or a ring, so the scale reads at 0% | Low-weight; the numbers are in text beside it |
| 36 | LOW | better-writing | Index page with JavaScript off · `index.html` | No `<noscript>`; a blank page | `<noscript>` with "graeae needs JavaScript to run." in the centred style | Rare, but blank is the worst message |

No cap applied: 36 findings, 7 HIGH.

**Out of the seven domains, for ticket 08 (behaviour):** #5, #6 and #8 are failure-handling bugs
as much as copy; #16 needs a decision on what a click does while the budget is used up.

## Already strong: must not regress

- **Reduced motion is honoured everywhere it moves.** Avatar breathing and eye scale
  (`Avatar.svelte:74-110`), row share breathing (`PersonRow.svelte:117-130`), FootPanel,
  SharerNote, the reconnecting pill and notes (`Stage.svelte:107-121`), tile arrival
  (`StageTile.svelte:147-153`), "Click for sound", Overlay, ConfirmDialog
  (`motion-reduce:animate-none`), the Mark's loop, the volume thumb, the hold-back (1ms). Only
  #25 escapes.
- **Status regions that are always present** for the budget warning, the reconnecting pill
  (`Stage.svelte:46-58`), the own-share notes (`OwnShare.svelte:85`) and the owner's "still
  stopping" (`People.svelte:256`). This is the pattern #9 asks everything else to copy.
- **Every icon button is named and teaches its key**: `IconButton` pairs `aria-label`, the
  tooltip, `aria-keyshortcuts` and `aria-pressed`.
- **Radio groups done right**: QualityChoice and the You segmented controls are radiogroups with
  roving tabindex and arrow keys.
- **Overlay discipline**: `role="dialog"`, `aria-modal`, the page beneath made `inert`, Escape,
  focus returned to the opener (seen in `room--budget-80-owner.light.1366x768`, where focus came
  back to "Owner · you"). Swap/SwapLayer keep covered pages inert.
- **Confirms that name the action and the object**: "Remove Bia from graeae?" with what happens,
  in order, and a button that repeats the verb; Cancel holds initial focus; Raise states the
  dollar ceiling in bold.
- **The One Eye Rule, red and amber are kept**: eye only for watching (icons, follow dot, the
  mark), stop-red only on destructive, amber only on the budget warning and projected overrun.
- **Text contrast**: every text pair passes 4.5:1 in both themes except dim on raised-2 (#18).
  Eye on ground is 11.05 dark; warn on stage 10.22 dark / 5.19 light.
- **The hold-back**: no loading flash on any capture; pages arrive whole.
- **The copy's voice**: plain, warm, no exclamation marks, glossary terms only (no
  user/account/stream/session in either catalog); errors mostly name the fix ("Try again",
  "Pick a day from 1 to 31."); plurals are handled; "Reconnecting…" uses the real ellipsis.
- **Language and zoom**: `lang` set before first paint; language options carry their own `lang`;
  the viewport does not block zoom; `color-scheme` is declared; the theme script prevents a
  flash.
- **Small craft**: tabular figures on every count and amount; `Intl.Segmenter` for initials; a
  double-click on a share icon counts once; the 720p mark; the empty stage's choice cards are
  real buttons with keys; `text-wrap: balance` on headings.
- **Layout bones**: the stage grid fills well at both sizes and centres an odd last row
  (`room--sample-three.*`, `room--sample-busy.*`); the focus strip scrolls under a fade; the
  owner page's three columns hold at 1366.

## Verification

**Checks that ran (all read-only):**

- **Token contrast**, computed with `gawk` from the hex values in `app.css` (WCAG relative
  luminance, solid pairs):

  | Pair | Dark | Light |
  | --- | --- | --- |
  | dim on ground / stage / raised / raised-2 | 5.02 / 4.81 / 4.52 / **4.00** | 5.26 / 5.78 / 4.77 / **4.23** |
  | faint on ground / stage / raised | 3.72 / 3.57 / 3.35 | 3.12 / 3.43 / **2.83** |
  | muted on ground / stage / raised / raised-2 | 6.05 / 5.80 / 5.44 / 4.82 | 6.73 / 7.39 / 6.10 / 5.40 |
  | soft on raised | 9.07 | 9.33 |
  | raised on stage / ground | **1.06** / 1.11 | **1.21** / 1.10 |
  | raised-2 on stage / raised | 1.20 / **1.13** | 1.37 / **1.13** |
  | eye on ground / stage / raised | 11.05 / – / 9.95 | 4.32 / 4.75 / 3.92 |
  | stop on ground / stage | 6.73 / – | – / 7.58 |
  | warn on stage | 10.22 | 5.19 |
  | eye vs faint (watched vs not, by luminance) | ~2.97 | **~1.38** |
  | favicon outer dot `#8e8e95` on a dark / white tab | 6.05 | 3.25 |

- **Captures opened** (`.impeccable/review/captures/p0-baseline/`), at least one per name:
  room--sample-busy (dark 1920, light 1366), room--sample-hover (light 1920),
  room--focus-strip-hover (dark 1366), room--hover-sound (dark 1920), room--muted-caption (light
  1366), room--choices (light 1920), room--owner-alone (dark 1366), room--sample-rail (light
  1366), room--rail (dark 1920), room--budget-95-member (dark 1366), room--budget-80-owner (light
  1366), room--budget-used-up-owner (light 1366), room--budget-used-up-member (dark 1920),
  room--sharer (dark 1366), room--sharer-notes (dark 1920, light 1366), room--screen-notice (dark
  1366), room--stage-notice (dark 1366), room--handover-offer (light 1920),
  room--reconnecting-pill (light 1366), room--member-reconnecting (dark 1920), room--sample-none
  (light 1366), room--sample-one (dark 1366), room--sample-three (light 1920), room--sample-focus
  (light 1366), room--focus (light 1920), room--everything (light 1366), rooms--list (light
  1920), rooms--sample (dark 1366), you--owner (dark 1366), you--over-list (light 1920),
  you--sample (dark 1920), invite--fresh (dark 1920), invite--sample (light 1366),
  nothing-here--stranger (light 1920), setup--secrets-missing (light 1366), owner--people (dark
  1920), owner--people-member (light 1366), owner--people-over-list (dark 1366),
  owner--removal-modal (dark 1366), owner--untick-confirm (light 1920), owner--raise-confirm
  (dark 1366), owner--invites (light 1366), owner--rooms (dark 1920), owner--usage (dark 1366),
  owner--usage-past-80 (light 1920). All 45 names covered; both themes and both sizes covered.
- **Source read**: every file under `src/app/pages/` and `src/app/lib/components/`, `app.css`,
  `index.html`, `App.svelte`, the router, `src/worker/index.ts`, `src/instance/answers.ts`,
  `en.ts` in full and `pt-BR.ts` for length, voice and glossary.

**Not verified** (needs a browser, which this ticket forbids):

- A full keyboard walk of the room, the owner page and You (tab order, every focus ring visible
  on every surface).
- Screen reader output: whether the inserted live regions in #9 are announced, and the names in
  #12, #14, #15, #28.
- 200% zoom and a narrow window (half a 1920 screen, 960px) for the bar, the budget strip (#3),
  the owner columns and the pt-BR strings; DESIGN declares desktop only, so 320px reflow was not
  judged.
- #16 (what a click on a share icon does while the budget is used up).
- Contrast of text over live pictures (the controls pill at 90% raised over a bright frame).
- Forced colours / Windows High Contrast (the checkbox, inputs and segmented controls rely on
  fills that forced colours remove).
- In `you--over-list.light.1920x953` the Appearance control shows "Dark" while the page is light;
  this is most likely the capture script forcing the theme class, not a product bug, but it is
  worth one look.

## Verdict

**Block**: seven HIGH findings remain (#1–#7). All seven domains were inspected; none is
`Not reviewed`.
