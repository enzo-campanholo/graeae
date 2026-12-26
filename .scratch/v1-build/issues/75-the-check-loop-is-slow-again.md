# 75: The check loop is slow again

Status: claimed

Blocked by: none

**What was seen (2026-12-24, `0379bcd1`):** `pnpm test` takes 12 minutes, against 6.6 on 2026-12-12. Part of that is 91 more Playwright tests. The rest is the media client's loopback, which no longer runs beside the journeys. A push then runs the same suite again on the same files.

**What to build:** a faster loop with the same checks. No test removed, skipped or loosened, no app timer shortened, no more memory than a heavy run may take.

- [x] The loopback runs beside the journeys again.
- [x] The pre-push hook does not repeat a suite these same files have just passed in this checkout.
- [x] Every test still runs in `pnpm test`: 623 in Vitest, 175 in Playwright.
- [x] Before and after, with what was tried and left out, in `docs/research/faster-checks.md`.
- [ ] The owner merges it.

## Comments

**2026-12-24:** the owner asked for significantly faster CI, tests and verification in all their projects, without cheating. Two choices are left to the owner:

- **A second lane of journeys** would bring the browser half from about 9 minutes to about 6, but needs more than the 2.5 GB a heavy run may take.
- **The pre-push shortcut** is its own part of the change (`scripts/test.sh` and two lines in the hook), so it can go without the rest.
