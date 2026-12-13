# Typography: scale, spacing, wrapping, numerals

Type: task
Status: resolved
Blocked by: 02
Spec: ../spec.md

Skill: `better-typography` (`~/.claude/skills/better-typography/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p3-typography`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

The type scale, line heights, letter spacing, weights, font features (tabular numbers where numbers change, the meter, timers), wrapping, balance, truncation and punctuation, on every surface, against the skill. Take the typography findings from ticket 00's map (M24–M30), plus the item carried from phase 02: long-name wrapping/truncation in `src/app/pages/Rooms.svelte` so ellipsis cannot swallow `"and N others"` / `"e mais N"` (verify 6 long names and 7+ names).

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments

### Handoff (worker, 03)

Commit: see `git log` on `feat/ui-skills` ("UI skills 03: ..."). Captures: `p3-typography` against `p2-writing-r3`.

**What changed, by area**

- **Type scale, root-font scaling & links (`src/app/app.css`, `index.html`, `DESIGN.md`, `.impeccable/design.json`)**: Moved the type tokens from `px` to `rem` (`--body: 0.9375rem`, `--label: 0.8125rem`, `--title: 1.0625rem`, `--headline: 1.5rem`, `--tag: 0.75rem`, `--key: 0.6875rem`) with unitless line heights (`1.5`, `1.45`, `1.4`, `1.3`, `1.35`, `1`) so browser font-size settings apply and multi-line labels hold ≥1.4 leading (M29). Moved `--caption` to `2rem` (32px at 16px root, keeping the 1080p bar/stage arithmetic exact while preventing `<figcaption>` clipping at 20px/24px root). Updated `index.html` `<noscript>` fallbacks to match (`1.0625rem` / `1.4`, `text-wrap: pretty`). Added `text-decoration-thickness: from-font` on `a`. Kept `BarHeader.svelte` loading placeholder (`h-[calc(var(--headline)*var(--headline-lh))]`) and `SharerNote.svelte` padding (`py-[max(0px,calc((var(--control-xs)-var(--label)*var(--label-lh))/2))]`) aligned with unitless line-height. Switched two-line / wrapping rows (`Rooms`, `You` and `People` device rows, `Usage` statement lines, `StageChoice`, `YouMenu` items, section headings, `OwnShare` caption row, `UsageMeter` header) to `min-h-*` / `flex-wrap` so default 16px fixed-height surfaces (40px rows, 64px list rows, 56px device/statement rows, 316px bar, 16px kbd, 36px budget strip) stay intact while growing cleanly with zero clipping or overlap at 20px and 24px root (note: the rounded unitless line heights in Round 1 shifted text-sized boxes by 0.2–0.85px; replaced with exact `calc(...)` ratios in Round 2 below).
- **Budget strip & stage (`src/app/lib/components/room/BudgetStrip.svelte`, `Stage.svelte`)**: Replaced fixed `h-control` and `truncate` on `BudgetStrip` with `min-h-control py-1` + `<p class="... py-1 text-pretty">` and `self-center shrink-0` on the owner's Usage link so warnings never clip in pt-BR or narrow windows while staying 36px on one line (M24). Moved the stage's `Reconnecting…` pill into the `relative` shares container at `top-0` so it never overlaps a wrapped budget strip.
- **Rooms list long-name wrapping (carried from 02, `src/app/pages/Rooms.svelte`, `src/app/lib/i18n/en.ts`, `pt-BR.ts`, `types.ts`, `words.ts`)**: Changed `namesLine` to return `Part[]` (with non-breaking space in `"and N\u00A0others"` / `"e mais\u00A0N"`). Replaced `h-list-row` + `truncate` on room links with `min-h-list-row py-2.5`, `grid-cols-1`, `wrap-break-word`, `text-pretty`, `tabular-nums`, and `<bdi>` around room and member names so 6 long names, 7+ long names (`"and N others"` / `"e mais N"`), and 40-char unbroken names wrap cleanly without an ellipsis ever swallowing the overflow count.
- **Owner inspector & dialogs (`src/app/pages/owner/Inspector.svelte`, `People.svelte`, `Invites.svelte`, `Rooms.svelte`, `Usage.svelte`, `ConfirmDialog.svelte`, `Owner.svelte`)**: Added `min-w-0 grid-cols-1` on `Inspector` and replaced `truncate` with `wrap-break-word` + `<bdi>` on inspector headings and room addresses/subtitles so 40-char names and full room addresses show in full (M25). Rendered `addressStays` as `Part[]` with monospace address. Set `max-w-lg` on section descriptions and `Rooms` empty body and `max-w-md` on Usage's 13px footnote to hold the 60–75 character measure. Added `text-pretty` across multi-line hints, notes, errors, footnotes, and `ConfirmDialog` descriptions (M30).
- **Monospace for code, secrets & URLs (M28, Direction change D8)**: Set `.secrets`, missing secret names (plain `<code class="select-all">` list without button-like pills on `Setup.svelte`), invite/device links (`You.svelte`, `owner/People.svelte`, `owner/Invites.svelte`), and room addresses (`owner/Rooms.svelte`) in Geist Mono (`font-mono`) with `translate="no"` and `break-all`. Added `translate="no"` on `ui/kbd/kbd.svelte`.
- **Bidi isolation & tabular numerals (M30 + skill)**: Wrapped member, room, and invitee names in `<bdi>` across `BarHeader`, `PersonRow`, `Rail`, `StageTile`, `StageChoice`, `OwnShare`, `YouMenu`, `Rooms`, and `owner/People`, `Invites`, `Rooms`. Added `tabular-nums` to every live-updating count/timer that lacked it (`You` device last-used & link expiry, `owner/People` summary, device last-used & let-back-in expiry, `owner/Invites` expiry, `owner/Rooms` present count, `Rooms` present-overflow line, `OwnShare` watchers line).
- **Typographic punctuation & non-breaking spaces (M26, M27)**: Replaced straight quotes and apostrophes across `en.ts` and `pt-BR.ts` with curly `’` and `“…”`. Added `\u00A0` between numbers and units (`48\u00A0fps`, `144\u00A0Hz`, `120\u00A0Hz`, `60\u00A0fps`, `30\u00A0fps`, `GB`, relative time spans/durations, and `and N\u00A0others` / `e mais\u00A0N`).
- **Tests, real-media scripts & captures**: Updated `test/i18n.test.ts`, 16 browser specs in `test/browser/`, `scripts/capture/journeys.capture.ts`, and `scripts/real-media/*` to match the typographic strings and `Part[]` APIs without weakening assertions; resolved `--caption` rem units in `test/browser/stage.spec.ts`. Added `?sample=long-rooms` (6 long names, 8 long names, and unbroken 40-char names), a Playwright regression test in `test/browser/rooms.spec.ts` (en and pt-BR), and `rooms--sample-long` + `rooms--pt-BR-sample-long` captures in `scripts/capture/samples.capture.ts`.

**Draft audit (refined / not reverted)**

- Kept the draft's `rem` scale + unitless line-heights, `BudgetStrip` + `Stage` reconnecting-pill relocation, `Rooms.svelte` wrapping, `namesLine`/`addressStays` `Part[]` split, `Setup.svelte` mono code list, `You.svelte` mono link + `tabular-nums`, `kbd` `translate="no"`, `<bdi>` wrappers, `text-decoration-thickness: from-font`, and M26/M27 catalog updates.
- Refined `max-w-xl` (576px, ~80 chars at 15px Geist) in `Owner.svelte` and `Rooms.svelte` to `max-w-lg` (512px, ~71 chars) and capped `Usage` footnote at `max-w-md` (448px, ~72 chars at 13px) to match the skill's 60–75 char measure.
- Refined `SharerNote.svelte` padding calc with `max(0px, ...)` so 24px root font size cannot produce a negative padding.
- Completed what the draft had not yet touched: `owner/` pages (M25, M28, M30, `addressStays` `Part[]`, `tabular-nums`), `--caption: 2rem` + `min-h-*` large-font-size resilience, `DESIGN.md`, `.impeccable/design.json`, `spec.md` (D8), tests, real-media scripts, and long-rooms captures. Nothing from the draft needed to be reverted outright.

**Map findings**

- M24: fixed (`BudgetStrip.svelte` wraps cleanly; `Stage.svelte` keeps `Reconnecting…` below wrapped strip).
- M25: fixed (`owner/People.svelte`, `owner/Rooms.svelte`, `owner/Invites.svelte`, `Inspector.svelte` wrap headings and addresses cleanly).
- M26: fixed (`\u00A0` before `Hz`, `fps`, `GB`, time units in both catalogs; verified `120 Hz` stays together in `room--sharer-notes.dark.1366x768`).
- M27: fixed (curly `’` and `“…”` across both catalogs; zero straight quotes/apostrophes left in copy).
- M28: fixed (`font-mono` + `translate="no"` + `break-all` on `.secrets`, missing secret list without pills, invite/device links, and room addresses; recorded as D8).
- M29: fixed (`rem` font sizes and unitless line heights in `app.css` + `index.html`; `--label-lh: 1.45`; verified at 16px, 20px, and 24px root).
- M30: fixed (`<bdi>` around user-typed names across room and owner surfaces; `text-pretty` on multi-line hints, notes, errors, and footnotes).
- Carried from 02: fixed and regression-tested (`Rooms.svelte` wraps 6 long names, 8 long names with `"and 3 others"` / `"e mais 3"`, and 40-char unbroken names with zero ellipsis clipping).

**Not fixed, and why**

- 16px mobile input font-size override: graeae is desktop-only (PRODUCT.md, DESIGN.md); no iOS mobile layout exists.
- `-moz-osx-font-smoothing: grayscale` and removing `select-none` from buttons/menu items: explicitly dropped in `map.md` (Windows Chrome/Helium target; unselectable button/menu labels are platform norm).

**Direction changes**

- **D8**: Extended Geist Mono from keyboard hints alone to literal code and addresses (`.secrets`, missing secret names, invite/device links, room addresses) with `translate="no"`, keeping numbers and prose in Geist with tabular figures. Recorded in `.scratch/ui-skills/spec.md`, `DESIGN.md`, and `.impeccable/design.json`.

**Not verified**

- Real RTL user-entered names with mixed punctuation in a live screen reader (markup verified with `<bdi>`; browser bidi isolation relies on standard HTML `<bdi>`).

**Verification**

- Fixed-height & enlarged root font-size check (Chromium at 16px, 20px, 24px root): at 16px, 40px rows, 64px list rows, 56px device rows, 316px bar (1566×881 height-limited 1080p share), 16px `kbd`, 26px tile caption, 36px single-line budget strip all match baseline; at 20px and 24px root, body scales to 18.75px / 22.5px with zero clipping or overlap across room, rooms (long names), and You.
- `pnpm typecheck`: `wrangler types --check` up to date, `tsc -b` 0 errors, `svelte-check --fail-on-warnings` 0 errors, 0 warnings.
- `pnpm lint`: `eslint .` 0 errors, 0 warnings.
- `pnpm test`: 40/40 Vitest files (591/591 tests) + 86/86 Playwright browser tests passed.
- `pnpm perf`: 1/1 passed (20/20 moves ok, zero loading flashes).
- `GRAEAE_CAPTURE=p3-typography GRAEAE_CAPTURE_AGAINST=p2-writing-r3 pnpm capture`: 5/5 passed (244 PNGs, including new `rooms--sample-long` and `rooms--pt-BR-sample-long`). Inspected dark and light captures across 1366×768 and 1920×953 (`rooms--sample-long`, `rooms--pt-BR-sample-long`, `room--pt-BR-budget-95-member`, `room--budget-95-member`, `room--sharer-notes`, `setup--secrets-missing`, `owner--invites`, `owner--rooms`, `owner--usage`, `owner--pt-BR-usage`, `owner--people`, `owner--pt-BR-people-member`, `owner--removal-modal`, `owner--raise-confirm`, `room--sample-busy`, `room--sample-one`, `room--sample-rail`, `you--sample`); nothing regressed.

### Round 2 (worker, 03)

Commit: see `git log` on `feat/ui-skills` ("UI skills 03 (r2): ..."). Captures: `p3-typography-r2` against `p2-writing-r3`.

**Fixes applied**

1. **Real-media selector apostrophe (`scripts/real-media/member.ts:513`)**: Changed `${hovered.name}'s ${hovered.kind}` to `${hovered.name}’s ${hovered.kind}` so `focus`, `unfocus`, and `fullscreen` match the curly-apostrophe aria-label. Grepped `scripts/` and `test/` and confirmed no other UI selector or assertion uses a straight apostrophe against UI copy.
2. **Exact unitless line-height ratios (`src/app/app.css`, `index.html`, `DESIGN.md`, `.impeccable/design.json`)**: Replaced the rounded unitless line heights with exact `calc(...)` ratios so no text-sized box drifts at a 16px root:
   - `--body-lh: calc(22 / 15)` (exact 22px at 16px root)
   - `--title-lh: calc(24 / 17)` (exact 24px at 16px root; mirrored in `index.html` `<noscript>` fallbacks)
   - `--headline-lh: calc(32 / 24)` (exact 32px at 16px root)
   - `--tag-lh: calc(16 / 12)` (exact 16px at 16px root)
   - `--label-lh: calc(19 / 13)` (19px at 16px root — intentionally moved 18 → 19px to meet M29’s ≥1.4 multi-line label leading)
   Updated `DESIGN.md` frontmatter/prose, `.impeccable/design.json`, and corrected the Round 1 handoff note above.
3. **Owner section intro measure (`src/app/pages/Owner.svelte:127`)**: Changed the owner section intro paragraph from `max-w-lg text-pretty` to `max-w-[35rem] text-balance` so 64–74 character intros like `owner--pt-BR-usage` stay on one line at captured widths while genuine two-line intros (like `owner--pt-BR-people-member`) break evenly. Tighter `max-w-lg` / `max-w-md` measures remain on longer prose.
4. **Full `<bdi>` isolation for interpolated names (`BdiParts.svelte`, `i18n/parts.ts`, `types.ts`, `en.ts`, `pt-BR.ts`, `words.ts`, `owner/removal.ts`, `Invite.svelte`, `StageEmpty.svelte`, `Rooms.svelte`, `owner/ConfirmDialog.svelte`, `owner/RemovalConfirm.svelte`, `owner/People.svelte`, `owner/Invites.svelte`, `owner/Rooms.svelte`)**: Extended `fill()` to accept `string | readonly Part[]` and added `plain()` + shared `<BdiParts>` component. Updated `andList`, `invite.joinAs`, `room.stage.empty.followingIdle`, `owner.invites.{copiedStatus,readyStatus}`, `owner.people.{stillStopping,removedNote,presentIn,letBackInCopied,letBackInReady}`, and `removal.*` (`action`, `fromRoomTitle`, `inRoomNow`, `notInRoomNow`, `keepsRooms`, `onlyRoom`, `fromInstanceTitle`, `inRoomsNow`, `notInAnyRoom`, `losesRooms`, `sharingEnds`) to return `Part[]` in both `en` and `pt-BR` with type parity, and rendered all of them through `<BdiParts>`. Updated `test/i18n.test.ts` to assert both text and `strongOf` name isolation across both locales.
5. **Unclipped device forget warning (`src/app/pages/owner/People.svelte:334`, `src/app/pages/You.svelte:234`)**: Applied `truncate` on the device subline only when `!asking`; while `asking` is true, it uses `text-pretty` so `"This browser will lose access."` / `"Este navegador vai perder o acesso."` wraps cleanly instead of clipping in the 360px inspector.
6. **Long-rooms wrapping proof (`test/browser/rooms.spec.ts:187-218`)**: Asserted `height > 64` on both the 6-name and 8-name rows (proving multi-line wrapping), and narrowed the viewport to `320×768` to assert the 40-character unbroken room/member names actually break across lines (`height > 64`) with zero horizontal overflow (`scrollWidth <= clientWidth`).
7. **Design docs alignment (`DESIGN.md`, `.impeccable/design.json`)**: Updated the usage budget strip (“at least 36px high … wrapping when needed”), Empty Stage choices (“224px wide and at least 136px high with 12px padding”), list/device row min-heights, and replaced straight apostrophes in quoted UI copy with curly apostrophes (`’`) to match the catalogs.
8. **Cleanup (`BudgetStrip.svelte:28`, `Rooms.svelte:81`)**: Removed the no-op `self-center` classes inside `items-center` flex rows.

**Carried (not in Round 2)**

- Sol’s capture of a wrapped budget strip together with the `Reconnecting…` pill: deferred to phase 09 as instructed.

**Verification**

- `pnpm typecheck && pnpm lint`: `wrangler types --check` up to date, `tsc -b` 0 errors, `svelte-check --fail-on-warnings` 0 errors / 0 warnings, `eslint .` 0 errors / 0 warnings.
- `pnpm test`: 40/40 Vitest files (591/591 tests) + 86/86 Playwright browser tests passed.
- `pnpm perf`: 1/1 passed (20/20 moves ok, 17.4s).
- `GRAEAE_CAPTURE=p3-typography-r2 GRAEAE_CAPTURE_AGAINST=p2-writing-r3 pnpm capture`: 5/5 passed (244 PNGs). Visually inspected `owner--pt-BR-usage.dark.1366x768` (intro now on a single line), `owner--pt-BR-people-member.dark.1366x768` (balanced two-line intro + `<bdi>` present line), `owner--removal-modal.dark.1920x953`, and `rooms--pt-BR-sample-long.dark.1366x768`.

### Round 3 and closed (orchestrator)

Round 2 reviews: Opus code review approved (one pre-existing nit, carried to 07); Neon and Sol
each found the Join button split by the button's flex gap once `BdiParts` sat directly in it
(about 4px of extra word space). Fixed in 23e8406e by holding the sentence in one inline span inside
`BdiParts`, so no flex or grid parent can split it; DESIGN.md's You Menu items and Usage lines are
now minimums. Not taken: Sol's request to widen the pt-BR People intro to one line. It rated the
same wrap "better" in round 1, and it holds the skill's 60-75 character measure; the
inspector shift between sections it pointed at goes to 04. Carried: 04 (section-switch shift), 05
(names in tooltips and accessible names), 07 (confirm content blanking on close), 09 (wrapped
strip with the reconnecting pill). Final gate on 23e8406e: typecheck and lint clean, 591 Vitest and
86 browser tests pass, perf passes, 245 captures (`p3-typography-r3` against `p2-writing-r3`).
Merged into main at 23e8406e and deployed to graeae-test, Current Version ID
d0eb6db2-9539-44e4-847e-885920da0474. No real-media check applies, though the real-media
scripts' selectors moved to curly apostrophes and were checked by review only.
