# Writing: every word in en and pt-BR

Type: task
Status: resolved
Blocked by: 01
Spec: ../spec.md

Skill: `better-writing` (`~/.claude/skills/better-writing/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p2-writing`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

Every string the UI shows (both catalogs, plus any text the Worker serves and every accessible name, title and meta tag) against the skill: labels, buttons, errors that say what to do next, empty states, confirmations, the voice in PRODUCT.md. pt-BR is written as a Brazilian would write it, not translated word for word. Take the writing findings from ticket 00's map.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments

### Handoff (worker, 02)

Commit: see `git log` on `feat/ui-skills` ("UI skills 02: ..."). Captures: `p2-writing` against `p1-colors-r3`.

**What changed, by surface**

- **Rooms list (`src/app/pages/Rooms.svelte`, `src/app/lib/words.ts`, `src/app/sample/index.ts`)**: Added an empty state outside the `<ul>` for a member whose rooms were all removed ("No rooms yet" / "Ask the owner for access to a room. Once you have it, it opens here."; pt-BR: "Nenhuma sala ainda" / "Peça ao dono acesso a uma sala. Assim que você tiver, ela abre aqui.") and a `?sample=no-rooms` fixture (with `you.owner: false`, since the owner cannot have zero rooms). Capped the present-names line per room with `namesLine` (up to three names, then first two + "and N others" / "e mais N", matching `watchersLine`).
- **Invite (`src/app/pages/Invite.svelte`)**: Set the document title to "Invite · graeae" / "Convite · graeae" and added an `h1` at the title step ("Your invite to graeae" / "Seu convite para o graeae") above Join.
- **Room (`src/app/lib/components/room/StageTile.svelte`, `ShareButtons.svelte`, `OwnShare.svelte`, `en.ts`, `pt-BR.ts`)**: Replaced glossary-forbidden "Back to the grid" / "Voltar para a grade" (`backToGrid`) with "Show every share" / "Mostrar todos os compartilhamentos" (`unfocus`), leaving no old literal behind. Aligned starting states with "Reconnecting…": "Starting…" / "Iniciando…", "Starting screen share…" / "Iniciando compartilhamento de tela…", "Starting webcam share…" / "Iniciando compartilhamento de webcam…". Updated empty-stage choice accessible names to keep the visible words in order without possessive inversion: `"Watch ${name}, ${kind}"` / `"Assistir: ${name}, ${shareWord(kind)}"`. Updated pt-BR `screenNotice.action` to "Escolher o que compartilhar" (glossary verb instead of "mostrar") and `ownShare.handedOver` / `failed` / empty-stage hints to natural Brazilian Portuguese.
- **You (`src/app/pages/You.svelte`, `en.ts`, `pt-BR.ts`)**: Gave every device's Forget button an accessible name (`Forget <device>` / `Esquecer <device>`) and tied both the resting and confirming Forget buttons to the device status/warning line via `aria-describedby`. Tightened `displayName.failed` to name the fix ("Use 1 to 40 characters, then try again." / "Use de 1 a 40 caracteres e tente de novo.") and aligned `expiredBody` on "Click" ("Click Add a device for a new one.").
- **Owner page (`src/app/pages/owner/People.svelte`, `Rooms.svelte`, `RemovalConfirm.svelte`, `RaiseConfirm.svelte`, `removal.ts`, `en.ts`, `pt-BR.ts`)**: Changed People's list heading from "N here now" to "Members" / "Membros" beside the total count. Named every device's Forget button (`Forget <device>` / `Esquecer <device>`) with `aria-describedby` to its last-used/warning line; kept the confirming button's visible label short ("Forget" / "Esquecer") inside the 360px inspector so it doesn't squeeze the warning line, with `aria-label="Forget this device"` / `"Esquecer este dispositivo"` (starts with the visible label, so Label in Name holds) and `aria-describedby` pointing to the warning. Named removal confirm buttons verb + object ("Remove Bia" / "Remover Bia") and removed unused `common.remove`. Replaced instructional placeholders on New invite and New room with examples ("Ana", "Movie night" / "Noite de filme"). Explained the relay in Usage's footnote ("…and twice as much when watching goes through Cloudflare's relay." / "…e o dobro quando alguém assiste pelo relay da Cloudflare.", matching `RELAYED_COUNTS_TWICE = true` in `src/instance/usage.ts`). Changed Usage validation errors from "Pick" / "Escolha" to "Enter" / "Digite". Aligned `nobodyElse` and `invites.empty` on "click Join". Polished pt-BR phrasing across People, Invites, Rooms, and Usage.
- **Whole-sentence parts (`src/app/lib/i18n/parts.ts`, `Setup.svelte`, `RaiseConfirm.svelte`, `OwnShare.svelte`, `types.ts`)**: Added `fill(sentence, values)` returning `Part[]` (`{ text, strong }`) so `setup.missingBody`, `owner.usage.raise.adds`, and `owner.usage.raise.addsZero` are written as whole sentences per locale instead of glued `Before`/`After` halves (eliminating stiff pt-BR enclitics `Adicione-o`/`Adicione-os`).
- **Index (`index.html`)**: Added a centred `<noscript>` message in English and Brazilian Portuguese using app CSS tokens and glossary-clean copy ("graeae needs JavaScript" / "Turn it on in your browser, then reload the page." and pt-BR equivalent — no forbidden "site").
- **Docs, scripts & tests**: Updated `DESIGN.md` (Invite heading, "Show every share", "Starting…", empty-stage choice name), `scripts/owner-checks.sh`, `scripts/real-media/member.ts`, `test/i18n.test.ts`, and browser specs (`audio`, `language`, `people`, `rooms`, `stage`, `usage`, `you`). Added `rooms--sample-no-rooms` and pt-BR captures (`room--pt-BR-sample-busy`, `room--pt-BR-sample-none`, `room--pt-BR-budget-95-member`, `rooms--pt-BR-sample`, `rooms--pt-BR-sample-no-rooms`, `you--pt-BR-sample`, `invite--pt-BR-sample`, `owner--pt-BR-people-member`, `owner--pt-BR-usage`, `owner--pt-BR-raise-confirm`).

**Map findings**

- M12: fixed (`Rooms.svelte` empty state outside `<ul>`, `?sample=no-rooms` with `owner: false`, browser test in `rooms.spec.ts`).
- M13: fixed (`Invite.svelte` `PageTitle` "Invite · graeae" / "Convite · graeae" and `<h1>` above Join).
- M14: fixed (`unfocus`: "Show every share" / "Mostrar todos os compartilhamentos"; `backToGrid` and "Back to the grid" removed everywhere including `DESIGN.md`, comments, and scripts).
- M15: fixed (`forgetLabel` + `aria-describedby` on You and People; People's confirming button uses `aria-label={t().you.devices.forgetThis}` + `aria-describedby` while keeping visible "Forget" so the inspector warning isn't crushed).
- M16: fixed (People list heading is "Members" / "Membros" with total at right).
- M17: fixed (`namesLine` caps Rooms list present names at 3, or 2 + "and N others" / "e mais N").
- M18: fixed via `watchShareLabel` (`"Watch ${name}, ${kind}"` / `"Assistir: ${name}, ${shareWord(kind)}"`): keeps each locale in charge of the full phrase and natural screen-reader pause while putting the exact visible words in order without possessive `'s` or Portuguese `da tela de Bia` inversion.
- M19: fixed (example placeholders "Ana", "Movie night" / "Noite de filme").
- M20: fixed ("Starting…" / "Iniciando…", "Click" / "Clique" consistent across both catalogs, and verb + object "Remove <name>" / "Remover <name>" on removal confirms).
- M21: fixed (`parts.ts` `fill()` replaces `missingBodyBefore/After` and `addsBefore/After` / `addsZeroBefore/After` with whole-sentence `Part[]`).
- M22: fixed (Usage footnote names Cloudflare's relay and states the exact 2× counting rule).
- M23: fixed (`index.html` `<noscript>` in both languages using theme tokens and glossary-clean copy).

**Found beyond the map, fixed**:
- `en.ts` / `pt-BR.ts` errors: `you.displayName.failed` now states the fix ("Use 1 to 40 characters, then try again."); `owner.usage.budgetInvalid` and `resetDayInvalid` use "Enter" / "Digite" for text inputs instead of "Pick" / "Escolha".
- `en.ts` `owner.people.nobodyElse` and `owner.invites.empty` aligned from "press Join" to "click Join".
- `pt-BR.ts` natural Brazilian Portuguese pass (`screenNotice.action` glossary verb, `setup.missingBody` without stiff enclitics, `ownShare.handedOver` and `failed`, `stage.empty` hints, `owner.sections.people.description`, `owner.people.notInAnyRoom`, `noDeviceLeft`, `letBackInHint`).
- Glossary check caught `"site"` in `<noscript>` draft and removed it; zero forbidden glossary words remain in `en.ts`, `pt-BR.ts`, or `index.html`.

**Not fixed, and why**

- `src/worker/index.ts` still serves no HTML page of its own (it proxies to `Instance`, whose refusal page is the app's `NothingHere.svelte`); the 500/503 branded fallback page is scoped to Phase 08 (M63).
- Smart quotes and non-breaking spaces before units (`120 Hz`, `60 fps`, GB values) belong to Phase 03 (`better-typography`, M26–M27).
- `owner/People.svelte` confirming-row Forget button keeps visible `"Forget"` / `"Esquecer"` with `aria-label="Forget this device"` / `"Esquecer este dispositivo"` rather than showing `"Forget this device"` visibly inside the 360px inspector, where it would squeeze `forgetOwnWarning` to ~70–120px.
- Removing prohibited `<li aria-label>` on device rows belongs to Phase 05 (`better-accessibility`, M47).

**Not verified**

- Screen-reader announcement of `forgetLabel` + `aria-describedby` and empty-stage `watchShareLabel` (Phase 05).
- `<noscript>` rendered visually with JavaScript disabled in a built preview (verified markup, tokens, and copy statically; not in `pnpm capture`, which requires JS).

**Verification**

- `pnpm typecheck`: `wrangler types --check` up to date, `tsc -b` 0 errors, `svelte-check --fail-on-warnings` 0 errors and 0 warnings.
- `pnpm lint`: `eslint .` 0 errors, 0 warnings.
- `pnpm test`: 40/40 Vitest files (591/591 tests) + 84/84 Playwright browser tests passed.
- `pnpm perf`: 1/1 passed (20/20 moves ok, zero loading flashes).
- `GRAEAE_CAPTURE=p2-writing GRAEAE_CAPTURE_AGAINST=p1-colors-r3 pnpm capture`: 5/5 passed (237 PNGs including new `no-rooms` and pt-BR captures). Inspected changed surfaces and pt-BR captures across both themes and sizes: `invite--fresh`, `invite--pt-BR-sample`, `rooms--sample-no-rooms`, `rooms--pt-BR-sample-no-rooms`, `rooms--pt-BR-sample`, `owner--people`, `owner--invites`, `owner--rooms`, `owner--removal-modal`, `owner--usage`, `owner--pt-BR-usage`, `owner--pt-BR-raise-confirm`, `owner--pt-BR-people-member`, `room--choices`, `room--pt-BR-sample-busy`, `room--pt-BR-sample-none`, `room--pt-BR-budget-95-member`, `you--pt-BR-sample`, `setup--secrets-missing`. Nothing regressed; pt-BR captures also document M24/M33 wrapping for Phases 03 and 04.

**Direction changes**: none.

### Round 2 (worker, 02)

Commit: see `git log` on `feat/ui-skills` ("UI skills 02, round 2: ..."). Captures: `p2-writing-r2` against `p1-colors-r3`.

Addressed all 14 triaged items from Round 1 reviews (4 blocking, 5 should, 5 nits):

- **Usage footnote**: Separated Cloudflare's bill from graeae's budget count and translated `relay` in pt-BR: `"The usage budget does not limit your Cloudflare bill. graeae counts watching through Cloudflare's relay twice toward the budget."` (used `does not limit` rather than `is not a cap on` so it stays free of `GLOSSARY.md:81`'s `_Avoid_: cap` and parallels pt-BR) and `"O orçamento de uso não limita a fatura da Cloudflare. O graeae conta em dobro no orçamento o que é assistido pelo retransmissor da Cloudflare."`
- **Tile unfocus label**: Changed `"Show every share"` / `"Mostrar todos os compartilhamentos"` to `"Show watched shares"` / `"Mostrar o que você está assistindo"` across `en.ts`, `pt-BR.ts`, `DESIGN.md`, `StageTile.svelte` comment, scripts (`owner-checks.sh`, `real-media/member.ts`, `samples.capture.ts`, `journeys.capture.ts`), and tests (`audio.spec.ts`, `stage.spec.ts`), leaving zero old literals behind.
- **Rooms list present-names cap**: Raised `namesLine` from 3 to 6 names in full, capping 7+ to the first 5 plus `"and N others"` / `"e mais N"` so `rooms--list` shows all 5 present members without hiding anyone while still capping crowded rooms; updated `test/i18n.test.ts`.
- **Display name save error**: Changed `you.displayName.failed` from a function taking `max` to a plain string (`"Couldn't save your name. Try again."` / `"Não foi possível salvar seu nome. Tente de novo."`) and updated `You.svelte` and `types.ts`.
- **Confirm dialog long action button**: Added `min-w-0` on the button row and `min-w-20 max-w-full shrink` + `<span class="truncate">{action}</span>` on both action button branches in `ConfirmDialog.svelte`, so a 40-char `"Remove <name>"` truncates inside the button without pushing `Cancel` off the modal.
- **Owner Forget own warning, RaiseConfirm already-paid branch, and pt-BR polish**:
  - `owner.people.forgetOwnWarning`: `"This browser will lose access."` / `"Este navegador vai perder o acesso."`
  - `owner.usage.raise.addsDetail`: `At ${amount} GB, watching can cost up to ${maxCost} a month.` / `Com ${amount} GB, assistir pode custar até ${maxCost} por mês.`
  - `pt-BR` `setup.missingBody`: `"…Adicione no {file} e faça o deploy de novo."`
  - `pt-BR` `owner.people.letBackInHint`: `"Ao usar o link, os outros dispositivos dessa pessoa são esquecidos, mas ela mantém o nome e o acesso às salas. Ele funciona uma vez e expira ${expires}."`
  - `pt-BR` `invite.remember`: `"O graeae vai reconhecer você neste navegador."` (fits on one line in captures), `you.devices.description`: `"Navegadores em que o graeae reconhece você."`, `owner.people.notInAnyRoom`: `"Não está em nenhuma sala agora"`.
- **Safety, semantics & cleanup**: Guarded `parts.ts` `fill()` lookup with `Object.hasOwn(values, key)` (tested with `{toString}` in `test/i18n.test.ts`); wrapped `index.html` `<noscript>` in `<main>` with `margin: 0` on `<h1>`/`<p>` and `var(--title, 17px)` / `var(--title-lh, 24px)` fallbacks; shared `shareWord(kind)` between `room.shareKind` and `watchShareLabel` in `en.ts`; upgraded `Rooms.svelte` empty-state title to `<h2>` (asserted via `getByRole("heading")` in `test/browser/rooms.spec.ts`); updated `DESIGN.md:189` to quote `"Remove Bia"`.

**Verification (Round 2)**

- `pnpm typecheck`: `wrangler types --check` up to date, `tsc -b` 0 errors, `svelte-check --fail-on-warnings` 0 errors, 0 warnings.
- `pnpm lint`: `eslint .` 0 errors, 0 warnings.
- `pnpm test`: 40/40 Vitest files (591/591 tests) + 84/84 Playwright browser tests passed.
- `pnpm perf`: 1/1 passed (20/20 moves ok, zero loading flashes).
- `GRAEAE_CAPTURE=p2-writing-r2 GRAEAE_CAPTURE_AGAINST=p1-colors-r3 pnpm capture`: 5/5 passed. Inspected `rooms--list`, `owner--usage`, `owner--pt-BR-usage`, `owner--pt-BR-people-member`, `owner--removal-modal`, `invite--pt-BR-sample`, `you--pt-BR-sample`, and `rooms--sample-no-rooms` across dark/light and both sizes; all clean.

### Round 3 (orchestrator, 12 December 2026)

Round 2 (`b02b36be`): Neon design approve (zero findings), Neon code review approve (1 nit on unbroken 40-char words in `ConfirmDialog.svelte`), Sol design `changes required` (1 blocking: the same 40-char unbroken name overflow in `ConfirmDialog.svelte`; 2 shoulds; 1 nit). Fixed directly by the orchestrator in `1efad9e1` + `b2448276`:

- `src/app/pages/owner/ConfirmDialog.svelte`: added `grid-cols-1` on `AlertDialog.Content` and both nested grids (`min-w-0 grid-cols-1`) plus `wrap-break-word` on `AlertDialog.Title` and `AlertDialog.Description`, so unbroken 40-character names wrap cleanly inside the 440px card (`scrollWidth <= clientWidth`) without pushing the button row past the edge.
- `test/browser/people.spec.ts`: added a browser regression test verifying a 40-character unbroken member name (`"W".repeat(40)`) keeps `dialog.scrollWidth <= dialog.clientWidth` and both buttons inside the dialog at 1366×768.
- `index.html`: upgraded the pt-BR `<noscript>` title from `<p>` to `<h2>` so both language blocks are navigable by heading.

Carried to phase 03 (`better-typography`): long-name wrapping/truncation in `Rooms.svelte` so ellipsis cannot swallow `"and N others"` / `"e mais N"`. Dropped: renaming `"Cost so far"` to `"Estimated cost so far"` (single-reviewer tweak beside `"Projected cost"` and the usage footnote).

### Closed (orchestrator)

Round 3 (`1efad9e1`, `b2448276`) approved by Neon code review with zero remaining findings. Checked on the final branch: `pnpm typecheck` and `pnpm lint` clean, 591 Vitest and 85 browser tests pass, `pnpm perf` passes (20/20 moves), 236 captures (`p2-writing-r3` against `p1-colors-r3`). Merged into `main` at `b2448276` and deployed to `graeae-test`, Current Version ID `7114cef9-14c3-434b-a3d3-df6263e106a7` (not pushed to GitHub).
