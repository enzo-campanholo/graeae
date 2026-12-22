# Logs and evidence

A Windows run's evidence (a MONSTRAO agent's `docs/evidence/<run>/`, one folder a start) is read with `pnpm evidence <view> <start>...`; `scripts/evidence/read.ts` lists the views and the layout they read. The repo is public: once a run is read, only its report goes to `main`, checked for personal details (Windows usernames in paths, friends' names), and its branch is deleted.

A deployed instance writes one JSON line per event to Workers Logs: its own (every request, socket, message, state change, media server call and exception) and each tab's, which the tabs send it in batches. The events, their fields and what is never logged are listed at the top of `src/shared/log.ts`; every line goes through that file. Workers Logs keeps lines for 3 days (7 from 1 December 2026), and drops them past the free plan's daily allowance.

To debug an evening, run `pnpm logs <worker> <from> <to>` (the Worker is `graeae-test`, or the `--name` it was deployed with) once the window is a few minutes old, since lines keep arriving minutes after it ends, and work from the file it saves in `.logs/`, gitignored because the lines hold friends' display names. `scripts/logs/pull.ts` says what the file keeps and drops. `pnpm logs:view <file>` reads it by tab, by media server call, or by failure (`scripts/logs/view.ts`).

It reads the owner's API token from `.logs/cloudflare-token`. When it says the token is missing or no longer active, give the owner the steps it prints, then ask for the token with `request_secret`, `delivery: "file"`, never in chat.

In each event, the line graeae wrote is the object at `.source` (so its own `source` field is `.source.source`), next to Cloudflare's `$workers` and `$metadata`. The file is in `.source.at` order, which lines up a tab's view with the instance's: a tab's lines arrive in batches, seconds after their `at`, and the lead-up to a dropped socket arrives after it reconnects.
