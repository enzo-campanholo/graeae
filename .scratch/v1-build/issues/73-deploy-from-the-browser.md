# 73: Deploying, setting up and updating an instance needs a terminal

Status: ready-for-agent

Blocked by: none

**What was seen (2026-12-23, `35bfd06`):** the README's "Deploying" asks for Node.js, pnpm, git, a clone, a secrets file, a login and a deploy from the terminal, and an address put together by hand. "Updating" asks for four more commands each time. The README puts the first deploy at about half an hour. Someone who has never used a terminal is likely to stop at the first of these [inferred].

**What can go, and what cannot:**

| Step | From the browser |
|---|---|
| Node.js, pnpm, git, clone, install, `wrangler login` | Gone: Cloudflare's [Deploy to Cloudflare button](https://developers.cloudflare.com/workers/platform/deploy-buttons/) builds on Cloudflare's machines [doc] |
| The secrets file, and deleting it | Gone: the button's form asks for the five values [doc] |
| Putting `/setup#<secret>` together | Gone, with a change to the app (part 2) |
| Updating | One press in the Cloudflare dashboard, if the button points at a folder that fetches the newest release (part 1) |
| Cloudflare account, card, turning on Realtime, one media server application, one relay key | Stays. Cloudflare asks for these itself |
| A GitHub or GitLab account | **New.** The button needs one [doc] |

The evidence is in [docs/research/easier-deploying.md](../../../docs/research/easier-deploying.md). v1 left the button out but allowed for it ([deploy story](../../v1/issues/19-deploy-story.md), [spec](../spec.md)).

**Why the button cannot simply point at this repo:** it makes a one-commit copy that is not a fork. There is no "Sync fork", and other projects found their update workflow missing from the copy. One removed its button over this [doc].

## Agent Brief

**Category:** enhancement
**Summary:** Someone with only a browser can deploy graeae, become its owner and update it later. The command line stays, unchanged, as the second way.

### Part 1: the button and its folder

- **A new folder, `deploy/`**, is what the button copies. It holds a `package.json`, a `wrangler.jsonc` naming the Worker, a placeholder Worker for its `main`, `.dev.vars.example` with the five secrets blank, a short README, and one deploy script.
- **The deploy script** does four things:
  1. Finds graeae's newest release tag (`vN.N.N` only, in version order) from the public repo.
  2. Clones that tag at depth 1.
  3. Runs `pnpm install --frozen-lockfile` in it.
  4. Runs that release's own `pnpm run deploy --name <the Worker's name>`.
- **It does no more than that.** A copy never gets a newer script, so everything that may change belongs in the release's `scripts/deploy.mjs`. `pnpm run deploy --name` becomes a promise to every copy: say so in both files.
- **The name** comes from `WRANGLER_CI_OVERRIDE_NAME`. Without `--name`, `deploy.mjs` would look for the secrets on `graeae` whatever the Worker is called [source].
- **Any step that fails fails the build**, with a message that says which. It prints the release it deploys. It never prints a secret.
- **The form's text** (`cloudflare.bindings` in `package.json`) says where each value comes from, with Cloudflare's direct links to the media server and relay pages. For `SETUP_SECRET`: let a password manager make 64 letters and numbers, no symbols, and keep it there.
- **Updating** is "Retry build" on the Worker's latest build. Builds are kept 90 days [doc], so the README also gives a way that always works: edit any file in the copy on github.com. Updates stay the owner's choice; nothing updates by itself.

### Part 2: a fresh instance asks for the setup secret

**While an instance has no owner:**
- Every page address leads to `/setup`, which has one field, "Setup secret", and a button. Cloudflare's own link to the Worker then lands in the right place.
- A wrong secret says so and keeps the field. An instance whose own secret is missing or under 32 characters says that, and where to change it. Setup is still refused.
- Spaces around a pasted secret are ignored, on both sides.

**Once it has an owner,** nothing changes: `/setup` without the right secret is "Nothing here", the same as any refused address, and `/setup#<secret>` still works as the way back in.

**On either path, setup checks the media values.** Today a missing one is named, but a wrong one shows only as shares that never start.
- Setup asks the media server and the relay once each, and names the pair Cloudflare refuses.
- Only a refusal counts. A timeout or a failure on Cloudflare's side does not hold setup up.
- Cloudflare says a new application can take 60 seconds to be known [measured], so the page says that and offers "Check again".
- The browser becomes the owner's device whatever the check finds.
- The check leaves nothing behind that the sweep or the usage count would see.
- The words for a missing or wrong value say where to fix it in the dashboard, not only in `.secrets`.

All new words go in both catalogs (ADR 0006), and the page follows `DESIGN.md`.

### Part 3: the README, in both languages

- "Deploying" opens with "In your browser": what you need, the dashboard steps, the button, setup, the reset day, inviting. "On the command line" follows, with what is there now.
- "Updating", rotating a secret and deleting an instance each get their browser steps.
- **Say what to do when the button fails quietly.** In roughly 6% of public runs the new repo gets only two files and the Worker says "Hello World" [measured]. Delete both and press the button again.
- State plainly what the button asks for: a GitHub or GitLab account, and access for Cloudflare's app to the repo it makes.

### What this must not give up

- **No secret in a build log, an address sent to a server, or the copied repo.** The setup secret is never generated or printed by the build.
- **No default setup secret.** An instance deployed with the example values untouched refuses setup.
- **No service of ours in the path**, and no wider Cloudflare access kept by the instance.
- **Releases only.** `main` is never deployed to anyone.
- **ADR 0003 stands:** only the instance talks to the media server.

**This changes the spec in one place, which the owner agreed to on 2026-12-23.** "The setup address without the right secret" gives "Nothing here" (`spec.md`, "People, devices and invites"). That now holds from the moment there is an owner. Before then, a stranger who finds the address learns that a graeae instance is waiting to be set up, and still needs the secret. Update the spec, and the tests in `test/setup.test.ts` that check refusals on an instance with no owner.

**Not these ways:**
- **The button on the whole repo, with an update workflow:** the workflow may not reach the copy [doc].
- **A fork connected by hand:** more steps the first time, and "Sync fork" follows `main`, not releases.
- **One Cloudflare token instead of four media values:** it saves some copying, but the token can manage every Realtime application and key in the account, and the results would have to live in the instance's stored data. Reconsider if the trial shows people stop at that step.
- **A hosted setup page or a sign-in with Cloudflare run by graeae:** that is a service, which `PRODUCT.md` rules out.
- **A setup wizard on the command line:** it still starts with a terminal.

## Order of work

**Try the button first**: everything else rests on it, and only a person signed in can press it.

1. Build `deploy/` on a branch with no slash in its name, and push it.
2. Ask the owner, who has agreed to do this once (2026-12-23), in one message with each step written out, to press the button on `https://deploy.workers.cloudflare.com/?url=https://github.com/enzo-campanholo/graeae/tree/<branch>/deploy`. They name the Worker something other than `graeae`, and use a new media server application and relay key. Ask for screenshots of the form and the build log, and a list of files in the new repo.
3. In the same message, ask them to press "Retry build", then to edit a file on github.com, and say whether each one deployed.
4. If the button cannot do this, stop. Write down what happened and set this ticket to `needs-triage`. Part 2 is worth having either way.

## Done when

- [ ] The trial's answers are in `docs/research/easier-deploying.md`, replacing what is [unverified] there.
- [ ] Pressing the README's button, with no terminal, gives a working instance on the newest release, under a name other than `graeae`.
- [ ] "Retry build" on an instance made from an older release brings it to the newest one, with its members, rooms and secrets kept. An edit on github.com does the same.
- [x] A deploy script run with no network, with no release tag, and with a failing install each fail the build and say why.
- [x] Opening a fresh instance's address, pasting the setup secret and pressing the button lands in the first room.
- [x] Before there is an owner, a wrong secret and a short one each say what is wrong. After, every refused address answers exactly as today.
- [ ] A wrong media value is named at setup. A timeout is not reported as a wrong value.
- [x] `/setup#<secret>` works as before, on a fresh instance and as the way back in.
- [x] Seam 1 tests cover the instance's answers and Seam 2 the page, in both languages. The new states are in `pnpm capture`.
- [ ] Someone who did not work on this, and does not use a terminal, deploys from the README alone. Record where they stopped or asked, and how long it took; that time replaces "about half an hour".
- [ ] Both READMEs, the spec and `CHANGELOG.md` say the same thing. The button goes into the READMEs only after a release has part 2, since it deploys the newest release.
- [ ] `pnpm run deploy` from a clone works as before. Typecheck, lint and `pnpm test` pass.
- [ ] The trial's Workers, repos, media server applications and relay keys are deleted.

**Out of scope:** telling the owner that a newer release is out (worth its own ticket: nothing does today), an "Update" button inside graeae, setting the reset day automatically, moving an existing command-line instance to the button, and a custom hostname. [Ticket 72](72-deploy-fails-on-windows.md) mends the command line on Windows, and neither waits for the other.

## Not yet known

- ~~Whether the button takes a branch and folder in its address.~~ It does [measured, the owner's trial, 2026-12-23].
- ~~Whether the form accepts a `wrangler.jsonc` with no Durable Object, when the release it deploys has one.~~ It does [measured, the same]. Whether the build then deploys is still open.
- Whether the secrets are on the Worker before the first build. One report says so [doc], and `deploy.mjs` refuses to deploy if they are not.
- Whether "Retry build" is still offered once every build is over 90 days old [unverified].

## Comments

> *This was generated by AI during triage.*

The deploy script's four steps were tried on Linux against v0.1.2, with dummy secrets, another Worker name and `--dry-run`. It built and bound all five secrets, with no change to the release [measured]. Nothing was deployed, and nobody has pressed the button.

**Part 1 is built (2026-12-23), up to step 1 of "Order of work".** Nobody has pressed the button yet, and nothing was deployed.

- `deploy/` holds the files the brief lists. `deploy/deploy.mjs` does the four steps and names the one that fails. It also stops if `WRANGLER_CI_OVERRIDE_NAME` is not set, since the release would otherwise deploy to `graeae`.
- `test/deploy/deploy.spec.ts` runs the script as a process, in `pnpm test`, with real git and pnpm on a local stand-in for this repo: version order, no network, no release tag, a release that cannot be fetched, a failing install, a failing deploy, no Worker name, and no pnpm on the machine. One more test checks that the form asks for the same five secrets `wrangler.jsonc` requires.
- The folder on its own, started with `npm run deploy` in an empty environment, fetched v0.1.2 from GitHub, installed and built it, and reached `--dry-run: exiting now.` under another Worker name, with all five dummy secrets bound and none printed. The default pnpm was 9.10.0 through corepack, as on Cloudflare's machine; the release switched it to its own 12.9.0 [measured].
- `pnpm run deploy --name` is written down as a promise in both scripts.

The trial still has to show: everything under "Not yet known", and whether Cloudflare's machine has `pnpm` when the copy's `package.json` does not name it [unverified]. If not, the build says `(pnpm: ENOENT)`.

**Part 2 is built, and Part 3 is written on a branch of its own (2026-12-23).** Nothing was deployed.

- Part 2 is on `t3/deploy-from-browser-parts-2-3`. Part 3 (both READMEs, the spec's lines on deploying, one CHANGELOG line) is on `t3/deploy-from-browser-readme`, on top of it. **Merge Part 3 only once a release has Part 2**, since the button deploys the newest release.

What changed in Part 2:

- **Until there is an owner,** a GET of any address outside `/api/` and `/assets/` redirects to `/setup`, which has the one field. `POST /api/setup` then answers `{ problem: "wrong" }` or `{ problem: "unusable" }` (the instance's own secret is missing or short). Once there is an owner, both get the same refusal as any other address.
- **The media check is a request of its own,** `POST /api/owner/media-check`, sent by the page after setup has answered and again by "Check again". So the browser has its cookie before Cloudflare is asked anything, and a check with no answer leads on into the room.
- **What counts as a refusal** is a 401, 403 or 404. Anything else, a 400 included, is not reported.
- **What the check leaves:** a media connection on no record, which no browser joins, and a relay credential for 60 seconds, the shortest Cloudflare allows [doc], handed to nobody.
- "Can take a minute" is said only of the media server application, since that is all Cloudflare says it of.
- `/setup#<secret>` is also read when it is typed into a setup page already open. That used to do nothing.

How it was checked, all on the fakes:

- `pnpm test`: 620 Vitest tests and 156 Playwright tests pass. Typecheck and lint pass.
- `test/browser/first-setup.spec.ts` holds the journeys of an instance with no owner. They run before the others, as a Playwright project of their own.
- `pnpm capture`: the setup states are in both languages (`setup--*`), in a `setup.capture.ts` of their own. The whole run passes.

What is left:

- **A wrong media value on a real instance** (that criterion stays unticked). The fake refuses with the statuses Cloudflare gave made-up values [measured, the research, section 3]. A right App ID with a wrong App Secret was never tried; Cloudflare documents a 401 for that on another endpoint of the same API [doc]. To check on a deployed instance: change `SFU_APP_SECRET` alone in the dashboard, open `/setup#<secret>`, and see the pair named. Then put it back.
- **`pnpm run deploy` from a clone** was not run. Neither `scripts/deploy.mjs` nor the config changed.
- **The rest of the trial,** the walkthrough by someone new, and deleting what the trial made.
- **In Part 3, these rest on the trial or were never seen,** and need checking before it merges:
  - that the build deploys, how long it takes, and that the Worker's page then links to the instance;
  - "Retry build" and an edit on the Git host each bringing the newest release (the menu names are Cloudflare's docs');
  - that GitLab works as GitHub does;
  - that editing two secrets in the dashboard and pressing **Deploy** once changes both;
  - deleting the Worker from its **Settings** page;
  - "about half an hour", which the walkthrough replaces.
- The form has "Enable Preview builds" on, with `npx wrangler preview`. What that does on a branch of the copy other than `main` is not known [unverified]. The README has people commit to the copy's only branch.
