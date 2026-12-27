# 04: The first impression, and the owner's upkeep

Type: research
Status: resolved
Blocked by: none

## Question

What would stop someone who finds the repository from wanting graeae, deploying it, or keeping it
running, and which of those are worth fixing before 1.0?

- The repository's page: what it says and shows in the first screen, in both languages.
- The deploy as far as it can be followed without an account, `/setup`, and an owner's first
  minutes: an instance with no rooms and nobody in it.
- Upkeep. Nothing tells an owner that a newer release is out (put off by
  [ticket 73](../../v1-build/issues/73-deploy-from-the-browser.md)). What should, given that an
  instance calls nobody but Cloudflare today?
- How the page looks when its address is pasted into Discord, and what a stranger who opens an
  instance's address learns.

Findings: `docs/research/the-first-impression.md`.

## Answer

[The first impression](../../../docs/research/the-first-impression.md): eight findings. The README's claims
and screenshots are true today.

- **Before 1.0, all S:** a setup secret Chrome's password manager does not make; an owner everyone sees as
  "Owner", in "First room"; no version and no word of a newer release; an address that may carry the
  owner's name; four sentences out of date; a sentence on checking a rotated media secret.
- **After:** the app naming refused media secrets to the owner (M); a preview for an invite (S).
- **The owner's choice:** GitHub's private vulnerability reporting and a preview image. Both are done (26 December
  2026).
- **Releases:** a version line on the owner page that links to the releases, and a step in the guide to watch
  them on GitHub. No new calls. The owner's browser asking GitHub is the next step up, and the owner's to allow.
- **`agent-environment` ticket 03:** after, as already ruled. The version line does not need it.
